import {
  Injectable,
  UnauthorizedException,
  Scope,
  Inject,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Withdrawal } from './entities/withdraw.entity.js';
import {
  AdminWithdrawalsQueryDto,
  CreateWithdrawalDto,
  MyWithdrawalsQueryDto,
  UpdateWithdrawalStatusDto,
} from './dto/withdraw.dto.js';
import { WalletTransactionStatus } from '../wallet/enums/wallet-transaction-status.enum.js';
import { WalletTransactionType } from '../wallet/enums/wallet-transaction-type.enum.js';
import { WithdrawalStatus } from './enums/withdrawal-status.enum.js';
import { randomBytes } from 'crypto';
import { WalletTransaction } from '../wallet/entities/wallet-transaction.entity.js';
import { Wallet } from '../wallet/entities/wallet.entity.js';
import { isValidIranianSheba } from '../../utils/funcs.util.js';
import ExcelJS from 'exceljs';
import { WithDrawMessages } from '../../common/enums/message.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class WithdrawalService {
  constructor(
    @InjectRepository(Withdrawal)
    private readonly withdrawalRepository: Repository<Withdrawal>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async createWithdrawal(dto: CreateWithdrawalDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(WithDrawMessages.USER_NOT_AUTHENTICATED);
    }

    const amountPattern = /^[1-9]\d{0,19}$/;

    if (!amountPattern.test(dto.amount)) {
      throw new BadRequestException(WithDrawMessages.INVALID_AMOUNT);
    }

    const shebaNumber = dto.shebaNumber.trim().toUpperCase();

    if (!isValidIranianSheba(shebaNumber)) {
      throw new BadRequestException(WithDrawMessages.INVALID_SHEBA_NUMBER);
    }

    const accountHolderName = dto.accountHolderName.trim();

    if (accountHolderName.length < 3) {
      throw new BadRequestException(
        WithDrawMessages.INVALID_ACCOUNT_HOLDER_NAME,
      );
    }

    const amount = BigInt(dto.amount);
    const maxBalance = 10n ** 20n - 1n;

    return this.withdrawalRepository.manager.transaction(async (manager) => {
      const walletRepository = manager.getRepository(Wallet);
      const withdrawalRepository = manager.getRepository(Withdrawal);
      const walletTransactionRepository =
        manager.getRepository(WalletTransaction);

      // FIND AND LOCK WALLET

      const wallet = await walletRepository.findOne({
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) {
        throw new NotFoundException(WithDrawMessages.USER_WALLET_NOT_FOUND);
      }

      if (!wallet.isActive) {
        throw new ConflictException(WithDrawMessages.WALLET_INACTIVE);
      }

      if (wallet.currency !== 'IRR') {
        throw new ConflictException(
          WithDrawMessages.UNSUPPORTED_WITHDRAWAL_CURRENCY,
        );
      }

      if (!/^\d+$/.test(wallet.balance)) {
        throw new ConflictException(WithDrawMessages.INVALID_WALLET_BALANCE);
      }

      // CHECK BALANCE

      const balanceBefore = BigInt(wallet.balance);

      if (amount > balanceBefore) {
        throw new BadRequestException(
          WithDrawMessages.INSUFFICIENT_WALLET_BALANCE,
        );
      }

      const balanceAfter = balanceBefore - amount;

      if (balanceAfter < 0n || balanceAfter > maxBalance) {
        throw new BadRequestException(
          WithDrawMessages.INVALID_BALANCE_AFTER_WITHDRAWAL,
        );
      }

      // CREATE WITHDRAWAL

      const withdrawalCode = `SKYWTH-${Date.now()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const withdrawal = withdrawalRepository.create({
        withdrawalCode,
        userId,
        walletId: wallet.id,
        amount: amount.toString(),
        currency: wallet.currency,
        shebaNumber,
        accountHolderName,
        status: WithdrawalStatus.PENDING,
      });

      const savedWithdrawal = await withdrawalRepository.save(withdrawal);

      // UPDATE WALLET

      wallet.balance = balanceAfter.toString();

      await walletRepository.save(wallet);

      // CREATE WALLET TRANSACTION

      const walletTransaction = walletTransactionRepository.create({
        walletId: wallet.id,
        type: WalletTransactionType.WITHDRAWAL,
        amount: amount.toString(),
        balanceBefore: balanceBefore.toString(),
        balanceAfter: balanceAfter.toString(),
        status: WalletTransactionStatus.PENDING,
        description: `Withdrawal request ${withdrawalCode}`,
        referenceId: String(savedWithdrawal.id),
      });

      const savedTransaction =
        await walletTransactionRepository.save(walletTransaction);

      // RESPONSE

      return {
        message: WithDrawMessages.CREATE_WITHDRAWAL_SUCCESS,
        data: {
          withdrawal: {
            id: savedWithdrawal.id,
            withdrawalCode: savedWithdrawal.withdrawalCode,
            amount: savedWithdrawal.amount,
            currency: savedWithdrawal.currency,
            shebaNumber: savedWithdrawal.shebaNumber,
            accountHolderName: savedWithdrawal.accountHolderName,
            status: savedWithdrawal.status,
            requestedAt: savedWithdrawal.requestedAt,
          },
          wallet: {
            id: wallet.id,
            balance: wallet.balance,
            currency: wallet.currency,
          },
          transaction: {
            id: savedTransaction.id,
            type: savedTransaction.type,
            amount: savedTransaction.amount,
            status: savedTransaction.status,
            balanceBefore: savedTransaction.balanceBefore,
            balanceAfter: savedTransaction.balanceAfter,
          },
        },
      };
    });
  }
  async findMyWithdrawals(query: MyWithdrawalsQueryDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(WithDrawMessages.USER_NOT_AUTHENTICATED);
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.withdrawalRepository
      .createQueryBuilder('withdrawal')
      .where('withdrawal.userId = :userId', { userId });

    // FILTER BY STATUS
    if (query.status) {
      queryBuilder.andWhere('withdrawal.status = :status', {
        status: query.status,
      });
    }

    // PAGINATION AND SORTING
    const [withdrawals, total] = await queryBuilder
      .orderBy('withdrawal.requestedAt', 'DESC')
      .addOrderBy('withdrawal.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // RESPONSE
    return {
      message: WithDrawMessages.FIND_MY_WITHDRAWALS_SUCCESS,

      data: withdrawals.map((withdrawal) => ({
        id: withdrawal.id,
        withdrawalCode: withdrawal.withdrawalCode,
        amount: withdrawal.amount,
        currency: withdrawal.currency,
        shebaNumber: withdrawal.shebaNumber,
        accountHolderName: withdrawal.accountHolderName,
        status: withdrawal.status,
        adminNote: withdrawal.adminNote,
        rejectionReason: withdrawal.rejectionReason,
        requestedAt: withdrawal.requestedAt,
        reviewedAt: withdrawal.reviewedAt,
        processedAt: withdrawal.processedAt,
        completedAt: withdrawal.completedAt,
      })),

      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findAllForAdmin(query: AdminWithdrawalsQueryDto) {
    const { status, userId, withdrawalCode, page = 1, limit = 10 } = query;

    const queryBuilder = this.withdrawalRepository
      .createQueryBuilder('withdrawal')
      .leftJoinAndSelect('withdrawal.user', 'user')
      .leftJoinAndSelect('withdrawal.admin', 'admin');

    // FILTER BY STATUS
    if (status) {
      queryBuilder.andWhere('withdrawal.status = :status', {
        status,
      });
    }

    // FILTER BY USER ID
    if (userId) {
      queryBuilder.andWhere('withdrawal.userId = :userId', {
        userId,
      });
    }

    // FILTER BY WITHDRAWAL CODE
    if (withdrawalCode?.trim()) {
      queryBuilder.andWhere('withdrawal.withdrawalCode ILIKE :withdrawalCode', {
        withdrawalCode: `%${withdrawalCode.trim()}%`,
      });
    }

    // PAGINATION AND SORTING
    queryBuilder
      .orderBy('withdrawal.requestedAt', 'DESC')
      .addOrderBy('withdrawal.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [withdrawals, total] = await queryBuilder.getManyAndCount();

    // RESPONSE
    return {
      message: WithDrawMessages.FIND_ALL_FOR_ADMIN_SUCCESS,

      data: withdrawals.map((withdrawal) => ({
        id: withdrawal.id,
        withdrawalCode: withdrawal.withdrawalCode,

        userId: withdrawal.userId,
        walletId: withdrawal.walletId,

        amount: withdrawal.amount,
        currency: withdrawal.currency,

        shebaNumber: withdrawal.shebaNumber,
        accountHolderName: withdrawal.accountHolderName,

        status: withdrawal.status,

        adminId: withdrawal.adminId,
        adminNote: withdrawal.adminNote,
        rejectionReason: withdrawal.rejectionReason,

        requestedAt: withdrawal.requestedAt,
        reviewedAt: withdrawal.reviewedAt,
        processedAt: withdrawal.processedAt,
        completedAt: withdrawal.completedAt,
        updatedAt: withdrawal.updatedAt,

        user: withdrawal.user
          ? {
              id: withdrawal.user.id,
            }
          : null,

        admin: withdrawal.admin
          ? {
              id: withdrawal.admin.id,
            }
          : null,
      })),

      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }
  async exportExcel(query: AdminWithdrawalsQueryDto) {
    const { status, userId, withdrawalCode } = query;

    const queryBuilder = this.withdrawalRepository
      .createQueryBuilder('withdrawal')
      .leftJoinAndSelect('withdrawal.user', 'user')
      .leftJoinAndSelect('withdrawal.admin', 'admin');

    if (status) {
      queryBuilder.andWhere('withdrawal.status = :status', { status });
    }

    if (userId) {
      queryBuilder.andWhere('withdrawal.userId = :userId', { userId });
    }

    if (withdrawalCode?.trim()) {
      queryBuilder.andWhere('withdrawal.withdrawalCode ILIKE :withdrawalCode', {
        withdrawalCode: `%${withdrawalCode.trim()}%`,
      });
    }

    const withdrawals = await queryBuilder
      .orderBy('withdrawal.requestedAt', 'DESC')
      .addOrderBy('withdrawal.id', 'DESC')
      .getMany();

    const workbook = new ExcelJS.Workbook();

    workbook.creator = 'SkyTrip';
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet('Withdrawals', {
      views: [
        {
          rightToLeft: true,
          state: 'frozen',
          ySplit: 1,
        },
      ],
    });

    // ==================== COLUMNS ====================

    worksheet.columns = [
      { key: 'id', width: 12 },
      { key: 'withdrawalCode', width: 28 },
      { key: 'userId', width: 15 },
      { key: 'walletId', width: 15 },
      { key: 'amount', width: 22 },
      { key: 'currency', width: 12 },
      { key: 'shebaNumber', width: 30 },
      { key: 'accountHolderName', width: 25 },
      { key: 'status', width: 20 },
      { key: 'adminId', width: 15 },
      { key: 'adminNote', width: 30 },
      { key: 'rejectionReason', width: 30 },
      { key: 'requestedAt', width: 24 },
      { key: 'reviewedAt', width: 24 },
      { key: 'processedAt', width: 24 },
      { key: 'completedAt', width: 24 },
    ];

    // ==================== HEADER ====================

    const headerRow = worksheet.addRow([
      'شناسه',
      'کد برداشت',
      'شناسه کاربر',
      'شناسه کیف پول',
      'مبلغ',
      'واحد پول',
      'شماره شبا',
      'صاحب حساب',
      'وضعیت',
      'شناسه ادمین',
      'یادداشت ادمین',
      'دلیل رد درخواست',
      'تاریخ درخواست',
      'تاریخ بررسی',
      'تاریخ پردازش',
      'تاریخ تکمیل',
    ]);

    headerRow.height = 30;

    headerRow.font = {
      bold: true,
      size: 11,
    };

    headerRow.alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };

    // ==================== STATUS LABELS ====================

    const statusLabels: Record<string, string> = {
      pending: 'در انتظار بررسی',
      approved: 'تأیید شده',
      rejected: 'رد شده',
      processing: 'در حال پردازش',
      success: 'موفق',
      completed: 'تکمیل شده',
      failed: 'ناموفق',
      cancelled: 'لغو شده',
    };

    // ==================== DATA ====================

    for (const withdrawal of withdrawals) {
      worksheet.addRow({
        id: withdrawal.id,
        withdrawalCode: withdrawal.withdrawalCode,
        userId: withdrawal.userId,
        walletId: withdrawal.walletId,
        amount: String(withdrawal.amount),
        currency: withdrawal.currency,
        shebaNumber: withdrawal.shebaNumber,
        accountHolderName: withdrawal.accountHolderName,
        status: statusLabels[withdrawal.status] ?? withdrawal.status,
        adminId: withdrawal.adminId ?? '',
        adminNote: withdrawal.adminNote ?? '',
        rejectionReason: withdrawal.rejectionReason ?? '',
        requestedAt: withdrawal.requestedAt
          ? new Date(withdrawal.requestedAt).toLocaleString('fa-IR')
          : '',
        reviewedAt: withdrawal.reviewedAt
          ? new Date(withdrawal.reviewedAt).toLocaleString('fa-IR')
          : '',
        processedAt: withdrawal.processedAt
          ? new Date(withdrawal.processedAt).toLocaleString('fa-IR')
          : '',
        completedAt: withdrawal.completedAt
          ? new Date(withdrawal.completedAt).toLocaleString('fa-IR')
          : '',
      });
    }

    // ==================== ROW STYLING ====================

    worksheet.eachRow((row, rowNumber) => {
      row.alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true,
      };

      if (rowNumber > 1) {
        row.height = 25;
      }
    });

    // ==================== FILTER ====================

    worksheet.autoFilter = {
      from: 'A1',
      to: 'P1',
    };

    // ==================== RESPONSE ====================

    const buffer = await workbook.xlsx.writeBuffer();

    return Buffer.from(buffer);
  }
  async updateAdminStatus(withdrawId: number, dto: UpdateWithdrawalStatusDto) {
    const adminId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(adminId) || adminId <= 0) {
      throw new UnauthorizedException(WithDrawMessages.ADMIN_NOT_AUTHENTICATED);
    }

    if (!Number.isInteger(withdrawId) || withdrawId <= 0) {
      throw new BadRequestException(WithDrawMessages.INVALID_WITHDRAWAL_ID);
    }

    const allowedTransitions: Record<WithdrawalStatus, WithdrawalStatus[]> = {
      [WithdrawalStatus.PENDING]: [
        WithdrawalStatus.APPROVED,
        WithdrawalStatus.REJECTED,
      ],
      [WithdrawalStatus.APPROVED]: [
        WithdrawalStatus.PROCESSING,
        WithdrawalStatus.FAILED,
      ],
      [WithdrawalStatus.PROCESSING]: [
        WithdrawalStatus.SUCCESS,
        WithdrawalStatus.FAILED,
      ],
      [WithdrawalStatus.SUCCESS]: [],
      [WithdrawalStatus.REJECTED]: [],
      [WithdrawalStatus.FAILED]: [],
    };

    if (
      (dto.status === WithdrawalStatus.REJECTED ||
        dto.status === WithdrawalStatus.FAILED) &&
      !dto.rejectionReason?.trim()
    ) {
      throw new BadRequestException(WithDrawMessages.REJECTION_REASON_REQUIRED);
    }

    return this.withdrawalRepository.manager.transaction(async (manager) => {
      const withdrawalRepository = manager.getRepository(Withdrawal);
      const walletRepository = manager.getRepository(Wallet);
      const transactionRepository = manager.getRepository(WalletTransaction);

      // FIND AND LOCK WITHDRAWAL

      const withdrawal = await withdrawalRepository.findOne({
        where: { id: withdrawId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!withdrawal) {
        throw new NotFoundException(WithDrawMessages.WITHDRAWAL_NOT_FOUND);
      }

      const currentStatus = withdrawal.status;

      if (!allowedTransitions[currentStatus]?.includes(dto.status)) {
        throw new ConflictException(
          `${WithDrawMessages.INVALID_STATUS_TRANSITION} (${currentStatus} -> ${dto.status})`,
        );
      }

      // FIND AND LOCK WALLET

      const wallet = await walletRepository.findOne({
        where: { id: withdrawal.walletId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) {
        throw new NotFoundException(WithDrawMessages.WALLET_NOT_FOUND);
      }

      if (wallet.currency !== withdrawal.currency) {
        throw new ConflictException(WithDrawMessages.WALLET_CURRENCY_MISMATCH);
      }

      const now = new Date();

      // UPDATE ADMIN INFORMATION

      withdrawal.adminId = adminId;

      if (dto.adminNote !== undefined) {
        withdrawal.adminNote = dto.adminNote.trim();
      }

      if (dto.rejectionReason !== undefined) {
        withdrawal.rejectionReason = dto.rejectionReason.trim();
      }

      withdrawal.status = dto.status;

      if (
        dto.status === WithdrawalStatus.APPROVED ||
        dto.status === WithdrawalStatus.REJECTED
      ) {
        withdrawal.reviewedAt = now;
      }

      if (dto.status === WithdrawalStatus.PROCESSING) {
        withdrawal.processedAt = now;
      }

      // FIND ORIGINAL TRANSACTION

      if (
        dto.status === WithdrawalStatus.SUCCESS ||
        dto.status === WithdrawalStatus.REJECTED ||
        dto.status === WithdrawalStatus.FAILED
      ) {
        const originalTransaction = await transactionRepository.findOne({
          where: {
            walletId: wallet.id,
            referenceId: String(withdrawal.id),
            type: WalletTransactionType.WITHDRAWAL,
          },
        });

        if (!originalTransaction) {
          throw new ConflictException(
            WithDrawMessages.ORIGINAL_TRANSACTION_NOT_FOUND,
          );
        }

        // SUCCESS

        if (dto.status === WithdrawalStatus.SUCCESS) {
          if (originalTransaction.status !== WalletTransactionStatus.PENDING) {
            throw new ConflictException(
              WithDrawMessages.TRANSACTION_ALREADY_PROCESSED,
            );
          }

          originalTransaction.status = WalletTransactionStatus.SUCCESS;
          withdrawal.completedAt = now;

          await transactionRepository.save(originalTransaction);
        }

        // REFUND

        if (
          dto.status === WithdrawalStatus.REJECTED ||
          dto.status === WithdrawalStatus.FAILED
        ) {
          if (originalTransaction.status !== WalletTransactionStatus.PENDING) {
            throw new ConflictException(
              WithDrawMessages.TRANSACTION_ALREADY_PROCESSED,
            );
          }

          if (!/^\d+$/.test(wallet.balance)) {
            throw new ConflictException(
              WithDrawMessages.INVALID_WALLET_BALANCE,
            );
          }

          const amount = BigInt(withdrawal.amount);
          const balanceBefore = BigInt(wallet.balance);
          const balanceAfter = balanceBefore + amount;

          const maxBalance = 10n ** 20n - 1n;

          if (balanceAfter > maxBalance) {
            throw new ConflictException(
              WithDrawMessages.WALLET_BALANCE_LIMIT_EXCEEDED,
            );
          }

          // UPDATE ORIGINAL TRANSACTION

          originalTransaction.status = WalletTransactionStatus.FAILED;

          await transactionRepository.save(originalTransaction);

          // REFUND WALLET

          wallet.balance = balanceAfter.toString();

          await walletRepository.save(wallet);

          // CREATE REFUND TRANSACTION

          const refundTransaction = transactionRepository.create({
            walletId: wallet.id,
            type: WalletTransactionType.REFUND,
            amount: amount.toString(),
            balanceBefore: balanceBefore.toString(),
            balanceAfter: balanceAfter.toString(),
            status: WalletTransactionStatus.SUCCESS,
            description: `Refund for withdrawal ${withdrawal.withdrawalCode}`,
            referenceId: String(withdrawal.id),
          });

          await transactionRepository.save(refundTransaction);
        }
      }

      const savedWithdrawal = await withdrawalRepository.save(withdrawal);

      // RESPONSE

      return {
        message: WithDrawMessages.UPDATE_WITHDRAWAL_STATUS_SUCCESS,
        data: {
          id: savedWithdrawal.id,
          withdrawalCode: savedWithdrawal.withdrawalCode,
          userId: savedWithdrawal.userId,
          walletId: savedWithdrawal.walletId,
          amount: savedWithdrawal.amount,
          currency: savedWithdrawal.currency,
          status: savedWithdrawal.status,
          adminId: savedWithdrawal.adminId,
          adminNote: savedWithdrawal.adminNote,
          rejectionReason: savedWithdrawal.rejectionReason,
          requestedAt: savedWithdrawal.requestedAt,
          reviewedAt: savedWithdrawal.reviewedAt,
          processedAt: savedWithdrawal.processedAt,
          completedAt: savedWithdrawal.completedAt,
          updatedAt: savedWithdrawal.updatedAt,
          wallet:
            dto.status === WithdrawalStatus.REJECTED ||
            dto.status === WithdrawalStatus.FAILED
              ? {
                  id: wallet.id,
                  balance: wallet.balance,
                  currency: wallet.currency,
                }
              : undefined,
        },
      };
    });
  }
  async findOneForAdmin(withdrawId: number) {
    if (!Number.isInteger(withdrawId) || withdrawId <= 0) {
      throw new BadRequestException(WithDrawMessages.INVALID_WITHDRAWAL_ID);
    }

    // ==================== FIND WITHDRAWAL ====================

    const withdrawal = await this.withdrawalRepository
      .createQueryBuilder('withdrawal')
      .leftJoinAndSelect('withdrawal.user', 'user')
      .leftJoinAndSelect('withdrawal.admin', 'admin')
      .where('withdrawal.id = :withdrawId', { withdrawId })
      .getOne();

    if (!withdrawal) {
      throw new NotFoundException(WithDrawMessages.WITHDRAWAL_NOT_FOUND);
    }

    // ==================== FIND WALLET ====================

    const wallet = await this.withdrawalRepository.manager
      .getRepository(Wallet)
      .findOne({
        where: {
          id: withdrawal.walletId,
        },
      });

    if (!wallet) {
      throw new NotFoundException(WithDrawMessages.WALLET_NOT_FOUND);
    }

    // ==================== FIND TRANSACTIONS ====================

    const transactions = await this.withdrawalRepository.manager
      .getRepository(WalletTransaction)
      .createQueryBuilder('transaction')
      .where('transaction.walletId = :walletId', {
        walletId: withdrawal.walletId,
      })
      .andWhere('transaction.referenceId = :referenceId', {
        referenceId: String(withdrawal.id),
      })
      .getMany();

    const withdrawalTransaction = transactions.find(
      (transaction) => transaction.type === WalletTransactionType.WITHDRAWAL,
    );

    const refundTransaction = transactions.find(
      (transaction) => transaction.type === WalletTransactionType.REFUND,
    );

    // ==================== RESPONSE ====================

    return {
      message: WithDrawMessages.FIND_ONE_FOR_ADMIN_SUCCESS,

      data: {
        withdrawal: {
          id: withdrawal.id,
          withdrawalCode: withdrawal.withdrawalCode,
          userId: withdrawal.userId,
          walletId: withdrawal.walletId,
          amount: withdrawal.amount,
          currency: withdrawal.currency,
          shebaNumber: withdrawal.shebaNumber,
          accountHolderName: withdrawal.accountHolderName,
          status: withdrawal.status,

          adminId: withdrawal.adminId,
          adminNote: withdrawal.adminNote,
          rejectionReason: withdrawal.rejectionReason,

          requestedAt: withdrawal.requestedAt,
          reviewedAt: withdrawal.reviewedAt,
          processedAt: withdrawal.processedAt,
          completedAt: withdrawal.completedAt,
          updatedAt: withdrawal.updatedAt,
        },

        user: withdrawal.user
          ? {
              id: withdrawal.user.id,
              firstName: withdrawal.user.firstName,
              lastName: withdrawal.user.lastName,
              phoneNumber: withdrawal.user.phoneNumber,
              email: withdrawal.user.email,
              username: withdrawal.user.username,
            }
          : null,

        admin: withdrawal.admin
          ? {
              id: withdrawal.admin.id,
              firstName: withdrawal.admin.firstName,
              lastName: withdrawal.admin.lastName,
              phoneNumber: withdrawal.admin.phoneNumber,
              email: withdrawal.admin.email,
              username: withdrawal.admin.username,
            }
          : null,

        wallet: {
          id: wallet.id,
          userId: wallet.userId,
          balance: wallet.balance,
          currency: wallet.currency,
          isActive: wallet.isActive,
        },

        transactions: {
          withdrawal: withdrawalTransaction
            ? {
                id: withdrawalTransaction.id,
                type: withdrawalTransaction.type,
                amount: withdrawalTransaction.amount,
                balanceBefore: withdrawalTransaction.balanceBefore,
                balanceAfter: withdrawalTransaction.balanceAfter,
                status: withdrawalTransaction.status,
                description: withdrawalTransaction.description,
                referenceId: withdrawalTransaction.referenceId,
              }
            : null,

          refund: refundTransaction
            ? {
                id: refundTransaction.id,
                type: refundTransaction.type,
                amount: refundTransaction.amount,
                balanceBefore: refundTransaction.balanceBefore,
                balanceAfter: refundTransaction.balanceAfter,
                status: refundTransaction.status,
                description: refundTransaction.description,
                referenceId: refundTransaction.referenceId,
              }
            : null,
        },
      },
    };
  }
}
