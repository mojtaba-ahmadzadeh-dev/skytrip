import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from './entities/ticket.entity.js';
import { User } from '../user/entities/user.entity.js';
import { TicketsService } from './tickets.service.js';
import { TicketsController } from './ticket.controller.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Ticket, User]), UserModule],
  controllers: [TicketsController],
  providers: [TicketsService, JwtService],
  exports: [TicketsService],
})
export class TicketsModule {}
