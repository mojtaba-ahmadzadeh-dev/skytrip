import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Scope,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';

import { Repository } from 'typeorm';
import type { Request } from 'express';

import { ChatRoom } from '../entities/chat-room.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';

import { ChatMessages } from '../../../common/enums/message.enum.js';
import { ChatRoomStatus } from '../enums/chat.enums.js';
import { TicketStatus } from '../../tickets/enums/ticket.enums.js';

import { ChatQueueService } from './chat-queue.service.js';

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
    private readonly chatQueueService: ChatQueueService,
    @Inject(REQUEST)
    private readonly request: AuthenticatedRequest,
  ) {}

  async createOrGetByTicket(ticketId: number) {
    const userId = this.getUserId();

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      throw new BadRequestException(ChatMessages.TICKET_ID_INVALID);
    }

    const ticket = await this.ticketRepository.findOne({
      where: {
        id: ticketId,
        userId,
      },
    });

    if (!ticket) {
      throw new NotFoundException(ChatMessages.TICKET_NOT_FOUND);
    }

    if (
      ticket.status === TicketStatus.CLOSED ||
      ticket.status === TicketStatus.RESOLVED
    ) {
      throw new ForbiddenException(ChatMessages.TICKET_CLOSED);
    }

    let room = await this.chatRoomRepository.findOne({
      where: {
        ticketId,
      },
    });

    if (room) {
      if (room.status === ChatRoomStatus.OPEN && !room.assignedSupportId) {
        await this.chatQueueService.enqueueRoom(room.id);
      }

      return {
        message: ChatMessages.ROOM_ALREADY_EXISTS,
        data: room,
        created: false,
      };
    }

    const newRoom = this.chatRoomRepository.create({
      ticketId: ticket.id,
      userId: ticket.userId,
      title: ticket.title,
      status: ChatRoomStatus.OPEN,
      lastMessageAt: null,
    });

    try {
      room = await this.chatRoomRepository.save(newRoom);

      this.logger.log(
        `Chat room created | Room: ${room.id} | Ticket: ${ticket.id}`,
      );
    } catch (error) {
      // Handle concurrent room creation for the same ticket.
      room = await this.chatRoomRepository.findOne({
        where: { ticketId },
      });

      if (!room) {
        throw error;
      }

      if (room.status === ChatRoomStatus.OPEN && !room.assignedSupportId) {
        await this.chatQueueService.enqueueRoom(room.id);
      }

      return {
        message: ChatMessages.ROOM_ALREADY_EXISTS,
        data: room,
        created: false,
      };
    }

    // Enqueue the newly created room for automatic support assignment.
    await this.chatQueueService.enqueueRoom(room.id);

    return {
      message: ChatMessages.ROOM_CREATED,
      data: room,
      created: true,
    };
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

    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new BadRequestException(ChatMessages.ROOM_ID_INVALID);
    }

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

    this.logger.log(`Chat room closed | Room: ${roomId} | User: ${userId}`);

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
