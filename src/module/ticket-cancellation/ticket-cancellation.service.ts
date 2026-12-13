import {
  Injectable,
  Scope,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  Inject,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DataSource, In, Repository } from 'typeorm';
import type { Request } from 'express';
import { randomBytes } from 'node:crypto';
import { FlightTicket } from '../flight-ticket/entities/flight-ticket.entity.js';
import { Booking } from '../booking/entities/booking.entity.js';
import { TicketCancellation } from './entities/ticket-cancellation.entity.js';
import { TicketCancellationStatus } from './enums/ticket-cancellation-status.enum.js';
import {
  CreateTicketCancellationDto,
  RejectTicketCancellationDto,
  TicketCancellationQueryDto,
} from './dto/ticket-cancellation.dto.js';
import {
  TicketCancellationMessages,
  WalletMessages,
} from '../../common/enums/message.enum.js';
import { Flight } from '../flight/entities/flight.entity.js';
import { FlightFare } from '../flight-fare/entities/flight-fare.entity.js';
import { PaymentRefundStatus } from '../payment/enums/payment-refund-status.enum.js';
import { PaymentStatus } from '../payment/enums/payment-status.enum.js';
import { PaymentAttemptStatus } from '../payment/enums/payment-attempt-status.enum.js';
import { Payment } from '../payment/entites/payment.entity.js';
import { PaymentRefund } from '../payment/entites/payment-refund.entity.js';
import { PaymentAttempt } from '../payment/entites/payment-attempt.entity.js';
import { FlightTicketStatus } from '../flight-ticket/enums/flight-ticket-status.enum.js';
import { WalletTransactionStatus } from '../wallet/enums/wallet-transaction-status.enum.js';
import { WalletTransactionType } from '../wallet/enums/wallet-transaction-type.enum.js';
import { Wallet } from '../wallet/entities/wallet.entity.js';
import { WalletTransaction } from '../wallet/entities/wallet-transaction.entity.js';
import {
  formatMinorUnits,
  parseDecimalToMinorUnits,
  parseWholeRial,
  toMinorUnits,
} from '../../utils/funcs.util.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Notification } from '../notification/entities/notification.entity.js';
import { NotificationType } from '../notification/enums/notification-type.enum.js';
import { NotificationStatus } from '../notification/enums/notification-status.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class TicketCancellationService {
  private readonly logger = new Logger(TicketCancellationService.name);
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async create(dto: CreateTicketCancellationDto) {
    const requestUser = (
      this.request as Request & {
        user?: { id?: number; sub?: number };
      }
    ).user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    // Calculate cancellation quote before creating the request.
    const quoteResult = await this.quote(dto.flightTicketId);

    const quote = quoteResult.data;
    const cancellationInfo = quote.cancellation;

    const result = await this.dataSource.transaction(async (manager) => {
      const flightTicketRepository = manager.getRepository(FlightTicket);
      const bookingRepository = manager.getRepository(Booking);
      const cancellationRepository = manager.getRepository(TicketCancellation);

      // 1. Lock flight ticket to prevent concurrent cancellation requests.
      const flightTicket = await flightTicketRepository.findOne({
        where: {
          id: dto.flightTicketId,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!flightTicket) {
        throw new NotFoundException(
          TicketCancellationMessages.TICKET_NOT_FOUND,
        );
      }

      // 2. Check ticket ownership through its booking.
      const booking = await bookingRepository.findOne({
        where: {
          id: flightTicket.bookingId,
        },
      });

      if (!booking) {
        throw new NotFoundException(
          TicketCancellationMessages.BOOKING_NOT_FOUND,
        );
      }

      if (booking.userId !== userId) {
        throw new BadRequestException(
          TicketCancellationMessages.TICKET_NOT_OWNED,
        );
      }

      // 3. Only issued tickets can be cancelled.
      if (String(flightTicket.status) !== 'issued') {
        throw new BadRequestException(
          TicketCancellationMessages.TICKET_NOT_ISSUED,
        );
      }

      // 4. Check existing active cancellation requests.
      const activeRequest = await cancellationRepository.findOne({
        where: {
          flightTicketId: flightTicket.id,
          status: In([
            TicketCancellationStatus.PENDING,
            TicketCancellationStatus.APPROVED,
            TicketCancellationStatus.PROCESSING,
          ]),
        },
      });

      if (activeRequest) {
        throw new ConflictException(
          TicketCancellationMessages.ACTIVE_REQUEST_EXISTS,
        );
      }

      // 5. Generate unique cancellation code.
      const cancellationCode = `SKYCAN-${Date.now()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      // 6. Create cancellation request with refund snapshot.
      const cancellation = cancellationRepository.create({
        cancellationCode,
        flightTicketId: flightTicket.id,
        userId,
        reason: dto.reason,
        status: TicketCancellationStatus.PENDING,

        // Refund snapshot
        ticketPrice: cancellationInfo.ticketPrice,
        cancellationFee: cancellationInfo.cancellationFee,
        refundAmount: cancellationInfo.refundAmount,
        currency: cancellationInfo.currency,
        feePercentage: String(cancellationInfo.feePercentage),
        hoursBeforeDeparture: quote.appliedRule.hoursBeforeDeparture,
      });

      const savedCancellation = await cancellationRepository.save(cancellation);

      // 7. Return cancellation result.
      return {
        message: TicketCancellationMessages.REQUEST_CREATED,
        data: {
          id: savedCancellation.id,
          cancellationCode: savedCancellation.cancellationCode,
          flightTicketId: savedCancellation.flightTicketId,
          status: savedCancellation.status,
          reason: savedCancellation.reason,

          refund: {
            ticketPrice: savedCancellation.ticketPrice,
            cancellationFee: savedCancellation.cancellationFee,
            refundAmount: savedCancellation.refundAmount,
            currency: savedCancellation.currency,
            feePercentage: savedCancellation.feePercentage,
            hoursBeforeDeparture: savedCancellation.hoursBeforeDeparture,
          },

          createdAt: savedCancellation.createdAt,
        },
      };
    });

    // 8. Create notification after successful transaction.
    try {
      const notification = this.notificationRepository.create({
        user: { id: userId },
        title: 'ثبت درخواست لغو بلیت',
        message: 'درخواست لغو بلیت شما با موفقیت ثبت شد و در انتظار بررسی است.',
        type: NotificationType.TICKET_CANCELLATION,
        status: NotificationStatus.UNREAD,
        referenceType: 'ticket_cancellation',
        referenceId: String(result.data.id),
        metadata: {
          cancellationCode: result.data.cancellationCode,
          flightTicketId: result.data.flightTicketId,
          refundAmount: result.data.refund.refundAmount,
          currency: result.data.refund.currency,
        },
        readAt: null,
      });

      await this.notificationRepository.save(notification);
    } catch (error) {
      this.logger.error(
        `Failed to create notification for ticket cancellation ${result.data.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return result;
  }
  async approve(id: number) {
    const reviewerId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(reviewerId) || reviewerId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        TicketCancellationMessages.REQUEST_NOT_FOUND,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const cancellationRepository = manager.getRepository(TicketCancellation);
      const flightTicketRepository = manager.getRepository(FlightTicket);
      const bookingRepository = manager.getRepository(Booking);
      const paymentRepository = manager.getRepository(Payment);
      const paymentAttemptRepository = manager.getRepository(PaymentAttempt);
      const paymentRefundRepository = manager.getRepository(PaymentRefund);
      const walletRepository = manager.getRepository(Wallet);
      const walletTransactionRepository =
        manager.getRepository(WalletTransaction);

      // 1. Lock cancellation request.
      const cancellation = await cancellationRepository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!cancellation) {
        throw new NotFoundException(
          TicketCancellationMessages.REQUEST_NOT_FOUND,
        );
      }

      if (cancellation.status !== TicketCancellationStatus.PENDING) {
        throw new ConflictException(
          TicketCancellationMessages.REQUEST_CANNOT_BE_APPROVED,
        );
      }

      if (cancellation.refundAmount === null || !cancellation.currency) {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_INFORMATION_NOT_FOUND,
        );
      }

      // 2. Parse refund amount without floating-point arithmetic.
      let refundAmount: bigint;

      try {
        refundAmount = parseWholeRial(cancellation.refundAmount);
      } catch {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_AMOUNT_INVALID,
        );
      }

      // 3. Lock flight ticket.
      const flightTicket = await flightTicketRepository.findOne({
        where: {
          id: cancellation.flightTicketId,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!flightTicket) {
        throw new NotFoundException(
          TicketCancellationMessages.TICKET_NOT_FOUND,
        );
      }

      if (flightTicket.status !== FlightTicketStatus.ISSUED) {
        throw new ConflictException(
          TicketCancellationMessages.TICKET_CANNOT_BE_CANCELLED,
        );
      }

      // 4. Lock booking and verify ownership.
      const booking = await bookingRepository.findOne({
        where: {
          id: flightTicket.bookingId,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!booking) {
        throw new NotFoundException(
          TicketCancellationMessages.BOOKING_NOT_FOUND,
        );
      }

      if (booking.userId !== cancellation.userId) {
        throw new ConflictException(
          TicketCancellationMessages.USER_NOT_AUTHORIZED_FOR_TICKET,
        );
      }

      // 5. Lock successful payment.
      const payment = await paymentRepository.findOne({
        where: {
          bookingId: booking.id,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!payment) {
        throw new NotFoundException(
          TicketCancellationMessages.PAYMENT_NOT_FOUND,
        );
      }

      if (payment.status !== PaymentStatus.SUCCESS) {
        throw new ConflictException(
          TicketCancellationMessages.PAYMENT_NOT_SUCCESSFUL,
        );
      }

      if (payment.userId !== cancellation.userId) {
        throw new ConflictException(
          TicketCancellationMessages.USER_NOT_AUTHORIZED_FOR_TICKET,
        );
      }

      if (
        payment.currency !== cancellation.currency ||
        payment.currency !== 'IRR'
      ) {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_CURRENCY_INVALID,
        );
      }

      // 6. Verify successful payment attempt.
      const successfulAttempt = await paymentAttemptRepository.findOne({
        where: {
          paymentId: payment.id,
          status: PaymentAttemptStatus.SUCCESS,
        },
      });

      if (!successfulAttempt) {
        throw new ConflictException(
          TicketCancellationMessages.SUCCESSFUL_PAYMENT_ATTEMPT_NOT_FOUND,
        );
      }

      // 7. Prevent duplicate refund for this cancellation.
      const existingRefund = await paymentRefundRepository.findOne({
        where: {
          ticketCancellationId: cancellation.id,
        },
      });

      if (existingRefund) {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_ALREADY_EXISTS,
        );
      }

      // 8. Verify total refunds do not exceed the payment amount.
      let paymentAmountMinor: bigint;

      try {
        paymentAmountMinor = parseDecimalToMinorUnits(payment.amount);
      } catch {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_AMOUNT_INVALID,
        );
      }

      const successfulRefunds = await paymentRefundRepository.find({
        where: {
          paymentId: payment.id,
          status: PaymentRefundStatus.SUCCESS,
        },
      });

      let previousRefundsMinor = 0n;

      try {
        for (const refund of successfulRefunds) {
          previousRefundsMinor += parseDecimalToMinorUnits(refund.amount);
        }
      } catch {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_AMOUNT_INVALID,
        );
      }

      if (previousRefundsMinor + refundAmount * 100n > paymentAmountMinor) {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_AMOUNT_EXCEEDS_PAYMENT,
        );
      }

      // 9. Lock the owner's wallet.
      const wallet = await walletRepository.findOne({
        where: {
          userId: cancellation.userId,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) {
        throw new NotFoundException(WalletMessages.WALLET_NOT_FOUND);
      }

      if (!wallet.isActive) {
        throw new ConflictException(WalletMessages.WALLET_INACTIVE);
      }

      if (wallet.currency !== cancellation.currency) {
        throw new ConflictException(
          TicketCancellationMessages.REFUND_CURRENCY_INVALID,
        );
      }

      // 10. Calculate wallet balance using BigInt.
      let balanceBefore: bigint;

      try {
        if (!/^\d+$/.test(wallet.balance)) {
          throw new Error('Invalid wallet balance.');
        }

        balanceBefore = BigInt(wallet.balance);
      } catch {
        throw new ConflictException(WalletMessages.WALLET_BALANCE_INVALID);
      }

      const balanceAfter = balanceBefore + refundAmount;

      if (balanceAfter.toString().length > 20) {
        throw new ConflictException(
          WalletMessages.WALLET_BALANCE_LIMIT_EXCEEDED,
        );
      }

      const now = new Date();

      // 11. Create payment refund.
      const paymentRefund = paymentRefundRepository.create({
        paymentId: payment.id,
        ticketCancellationId: cancellation.id,
        amount: cancellation.refundAmount,
        currency: cancellation.currency,
        status: PaymentRefundStatus.PENDING,
        reason: cancellation.reason,
        gatewayRefundId: null,
        requestedAt: now,
        refundedAt: null,
      });

      const savedRefund = await paymentRefundRepository.save(paymentRefund);

      // 12. Update wallet balance.
      wallet.balance = balanceAfter.toString();

      await walletRepository.save(wallet);

      // 13. Register wallet refund transaction.
      const walletTransaction = walletTransactionRepository.create({
        walletId: wallet.id,
        type: WalletTransactionType.REFUND,
        amount: refundAmount.toString(),
        balanceBefore: balanceBefore.toString(),
        balanceAfter: balanceAfter.toString(),
        status: WalletTransactionStatus.SUCCESS,
        description: `Refund for ticket cancellation ${cancellation.cancellationCode}`,
        referenceId: String(savedRefund.id),
      });

      await walletTransactionRepository.save(walletTransaction);

      // 14. Mark payment refund as successful.
      savedRefund.status = PaymentRefundStatus.SUCCESS;
      savedRefund.refundedAt = now;

      const completedRefund = await paymentRefundRepository.save(savedRefund);

      // 15. Update flight ticket status.
      flightTicket.status = FlightTicketStatus.REFUNDED;
      flightTicket.cancelledAt = now;
      flightTicket.refundedAt = now;

      await flightTicketRepository.save(flightTicket);

      // 16. Approve cancellation request.
      cancellation.status = TicketCancellationStatus.APPROVED;
      cancellation.reviewedBy = reviewerId;
      cancellation.reviewedAt = now;

      const savedCancellation = await cancellationRepository.save(cancellation);

      // 17. Return result.
      return {
        message: TicketCancellationMessages.REQUEST_APPROVED,
        data: {
          cancellation: {
            id: savedCancellation.id,
            cancellationCode: savedCancellation.cancellationCode,
            status: savedCancellation.status,
            reviewedBy: savedCancellation.reviewedBy,
            reviewedAt: savedCancellation.reviewedAt,
          },
          ticket: {
            id: flightTicket.id,
            ticketNumber: flightTicket.ticketNumber,
            status: flightTicket.status,
            refundedAt: flightTicket.refundedAt,
          },
          refund: {
            id: completedRefund.id,
            paymentId: completedRefund.paymentId,
            amount: completedRefund.amount,
            currency: completedRefund.currency,
            status: completedRefund.status,
            refundedAt: completedRefund.refundedAt,
          },
          wallet: {
            id: wallet.id,
            balanceBefore: balanceBefore.toString(),
            refundAmount: refundAmount.toString(),
            balanceAfter: balanceAfter.toString(),
            currency: wallet.currency,
          },
          transaction: {
            type: walletTransaction.type,
            status: walletTransaction.status,
            referenceId: walletTransaction.referenceId,
          },
        },
      };
    });
  }
  async reject(id: number, dto: RejectTicketCancellationDto) {
    const reviewerId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(reviewerId) || reviewerId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const cancellationRepository = manager.getRepository(TicketCancellation);

      // Find cancellation request with pessimistic lock.
      const cancellation = await cancellationRepository.findOne({
        where: { id },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!cancellation) {
        throw new NotFoundException(
          TicketCancellationMessages.REQUEST_NOT_FOUND,
        );
      }

      // Only pending requests can be rejected.
      if (cancellation.status !== TicketCancellationStatus.PENDING) {
        throw new ConflictException(
          TicketCancellationMessages.REQUEST_CANNOT_BE_REJECTED,
        );
      }

      cancellation.status = TicketCancellationStatus.REJECTED;
      cancellation.reviewedBy = reviewerId;
      cancellation.reviewedAt = new Date();
      cancellation.rejectionReason = dto.rejectionReason.trim();

      const savedCancellation = await cancellationRepository.save(cancellation);

      return {
        message: TicketCancellationMessages.REQUEST_REJECTED,
        data: {
          id: savedCancellation.id,
          cancellationCode: savedCancellation.cancellationCode,
          flightTicketId: savedCancellation.flightTicketId,
          status: savedCancellation.status,
          reviewedBy: savedCancellation.reviewedBy,
          reviewedAt: savedCancellation.reviewedAt,
          rejectionReason: savedCancellation.rejectionReason,
        },
      };
    });
  }
  async findAll(query: TicketCancellationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .orderBy('cancellation.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      queryBuilder.andWhere('cancellation.status = :status', {
        status: query.status,
      });
    }

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      message: TicketCancellationMessages.REQUEST_LIST_RETRIEVED,
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findOne(id: number) {
    const cancellation = await this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .where('cancellation.id = :id', { id })
      .getOne();

    if (!cancellation) {
      throw new NotFoundException(TicketCancellationMessages.REQUEST_NOT_FOUND);
    }

    return {
      message: TicketCancellationMessages.REQUEST_RETRIEVED,
      data: cancellation,
    };
  }
  async findMyRequests(query: TicketCancellationQueryDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .where('cancellation.userId = :userId', { userId })
      .orderBy('cancellation.createdAt', 'DESC')
      .addOrderBy('cancellation.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      queryBuilder.andWhere('cancellation.status = :status', {
        status: query.status,
      });
    }

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      message: TicketCancellationMessages.MY_REQUEST_LIST_RETRIEVED,
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findMyRequest(id: number) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const cancellation = await this.dataSource
      .getRepository(TicketCancellation)
      .createQueryBuilder('cancellation')
      .leftJoinAndSelect('cancellation.flightTicket', 'flightTicket')
      .where('cancellation.id = :id', { id })
      .andWhere('cancellation.userId = :userId', { userId })
      .getOne();

    if (!cancellation) {
      throw new NotFoundException(
        TicketCancellationMessages.MY_REQUEST_NOT_FOUND,
      );
    }

    return {
      message: TicketCancellationMessages.MY_REQUEST_RETRIEVED,
      data: cancellation,
    };
  }
  async quote(ticketId: number) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        TicketCancellationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const flightTicketRepository = this.dataSource.getRepository(FlightTicket);
    const bookingRepository = this.dataSource.getRepository(Booking);
    const flightRepository = this.dataSource.getRepository(Flight);
    const flightFareRepository = this.dataSource.getRepository(FlightFare);
    const cancellationRepository =
      this.dataSource.getRepository(TicketCancellation);

    // Find flight ticket.
    const flightTicket = await flightTicketRepository.findOne({
      where: { id: ticketId },
    });

    if (!flightTicket) {
      throw new NotFoundException(TicketCancellationMessages.TICKET_NOT_FOUND);
    }

    // Find related booking.
    const booking = await bookingRepository.findOne({
      where: { id: flightTicket.bookingId },
    });

    if (!booking) {
      throw new NotFoundException(TicketCancellationMessages.BOOKING_NOT_FOUND);
    }

    // Check ticket ownership.
    if (booking.userId !== userId) {
      throw new BadRequestException(
        TicketCancellationMessages.TICKET_NOT_OWNED,
      );
    }

    // Only issued tickets can be cancelled.
    if (String(flightTicket.status) !== 'issued') {
      throw new BadRequestException(
        TicketCancellationMessages.TICKET_NOT_ISSUED,
      );
    }

    // Check existing active cancellation requests.
    const activeRequest = await cancellationRepository.findOne({
      where: {
        flightTicketId: flightTicket.id,
        status: In([
          TicketCancellationStatus.PENDING,
          TicketCancellationStatus.APPROVED,
          TicketCancellationStatus.PROCESSING,
        ]),
      },
    });

    if (activeRequest) {
      throw new ConflictException(
        TicketCancellationMessages.ACTIVE_REQUEST_EXISTS,
      );
    }

    // Find flight.
    const flight = await flightRepository.findOne({
      where: { id: booking.flightId },
    });

    if (!flight) {
      throw new NotFoundException(TicketCancellationMessages.FLIGHT_NOT_FOUND);
    }

    const now = new Date();
    const departureAt = new Date(flight.departureAt);

    const remainingMilliseconds = departureAt.getTime() - now.getTime();

    if (remainingMilliseconds <= 0) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_NOT_ALLOWED_AFTER_DEPARTURE,
      );
    }

    const totalMinutes = Math.floor(remainingMilliseconds / (1000 * 60));

    const days = Math.floor(totalMinutes / (24 * 60));
    const remainingMinutes = totalMinutes % (24 * 60);

    const hours = Math.floor(remainingMinutes / 60);
    const minutes = remainingMinutes % 60;

    // Find flight fare.
    if (!booking.flightFareId) {
      throw new NotFoundException(
        TicketCancellationMessages.FLIGHT_FARE_NOT_FOUND,
      );
    }

    const flightFare = await flightFareRepository.findOne({
      where: {
        id: booking.flightFareId,
        flightId: booking.flightId,
      },
    });

    if (!flightFare) {
      throw new NotFoundException(
        TicketCancellationMessages.FLIGHT_FARE_NOT_FOUND,
      );
    }

    const rules = flightFare.cancellationRules;

    if (!rules || rules.length === 0) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    // Validate cancellation rules.
    const validRules = rules.every(
      (rule) =>
        Number.isFinite(rule.hoursBeforeDeparture) &&
        rule.hoursBeforeDeparture >= 0 &&
        Number.isFinite(rule.feePercentage) &&
        rule.feePercentage >= 0 &&
        rule.feePercentage <= 100,
    );

    if (!validRules) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    const uniqueThresholds = new Set(
      rules.map((rule) => rule.hoursBeforeDeparture),
    );

    if (uniqueThresholds.size !== rules.length) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }

    // Calculate exact hours remaining until flight departure.
    const exactHoursBeforeDeparture =
      (departureAt.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Select the applicable cancellation rule.
    const selectedRule = [...rules]
      .sort((a, b) => b.hoursBeforeDeparture - a.hoursBeforeDeparture)
      .find((rule) => exactHoursBeforeDeparture >= rule.hoursBeforeDeparture);

    if (!selectedRule) {
      throw new BadRequestException(
        TicketCancellationMessages.CANCELLATION_RULES_NOT_CONFIGURED,
      );
    }
    // Calculate cancellation fee and refund amount.
    const ticketPrice = toMinorUnits(flightFare.price);

    const feeBasisPoints = BigInt(Math.round(selectedRule.feePercentage * 100));

    const cancellationFee = (ticketPrice * feeBasisPoints + 5000n) / 10000n;

    const refundAmount = ticketPrice - cancellationFee;

    return {
      message: TicketCancellationMessages.QUOTE_RETRIEVED,
      data: {
        ticketId: flightTicket.id,
        ticketNumber: flightTicket.ticketNumber,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,

        flight: {
          flightId: flight.id,
          flightNumber: flight.flightNumber,
          departureAt: flight.departureAt,
        },

        fare: {
          fareId: flightFare.id,
          fareName: flightFare.fareName,
          fareClass: flightFare.fareClass,
        },
        cancellation: {
          remainingTime: {
            days,
            hours,
            minutes,
          },
          feePercentage: selectedRule.feePercentage,
          ticketPrice: formatMinorUnits(ticketPrice),
          cancellationFee: formatMinorUnits(cancellationFee),
          refundAmount: formatMinorUnits(refundAmount),
          currency: flightFare.currency,
        },
        appliedRule: selectedRule,
      },
    };
  }
}
