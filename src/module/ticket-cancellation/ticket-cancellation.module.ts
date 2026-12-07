import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TicketCancellation } from './entities/ticket-cancellation.entity.js';
import { FlightTicket } from '../flight-ticket/entities/flight-ticket.entity.js';
import { Booking } from '../booking/entities/booking.entity.js';
import { TicketCancellationController } from './ticket-cancellation.controller.js';
import { TicketCancellationService } from './ticket-cancellation.service.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TicketCancellation,
      FlightTicket,
      Booking,
    ]),
    UserModule
  ],
  controllers: [TicketCancellationController],
  providers: [TicketCancellationService, JwtService],
  exports: [TicketCancellationService],
})
export class TicketCancellationModule {}
