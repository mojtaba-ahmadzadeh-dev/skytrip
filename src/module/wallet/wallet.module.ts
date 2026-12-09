import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wallet } from './entities/wallet.entity.js';
import { WalletService } from './wallet.service.js';
import { WalletController } from './wallet.controller.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';
import { WalletTransaction } from './entities/wallet-transaction.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Wallet, WalletTransaction]),
    UserModule
  ],
  controllers: [WalletController],
  providers: [WalletService, JwtService],
  exports: [WalletService],
})
export class WalletModule {}
