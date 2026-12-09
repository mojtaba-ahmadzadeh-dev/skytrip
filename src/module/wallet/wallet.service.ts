import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Scope,
  Inject,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';
import { Repository } from 'typeorm';
import type { Request } from 'express';
import { Wallet } from './entities/wallet.entity.js';
import { WalletMessages } from '../../common/enums/message.enum.js';
import { WalletTransaction } from './entities/wallet-transaction.entity.js';
import {
  AdminWalletDepositDto,
  AdminWalletTransactionQueryDto,
  WalletTransactionQueryDto,
} from './dto/wallet.dto.js';
import { WalletTransactionType } from './enums/wallet-transaction-type.enum.js';
import { WalletTransactionStatus } from './enums/wallet-transaction-status.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    @InjectRepository(WalletTransaction)
    private readonly walletTransactionRepository: Repository<WalletTransaction>,
    @Inject(REQUEST)
    private readonly request: Request,
  ) {}

  async findMyWallet() {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(WalletMessages.USER_NOT_AUTHENTICATED);
    }

    const wallet = await this.walletRepository.findOne({
      where: {
        userId,
      },
      select: {
        id: true,
        userId: true,
        balance: true,
        currency: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException(WalletMessages.WALLET_NOT_FOUND);
    }

    return {
      message: WalletMessages.FIND_MY_WALLET_SUCCESS,
      data: wallet,
    };
  }
  async findMyTransactions(query: WalletTransactionQueryDto) {
    const userId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(WalletMessages.USER_NOT_AUTHENTICATED);
    }

    // Find the authenticated user's wallet.
    const wallet = await this.walletRepository.findOne({
      where: {
        userId,
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!wallet) {
      throw new NotFoundException(WalletMessages.WALLET_NOT_FOUND);
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.walletTransactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.walletId = :walletId', {
        walletId: wallet.id,
      });

    // Filter by transaction type.
    if (query.type) {
      queryBuilder.andWhere('transaction.type = :type', {
        type: query.type,
      });
    }

    // Filter by transaction status.
    if (query.status) {
      queryBuilder.andWhere('transaction.status = :status', {
        status: query.status,
      });
    }

    const [transactions, total] = await queryBuilder
      .orderBy('transaction.created_at', 'DESC')
      .addOrderBy('transaction.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      message: WalletMessages.FIND_MY_TRANSACTIONS_SUCCESS,
      data: transactions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findAllTransactions(query: AdminWalletTransactionQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const queryBuilder = this.walletTransactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.wallet', 'wallet');

    // Filter by user ID.
    if (query.userId) {
      queryBuilder.andWhere('wallet.userId = :userId', {
        userId: query.userId,
      });
    }

    // Filter by wallet ID.
    if (query.walletId) {
      queryBuilder.andWhere('transaction.walletId = :walletId', {
        walletId: query.walletId,
      });
    }

    // Filter by transaction type.
    if (query.type) {
      queryBuilder.andWhere('transaction.type = :type', {
        type: query.type,
      });
    }

    // Filter by transaction status.
    if (query.status) {
      queryBuilder.andWhere('transaction.status = :status', {
        status: query.status,
      });
    }

    const [transactions, total] = await queryBuilder
      .orderBy('transaction.createdAt', 'DESC')
      .addOrderBy('transaction.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      message: WalletMessages.FIND_ALL_TRANSACTIONS_SUCCESS,
      data: transactions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async adminDeposit(userId: number, dto: AdminWalletDepositDto) {
    const adminId = Number(this.request.user?.id ?? this.request.user?.sub);

    if (!Number.isInteger(adminId) || adminId <= 0) {
      throw new UnauthorizedException(WalletMessages.USER_NOT_AUTHENTICATED);
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException(WalletMessages.INVALID_USER_ID);
    }

    if (!/^[1-9]\d{0,19}$/.test(dto.amount)) {
      throw new BadRequestException(WalletMessages.INVALID_DEPOSIT_AMOUNT);
    }

    const amount = BigInt(dto.amount);
    const maxBalance = 10n ** 20n - 1n;

    if (amount > maxBalance) {
      throw new BadRequestException(WalletMessages.INVALID_DEPOSIT_AMOUNT);
    }

    return this.walletRepository.manager.transaction(async (manager) => {
      const walletRepository = manager.getRepository(Wallet);

      const walletTransactionRepository =
        manager.getRepository(WalletTransaction);

      // 1. Find and lock user's wallet.
      const wallet = await walletRepository.findOne({
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) {
        throw new NotFoundException(WalletMessages.WALLET_NOT_FOUND);
      }

      // 2. Check wallet status.
      if (!wallet.isActive) {
        throw new ConflictException(WalletMessages.WALLET_INACTIVE);
      }

      // 3. Validate current balance.
      if (!/^\d+$/.test(wallet.balance)) {
        throw new ConflictException(WalletMessages.WALLET_BALANCE_INVALID);
      }

      const balanceBefore = BigInt(wallet.balance);
      const balanceAfter = balanceBefore + amount;

      // 4. Prevent numeric(20,0) overflow.
      if (balanceAfter > maxBalance) {
        throw new BadRequestException(
          WalletMessages.WALLET_BALANCE_LIMIT_EXCEEDED,
        );
      }

      const now = new Date();

      // 5. Update wallet balance.
      wallet.balance = balanceAfter.toString();

      await walletRepository.save(wallet);

      // 6. Create wallet transaction.
      const transaction = walletTransactionRepository.create({
        walletId: wallet.id,
        type: WalletTransactionType.DEPOSIT,
        amount: amount.toString(),
        balanceBefore: balanceBefore.toString(),
        balanceAfter: balanceAfter.toString(),
        status: WalletTransactionStatus.SUCCESS,
        description:
          dto.description?.trim() || `Manual deposit by admin #${adminId}`,
        referenceId: null,
      });

      const savedTransaction =
        await walletTransactionRepository.save(transaction);

      // 7. Return result.
      return {
        message: WalletMessages.ADMIN_DEPOSIT_SUCCESS,
        data: {
          wallet: {
            id: wallet.id,
            userId: wallet.userId,
            balance: wallet.balance,
            currency: wallet.currency,
          },
          transaction: {
            id: savedTransaction.id,
            type: savedTransaction.type,
            amount: savedTransaction.amount,
            balanceBefore: savedTransaction.balanceBefore,
            balanceAfter: savedTransaction.balanceAfter,
            status: savedTransaction.status,
            description: savedTransaction.description,
            createdAt: savedTransaction.createdAt,
          },
          performedBy: adminId,
        },
      };
    });
  }
}
