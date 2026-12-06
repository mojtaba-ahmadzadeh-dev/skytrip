import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FlightTicket } from './entities/flight-ticket.entity.js';
import { FlightTicketController } from './flight-ticket.controller.js';
import { FlightTicketService } from './flight-ticket.service.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([FlightTicket]), UserModule],
  controllers: [FlightTicketController],
  providers: [FlightTicketService, JwtService],
  exports: [FlightTicketService],
})
export class FlightTicketModule {}