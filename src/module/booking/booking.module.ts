import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';

import { Booking } from './entities/booking.entity.js';
import { BookingPassenger } from './entities/booking.passenger.entity.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { Passenger } from '../passenger/entities/passenger.entity.js';

import { Notification } from '../notification/entities/notification.entity.js';

import { BookingController } from './booking.controller.js';
import { BookingService } from './booking.service.js';

import { UserModule } from '../user/user.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Booking,
      BookingPassenger,
      Flight,
      Passenger,
      Notification,
    ]),
    UserModule,
  ],
  controllers: [BookingController],
  providers: [BookingService, JwtService],
  exports: [BookingService],
})
export class BookingModule {}