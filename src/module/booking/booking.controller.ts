import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import { CreateBookingDto } from './dto/booking.dto.js';
import { BookingService } from './booking.service.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

@Controller('booking')
@UseGuards(RbacGuard)
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}
  // @Post('create')
  // @Permissions(PermissionsList.CREATE_BOOKING)
  // create(@Body() dto: CreateBookingDto) {
  //   return this.bookingService.create(dto);
  // }
}
