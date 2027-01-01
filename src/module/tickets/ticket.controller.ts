import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Delete,
} from '@nestjs/common';
import { TicketsService } from './tickets.service.js';
import {
  CreateTicketDto,
  UpdateTicketDto,
  UpdateTicketPriorityDto,
  UpdateTicketStatusDto,
} from './dto/ticket.dto.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';

@Controller('tickets')
@UseGuards(RbacGuard)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post('create')
  @Permissions(PermissionsList.CREATE_TICKET)
  async create(@Body() createTicketDto: CreateTicketDto) {
    return this.ticketsService.create(createTicketDto);
  }

  @Get('admin/all')
  async findAll() {
    return this.ticketsService.findAll();
  }

  @Get('my-tickets')
  async findMyTickets() {
    return this.ticketsService.findMyTickets();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ticketsService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTicketDto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(id, updateTicketDto);
  }

  @Patch('status/:id')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTicketStatusDto: UpdateTicketStatusDto,
  ) {
    return this.ticketsService.updateStatus(id, updateTicketStatusDto);
  }

  @Patch('priority/:id')
  async updatePriority(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTicketPriorityDto: UpdateTicketPriorityDto,
  ) {
    return this.ticketsService.updatePriority(id, updateTicketPriorityDto);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.ticketsService.remove(id);
  }

  @Patch(':id/close')
  async close(@Param('id', ParseIntPipe) id: number) {
    return this.ticketsService.close(id);
  }
}
