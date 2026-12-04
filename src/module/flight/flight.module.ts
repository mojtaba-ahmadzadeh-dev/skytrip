
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Flight } from './entities/flight.entity.js';
import { Airline } from '../airline/entities/airline.entity.js';
import { Aircraft } from '../aircraft/entities/aircraft.entity.js';
import { Airport } from '../airport/entities/airport.entity.js';
import { FlightController } from './flight.controller.js';
import { FlightService } from './flight.service.js';
import { UserModule } from '../user/user.module.js';
import { JwtService } from '@nestjs/jwt';
import { Booking } from '../booking/entities/booking.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Flight,
      Airline,
      Aircraft,
      Airport,
      Booking
    ]),
    UserModule
  ],
  controllers: [FlightController],
  providers: [FlightService, JwtService],
  exports: [FlightService],
})
export class FlightModule {}
