import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { WalletService } from './wallet.service.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import {
  AdminWalletDepositDto,
  AdminWalletTransactionQueryDto,
  WalletTransactionQueryDto,
} from './dto/wallet.dto.js';

@Controller('wallet')
@UseGuards(RbacGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  @Permissions(PermissionsList.FIND_MY_WALLET)
  findMyWallet() {
    return this.walletService.findMyWallet();
  }

  @Get('transaction')
  @Permissions(PermissionsList.FIND_MY_WALLET_TRANSACTIONS)
  findMyTransactions(@Query() query: WalletTransactionQueryDto) {
    return this.walletService.findMyTransactions(query);
  }

  @Get('admin/transaction')
  @Permissions(PermissionsList.FIND_ALL_WALLET_TRANSACTIONS)
  findAllTransactions(@Query() query: AdminWalletTransactionQueryDto) {
    return this.walletService.findAllTransactions(query);
  }

  @Post('admin-deposit/:userId')
  @Permissions(PermissionsList.ADMIN_DEPOSIT_WALLET)
  adminDeposit(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: AdminWalletDepositDto,
  ) {
    return this.walletService.adminDeposit(userId, dto);
  }
}
