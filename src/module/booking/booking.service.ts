import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Scope,
  UnauthorizedException,
  Inject,
  Logger,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DataSource, In, Repository } from 'typeorm';
import type { Request } from 'express';
import { randomBytes } from 'crypto';
import { Booking } from './entities/booking.entity.js';
import { BookingPassenger } from './entities/booking.passenger.entity.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { FlightFare } from '../flight-fare/entities/flight-fare.entity.js';
import { Passenger } from '../passenger/entities/passenger.entity.js';
import { BookingStatus } from './enums/booking-status.enum.js';
import { FlightStatus } from '../flight/enums/flight-status.enum.js';
import {
  BookingListQueryDto,
  CreateBookingDto,
  MyBookingsQueryDto,
} from './dto/booking.dto.js';
import { BookingMessages } from '../../common/enums/message.enum.js';
import { NotificationType } from '../notification/enums/notification-type.enum.js';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationStatus } from '../notification/enums/notification-status.enum.js';
import { Notification } from '../notification/entities/notification.entity.js';

@Injectable({ scope: Scope.REQUEST })
export class BookingService {
  private readonly logger = new Logger(BookingService.name);
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async create(dto: CreateBookingDto) {
    const requestUser = (
      this.request as Request & {
        user?: { id?: number; sub?: number };
      }
    ).user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(BookingMessages.UNAUTHORIZED);
    }

    if (!Number.isInteger(dto.flightId) || dto.flightId <= 0) {
      throw new BadRequestException(BookingMessages.INVALID_FLIGHT_ID);
    }

    if (!Number.isInteger(dto.flightFareId) || dto.flightFareId <= 0) {
      throw new BadRequestException(BookingMessages.INVALID_FLIGHT_FARE_ID);
    }

    if (
      !Array.isArray(dto.passengerIds) ||
      dto.passengerIds.length === 0 ||
      dto.passengerIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      new Set(dto.passengerIds).size !== dto.passengerIds.length
    ) {
      throw new BadRequestException(BookingMessages.INVALID_PASSENGER_IDS);
    }

    const result = await this.dataSource.transaction(async (manager) => {
      const bookingRepository = manager.getRepository(Booking);
      const bookingPassengerRepository =
        manager.getRepository(BookingPassenger);

      const flightRepository = manager.getRepository(Flight);
      const flightFareRepository = manager.getRepository(FlightFare);
      const passengerRepository = manager.getRepository(Passenger);

      const now = new Date();

      // 1. Find and lock flight
      const flight = await flightRepository
        .createQueryBuilder('flight')
        .leftJoinAndSelect('flight.aircraft', 'aircraft')
        .where('flight.id = :flightId', {
          flightId: dto.flightId,
        })
        .setLock('pessimistic_write', undefined, ['flight'])
        .getOne();

      if (!flight || !flight.isActive) {
        throw new NotFoundException(BookingMessages.FLIGHT_NOT_FOUND);
      }

      // 2. Validate flight status
      if (flight.status !== FlightStatus.SCHEDULED) {
        throw new ConflictException(BookingMessages.FLIGHT_NOT_AVAILABLE);
      }

      if (
        !flight.departureAt ||
        new Date(flight.departureAt).getTime() <= now.getTime()
      ) {
        throw new ConflictException(BookingMessages.FLIGHT_ALREADY_DEPARTED);
      }

      // 3. Validate aircraft capacity
      const capacity = flight.aircraft?.capacity;

      if (
        capacity === null ||
        capacity === undefined ||
        !Number.isInteger(Number(capacity)) ||
        Number(capacity) <= 0
      ) {
        throw new BadRequestException(
          BookingMessages.FLIGHT_CAPACITY_NOT_DEFINED,
        );
      }

      // 4. Validate flight fare
      const fare = await flightFareRepository.findOne({
        where: {
          id: dto.flightFareId,
          flightId: dto.flightId,
          isActive: true,
        },
      });

      if (!fare) {
        throw new NotFoundException(BookingMessages.FLIGHT_FARE_NOT_FOUND);
      }

      const farePrice = Number(fare.price);

      if (!Number.isFinite(farePrice) || farePrice <= 0) {
        throw new BadRequestException(
          BookingMessages.INVALID_FLIGHT_FARE_PRICE,
        );
      }

      // 5. Find passengers belonging to current user
      const passengers = await passengerRepository.find({
        where: {
          id: In(dto.passengerIds),
          userId,
        },
      });

      if (passengers.length !== dto.passengerIds.length) {
        throw new NotFoundException(BookingMessages.PASSENGERS_NOT_FOUND);
      }

      // 6. Count occupied seats
      const bookedSeats = await bookingPassengerRepository
        .createQueryBuilder('bookingPassenger')
        .innerJoin('bookingPassenger.booking', 'booking')
        .where('booking.flightId = :flightId', {
          flightId: dto.flightId,
        })
        .andWhere(
          `(
          booking.status = :confirmed
          OR (
            booking.status = :pending
            AND booking.expiresAt > :now
          )
        )`,
          {
            confirmed: BookingStatus.CONFIRMED,
            pending: BookingStatus.PENDING,
            now,
          },
        )
        .getCount();

      if (bookedSeats + passengers.length > Number(capacity)) {
        throw new ConflictException(BookingMessages.FLIGHT_CAPACITY_EXCEEDED);
      }

      // 7. Calculate total price
      const totalPrice = farePrice * passengers.length;

      if (!Number.isFinite(totalPrice)) {
        throw new BadRequestException(
          BookingMessages.INVALID_FLIGHT_FARE_PRICE,
        );
      }

      // 8. Generate booking code
      const bookingCode =
        `SKY${Date.now().toString(36).toUpperCase()}` +
        randomBytes(3).toString('hex').toUpperCase();

      // 9. Set booking expiration (15 minutes)
      const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);

      // 10. Create booking
      const booking = bookingRepository.create({
        bookingCode,
        userId,
        flightId: dto.flightId,
        flightFareId: fare.id,
        status: BookingStatus.PENDING,
        totalPrice: totalPrice.toFixed(2),
        currency: fare.currency,
        expiresAt,
        confirmedAt: null,
        cancelledAt: null,
      });

      const savedBooking = await bookingRepository.save(booking);

      // 11. Create booking passengers (snapshot)
      const bookingPassengers = passengers.map((passenger) =>
        bookingPassengerRepository.create({
          bookingId: savedBooking.id,
          passengerId: passenger.id,
          firstName: passenger.firstName,
          lastName: passenger.lastName,
          birthDate:
            passenger.birthDate instanceof Date
              ? passenger.birthDate.toISOString().split('T')[0]
              : passenger.birthDate,
          gender: passenger.gender,
          nationalCode: passenger.nationalCode,
          passportNumber: passenger.passportNumber,
          nationality: passenger.nationality,
        }),
      );

      await bookingPassengerRepository.save(bookingPassengers);

      // 12. Return booking result
      return {
        message: BookingMessages.BOOKING_CREATED,
        data: {
          id: savedBooking.id,
          bookingCode: savedBooking.bookingCode,
          userId: savedBooking.userId,
          flightId: savedBooking.flightId,
          flightFareId: savedBooking.flightFareId,
          status: savedBooking.status,
          totalPrice: savedBooking.totalPrice,
          currency: savedBooking.currency,
          passengerCount: passengers.length,
          expiresAt: savedBooking.expiresAt,
        },
      };
    });

    // 13. Create notification after successful transaction
    // 13. Create notification after successful booking
    try {
      const notification = this.notificationRepository.create({
        user: { id: userId },
        title: 'رزرو موفق',
        message:
          'رزرو شما با موفقیت ثبت شد. لطفاً تا ۱۵ دقیقه آینده پرداخت خود را انجام دهید.',
        type: NotificationType.BOOKING,
        status: NotificationStatus.UNREAD,
        referenceType: 'booking',
        referenceId: String(result.data.id),
        metadata: {
          bookingCode: result.data.bookingCode,
          totalPrice: result.data.totalPrice,
          currency: result.data.currency,
          passengerCount: result.data.passengerCount,
        },
        readAt: null,
      });

      await this.notificationRepository.save(notification);
    } catch (error) {
      this.logger.error(
        `Failed to create notification for booking ${result.data.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return result;
  }
  async findMyBookings(query: MyBookingsQueryDto) {
    const requestUser = (
      this.request as Request & {
        user?: { id?: number; sub?: number };
      }
    ).user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(BookingMessages.UNAUTHORIZED);
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.dataSource
      .getRepository(Booking)
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .where('booking.userId = :userId', { userId })
      .orderBy('booking.id', 'DESC')
      .skip(skip)
      .take(limit);

    if (query.status) {
      queryBuilder.andWhere('booking.status = :status', {
        status: query.status,
      });
    }

    const [bookings, total] = await queryBuilder.getManyAndCount();

    return {
      message: 'لیست رزروهای شما با موفقیت دریافت شد.',
      data: bookings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findOne(id: number) {
    const requestUser = (
      this.request as Request & {
        user?: { id?: number; sub?: number };
      }
    ).user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(BookingMessages.UNAUTHORIZED);
    }

    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('شناسه رزرو نامعتبر است.');
    }

    const bookingRepository = this.dataSource.getRepository(Booking);
    const bookingPassengerRepository =
      this.dataSource.getRepository(BookingPassenger);

    const booking = await bookingRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .where('booking.id = :id', { id })
      .andWhere('booking.userId = :userId', { userId })
      .getOne();

    if (!booking) {
      throw new NotFoundException(BookingMessages.BOOKING_NOT_FOUND);
    }

    const passengers = await bookingPassengerRepository.find({
      where: { bookingId: booking.id },
      order: { id: 'ASC' },
    });

    const fare = booking.flightFareId
      ? await this.dataSource.getRepository(FlightFare).findOne({
          where: { id: booking.flightFareId },
        })
      : null;

    return {
      message: BookingMessages.BOOKING_DETAILS_RETRIEVED,
      data: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        status: booking.status,
        totalPrice: booking.totalPrice,
        currency: booking.currency,
        expiresAt: booking.expiresAt,
        confirmedAt: booking.confirmedAt,
        cancelledAt: booking.cancelledAt,

        flight: booking.flight,

        flightFare: fare
          ? {
              id: fare.id,
              fareName: fare.fareName,
              fareClass: fare.fareClass,
              price: fare.price,
              currency: fare.currency,
              baggageAllowanceKg: fare.baggageAllowanceKg,
              cabinBaggageAllowanceKg: fare.cabinBaggageAllowanceKg,
              isRefundable: fare.isRefundable,
              refundPolicy: fare.refundPolicy,
              isChangeable: fare.isChangeable,
              changePolicy: fare.changePolicy,
            }
          : null,

        passengers: passengers.map((passenger) => ({
          id: passenger.id,
          passengerId: passenger.passengerId,
          firstName: passenger.firstName,
          lastName: passenger.lastName,
          birthDate: passenger.birthDate,
          gender: passenger.gender,
          nationalCode: passenger.nationalCode,
          passportNumber: passenger.passportNumber,
          nationality: passenger.nationality,
        })),
      },
    };
  }
  async findAll(query: BookingListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.dataSource
      .getRepository(Booking)
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.flight', 'flight')
      .orderBy('booking.id', 'DESC')
      .skip(skip)
      .take(limit);

    if (query.status) {
      queryBuilder.andWhere('booking.status = :status', {
        status: query.status,
      });
    }

    if (query.userId) {
      queryBuilder.andWhere('booking.userId = :userId', {
        userId: query.userId,
      });
    }

    if (query.flightId) {
      queryBuilder.andWhere('booking.flightId = :flightId', {
        flightId: query.flightId,
      });
    }

    if (query.bookingCode) {
      queryBuilder.andWhere('booking.bookingCode ILIKE :bookingCode', {
        bookingCode: `%${query.bookingCode.trim()}%`,
      });
    }

    const [bookings, total] = await queryBuilder.getManyAndCount();

    return {
      message: BookingMessages.BOOKINGS_RETRIEVED,
      data: bookings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async cancel(id: number) {
    const requestUser = (
      this.request as Request & {
        user?: { id?: number; sub?: number };
      }
    ).user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(BookingMessages.UNAUTHORIZED);
    }

    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(BookingMessages.INVALID_BOOKING_ID);
    }

    return this.dataSource.transaction(async (manager) => {
      const bookingRepository = manager.getRepository(Booking);

      const booking = await bookingRepository
        .createQueryBuilder('booking')
        .where('booking.id = :id', { id })
        .andWhere('booking.userId = :userId', { userId })
        .setLock('pessimistic_write')
        .getOne();

      if (!booking) {
        throw new NotFoundException(BookingMessages.BOOKING_NOT_FOUND);
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new ConflictException(BookingMessages.BOOKING_ALREADY_CANCELLED);
      }

      if (booking.status !== BookingStatus.PENDING) {
        throw new ConflictException(BookingMessages.BOOKING_NOT_PENDING);
      }

      if (booking.expiresAt.getTime() <= Date.now()) {
        throw new ConflictException(BookingMessages.BOOKING_EXPIRED);
      }

      booking.status = BookingStatus.CANCELLED;
      booking.cancelledAt = new Date();

      await bookingRepository.save(booking);

      return {
        message: BookingMessages.BOOKING_CANCELLED,
        data: {
          id: booking.id,
          bookingCode: booking.bookingCode,
          status: booking.status,
          cancelledAt: booking.cancelledAt,
        },
      };
    });
  }
}
