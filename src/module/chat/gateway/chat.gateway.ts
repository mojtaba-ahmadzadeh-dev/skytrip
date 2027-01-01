import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import type { Server } from 'socket.io';

import { DataSource, IsNull, Repository } from 'typeorm';

import { ChatRoom } from '../entities/chat-room.entity.js';
import { ChatMessage } from '../entities/chat-message.entity.js';

import { User } from '../../user/entities/user.entity.js';
import { ChatQueueJob } from '../entities/chat-queue-job.entity.js';
import {
  ChatMessageStatus,
  ChatMessageType,
  ChatRoomStatus,
  ChatSenderType,
  ChatQueueJobStatus,
} from '../enums/chat.enums.js';

import { TicketStatus } from '../../tickets/enums/ticket.enums.js';

import { JwtTokenService } from '../../auth/service/token.service.js';

import type {
  AuthenticatedUser,
  ChatSocket,
  JoinRoomPayload,
  SendMessagePayload,
  HistoryPayload,
  JwtPayload,
} from '../interface/chat.interface.js';

// ==================================================
// CONSTANTS
// ==================================================

const SUPPORT_LOBBY = 'chat-support-lobby';

const ADMIN_LOBBY = 'chat-admin-lobby';

const SUPPORT_AGENT_ROOM_PREFIX = 'chat-agent-';

const CHAT_ROOM_PREFIX = 'chat-room-';

// ==================================================
// GATEWAY
// ==================================================

@WebSocketGateway({
  namespace: '/chat',

  cors: {
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly jwtTokenService: JwtTokenService,

    private readonly dataSource: DataSource,

    @InjectRepository(ChatRoom)
    private readonly chatRoomRepository: Repository<ChatRoom>,

    @InjectRepository(ChatMessage)
    private readonly chatMessageRepository: Repository<ChatMessage>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(ChatQueueJob)
    private readonly chatQueueJobRepository: Repository<ChatQueueJob>,
  ) {}

  // ==================================================
  // CONNECTION
  // ==================================================

  async handleConnection(client: ChatSocket): Promise<void> {
    this.logger.debug(`Socket connection started | Socket: ${client.id}`);

    try {
      // 1. Extract token

      const token = this.extractToken(client);

      if (!token) {
        throw new UnauthorizedException('توکن احراز هویت ارسال نشده است.');
      }

      // 2. Verify JWT

      const payload = (await this.jwtTokenService.verifyAccessToken(
        token,
      )) as JwtPayload;

      // 3. Extract user ID

      const userId = Number(payload.sub);

      this.validateId(userId, 'شناسه کاربر');

      // 4. Load user and role from database

      const dbUser = await this.userRepository.findOne({
        where: {
          id: userId,
        },
        relations: {
          role: true,
        },
      });

      if (!dbUser) {
        throw new UnauthorizedException('کاربر پیدا نشد.');
      }

      if (dbUser.isBanned) {
        throw new UnauthorizedException('حساب کاربری شما مسدود شده است.');
      }

      const roleName = dbUser.role?.name?.trim().toLowerCase();

      if (!roleName) {
        throw new UnauthorizedException('نقش کاربر مشخص نشده است.');
      }

      // 5. Set authenticated user

      const user: AuthenticatedUser = {
        id: dbUser.id,
        roles: [roleName],
      };

      client.data.user = user;

      // 6. Join support rooms

      if (this.isSupport(user)) {
        await client.join(SUPPORT_LOBBY);

        await client.join(this.getSupportAgentRoom(user.id));
      }

      // 7. Join admin room

      if (this.isSupportManager(user)) {
        await client.join(ADMIN_LOBBY);
      }

      this.logger.log(
        `Socket authenticated | User: ${user.id} | Role: ${roleName} | Socket: ${client.id}`,
      );

      // 8. Authentication response

      client.emit('chat:connected', {
        success: true,
        message: 'اتصال به سیستم گفتگو برقرار شد.',
        userId: user.id,
        roles: user.roles,
        isSupport: this.isSupportAgent(user),
        isAdmin: this.isSupportManager(user),
        socketId: client.id,
      });
    } catch (error) {
      this.logger.error(
        `Socket authentication failed | Socket: ${client.id}`,
        error instanceof Error ? error.stack : undefined,
      );

      client.emit('chat:error', {
        success: false,
        message: this.getErrorMessage(error),
      });

      client.disconnect(true);
    }
  }

  // ==================================================
  // DISCONNECTION
  // ==================================================

  handleDisconnect(client: ChatSocket): void {
    const userId = client.data.user?.id;

    this.logger.log(
      `Socket disconnected | User: ${userId ?? 'Unknown'} | Socket: ${client.id}`,
    );
  }

  // ==================================================
  // GET SUPPORT ROOMS
  // ==================================================

  @SubscribeMessage('chat:get-support-rooms')
  async handleGetSupportRooms(
    @ConnectedSocket() client: ChatSocket,
  ): Promise<void> {
    try {
      const user = this.getAuthenticatedUser(client);

      this.assertSupportAccess(user);

      const query = this.chatRoomRepository
        .createQueryBuilder('room')
        .leftJoinAndSelect('room.ticket', 'ticket')
        .leftJoinAndSelect('room.user', 'customer')
        .leftJoinAndSelect('room.assignedSupport', 'support');

      // Support agents can only see their assigned conversations.

      if (this.isSupport(user)) {
        query.where('room.assignedSupportId = :userId', {
          userId: user.id,
        });
      }

      // Admin and Super Admin can see all conversations.

      const rooms = await query
        .orderBy('room.lastMessageAt', 'DESC', 'NULLS LAST')
        .addOrderBy('room.id', 'DESC')
        .getMany();

      client.emit('chat:support-rooms', {
        success: true,
        data: rooms,
        total: rooms.length,
      });

      this.logger.debug(
        `Support rooms fetched | User: ${user.id} | Total: ${rooms.length}`,
      );
    } catch (error) {
      this.emitError(client, error);
    }
  }

  // ==================================================
  // GET UNASSIGNED ROOMS
  // ADMIN ONLY
  // ==================================================

  @SubscribeMessage('chat:get-queue')
  async handleGetQueue(@ConnectedSocket() client: ChatSocket): Promise<void> {
    try {
      const user = this.getAuthenticatedUser(client);

      this.assertSupportManager(user);

      const queueJobs = await this.chatQueueJobRepository
        .createQueryBuilder('queueJob')
        .innerJoinAndSelect('queueJob.room', 'room')
        .leftJoinAndSelect('room.ticket', 'ticket')
        .leftJoinAndSelect('room.user', 'customer')
        .where('queueJob.status = :status', {
          status: ChatQueueJobStatus.WAITING,
        })
        .andWhere('room.status = :roomStatus', {
          roomStatus: ChatRoomStatus.OPEN,
        })
        .andWhere('room.assignedSupportId IS NULL')
        .orderBy('queueJob.createdAt', 'ASC')
        .addOrderBy('queueJob.id', 'ASC')
        .getMany();

      const rooms = queueJobs.map((job) => job.room);

      client.emit('chat:queue', {
        success: true,
        data: rooms,
        total: rooms.length,
      });

      this.logger.debug(
        `Queue fetched | User: ${user.id} | Total: ${rooms.length}`,
      );
    } catch (error) {
      this.emitError(client, error);
    }
  }

  // ==================================================
  // JOIN ROOM
  // ==================================================

  @SubscribeMessage('chat:join-room')

async handleJoinRoom(
  @ConnectedSocket() client: ChatSocket,
  @MessageBody() payload: JoinRoomPayload,
): Promise<void> {
  const startedAt = Date.now();

  let roomId: number | null = null;
  let userId: number | null = null;

  try {
    // 1. Authentication
    this.logger.log(
      `[CHAT JOIN] Request received | Socket: ${client.id}`,
    );

    const user = this.getAuthenticatedUser(client);

    userId = Number(user.id);

    this.logger.debug(
      `[CHAT JOIN] Authenticated user | ${JSON.stringify({
        userId: user.id,
        role: user.roles,
        socketId: client.id,
      })}`,
    );

    // 2. Validate room ID
    roomId = Number(payload?.roomId);

    this.logger.debug(
      `[CHAT JOIN] Validating room ID | Room ID: ${roomId}`,
    );

    this.validateId(roomId, 'شناسه اتاق گفتگو');

    // 3. Fetch room
    this.logger.debug(
      `[CHAT JOIN] Fetching room from database | Room ID: ${roomId}`,
    );

    const room = await this.getRoom(roomId);

    this.logger.debug(
      `[CHAT JOIN] Room fetched | ${JSON.stringify({
        roomId: room.id,
        ticketId: room.ticketId,
        userId: room.userId,
        assignedSupportId: room.assignedSupportId,
        status: room.status,
        title: room.title,
      })}`,
    );

    // 4. Check room access
    this.logger.debug(
      `[CHAT JOIN] Checking room access | ${JSON.stringify({
        requestingUserId: user.id,
        requestingUserRole: user.roles,
        roomId: room.id,
        roomOwnerId: room.userId,
        assignedSupportId: room.assignedSupportId,
      })}`,
    );

    this.assertRoomAccess(room, user);

    this.logger.debug(
      `[CHAT JOIN] Room access granted | User: ${user.id} | Room: ${roomId}`,
    );

    // 5. Join Socket.IO room
    const roomName = this.getRoomName(roomId);

    this.logger.debug(
      `[CHAT JOIN] Joining Socket.IO room | Room name: ${roomName}`,
    );

    await client.join(roomName);

    // 6. Verify socket joined
    const joined = client.rooms.has(roomName);

    this.logger.debug(
      `[CHAT JOIN] Socket room verification | ${JSON.stringify({
        socketId: client.id,
        roomName,
        joined,
        socketRooms: [...client.rooms],
      })}`,
    );

    if (!joined) {
      throw new Error(
        `Socket failed to join room: ${roomName}`,
      );
    }

    // 7. Success
    this.logger.log(
      `[CHAT JOIN] SUCCESS | ${JSON.stringify({
        userId: user.id,
        role: user.roles,
        roomId,
        ticketId: room.ticketId,
        roomName,
        status: room.status,
        durationMs: Date.now() - startedAt,
      })}`,
    );

    client.emit('chat:joined-room', {
      success: true,
      roomId,
      ticketId: room.ticketId,
      roomName,
      title: room.title,
      status: room.status,
      message: 'با موفقیت وارد گفتگوی تیکت شدید.',
    });

  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : String(error);

    const errorStack =
      error instanceof Error
        ? error.stack
        : undefined;

    this.logger.error(
      `[CHAT JOIN] FAILED | ${JSON.stringify({
        userId,
        roomId,
        socketId: client.id,
        error: errorMessage,
        durationMs: Date.now() - startedAt,
      })}`,
      errorStack,
    );

    this.emitError(client, error);
  }
}


  // ==================================================
  // LEAVE ROOM
  // ==================================================

  @SubscribeMessage('chat:leave-room')
  async handleLeaveRoom(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() payload: JoinRoomPayload,
  ): Promise<void> {
    try {
      this.getAuthenticatedUser(client);

      const roomId = Number(payload?.roomId);

      this.validateId(roomId, 'شناسه اتاق گفتگو');

      // Leaving a room does not require conversation access.
      // It only removes the current socket from that room.

      await client.leave(this.getRoomName(roomId));

      client.emit('chat:left-room', {
        success: true,
        roomId,
        message: 'از گفتگوی تیکت خارج شدید.',
      });

      this.logger.debug(
        `Room left | User: ${client.data.user?.id} | Room: ${roomId}`,
      );
    } catch (error) {
      this.emitError(client, error);
    }
  }

  // ==================================================
  // GET ROOM HISTORY
  // ==================================================

  @SubscribeMessage('chat:get-history')
  async handleGetHistory(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() payload: HistoryPayload,
  ): Promise<void> {
    try {
      const user = this.getAuthenticatedUser(client);

      const roomId = Number(payload?.roomId);

      const page = Number(payload?.page ?? 1);

      const limit = Number(payload?.limit ?? 50);

      this.validateId(roomId, 'شناسه اتاق گفتگو');

      if (!Number.isInteger(page) || page < 1) {
        throw new BadRequestException('شماره صفحه معتبر نیست.');
      }

      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new BadRequestException('تعداد پیام‌ها باید بین ۱ تا ۱۰۰ باشد.');
      }

      const room = await this.getRoom(roomId);

      this.assertRoomAccess(room, user);

      const [messages, total] = await this.chatMessageRepository.findAndCount({
        where: {
          roomId,
        },
        order: {
          createdAt: 'ASC',
          id: 'ASC',
        },
        skip: (page - 1) * limit,
        take: limit,
      });

      client.emit('chat:history', {
        success: true,
        roomId,
        data: messages,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      });

      this.logger.debug(
        `History fetched | User: ${user.id} | Room: ${roomId} | Total: ${total}`,
      );
    } catch (error) {
      this.emitError(client, error);
    }
  }

  // ==================================================
  // SEND MESSAGE
  // ==================================================

  @SubscribeMessage('chat:send-message')
  async handleSendMessage(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() payload: SendMessagePayload,
  ): Promise<void> {
    try {
      const user = this.getAuthenticatedUser(client);

      const roomId = Number(payload?.roomId);

      const content =
        typeof payload?.content === 'string' ? payload.content.trim() : '';

      this.validateId(roomId, 'شناسه اتاق گفتگو');

      if (!content) {
        throw new BadRequestException('متن پیام الزامی است.');
      }

      if (content.length > 5000) {
        throw new BadRequestException(
          'متن پیام نمی‌تواند بیشتر از ۵۰۰۰ کاراکتر باشد.',
        );
      }

      const roomName = this.getRoomName(roomId);

      if (!client.rooms.has(roomName)) {
        throw new ForbiddenException('ابتدا باید وارد اتاق گفتگو شوید.');
      }

      // Support and managers are stored as ADMIN
      // because the current ChatSenderType enum uses USER / ADMIN.

      const senderType = this.isSupportAgent(user)
        ? ChatSenderType.ADMIN
        : ChatSenderType.USER;

      // Save message and update room atomically.

      const savedData = await this.dataSource.transaction(async (manager) => {
        const roomRepository = manager.getRepository(ChatRoom);

        const ticketRepository = manager.getRepository('Ticket');

        const messageRepository = manager.getRepository(ChatMessage);

        const room = await roomRepository.findOne({
          where: {
            id: roomId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!room) {
          throw new BadRequestException('اتاق گفتگو پیدا نشد.');
        }

        // Always re-check assignment inside the transaction.

        this.assertRoomAccess(room, user);

        const ticket = await ticketRepository.findOne({
          where: {
            id: room.ticketId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!ticket) {
          throw new BadRequestException('تیکت مربوط به گفتگو پیدا نشد.');
        }

        if (room.status !== ChatRoomStatus.OPEN) {
          throw new ForbiddenException(
            'امکان ارسال پیام در گفتگوی بسته وجود ندارد.',
          );
        }

        if (
          ticket.status === TicketStatus.CLOSED ||
          ticket.status === TicketStatus.RESOLVED
        ) {
          throw new ForbiddenException(
            'این تیکت بسته شده و امکان ارسال پیام ندارد.',
          );
        }

        const message = messageRepository.create({
          roomId,
          senderId: user.id,
          senderType,
          content,
          type: ChatMessageType.TEXT,
          status: ChatMessageStatus.SENT,
        });

        const savedMessage = await messageRepository.save(message);

        room.lastMessageAt = savedMessage.createdAt;

        await roomRepository.save(room);

        return {
          message: savedMessage,
          room,
          ticket,
        };
      });

      const { message: savedMessage, room, ticket } = savedData;

      const messageResponse = {
        id: savedMessage.id,
        roomId: savedMessage.roomId,
        ticketId: ticket.id,
        senderId: savedMessage.senderId,
        senderType: savedMessage.senderType,
        content: savedMessage.content,
        type: savedMessage.type,
        status: savedMessage.status,
        createdAt: savedMessage.createdAt,
      };

      // 1. Send message to all authorized sockets
      // currently joined to the conversation room.

      this.server.to(roomName).emit('chat:new-message', messageResponse);

      // 2. Notify assigned support agent.

      if (room.assignedSupportId) {
        this.server
          .to(this.getSupportAgentRoom(room.assignedSupportId))
          .emit('chat:room-updated', {
            roomId,
            ticketId: ticket.id,
            title: room.title,
            senderId: user.id,
            senderType,
            createdAt: savedMessage.createdAt,
          });
      } else {
        // 3. Unassigned conversation:
        // notify support lobby without exposing message content.

        this.server.to(SUPPORT_LOBBY).emit('chat:queue-updated', {
          roomId,
          ticketId: ticket.id,
        });
      }

      // 4. Notify administrators.

      this.server.to(ADMIN_LOBBY).emit('chat:room-updated', {
        roomId,
        ticketId: ticket.id,
        title: room.title,
        senderId: user.id,
        senderType,
        createdAt: savedMessage.createdAt,
      });

      // 5. Confirm message to sender.

      client.emit('chat:message-sent', {
        success: true,
        data: messageResponse,
      });

      this.logger.log(
        `Message saved | Message: ${savedMessage.id} | Room: ${roomId} | Sender: ${user.id}`,
      );
    } catch (error) {
      this.emitError(client, error);
    }
  }

  // ==================================================
  // GET ROOM
  // ==================================================

  private async getRoom(roomId: number): Promise<ChatRoom> {
    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
      },
      relations: {
        ticket: true,
      },
    });

    if (!room) {
      throw new BadRequestException('اتاق گفتگو پیدا نشد.');
    }

    if (!room.ticket) {
      throw new BadRequestException('تیکت مربوط به این گفتگو پیدا نشد.');
    }

    return room;
  }

  // ==================================================
  // ACCESS CONTROL
  // ==================================================

  private assertRoomAccess(room: ChatRoom, user: AuthenticatedUser): void {
    // Admin and Super Admin can access all conversations.

    if (this.isSupportManager(user)) {
      return;
    }

    // Support can only access assigned conversations.

    if (this.isSupport(user)) {
      if (Number(room.assignedSupportId) !== user.id) {
        throw new ForbiddenException('این گفتگو به شما اختصاص داده نشده است.');
      }

      return;
    }

    // Normal user can only access their own conversation.

    if (Number(room.userId) !== user.id) {
      throw new ForbiddenException('شما اجازه دسترسی به این گفتگو را ندارید.');
    }
  }

  // ==================================================
  // ROLE MANAGEMENT
  // ==================================================

  private hasRole(user: AuthenticatedUser, role: string): boolean {
    return user.roles.some((item) => item.toLowerCase() === role);
  }

  private isSupport(user: AuthenticatedUser): boolean {
    return this.hasRole(user, 'support');
  }

  private isAdmin(user: AuthenticatedUser): boolean {
    return this.hasRole(user, 'admin');
  }

  private isSuperAdmin(user: AuthenticatedUser): boolean {
    return this.hasRole(user, 'super_admin');
  }

  private isSupportManager(user: AuthenticatedUser): boolean {
    return this.isAdmin(user) || this.isSuperAdmin(user);
  }

  private isSupportAgent(user: AuthenticatedUser): boolean {
    return this.isSupport(user) || this.isSupportManager(user);
  }

  private assertSupportAccess(user: AuthenticatedUser): void {
    if (!this.isSupportAgent(user)) {
      throw new ForbiddenException(
        'شما اجازه دسترسی به گفتگوهای پشتیبانی را ندارید.',
      );
    }
  }

  private assertSupportManager(user: AuthenticatedUser): void {
    if (!this.isSupportManager(user)) {
      throw new ForbiddenException(
        'فقط مدیران اجازه دسترسی به صف پشتیبانی را دارند.',
      );
    }
  }

  // ==================================================
  // AUTHENTICATED USER
  // ==================================================

  private getAuthenticatedUser(client: ChatSocket): AuthenticatedUser {
    const user = client.data.user;

    if (!user?.id) {
      throw new UnauthorizedException('کاربر احراز هویت نشده است.');
    }

    return user;
  }

  // ==================================================
  // TOKEN EXTRACTION
  // ==================================================

  private extractToken(client: ChatSocket): string | null {
    const authToken = client.handshake.auth?.token;

    if (typeof authToken === 'string' && authToken.trim()) {
      return this.normalizeToken(authToken);
    }

    const authorization = client.handshake.headers.authorization;

    if (
      typeof authorization === 'string' &&
      authorization.startsWith('Bearer ')
    ) {
      return this.normalizeToken(authorization.slice(7));
    }

    const cookie = client.handshake.headers.cookie;

    if (cookie) {
      const accessToken = cookie
        .split(';')
        .map((item) => item.trim())
        .find((item) => item.startsWith('access_token='));

      if (accessToken) {
        try {
          return decodeURIComponent(
            accessToken.substring('access_token='.length),
          );
        } catch {
          throw new UnauthorizedException('فرمت کوکی احراز هویت معتبر نیست.');
        }
      }
    }

    return null;
  }

  private normalizeToken(token: string): string {
    const normalized = token.trim();

    return normalized.startsWith('Bearer ')
      ? normalized.slice(7).trim()
      : normalized;
  }

  // ==================================================
  // VALIDATION
  // ==================================================

  private validateId(id: number, fieldName: string): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(`${fieldName} معتبر نیست.`);
    }
  }

  // ==================================================
  // SOCKET ROOM NAMES
  // ==================================================

  private getRoomName(roomId: number): string {
    return `${CHAT_ROOM_PREFIX}${roomId}`;
  }

  private getSupportAgentRoom(userId: number): string {
    return `${SUPPORT_AGENT_ROOM_PREFIX}${userId}`;
  }

  // ==================================================
  // ERROR HANDLING
  // ==================================================

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpException) {
      const response = error.getResponse();

      if (typeof response === 'string') {
        return response;
      }

      if (
        typeof response === 'object' &&
        response !== null &&
        'message' in response
      ) {
        const message = response.message;

        return Array.isArray(message) ? message.join('، ') : String(message);
      }

      return error.message;
    }

    if (error instanceof Error) {
      this.logger.error(error.message, error.stack);
    }

    return 'خطایی در سیستم گفتگو رخ داده است.';
  }

  private emitError(client: ChatSocket, error: unknown): void {
    const message = this.getErrorMessage(error);

    this.logger.warn(`Chat error | Socket: ${client.id} | ${message}`);

    client.emit('chat:error', {
      success: false,
      message,
    });
  }

  async removeSupportFromRoom(
    roomId: number,
    supportId: number,
  ): Promise<void> {
    if (!this.server) {
      return;
    }

    const roomName = this.getRoomName(roomId);
    const supportRoom = this.getSupportAgentRoom(supportId);

    const sockets = await this.server.in(supportRoom).fetchSockets();

    for (const socket of sockets) {
      await socket.leave(roomName);
    }

    this.logger.log(
      `Support removed from chat room | Support: ${supportId} | Room: ${roomId}`,
    );
  }
}
