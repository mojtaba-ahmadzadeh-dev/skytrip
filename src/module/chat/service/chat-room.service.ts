import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Scope,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';

import { Repository } from 'typeorm';
import type { Request } from 'express';

import { ChatRoom } from '../entities/chat-room.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';

import { ChatMessages } from '../../../common/enums/message.enum.js';
import { ChatMessageStatus, ChatRoomStatus } from '../enums/chat.enums.js';
import { TicketStatus } from '../../tickets/enums/ticket.enums.js';
import { ChatMessage } from '../entities/chat-message.entity.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: number;
    sub?: number;
  };
}

@Injectable({ scope: Scope.REQUEST })
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectRepository(ChatRoom)
    private readonly chatRoomRepository: Repository<ChatRoom>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @Inject(REQUEST)
    private readonly request: AuthenticatedRequest,
  ) {}

  async createOrGetByTicket(ticketId: number) {
    const userId = this.getUserId();

    const ticket = await this.ticketRepository.findOne({
      where: {
        id: ticketId,
        userId,
      },
    });

    if (!ticket) {
      throw new NotFoundException('تیکت موردنظر پیدا نشد.');
    }

    if (
      ticket.status === TicketStatus.CLOSED ||
      ticket.status === TicketStatus.RESOLVED
    ) {
      throw new ForbiddenException(
        'امکان ایجاد گفتگوی جدید برای تیکت بسته‌شده وجود ندارد.',
      );
    }

    const existingRoom = await this.chatRoomRepository.findOne({
      where: {
        ticketId,
      },
    });

    if (existingRoom) {
      return {
        message: 'اتاق گفتگوی این تیکت قبلاً ایجاد شده است.',
        data: existingRoom,
        created: false,
      };
    }

    const room = this.chatRoomRepository.create({
      ticketId: ticket.id,
      userId: ticket.userId,
      title: ticket.title,
      status: ChatRoomStatus.OPEN,
      lastMessageAt: null,
    });

    try {
      const savedRoom = await this.chatRoomRepository.save(room);

      this.logger.log(
        `Chat room ${savedRoom.id} created for ticket ${ticket.id}`,
      );

      return {
        message: ChatMessages.ROOM_CREATED,
        data: savedRoom,
        created: true,
      };
    } catch (error) {
      const room = await this.chatRoomRepository.findOne({
        where: { ticketId },
      });

      if (room) {
        return {
          message: 'اتاق گفتگو قبلاً ایجاد شده است.',
          data: room,
          created: false,
        };
      }

      throw error;
    }
  }
  async findMyRooms() {
    const userId = this.getUserId();

    const rooms = await this.chatRoomRepository.find({
      where: {
        userId,
      },
      relations: {
        ticket: true,
      },
      order: {
        lastMessageAt: 'DESC',
      },
    });

    return {
      message: ChatMessages.MY_ROOMS_FETCHED,
      data: rooms,
      total: rooms.length,
    };
  }
  async findOne(roomId: number) {
    const userId = this.getUserId();

    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
        userId,
      },
      relations: {
        ticket: true,
      },
    });

    if (!room) {
      throw new NotFoundException(ChatMessages.ROOM_NOT_FOUND);
    }

    return {
      message: ChatMessages.ROOM_FETCHED,
      data: room,
    };
  }
  async closeRoom(roomId: number) {
    const userId = this.getUserId();

    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
        userId,
      },
    });

    if (!room) {
      throw new NotFoundException(ChatMessages.ROOM_NOT_FOUND);
    }

    if (room.status === ChatRoomStatus.CLOSED) {
      return {
        message: ChatMessages.ROOM_ALREADY_CLOSED,
        data: {
          roomId: room.id,
          status: room.status,
          closed: true,
        },
      };
    }

    room.status = ChatRoomStatus.CLOSED;

    const closedRoom = await this.chatRoomRepository.save(room);

    this.logger.log(`Chat room ${roomId} closed by user ${userId}`);

    return {
      message: ChatMessages.ROOM_CLOSED,
      data: {
        roomId: closedRoom.id,
        status: closedRoom.status,
        closed: true,
      },
    };
  }
  private getUserId(): number {
    const userId = Number(this.request.user?.sub ?? this.request.user?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(ChatMessages.UNAUTHORIZED);
    }

    return userId;
  }
}
