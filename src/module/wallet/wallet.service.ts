import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Scope,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';
import { Repository } from 'typeorm';
import type { Request } from 'express';
import { Wallet } from './entities/wallet.entity.js';
import { WalletMessages } from '../../common/enums/message.enum.js';

@Injectable({ scope: Scope.REQUEST })
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,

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
}
