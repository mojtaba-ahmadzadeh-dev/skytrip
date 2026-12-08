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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TicketCancellationService } from './ticket-cancellation.service.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

import {
  CreateTicketCancellationDto,
  RejectTicketCancellationDto,
  TicketCancellationQueryDto,
} from './dto/ticket-cancellation.dto.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';

@ApiTags('Ticket Cancellation')
@ApiBearerAuth()
@Controller('ticket-cancellation')
@UseGuards(RbacGuard)
export class TicketCancellationController {
  constructor(
    private readonly ticketCancellationService: TicketCancellationService,
  ) {}

  @Post('create')
  @Permissions(PermissionsList.TICKET_CANCELLATION_CREATE)
  create(@Body() dto: CreateTicketCancellationDto) {
    return this.ticketCancellationService.create(dto);
  }

  @Patch('approve/:id')
  @Permissions(PermissionsList.TICKET_CANCELLATION_APPROVE)
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.ticketCancellationService.approve(id);
  }

  @Patch('reject/:id')
  @Permissions(PermissionsList.TICKET_CANCELLATION_REJECT)
  rejects(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectTicketCancellationDto,
  ) {
    return this.ticketCancellationService.reject(id, dto);
  }

  @Get('list')
  @Permissions(PermissionsList.TICKET_CANCELLATION_READ_ALL)
  findAll(@Query() query: TicketCancellationQueryDto) {
    return this.ticketCancellationService.findAll(query);
  }

  @Get('my-requests')
  @Permissions(PermissionsList.TICKET_CANCELLATION_READ_MY)
  findMyRequests(@Query() query: TicketCancellationQueryDto) {
    return this.ticketCancellationService.findMyRequests(query);
  }

  @Get(':id')
  @Permissions(PermissionsList.TICKET_CANCELLATION_READ)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ticketCancellationService.findOne(id);
  }

  @Get('my-requests/:id')
  @Permissions(PermissionsList.TICKET_CANCELLATION_READ_MY)
  findMyRequest(@Param('id', ParseIntPipe) id: number) {
    return this.ticketCancellationService.findMyRequest(id);
  }

  @Get(':ticketId/quote')
  @Permissions(PermissionsList.TICKET_CANCELLATION_READ_MY)
  quote(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.ticketCancellationService.quote(ticketId);
  }
}
