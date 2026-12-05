import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entites/payment.entity.js';
import { PaymentAttempt } from './entites/payment-attempt.entity.js';
import { PaymentRefund } from './entites/payment-refund.entity.js';
import { PaymentController } from './payment.controller.js';
import { PaymentService } from './payment.service.js';
import { Booking } from '../booking/entities/booking.entity.js';
import { ZarinpalService } from '../http/zarinpal.service.js';
import { HttpModule, HttpService } from '@nestjs/axios';
import { UserModule } from '../user/user.module.js';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Payment,
      PaymentAttempt,
      PaymentRefund,
      Booking
    ]),
    HttpModule,
    UserModule
  ],
  controllers: [PaymentController],
  providers: [PaymentService, ZarinpalService, JwtService],
  exports: [TypeOrmModule],
})
export class PaymentModule {}