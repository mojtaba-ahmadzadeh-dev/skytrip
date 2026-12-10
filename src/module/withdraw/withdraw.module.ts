import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Withdrawal } from './entities/withdraw.entity.js';
import { WithdrawalController } from './withdraw.controller.js';
import { WithdrawalService } from './withdraw.service.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Withdrawal]), UserModule],
  controllers: [WithdrawalController],
  providers: [WithdrawalService, JwtService],
  exports: [WithdrawalService],
})
export class WithdrawalModule {}
