import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { NotificationService } from './notification.service.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { GetMyNotificationsDto } from './dto/notification.dto.js';

@ApiTags('Notification')
@Controller('notification')
@UseGuards(RbacGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('me')
  @Permissions(PermissionsList.FIND_MY_NOTIFICATIONS)
  async findMyNotifications(@Query() dto: GetMyNotificationsDto) {
    return this.notificationService.findMyNotifications(dto);
  }

  @Patch('read/:id')
  @Permissions(PermissionsList.MARK_NOTIFICATION_AS_READ)
  async markAsRead(@Param('id', ParseIntPipe) id: number) {
    return this.notificationService.markAsRead(id);
  }

  @Patch('read-all')
  @Permissions(PermissionsList.MARK_ALL_NOTIFICATIONS_AS_READ)
  async markAllAsRead() {
    return this.notificationService.markAllAsRead();
  }

  @Get('me/unread-count')
  @Permissions(PermissionsList.FIND_MY_UNREAD_NOTIFICATIONS_COUNT)
  async getMyUnreadCount() {
    return this.notificationService.getMyUnreadCount();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionsList.DELETE_MY_NOTIFICATION)
  async deleteMyNotification(@Param('id', ParseIntPipe) id: number) {
    return this.notificationService.deleteMyNotification(id);
  }
}
