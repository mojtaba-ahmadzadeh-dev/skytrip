import { Controller, Get, UseGuards } from '@nestjs/common';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { WalletService } from './wallet.service.js';

@Controller('wallet')
@UseGuards(RbacGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  findMyWallet() {
    return this.walletService.findMyWallet();
  }
}
