import {
  Controller,
  Get,
  Post,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import { PaymentService } from './payment.service.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';

@Controller('payment')
@UseGuards(RbacGuard)
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
  ) {}

  @Post('gateway/:bookingId')
  @Permissions(PermissionsList.CREATE_PAYMENT)
  async getGatewayUrl(
    @Param('bookingId', ParseIntPipe) bookingId: number,
  ) {
    return this.paymentService.getGatewayUrl(bookingId);
  }

  @Get('verify')
  async verify(
    @Query('Authority') authority: string,
    @Query('Status') status: string,
  ) {
    return this.paymentService.verify(authority, status);
  }
}