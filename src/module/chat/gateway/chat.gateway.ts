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
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import type { Server } from 'socket.io';

import { DataSource, Repository } from 'typeorm';

import { ChatRoom } from '../entities/chat-room.entity.js';
import { ChatMessage } from '../entities/chat-message.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';
import { User } from '../../user/entities/user.entity.js';

import {
  ChatMessageStatus,
  ChatMessageType,
  ChatRoomStatus,
  ChatSenderType,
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

const SUPPORT_ROLES = ['support', 'admin', 'super_admin'];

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

    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // ==================================================
  // CONNECTION
  // ==================================================

  async handleConnection(client: ChatSocket): Promise<void> {
    this.logger.debug('========== SOCKET CONNECTION START ==========');

    this.logger.debug(`Socket ID: ${client.id}`);

    this.logger.debug(
      `Handshake Auth: ${JSON.stringify(client.handshake.auth)}`,
    );

    this.logger.debug(
      `Authorization Header: ${
        client.handshake.headers.authorization ? 'EXISTS' : 'NOT FOUND'
      }`,
    );

    try {
      // STEP 1: Extract Token

      const token = this.extractToken(client);

      this.logger.debug(
        `STEP 1 - Token Extracted: ${token ? 'SUCCESS' : 'FAILED'}`,
      );

      if (!token) {
        throw new UnauthorizedException('توکن احراز هویت ارسال نشده است.');
      }

      // STEP 2: Verify Token

      const payload = (await this.jwtTokenService.verifyAccessToken(
        token,
      )) as JwtPayload;

      this.logger.debug('STEP 2 - JWT Verification: SUCCESS');

      this.logger.debug(`JWT Payload: ${JSON.stringify(payload)}`);

      // STEP 3: Extract User ID

      const userId = Number(payload.sub);

      this.logger.debug(`STEP 3 - User ID: ${userId}`);

      if (!Number.isInteger(userId) || userId <= 0) {
        throw new UnauthorizedException('شناسه کاربر معتبر نیست.');
      }

      // STEP 4: Find User

      const dbUser = await this.userRepository.findOne({
        where: {
          id: userId,
        },
        relations: {
          role: true,
        },
      });

      this.logger.debug(
        `STEP 4 - Database User: ${dbUser ? 'FOUND' : 'NOT FOUND'}`,
      );

      if (!dbUser) {
        throw new UnauthorizedException('کاربر پیدا نشد.');
      }

      if (dbUser.isBanned) {
        throw new UnauthorizedException('حساب کاربری شما مسدود شده است.');
      }

      // STEP 5: Extract Role

      const roleName = dbUser.role?.name;

      this.logger.debug(`STEP 5 - Database Role: ${roleName}`);

      if (!roleName) {
        throw new UnauthorizedException('نقش کاربر مشخص نشده است.');
      }

      // STEP 6: Set Authenticated User

      const user: AuthenticatedUser = {
        id: dbUser.id,
        roles: [roleName.toLowerCase()],
      };

      client.data.user = user;

      this.logger.debug(
        `STEP 6 - Client User Assigned: ${JSON.stringify(client.data.user)}`,
      );

      // STEP 7: Join Support Lobby

      if (this.isSupportAdmin(user)) {
        await client.join(SUPPORT_LOBBY);

        this.logger.debug('STEP 7 - Support Lobby Joined');
      }

      this.logger.log(
        `Authentication SUCCESS | User: ${user.id} | Socket: ${client.id}`,
      );

      // STEP 8: Send Authentication Confirmation

      client.emit('chat:connected', {
        success: true,
        message: 'اتصال به سیستم گفتگو برقرار شد.',
        userId: user.id,
        roles: user.roles,
        isSupport: this.isSupportAdmin(user),
        socketId: client.id,
      });

      this.logger.debug('========== SOCKET AUTHENTICATION COMPLETE ==========');
    } catch (error) {
      this.logger.error(
        `AUTHENTICATION FAILED | Socket: ${client.id}`,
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
      `Client disconnected | User: ${
        userId ?? 'Unknown'
      } | Socket: ${client.id}`,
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

      const rooms = await this.chatRoomRepository.find({
        relations: {
          ticket: true,
        },

        order: {
          lastMessageAt: 'DESC',
          id: 'DESC',
        },
      });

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
  // JOIN ROOM
  // ==================================================

  @SubscribeMessage('chat:join-room')
  async handleJoinRoom(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() payload: JoinRoomPayload,
  ): Promise<void> {
    try {
      const user = this.getAuthenticatedUser(client);

      const roomId = Number(payload?.roomId);

      this.validateId(roomId, 'شناسه اتاق گفتگو');

      const { room, ticket } = await this.getRoomWithTicket(roomId);

      this.assertTicketAccess(ticket, user);

      const roomName = this.getRoomName(roomId);

      await client.join(roomName);

      this.logger.log(`User joined room | User: ${user.id} | Room: ${roomId}`);

      client.emit('chat:joined-room', {
        success: true,
        roomId,
        ticketId: ticket.id,
        roomName,
        title: ticket.title,
        status: room.status,
        ticketStatus: ticket.status,
        message: 'با موفقیت وارد گفتگوی تیکت شدید.',
      });
    } catch (error) {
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
      const user = this.getAuthenticatedUser(client);

      const roomId = Number(payload?.roomId);

      this.validateId(roomId, 'شناسه اتاق گفتگو');

      const { ticket } = await this.getRoomWithTicket(roomId);

      this.assertTicketAccess(ticket, user);

      const roomName = this.getRoomName(roomId);

      await client.leave(roomName);

      client.emit('chat:left-room', {
        success: true,
        roomId,
        message: 'از گفتگوی تیکت خارج شدید.',
      });

      this.logger.debug(`User left room | User: ${user.id} | Room: ${roomId}`);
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

      const { ticket } = await this.getRoomWithTicket(roomId);

      this.assertTicketAccess(ticket, user);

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

      const senderType = this.isSupportAdmin(user)
        ? ChatSenderType.ADMIN
        : ChatSenderType.USER;

      // Save message and update room in one transaction.

      const savedData = await this.dataSource.transaction(async (manager) => {
        const roomRepository = manager.getRepository(ChatRoom);

        const ticketRepository = manager.getRepository(Ticket);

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

        this.assertTicketAccess(ticket, user);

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
          ticket,
        };
      });

      const { message: savedMessage, ticket } = savedData;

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

      // Send message to everyone in the chat room.

      this.server.to(roomName).emit('chat:new-message', messageResponse);

      // Notify connected support agents about room activity.

      this.server.to(SUPPORT_LOBBY).emit('chat:room-updated', {
        roomId,
        ticketId: ticket.id,
        title: ticket.title,
        senderId: user.id,
        senderType,
        content,
        createdAt: savedMessage.createdAt,
      });

      // Send confirmation to the sender.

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
  // ROOM AND TICKET
  // ==================================================

  private async getRoomWithTicket(roomId: number): Promise<{
    room: ChatRoom;
    ticket: Ticket;
  }> {
    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
      },
    });

    if (!room) {
      throw new BadRequestException('اتاق گفتگو پیدا نشد.');
    }

    const ticket = await this.ticketRepository.findOne({
      where: {
        id: room.ticketId,
      },
    });

    if (!ticket) {
      throw new BadRequestException('تیکت مربوط به این گفتگو پیدا نشد.');
    }

    return {
      room,
      ticket,
    };
  }

  // ==================================================
  // ACCESS CONTROL
  // ==================================================

  private assertTicketAccess(ticket: Ticket, user: AuthenticatedUser): void {
    if (this.isSupportAdmin(user)) {
      return;
    }

    if (Number(ticket.userId) !== user.id) {
      throw new ForbiddenException('شما اجازه دسترسی به این تیکت را ندارید.');
    }
  }

  private assertSupportAccess(user: AuthenticatedUser): void {
    if (!this.isSupportAdmin(user)) {
      throw new ForbiddenException(
        'شما اجازه دسترسی به گفتگوهای پشتیبانی را ندارید.',
      );
    }
  }

  private isSupportAdmin(user: AuthenticatedUser): boolean {
    return user.roles.some((role) =>
      SUPPORT_ROLES.includes(role.toLowerCase()),
    );
  }

  private getAuthenticatedUser(client: ChatSocket): AuthenticatedUser {
    this.logger.debug('========== CHECK AUTHENTICATED USER ==========');

    this.logger.debug(`Socket ID: ${client.id}`);

    this.logger.debug(`Client User: ${JSON.stringify(client.data.user)}`);

    this.logger.debug(`Client Rooms: ${JSON.stringify([...client.rooms])}`);

    if (!client.data.user?.id) {
      this.logger.error(`UNAUTHENTICATED SOCKET | Socket ID: ${client.id}`);

      throw new UnauthorizedException('کاربر احراز هویت نشده است.');
    }

    this.logger.debug(`Authenticated User ID: ${client.data.user.id}`);

    return client.data.user;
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
  // ROLE EXTRACTION
  // ==================================================

  private extractRoles(payload: JwtPayload, databaseRole?: unknown): string[] {
    const possibleRoles = [
      payload.roles,
      payload.role,
      payload.roleName,
      payload.userRole,
      payload.authorities,
      payload.user?.roles,
      payload.user?.role,
      databaseRole,
    ];

    const roles = new Set<string>();

    for (const value of possibleRoles) {
      this.collectRoles(value, roles);
    }

    return [...roles];
  }

  private collectRoles(value: unknown, roles: Set<string>): void {
    if (!value) {
      return;
    }

    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();

      if (normalized) {
        roles.add(normalized);
      }

      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        this.collectRoles(item, roles);
      }

      return;
    }

    if (typeof value === 'object') {
      const roleObject = value as Record<string, unknown>;

      const roleName =
        roleObject.name ??
        roleObject.slug ??
        roleObject.key ??
        roleObject.value ??
        roleObject.roleName ??
        roleObject.code ??
        roleObject.role;

      this.collectRoles(roleName, roles);
    }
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
  // ROOM NAME
  // ==================================================

  private getRoomName(roomId: number): string {
    return `chat-room-${roomId}`;
  }

  // ==================================================
  // ERROR HANDLING
  // ==================================================

  private getErrorMessage(error: unknown): string {
    if (
      error instanceof UnauthorizedException ||
      error instanceof ForbiddenException ||
      error instanceof BadRequestException
    ) {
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
}
