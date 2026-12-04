import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FlightFare } from './entities/flight-fare.entity.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { FlightFareService } from './flight-fare.service.js';
import { FlightFareController } from './flight-fare.controller.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([FlightFare, Flight]),
    UserModule
  ],
  controllers: [FlightFareController],
  providers: [FlightFareService, JwtService],
  exports: [FlightFareService],
})
export class FlightFareModule {}