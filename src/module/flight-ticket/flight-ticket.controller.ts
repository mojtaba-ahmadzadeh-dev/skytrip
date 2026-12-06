import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { FlightTicketService } from './flight-ticket.service.js';
import { FlightTicketQueryDto } from './dto/flight-ticket.dto.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';

@ApiTags('Flight Ticket')
@UseGuards(RbacGuard)
@Controller('flight-ticket')
export class FlightTicketController {
  constructor(private readonly flightTicketService: FlightTicketService) {}

  @Get('my-tickets')
  @Permissions(PermissionsList.FIND_MY_TICKETS)
  async findMyTickets(@Query() query: FlightTicketQueryDto) {
    return this.flightTicketService.findMyTickets(query);
  }

  @Get('my-tickets/:id')
  @Permissions(PermissionsList.FIND_MY_TICKETS)
  async findMyTicketById(@Param('id', ParseIntPipe) id: number) {
    return this.flightTicketService.findMyTicketById(id);
  }

  @Get('list')
  @Permissions(PermissionsList.FIND_ALL_FLIGHT_TICKETS)
  async findAll(@Query() query: FlightTicketQueryDto) {
    return this.flightTicketService.findAll(query);
  }

  @Get(':id')
  @Permissions(PermissionsList.FIND_FLIGHT_TICKET)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.flightTicketService.findOne(id);
  }
}
