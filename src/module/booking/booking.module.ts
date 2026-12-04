import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from './entities/booking.entity.js';
import { BookingController } from './booking.controller.js';
import { BookingService } from './booking.service.js';
import { BookingPassenger } from './entities/booking.passenger.entity.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { Passenger } from '../passenger/entities/passenger.entity.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Booking,
      BookingPassenger,
      Flight,
      Passenger
    ]),
    UserModule
  ],
  controllers: [BookingController],
  providers: [BookingService, JwtService],
  exports: [BookingService],
})
export class BookingModule {}