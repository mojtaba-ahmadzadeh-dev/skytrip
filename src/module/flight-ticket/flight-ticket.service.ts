import {
  Injectable,
  Scope,
  UnauthorizedException,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { FlightTicket } from './entities/flight-ticket.entity.js';
import { FlightTicketQueryDto } from './dto/flight-ticket.dto.js';
import { FlightTicketMessages } from '../../common/enums/message.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class FlightTicketService {
  constructor(
    @InjectRepository(FlightTicket)
    private readonly flightTicketRepository: Repository<FlightTicket>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async findMyTickets(query: FlightTicketQueryDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        FlightTicketMessages.USER_NOT_AUTHENTICATED,
      );
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const [tickets, total] = await this.flightTicketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.booking', 'booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .leftJoinAndSelect('ticket.bookingPassenger', 'bookingPassenger')
      .where('booking.userId = :userId', { userId })
      .orderBy('ticket.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: tickets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findMyTicketById(id: number) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        FlightTicketMessages.INVALID_FLIGHT_TICKET_ID,
      );
    }

    const ticket = await this.flightTicketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.booking', 'booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport')
      .leftJoinAndSelect('ticket.bookingPassenger', 'bookingPassenger')
      .where('ticket.id = :id', { id })
      .andWhere('booking.userId = :userId', { userId })
      .getOne();

    if (!ticket) {
      throw new NotFoundException(FlightTicketMessages.FLIGHT_TICKET_NOT_FOUND);
    }

    return {
      data: ticket,
    };
  }
  async findAll(query: FlightTicketQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.flightTicketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.booking', 'booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .leftJoinAndSelect('ticket.bookingPassenger', 'bookingPassenger')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport');

    if (query.status) {
      queryBuilder.andWhere('ticket.status = :status', {
        status: query.status,
      });
    }

    const [tickets, total] = await queryBuilder
      .orderBy('ticket.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: tickets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findOne(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        FlightTicketMessages.INVALID_FLIGHT_TICKET_ID,
      );
    }
    const ticket = await this.flightTicketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.booking', 'booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport')
      .leftJoinAndSelect('ticket.bookingPassenger', 'bookingPassenger')
      .where('ticket.id = :id', { id })
      .getOne();

    if (!ticket) {
      throw new NotFoundException(FlightTicketMessages.FLIGHT_TICKET_NOT_FOUND);
    }

    return {
      data: ticket,
    };
  }
}
