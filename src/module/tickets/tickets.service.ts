import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Scope,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from './entities/ticket.entity.js';
import { User } from '../user/entities/user.entity.js';
import { TicketStatus } from './enums/ticket.enums.js';
import {
  CreateTicketDto,
  UpdateTicketDto,
  UpdateTicketPriorityDto,
  UpdateTicketStatusDto,
} from './dto/ticket.dto.js';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';
import { TicketMessages } from '../../common/enums/message.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async create({ title, description, priority }: CreateTicketDto) {
    const userId = this.getUserId();

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(TicketMessages.USER_NOT_FOUND);
    }

    const ticket = this.ticketRepository.create({
      title,
      description,
      priority,
      userId: user.id,
      status: TicketStatus.OPEN,
    });

    const createdTicket = await this.ticketRepository.save(ticket);

    return {
      message: TicketMessages.TICKET_CREATED,
      data: createdTicket,
    };
  }
  async findAll() {
    const tickets = await this.ticketRepository.find({
      relations: {
        user: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      message: TicketMessages.TICKETS_RETRIEVED,
      data: tickets,
    };
  }
  async findOne(id: number) {
    const ticket = await this.ticketRepository.findOne({
      where: { id },
      relations: {
        user: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException(TicketMessages.TICKET_NOT_FOUND);
    }

    return {
      message: TicketMessages.TICKET_RETRIEVED,
      data: ticket,
    };
  }
  async update(id: number, updateTicketDto: UpdateTicketDto) {
    const userId = this.getUserId();

    const ticket = await this.ticketRepository.findOne({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundException(TicketMessages.TICKET_NOT_FOUND);
    }

    if (ticket.userId !== userId) {
      throw new ForbiddenException(TicketMessages.TICKET_UPDATE_FORBIDDEN);
    }

    if (Object.keys(updateTicketDto).length === 0) {
      throw new BadRequestException(TicketMessages.NO_TICKET_CHANGES);
    }

    if (
      ticket.status === TicketStatus.CLOSED ||
      ticket.status === TicketStatus.RESOLVED
    ) {
      throw new BadRequestException(TicketMessages.TICKET_CANNOT_BE_UPDATED);
    }

    Object.assign(ticket, updateTicketDto);

    const updatedTicket = await this.ticketRepository.save(ticket);

    return {
      message: TicketMessages.TICKET_UPDATED,
      data: updatedTicket,
    };
  }
  async findMyTickets() {
    const userId = this.getUserId();

    const tickets = await this.ticketRepository.find({
      where: { userId },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      message: TicketMessages.MY_TICKETS_RETRIEVED,
      data: tickets,
      total: tickets.length,
    };
  }
  async updateStatus(id: number, updateTicketStatusDto: UpdateTicketStatusDto) {
    const ticket = await this.ticketRepository.findOne({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundException(TicketMessages.TICKET_NOT_FOUND);
    }

    ticket.status = updateTicketStatusDto.status;

    if (updateTicketStatusDto.status === TicketStatus.CLOSED) {
      ticket.closedAt = new Date();
    } else {
      ticket.closedAt = null;
    }

    const updatedTicket = await this.ticketRepository.save(ticket);

    return {
      message: TicketMessages.TICKET_STATUS_UPDATED,
      data: updatedTicket,
    };
  }
  async updatePriority(
    id: number,
    updateTicketPriorityDto: UpdateTicketPriorityDto,
  ) {
    const ticket = await this.ticketRepository.findOne({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundException(TicketMessages.TICKET_NOT_FOUND);
    }

    ticket.priority = updateTicketPriorityDto.priority;

    const updatedTicket = await this.ticketRepository.save(ticket);

    return {
      message: TicketMessages.TICKET_PRIORITY_UPDATED,
      data: updatedTicket,
    };
  }
  async remove(id: number) {
    const userId = this.getUserId();

    const ticket = await this.ticketRepository.findOne({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundException(TicketMessages.TICKET_NOT_FOUND);
    }

    if (ticket.userId !== userId) {
      throw new ForbiddenException(TicketMessages.TICKET_DELETE_FORBIDDEN);
    }

    await this.ticketRepository.softDelete(id);

    return {
      message: TicketMessages.TICKET_DELETED,
      data: {
        id: ticket.id,
        deletedAt: new Date(),
      },
    };
  }
  async close(id: number) {
    const userId = this.getUserId();

    const ticket = await this.ticketRepository.findOne({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundException(TicketMessages.TICKET_NOT_FOUND);
    }

    if (ticket.userId !== userId) {
      throw new ForbiddenException(TicketMessages.TICKET_CLOSE_FORBIDDEN);
    }

    if (ticket.status === TicketStatus.CLOSED) {
      throw new BadRequestException(TicketMessages.TICKET_ALREADY_CLOSED);
    }

    if (ticket.status === TicketStatus.RESOLVED) {
      throw new BadRequestException(TicketMessages.TICKET_ALREADY_RESOLVED);
    }

    ticket.status = TicketStatus.CLOSED;
    ticket.closedAt = new Date();

    const closedTicket = await this.ticketRepository.save(ticket);

    return {
      message: TicketMessages.TICKET_CLOSED,
      data: closedTicket,
    };
  }
  private getUserId(): number {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(TicketMessages.USER_NOT_AUTHENTICATED);
    }

    return userId;
  }
}
