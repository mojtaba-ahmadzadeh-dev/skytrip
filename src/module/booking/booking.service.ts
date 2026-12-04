import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Scope,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';
import { Inject } from '@nestjs/common';
import { DataSource, In, Repository } from 'typeorm';
import { Booking } from './entities/booking.entity.js';
import { BookingPassenger } from './entities/booking.passenger.entity.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { Passenger } from '../passenger/entities/passenger.entity.js';
import { BookingStatus } from './enums/booking-status.enum.js';
import { FlightStatus } from '../flight/enums/flight-status.enum.js';
import { CreateBookingDto } from './dto/booking.dto.js';
import type { Request } from 'express';
import { randomBytes } from 'crypto';
import { UserMessages } from '../../common/enums/message.enum.js';
import { Aircraft } from '../aircraft/entities/aircraft.entity.js';

@Injectable({ scope: Scope.REQUEST })
export class BookingService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
    @InjectRepository(BookingPassenger)
    private readonly bookingPassengerRepository: Repository<BookingPassenger>,
    @InjectRepository(Flight)
    private readonly flightRepository: Repository<Flight>,
    @InjectRepository(Passenger)
    private readonly passengerRepository: Repository<Passenger>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}


// async create(dto: CreateBookingDto) {
//   const userId = this.request.user?.id;

//   if (!userId) {
//     throw new UnauthorizedException(
//       UserMessages.USER_UNAUTHORIZED,
//     );
//   }

//   if (!Number.isInteger(userId) || userId <= 0) {
//     throw new BadRequestException(
//       'Invalid authenticated user',
//     );
//   }

//   const { flightId, passengerIds } = dto;

//   // Validate passenger IDs
//   if (
//     !passengerIds?.length ||
//     new Set(passengerIds).size !== passengerIds.length
//   ) {
//     throw new BadRequestException(
//       'Passenger IDs must contain at least one unique passenger ID',
//     );
//   }

//   const queryRunner = this.dataSource.createQueryRunner();

//   await queryRunner.connect();
//   await queryRunner.startTransaction();

//   try {
//     // 1. Find flight with pessimistic lock
//     const flight = await queryRunner.manager
//       .getRepository(Flight)
//       .createQueryBuilder('flight')
//       .setLock('pessimistic_write')
//       .where('flight.id = :flightId', { flightId })
//       .getOne();

//     if (!flight) {
//       throw new NotFoundException(
//         `Flight with ID ${flightId} not found`,
//       );
//     }

//     // 2. Check flight availability
//     if (!flight.isActive) {
//       throw new ConflictException(
//         'This flight is inactive and cannot be booked',
//       );
//     }

//     if (flight.status !== FlightStatus.SCHEDULED) {
//       throw new ConflictException(
//         `Flight cannot be booked because its status is ${flight.status}`,
//       );
//     }

//     const now = new Date();

//     if (new Date(flight.departureAt) <= now) {
//       throw new BadRequestException(
//         'Cannot book a flight whose departure time has passed',
//       );
//     }

//     // 3. Find aircraft
//     const aircraft = await queryRunner.manager
//       .getRepository(Aircraft)
//       .findOne({
//         where: {
//           id: flight.aircraftId,
//           isActive: true,
//         },
//       });

//     if (!aircraft) {
//       throw new NotFoundException(
//         'Aircraft not found or inactive',
//       );
//     }

//     // 4. Validate passengers ownership
//     const passengers = await queryRunner.manager
//       .getRepository(Passenger)
//       .find({
//         where: {
//           id: In(passengerIds),
//           userId,
//         },
//       });

//     const foundPassengerIds = new Set(
//       passengers.map((passenger) => passenger.id),
//     );

//     const invalidPassengerIds = passengerIds.filter(
//       (id) => !foundPassengerIds.has(id),
//     );

//     if (invalidPassengerIds.length > 0) {
//       throw new BadRequestException({
//         message: 'Some passengers are unavailable for your account',
//         invalidPassengerIds,
//         details:
//           'Make sure all passengers exist, are active, and belong to your account.',
//       });
//     }

//     // 5. Validate aircraft capacity
//     const capacity = aircraft.capacity;

//     if (capacity === null || capacity <= 0) {
//       throw new BadRequestException(
//         'Aircraft capacity is invalid',
//       );
//     }

//     // 6. Check available seats
//     const bookedSeats = await queryRunner.manager
//       .getRepository(BookingPassenger)
//       .createQueryBuilder('bp')
//       .innerJoin('bp.booking', 'booking')
//       .where('booking.flightId = :flightId', { flightId })
//       .andWhere(
//         `(
//           booking.status = :confirmed
//           OR (
//             booking.status = :pending
//             AND booking.expiresAt > :now
//           )
//         )`,
//         {
//           confirmed: BookingStatus.CONFIRMED,
//           pending: BookingStatus.PENDING,
//           now,
//         },
//       )
//       .getCount();

//     const requestedSeats = passengerIds.length;
//     const availableSeats = capacity - bookedSeats;

//     if (requestedSeats > availableSeats) {
//       throw new ConflictException({
//         message: 'Not enough available seats',
//         capacity,
//         bookedSeats,
//         availableSeats,
//         requestedSeats,
//       });
//     }

//     // 7. Calculate booking price
//     // Assumption: flight.price is the price of one ticket
//     const ticketPrice = Number(flight.price);

//     if (
//       !Number.isFinite(ticketPrice) ||
//       ticketPrice <= 0
//     ) {
//       throw new BadRequestException(
//         'Flight ticket price is invalid',
//       );
//     }

//     const totalPrice = (
//       ticketPrice * requestedSeats
//     ).toFixed(2);

//     // 8. Generate unique booking code
//     const bookingCode = `SKY${randomBytes(7)
//       .toString('hex')
//       .toUpperCase()}`;

//     // 9. Set booking expiration (15 minutes)
//     const expiresAt = new Date(
//       now.getTime() + 15 * 60 * 1000,
//     );

//     // 10. Create booking
//     const booking = queryRunner.manager
//       .getRepository(Booking)
//       .create({
//         bookingCode,
//         userId,
//         flightId,
//         status: BookingStatus.PENDING,
//         totalPrice,
//         currency: 'IRR',
//         expiresAt,
//         confirmedAt: null,
//         cancelledAt: null,
//       });

//     const savedBooking = await queryRunner.manager
//       .getRepository(Booking)
//       .save(booking);

//     // 11. Create booking passengers
//     const bookingPassengers = passengers.map((passenger) =>
//       queryRunner.manager
//         .getRepository(BookingPassenger)
//         .create({
//           bookingId: savedBooking.id,
//           passengerId: passenger.id,
//           firstName: passenger.firstName,
//           lastName: passenger.lastName,
//           birthDate:
//             passenger.birthDate instanceof Date
//               ? passenger.birthDate.toISOString().slice(0, 10)
//               : passenger.birthDate,
//           gender: passenger.gender,
//           nationalCode: passenger.nationalCode,
//           passportNumber: passenger.passportNumber,
//           nationality: passenger.nationality,
//         }),
//     );

//     const savedPassengers = await queryRunner.manager
//       .getRepository(BookingPassenger)
//       .save(bookingPassengers);

//     // 12. Commit transaction
//     await queryRunner.commitTransaction();

//     // 13. Return booking
//     return {
//       message: 'Booking created successfully',
//       data: {
//         id: savedBooking.id,
//         bookingCode: savedBooking.bookingCode,
//         flightId: savedBooking.flightId,
//         status: savedBooking.status,
//         ticketPrice: ticketPrice.toFixed(2),
//         passengerCount: requestedSeats,
//         totalPrice: savedBooking.totalPrice,
//         currency: savedBooking.currency,
//         expiresAt: savedBooking.expiresAt,
//         passengers: savedPassengers.map((passenger) => ({
//           id: passenger.id,
//           passengerId: passenger.passengerId,
//           firstName: passenger.firstName,
//           lastName: passenger.lastName,
//           birthDate: passenger.birthDate,
//           gender: passenger.gender,
//           nationalCode: passenger.nationalCode,
//           passportNumber: passenger.passportNumber,
//           nationality: passenger.nationality,
//         })),
//       },
//     };
//   } catch (error) {
//     await queryRunner.rollbackTransaction();
//     throw error;
//   } finally {
//     await queryRunner.release();
//   }
// }
}
