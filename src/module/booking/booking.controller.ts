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
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import {
  BookingListQueryDto,
  CreateBookingDto,
  MyBookingsQueryDto,
} from './dto/booking.dto.js';
import { BookingService } from './booking.service.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

@Controller('booking')
@UseGuards(RbacGuard)
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Post('create')
  @Permissions(PermissionsList.CREATE_BOOKING)
  async create(@Body() dto: CreateBookingDto) {
    return this.bookingService.create(dto);
  }

  @Get('my-bookings')
  @Permissions(PermissionsList.FIND_MY_BOOKINGS)
  async findMyBookings(@Query() query: MyBookingsQueryDto) {
    return this.bookingService.findMyBookings(query);
  }

  @Get('list')
  @Permissions(PermissionsList.FIND_BOOKINGS)
  async findAll(@Query() query: BookingListQueryDto) {
    return this.bookingService.findAll(query);
  }

  @Get(':id')
  @Permissions(PermissionsList.FIND_MY_BOOKINGS)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bookingService.findOne(id);
  }

  @Patch('cancel/:id')
  @Permissions(PermissionsList.CANCEL_BOOKING)
  async cancel(@Param('id', ParseIntPipe) id: number) {
    return this.bookingService.cancel(id);
  }
}
