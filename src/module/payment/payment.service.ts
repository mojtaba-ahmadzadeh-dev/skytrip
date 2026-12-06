import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import { Booking } from '../booking/entities/booking.entity.js';
import { BookingStatus } from '../booking/enums/booking-status.enum.js';
import { PaymentStatus } from './enums/payment-status.enum.js';
import {
  PaymentAttemptStatus,
  PaymentGateway,
} from './enums/payment-attempt-status.enum.js';
import { ZarinpalService } from '../http/zarinpal.service.js';
import { Payment } from './entites/payment.entity.js';
import { PaymentAttempt } from './entites/payment-attempt.entity.js';
import { BookingPassenger } from '../booking/entities/booking.passenger.entity.js';
import { FlightTicket } from '../flight-ticket/entities/flight-ticket.entity.js';
import { FlightTicketStatus } from '../flight-ticket/enums/flight-ticket-status.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @Inject(REQUEST)
    private readonly request: Request,
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(PaymentAttempt)
    private readonly paymentAttemptRepository: Repository<PaymentAttempt>,
    private readonly dataSource: DataSource,
    private readonly zarinpalService: ZarinpalService,
  ) {}

  //  Create payment and return Zarinpal gateway URL
  async getGatewayUrl(bookingId: number) {
    const userId = this.request.user?.id ?? this.request.user?.sub;

    if (!userId) {
      throw new BadRequestException('Authenticated user not found');
    }

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new BadRequestException('Invalid booking ID');
    }

    // Create or reuse Payment and create a new PaymentAttempt.
    const { payment, attempt, booking } = await this.dataSource.transaction(
      async (manager) => {
        const bookingRepository = manager.getRepository(Booking);
        const paymentRepository = manager.getRepository(Payment);
        const attemptRepository = manager.getRepository(PaymentAttempt);

        const booking = await bookingRepository.findOne({
          where: { id: bookingId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!booking) {
          throw new NotFoundException('Booking not found');
        }

        if (booking.userId !== userId) {
          throw new ConflictException(
            'You are not allowed to pay for this booking',
          );
        }

        if (booking.status !== BookingStatus.PENDING) {
          throw new ConflictException('Only pending bookings can be paid');
        }

        if (booking.expiresAt && booking.expiresAt.getTime() <= Date.now()) {
          throw new ConflictException('Booking has expired');
        }

        const amount = Number(booking.totalPrice);

        if (!Number.isSafeInteger(amount) || amount <= 0) {
          throw new BadRequestException('Invalid booking amount');
        }

        let payment = await paymentRepository.findOne({
          where: { bookingId: booking.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (payment?.status === PaymentStatus.SUCCESS) {
          throw new ConflictException('This booking has already been paid');
        }

        if (!payment) {
          payment = paymentRepository.create({
            paymentCode: `PAY-${randomUUID().replace(/-/g, '').slice(0, 24)}`,
            userId,
            bookingId: booking.id,
            amount: booking.totalPrice,
            currency: booking.currency,
            status: PaymentStatus.PENDING,
            expiresAt: booking.expiresAt,
            paidAt: null,
          });

          payment = await paymentRepository.save(payment);
        } else {
          payment.amount = booking.totalPrice;
          payment.currency = booking.currency;
          payment.status = PaymentStatus.PENDING;

          payment = await paymentRepository.save(payment);
        }

        const attempt = attemptRepository.create({
          paymentId: payment.id,
          gateway: PaymentGateway.ZARINPAL,
          amount: payment.amount,
          currency: payment.currency,
          status: PaymentAttemptStatus.PENDING,
          authority: null,
          gatewayTransactionId: null,
          trackingCode: null,
          responseCode: null,
          responseMessage: null,
          cardPan: null,
          completedAt: null,
        });

        const savedAttempt = await attemptRepository.save(attempt);

        return {
          payment,
          attempt: savedAttempt,
          booking,
        };
      },
    );

    // Send request to Zarinpal outside the database transaction.
    try {
      const gatewayResult = await this.zarinpalService.sendRequest({
        amount: attempt.amount,
        description: `Payment for flight booking ${booking.id}`,
        user: {
          email: this.request.user?.email,
        },
      });

      attempt.authority = gatewayResult.authority;
      attempt.status = PaymentAttemptStatus.REDIRECTED;

      await this.paymentAttemptRepository.save(attempt);

      return {
        paymentId: payment.id,
        paymentCode: payment.paymentCode,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        paymentUrl: gatewayResult.paymentUrl,
      };
    } catch (error) {
      attempt.status = PaymentAttemptStatus.FAILED;
      attempt.responseMessage = 'Failed to create Zarinpal payment request';
      attempt.completedAt = new Date();

      await this.paymentAttemptRepository.save(attempt);

      payment.status = PaymentStatus.FAILED;
      await this.paymentRepository.save(payment);

      throw error;
    }
  }
  //  Handle Zarinpal callback and verify payment

  async verify(authority: string, status: string) {
    if (!authority?.trim()) {
      throw new BadRequestException('Authority is required');
    }

    const attempt = await this.paymentAttemptRepository.findOne({
      where: { authority },
      relations: {
        payment: {
          booking: true,
        },
      },
    });

    if (!attempt) {
      throw new NotFoundException('Payment attempt not found');
    }

    const payment = attempt.payment;
    const booking = payment.booking;

    // Prevent duplicate callback processing.
    if (attempt.status === PaymentAttemptStatus.SUCCESS) {
      return {
        success: true,
        paymentId: payment.id,
        bookingId: booking.id,
        refId: attempt.trackingCode,
        bookingConfirmed: booking.status === BookingStatus.CONFIRMED,
        message: 'Payment has already been verified',
      };
    }

    if (attempt.status !== PaymentAttemptStatus.REDIRECTED) {
      throw new ConflictException('This payment attempt cannot be verified');
    }

    // Handle unsuccessful or cancelled payment.
    if (status !== 'OK') {
      await this.dataSource.transaction(async (manager) => {
        const attemptRepository = manager.getRepository(PaymentAttempt);
        const paymentRepository = manager.getRepository(Payment);

        const currentAttempt = await attemptRepository.findOne({
          where: { id: attempt.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!currentAttempt) {
          throw new NotFoundException('Payment attempt not found');
        }

        if (currentAttempt.status === PaymentAttemptStatus.SUCCESS) {
          return;
        }

        currentAttempt.status = PaymentAttemptStatus.CANCELLED;
        currentAttempt.responseMessage = 'Payment cancelled by user';
        currentAttempt.completedAt = new Date();

        await attemptRepository.save(currentAttempt);

        const successfulAttempt = await attemptRepository.findOne({
          where: {
            paymentId: payment.id,
            status: PaymentAttemptStatus.SUCCESS,
          },
        });

        if (!successfulAttempt) {
          const currentPayment = await paymentRepository.findOne({
            where: { id: payment.id },
            lock: { mode: 'pessimistic_write' },
          });

          if (currentPayment) {
            currentPayment.status = PaymentStatus.CANCELLED;
            await paymentRepository.save(currentPayment);
          }
        }
      });

      return {
        success: false,
        paymentId: payment.id,
        bookingId: booking.id,
        message: 'Payment was cancelled or unsuccessful',
      };
    }

    // Verify payment directly with Zarinpal.
    const verifyResult = await this.zarinpalService.verifyRequest({
      authority: attempt.authority!,
      amount: attempt.amount,
    });

    if (!verifyResult.isSuccessful) {
      await this.dataSource.transaction(async (manager) => {
        const attemptRepository = manager.getRepository(PaymentAttempt);
        const paymentRepository = manager.getRepository(Payment);

        const currentAttempt = await attemptRepository.findOne({
          where: { id: attempt.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!currentAttempt) {
          throw new NotFoundException('Payment attempt not found');
        }

        // Do not overwrite a successful attempt.
        if (currentAttempt.status === PaymentAttemptStatus.SUCCESS) {
          return;
        }

        currentAttempt.status = PaymentAttemptStatus.FAILED;
        currentAttempt.responseCode = String(verifyResult.code);
        currentAttempt.responseMessage =
          verifyResult.message || 'Payment verification failed';
        currentAttempt.completedAt = new Date();

        await attemptRepository.save(currentAttempt);

        const currentPayment = await paymentRepository.findOne({
          where: { id: payment.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (currentPayment) {
          currentPayment.status = PaymentStatus.FAILED;
          await paymentRepository.save(currentPayment);
        }
      });

      throw new BadRequestException(
        verifyResult.message || 'Payment verification failed',
      );
    }

    // Update payment, confirm booking and issue tickets atomically.
    const result = await this.dataSource.transaction(async (manager) => {
      const attemptRepository = manager.getRepository(PaymentAttempt);
      const paymentRepository = manager.getRepository(Payment);
      const bookingRepository = manager.getRepository(Booking);
      const bookingPassengerRepository =
        manager.getRepository(BookingPassenger);
      const ticketRepository = manager.getRepository(FlightTicket);

      // Lock payment attempt.
      const currentAttempt = await attemptRepository.findOne({
        where: { id: attempt.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!currentAttempt) {
        throw new NotFoundException('Payment attempt not found');
      }

      // Lock payment.
      const currentPayment = await paymentRepository.findOne({
        where: { id: payment.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!currentPayment) {
        throw new NotFoundException('Payment not found');
      }

      // Lock booking.
      const currentBooking = await bookingRepository.findOne({
        where: { id: booking.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!currentBooking) {
        throw new NotFoundException('Booking not found');
      }

      // Handle repeated or concurrent callbacks.
      if (currentAttempt.status === PaymentAttemptStatus.SUCCESS) {
        return {
          bookingConfirmed: currentBooking.status === BookingStatus.CONFIRMED,
          ticketsIssued: currentBooking.status === BookingStatus.CONFIRMED,
          alreadyVerified: true,
        };
      }

      // Mark payment attempt as successful.
      currentAttempt.status = PaymentAttemptStatus.SUCCESS;
      currentAttempt.trackingCode = String(verifyResult.refId ?? '');
      currentAttempt.gatewayTransactionId = String(verifyResult.refId ?? '');
      currentAttempt.responseCode = String(verifyResult.code);
      currentAttempt.responseMessage = verifyResult.message ?? null;
      currentAttempt.cardPan = verifyResult.cardPan ?? null;
      currentAttempt.completedAt = new Date();

      await attemptRepository.save(currentAttempt);

      // Mark payment as successful.
      currentPayment.status = PaymentStatus.SUCCESS;
      currentPayment.paidAt = new Date();

      await paymentRepository.save(currentPayment);

      // Do not revive an expired, cancelled or otherwise non-pending booking.
      if (
        currentBooking.status !== BookingStatus.PENDING ||
        (currentBooking.expiresAt &&
          currentBooking.expiresAt.getTime() <= Date.now())
      ) {
        return {
          bookingConfirmed: false,
          ticketsIssued: false,
          alreadyVerified: false,
        };
      }

      // Confirm booking.
      currentBooking.status = BookingStatus.CONFIRMED;
      currentBooking.confirmedAt = new Date();

      await bookingRepository.save(currentBooking);

      // Get all passengers belonging to this booking.
      const bookingPassengers = await bookingPassengerRepository.find({
        where: {
          bookingId: currentBooking.id,
        },
      });

      if (bookingPassengers.length === 0) {
        throw new ConflictException('No passengers found for this booking');
      }

      // Issue one ticket for each booking passenger.
      for (const passenger of bookingPassengers) {
        const existingTicket = await ticketRepository.findOne({
          where: {
            bookingPassengerId: passenger.id,
          },
        });

        // Prevent duplicate ticket issuance.
        if (existingTicket) {
          continue;
        }

        const ticket = ticketRepository.create({
          ticketNumber: `SKY${randomUUID()
            .replace(/-/g, '')
            .slice(0, 17)
            .toUpperCase()}`,
          bookingId: currentBooking.id,
          bookingPassengerId: passenger.id,
          status: FlightTicketStatus.ISSUED,
          issuedAt: new Date(),
        });

        await ticketRepository.save(ticket);
      }

      return {
        bookingConfirmed: true,
        ticketsIssued: true,
        alreadyVerified: false,
      };
    });

    if (!result.bookingConfirmed) {
      this.logger.warn(
        `Payment ${payment.id} succeeded but booking ${booking.id} could not be confirmed. Manual review or refund is required.`,
      );
    }

    return {
      success: true,
      paymentId: payment.id,
      bookingId: booking.id,
      refId: verifyResult.refId,
      bookingConfirmed: result.bookingConfirmed,
      ticketsIssued: result.ticketsIssued,
      alreadyVerified: result.alreadyVerified,
      message: result.bookingConfirmed
        ? 'Payment verified, booking confirmed and tickets issued successfully'
        : 'Payment verified, but booking could not be confirmed. Refund or manual review is required.',
    };
  }
}
