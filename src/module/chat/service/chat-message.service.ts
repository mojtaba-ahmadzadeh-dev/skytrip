import {
  Injectable,
  Inject,
  Logger,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  Scope,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';
import { Repository } from 'typeorm';
import type { Request } from 'express';
import { ChatRoom } from '../entities/chat-room.entity.js';
import { ChatMessage } from '../entities/chat-message.entity.js';
import {
  ChatMessageStatus,
  ChatMessageType,
  ChatRoomStatus,
  ChatSenderType,
} from '../enums/chat.enums.js';

import { ChatMessages } from '../../../common/enums/message.enum.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: number;
    sub?: number;
  };
}

interface SendMessageInput {
  roomId: number;
  content: string;
  type?: ChatMessageType;
}

@Injectable({ scope: Scope.REQUEST })
export class ChatMessageService {
  private readonly logger = new Logger(ChatMessageService.name);
  constructor(
    @InjectRepository(ChatMessage)
    private readonly chatMessageRepository: Repository<ChatMessage>,
    @InjectRepository(ChatRoom)
    private readonly chatRoomRepository: Repository<ChatRoom>,
    @Inject(REQUEST)
    private readonly request: AuthenticatedRequest,
  ) {}

  async sendMessage(dto: SendMessageInput) {
    const userId = this.getUserId();

    const roomId = Number(dto.roomId);
    const content = dto.content?.trim();

    this.logger.debug(`Sending message in room ${roomId} by user ${userId}`);

    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new BadRequestException(ChatMessages.ROOM_ID_INVALID);
    }

    if (!content) {
      throw new BadRequestException(ChatMessages.MESSAGE_CONTENT_REQUIRED);
    }

    if (content.length > 5000) {
      throw new BadRequestException(ChatMessages.MESSAGE_CONTENT_TOO_LONG);
    }

    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
        userId,
      },
    });

    if (!room) {
      throw new NotFoundException(ChatMessages.ROOM_NOT_FOUND);
    }

    if (room.status !== ChatRoomStatus.OPEN) {
      throw new ForbiddenException(ChatMessages.ROOM_CLOSED);
    }

    const message = this.chatMessageRepository.create({
      roomId,
      senderId: userId,
      senderType: ChatSenderType.USER,
      content,
      type: dto.type ?? ChatMessageType.TEXT,
      status: ChatMessageStatus.SENT,
    });

    const savedMessage = await this.chatMessageRepository.save(message);

    room.lastMessageAt = savedMessage.createdAt;

    await this.chatRoomRepository.save(room);

    this.logger.debug(
      `Message ${savedMessage.id} saved successfully in room ${roomId}`,
    );

    return {
      message: ChatMessages.MESSAGE_SENT,
      data: savedMessage,
    };
  }
  async findRoomMessages(roomId: number, page = 1, limit = 20) {
    const userId = this.getUserId();

    this.logger.debug(`Fetching messages for room ${roomId}, user ${userId}`);

    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new BadRequestException(ChatMessages.ROOM_ID_INVALID);
    }

    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException(ChatMessages.MESSAGE_PAGE_INVALID);
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(ChatMessages.MESSAGE_LIMIT_INVALID);
    }

    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!room) {
      throw new NotFoundException(ChatMessages.ROOM_NOT_FOUND);
    }

    const [messages, total] = await this.chatMessageRepository.findAndCount({
      where: {
        roomId,
      },
      order: {
        createdAt: 'DESC',
        id: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    this.logger.debug(`Found ${messages.length} messages for room ${roomId}`);

    return {
      message: ChatMessages.MESSAGES_FETCHED,
      data: messages,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async markRoomMessagesAsRead(roomId: number) {
    const userId = this.getUserId();

    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new BadRequestException(ChatMessages.ROOM_ID_INVALID);
    }

    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
        userId,
      },
    });

    if (!room) {
      throw new NotFoundException(ChatMessages.ROOM_NOT_FOUND);
    }

    const result = await this.chatMessageRepository
      .createQueryBuilder()
      .update(ChatMessage)
      .set({
        status: ChatMessageStatus.READ,
      })
      .where('"roomId" = :roomId', { roomId })
      .andWhere('"senderId" != :userId', { userId })
      .andWhere('"status" = :status', {
        status: ChatMessageStatus.SENT,
      })
      .andWhere('"deletedAt" IS NULL')
      .execute();

    this.logger.log(
      `Room ${roomId}: ${result.affected ?? 0} messages marked as read by user ${userId}`,
    );

    return {
      message: ChatMessages.MESSAGES_MARKED_AS_READ,
      data: {
        roomId,
        updatedCount: result.affected ?? 0,
      },
    };
  }
  async getRoomUnreadCount(roomId: number) {
    const userId = this.getUserId();

    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new BadRequestException(ChatMessages.ROOM_ID_INVALID);
    }

    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
        userId,
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!room) {
      throw new NotFoundException(ChatMessages.ROOM_NOT_FOUND);
    }

    const unreadCount = await this.chatMessageRepository
      .createQueryBuilder('message')
      .where('message.roomId = :roomId', { roomId })
      .andWhere('message.senderId != :userId', { userId })
      .andWhere('message.status = :status', {
        status: ChatMessageStatus.SENT,
      })
      .andWhere('message.deletedAt IS NULL')
      .getCount();

    this.logger.debug(
      `Room ${roomId}: ${unreadCount} unread messages for user ${userId}`,
    );

    return {
      message: ChatMessages.UNREAD_COUNT_FETCHED,
      data: {
        roomId,
        unreadCount,
      },
    };
  }
  private getUserId(): number {
    const userId = this.request.user?.sub ?? this.request.user?.id;

    if (!userId) {
      throw new UnauthorizedException(ChatMessages.UNAUTHORIZED);
    }

    const parsedUserId = Number(userId);

    if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
      throw new UnauthorizedException(ChatMessages.UNAUTHORIZED);
    }

    return parsedUserId;
  }
}
