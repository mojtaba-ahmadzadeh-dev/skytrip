import {
  Injectable,
  Scope,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  Inject,
  ConflictException,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DataSource, In } from 'typeorm';
import type { Request } from 'express';
import { randomBytes } from 'node:crypto';
import { FlightTicket } from '../flight-ticket/entities/flight-ticket.entity.js';
import { Booking } from '../booking/entities/booking.entity.js';
import { TicketCancellation } from './entities/ticket-cancellation.entity.js';
import { TicketCancellationStatus } from './enums/ticket-cancellation-status.enum.js';
import {
  CreateTicketCancellationDto,
  RejectTicketCancellationDto,
  TicketCancellationQueryDto,
} from './dto/ticket-cancellation.dto.js';
import { TicketCancellationMessages } from '../../common/enums/message.enum.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { FlightFare } from '../flight-fare/entities/flight-fare.entity.js';

function toMinorUnits(value: string | number): bigint {
  const [integerPart, decimalPart = ''] = String(value).split('.');
  const normalizedDecimal = decimalPart.padEnd(2, '0').slice(0, 2);

  return BigInt(integerPart) * 100n + BigInt(normalizedDecimal || '0');
}

function formatMinorUnits(value: bigint): string {
  const integerPart = value / 100n;
  const decimalPart = String(value % 100n).padStart(2, '0');

  return `${integerPart}.${decimalPart}`;
}

@Injectable({ scope: Scope.REQUEST })
export class TicketCancellationService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async create(dto: CreateTicketCancellationDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const flightTicketRepository = manager.getRepository(FlightTicket);
      const bookingRepository = manager.getRepository(Booking);
      const cancellationRepository = manager.getRepository(TicketCancellation);

      // Lock flight ticket to prevent concurrent cancellation requests.
      const flightTicket = await flightTicketRepository.findOne({
        where: {
          id: dto.flightTicketId,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!flightTicket) {
        throw new NotFoundException(
          TicketCancellationMessages.TICKET_NOT_FOUND,
        );
      }

      // Check ticket ownership through its booking.
      const booking = await bookingRepository.findOne({
        where: {
          id: flightTicket.bookingId,
        },
      });

      if (!booking) {
        throw new NotFoundException(
          TicketCancellationMessages.BOOKING_NOT_FOUND,
        );
      }

      if (booking.userId !== userId) {
        throw new BadRequestException(
          TicketCancellationMessages.TICKET_NOT_OWNED,
        );
      }

      // Only issued tickets can be cancelled.
      if (String(flightTicket.status) !== 'issued') {
        throw new BadRequestException(
          TicketCancellationMessages.TICKET_NOT_ISSUED,
        );
      }

      // Check existing active cancellation requests.
      const activeRequest = await cancellationRepository.findOne({
        where: {
          flightTicketId: flightTicket.id,
          status: In([
            TicketCancellationStatus.PENDING,
            TicketCancellationStatus.APPROVED,
            TicketCancellationStatus.PROCESSING,
          ]),
        },
      });

      if (activeRequest) {
        throw new BadRequestException(
          TicketCancellationMessages.ACTIVE_REQUEST_EXISTS,
        );
      }

      // Generate unique cancellation code.
      const cancellationCode = `SKYCAN-${Date.now()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const cancellation = cancellationRepository.create({
        cancellationCode,
        flightTicketId: flightTicket.id,
        userId,
        reason: dto.reason,
        status: TicketCancellationStatus.PENDING,
      });

      const savedCancellation = await cancellationRepository.save(cancellation);

      return {
        message: TicketCancellationMessages.REQUEST_CREATED,
        data: {
          id: savedCancellation.id,
          cancellationCode: savedCancellation.cancellationCode,
          flightTicketId: savedCancellation.flightTicketId,
          status: savedCancellation.status,
          reason: savedCancellation.reason,
          createdAt: savedCancellation.createdAt,
        },
      };
    });
  }
  async approve(id: number) {
    const reviewerId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(reviewerId) || reviewerId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const cancellationRepository = manager.getRepository(TicketCancellation);

      // Find cancellation request with pessimistic lock.
      const cancellation = await cancellationRepository.findOne({
        where: { id },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!cancellation) {
        throw new NotFoundException(
          TicketCancellationMessages.REQUEST_NOT_FOUND,
        );
      }

      // Only pending requests can be approved.
      if (cancellation.status !== TicketCancellationStatus.PENDING) {
        throw new ConflictException(
          TicketCancellationMessages.REQUEST_CANNOT_BE_APPROVED,
        );
      }

      cancellation.status = TicketCancellationStatus.APPROVED;
      cancellation.reviewedBy = reviewerId;
      cancellation.reviewedAt = new Date();

      const savedCancellation = await cancellationRepository.save(cancellation);

      return {
        message: TicketCancellationMessages.REQUEST_APPROVED,
        data: {
          id: savedCancellation.id,
          cancellationCode: savedCancellation.cancellationCode,
          flightTicketId: savedCancellation.flightTicketId,
          status: savedCancellation.status,
          reviewedBy: savedCancellation.reviewedBy,
          reviewedAt: savedCancellation.reviewedAt,
        },
      };
    });
  }
  async reject(id: number, dto: RejectTicketCancellationDto) {
    const reviewerId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(reviewerId) || reviewerId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const cancellationRepository = manager.getRepository(TicketCancellation);

      // Find cancellation request with pessimistic lock.
      const cancellation = await cancellationRepository.findOne({
        where: { id },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!cancellation) {
        throw new NotFoundException(
          TicketCancellationMessages.REQUEST_NOT_FOUND,
        );
      }

      // Only pending requests can be rejected.
      if (cancellation.status !== TicketCancellationStatus.PENDING) {
        throw new ConflictException(
          TicketCancellationMessages.REQUEST_CANNOT_BE_REJECTED,
        );
      }

      cancellation.status = TicketCancellationStatus.REJECTED;
      cancellation.reviewedBy = reviewerId;
      cancellation.reviewedAt = new Date();
      cancellation.rejectionReason = dto.rejectionReason.trim();

      const savedCancellation = await cancellationRepository.save(cancellation);

      return {
        message: TicketCancellationMessages.REQUEST_REJECTED,
        data: {
          id: savedCancellation.id,
          cancellationCode: savedCancellation.cancellationCode,
          flightTicketId: savedCancellation.flightTicketId,
          status: savedCancellation.status,
          reviewedBy: savedCancellation.reviewedBy,
          reviewedAt: savedCancellation.reviewedAt,
          rejectionReason: savedCancellation.rejectionReason,
        },
      };
    });
  }
  async findAll(query: TicketCancellationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .orderBy('cancellation.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      queryBuilder.andWhere('cancellation.status = :status', {
        status: query.status,
      });
    }

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      message: TicketCancellationMessages.REQUEST_LIST_RETRIEVED,
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findOne(id: number) {
    const cancellation = await this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .where('cancellation.id = :id', { id })
      .getOne();

    if (!cancellation) {
      throw new NotFoundException(TicketCancellationMessages.REQUEST_NOT_FOUND);
    }

    return {
      message: TicketCancellationMessages.REQUEST_RETRIEVED,
      data: cancellation,
    };
  }
  async findMyRequests(query: TicketCancellationQueryDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .where('cancellation.userId = :userId', { userId })
      .orderBy('cancellation.createdAt', 'DESC')
      .addOrderBy('cancellation.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      queryBuilder.andWhere('cancellation.status = :status', {
        status: query.status,
      });
    }

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      message: TicketCancellationMessages.MY_REQUEST_LIST_RETRIEVED,
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findMyRequest(id: number) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const cancellation = await this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .where('cancellation.id = :id', { id })
      .andWhere('cancellation.userId = :userId', { userId })
      .getOne();

    if (!cancellation) {
      throw new NotFoundException(
        TicketCancellationMessages.MY_REQUEST_NOT_FOUND,
      );
    }

    return {
      message: TicketCancellationMessages.MY_REQUEST_RETRIEVED,
      data: cancellation,
    };
  }
  async quote(ticketId: number) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const flightTicketRepository = this.dataSource.getRepository(FlightTicket);
    const bookingRepository = this.dataSource.getRepository(Booking);
    const flightRepository = this.dataSource.getRepository(Flight);
    const flightFareRepository = this.dataSource.getRepository(FlightFare);
    const cancellationRepository =
      this.dataSource.getRepository(TicketCancellation);

    // Find flight ticket.
    const flightTicket = await flightTicketRepository.findOne({
      where: { id: ticketId },
    });

    if (!flightTicket) {
      throw new NotFoundException(TicketCancellationMessages.TICKET_NOT_FOUND);
    }

    // Find related booking.
    const booking = await bookingRepository.findOne({
      where: { id: flightTicket.bookingId },
    });

    if (!booking) {
      throw new NotFoundException(TicketCancellationMessages.BOOKING_NOT_FOUND);
    }

    // Check ticket ownership.
    if (booking.userId !== userId) {
      throw new BadRequestException(
        TicketCancellationMessages.TICKET_NOT_OWNED,
      );
    }

    // Only issued tickets can be cancelled.
    if (String(flightTicket.status) !== 'issued') {
      throw new BadRequestException(
        TicketCancellationMessages.TICKET_NOT_ISSUED,
      );
    }

    // Check existing active cancellation requests.
    const activeRequest = await cancellationRepository.findOne({
      where: {
        flightTicketId: flightTicket.id,
        status: In([
          TicketCancellationStatus.PENDING,
          TicketCancellationStatus.APPROVED,
          TicketCancellationStatus.PROCESSING,
        ]),
      },
    });

    if (activeRequest) {
      throw new ConflictException(
        TicketCancellationMessages.ACTIVE_REQUEST_EXISTS,
      );
    }

    // Find flight.
    const flight = await flightRepository.findOne({
      where: { id: booking.flightId },
    });

    if (!flight) {
      throw new NotFoundException(TicketCancellationMessages.FLIGHT_NOT_FOUND);
    }

    const now = new Date();
    const departureAt = new Date(flight.departureAt);

    const remainingMilliseconds = departureAt.getTime() - now.getTime();

    if (remainingMilliseconds <= 0) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_NOT_ALLOWED_AFTER_DEPARTURE,
      );
    }

    const hoursBeforeDeparture = remainingMilliseconds / (1000 * 60 * 60);

    // Find flight fare.
    if (!booking.flightFareId) {
      throw new NotFoundException(
        TicketCancellationMessages.FLIGHT_FARE_NOT_FOUND,
      );
    }

    const flightFare = await flightFareRepository.findOne({
      where: {
        id: booking.flightFareId,
        flightId: booking.flightId,
      },
    });

    if (!flightFare) {
      throw new NotFoundException(
        TicketCancellationMessages.FLIGHT_FARE_NOT_FOUND,
      );
    }

    const rules = flightFare.cancellationRules;

    if (!rules || rules.length === 0) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    // Validate cancellation rules.
    const validRules = rules.every(
      (rule) =>
        Number.isFinite(rule.hoursBeforeDeparture) &&
        rule.hoursBeforeDeparture >= 0 &&
        Number.isFinite(rule.feePercentage) &&
        rule.feePercentage >= 0 &&
        rule.feePercentage <= 100,
    );

    if (!validRules) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    const uniqueThresholds = new Set(
      rules.map((rule) => rule.hoursBeforeDeparture),
    );

    if (uniqueThresholds.size !== rules.length) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    // Select the applicable cancellation rule.
    const selectedRule = [...rules]
      .sort((a, b) => b.hoursBeforeDeparture - a.hoursBeforeDeparture)
      .find((rule) => hoursBeforeDeparture >= rule.hoursBeforeDeparture);

    if (!selectedRule) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    // Calculate cancellation fee and refund amount.
    const ticketPrice = toMinorUnits(flightFare.price);

    const feeBasisPoints = BigInt(Math.round(selectedRule.feePercentage * 100));

    const cancellationFee = (ticketPrice * feeBasisPoints + 5000n) / 10000n;

    const refundAmount = ticketPrice - cancellationFee;

    return {
      message: TicketCancellationMessages.QUOTE_RETRIEVED,
      data: {
        ticketId: flightTicket.id,
        ticketNumber: flightTicket.ticketNumber,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,

        flight: {
          flightId: flight.id,
          flightNumber: flight.flightNumber,
          departureAt: flight.departureAt,
        },

        fare: {
          fareId: flightFare.id,
          fareName: flightFare.fareName,
          fareClass: flightFare.fareClass,
        },

        cancellation: {
          hoursBeforeDeparture: Number(hoursBeforeDeparture.toFixed(2)),
          feePercentage: selectedRule.feePercentage,
          ticketPrice: formatMinorUnits(ticketPrice),
          cancellationFee: formatMinorUnits(cancellationFee),
          refundAmount: formatMinorUnits(refundAmount),
          currency: flightFare.currency,
        },

        appliedRule: selectedRule,
      },
    };
  }
}
