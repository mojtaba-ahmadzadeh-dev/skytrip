import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { WithdrawalService } from './withdraw.service.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import {
  AdminWithdrawalsQueryDto,
  CreateWithdrawalDto,
  MyWithdrawalsQueryDto,
  UpdateWithdrawalStatusDto,
} from './dto/withdraw.dto.js';
import { Res } from '@nestjs/common';
import type { Response } from 'express';

@ApiTags('Withdrawal')
@ApiBearerAuth()
@Controller('withdrawal')
@UseGuards(RbacGuard)
export class WithdrawalController {
  constructor(private readonly withdrawalService: WithdrawalService) {}

  @Post('create')
  @Permissions(PermissionsList.CREATE_WITHDRAWAL)
  createWithdrawal(@Body() dto: CreateWithdrawalDto) {
    return this.withdrawalService.createWithdrawal(dto);
  }

  @Get('me')
  @Permissions(PermissionsList.FIND_MY_WITHDRAWALS)
  findMyWithdrawals(@Query() query: MyWithdrawalsQueryDto) {
    return this.withdrawalService.findMyWithdrawals(query);
  }

  @Get('admin/withdrawals')
  @Permissions(PermissionsList.FIND_ALL_WITHDRAWALS)
  findAllForAdmin(@Query() query: AdminWithdrawalsQueryDto) {
    return this.withdrawalService.findAllForAdmin(query);
  }

  @Get('admin/export-excel')
  @Permissions(PermissionsList.FIND_ALL_WITHDRAWALS)
  async exportWithdrawalsExcel(
    @Query() query: AdminWithdrawalsQueryDto,
    @Res() response: Response,
  ) {
    const buffer = await this.withdrawalService.exportExcel(query);

    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    response.setHeader(
      'Content-Disposition',
      'attachment; filename="skytrip-withdrawals.xlsx"',
    );

    response.setHeader('Content-Length', buffer.length);

    return response.end(buffer);
  }

  @Patch('admin-status/:withdrawId')
  @Permissions(PermissionsList.UPDATE_WITHDRAWAL_STATUS)
  updateAdminStatus(
    @Param('withdrawId', ParseIntPipe) withdrawId: number,
    @Body() dto: UpdateWithdrawalStatusDto,
  ) {
    return this.withdrawalService.updateAdminStatus(withdrawId, dto);
  }

  @Get('admin/withdraw/:withdrawId')
  @Permissions(PermissionsList.FIND_ALL_WITHDRAWALS)
  findOneForAdmin(@Param('withdrawId', ParseIntPipe) withdrawId: number) {
    return this.withdrawalService.findOneForAdmin(withdrawId);
  }
}
