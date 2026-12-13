import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { REQUEST } from '@nestjs/core';
import { Inject } from '@nestjs/common';
import { Repository } from 'typeorm';
import type { Request } from 'express';

import { Notification } from './entities/notification.entity.js';
import { NotificationStatus } from './enums/notification-status.enum.js';
import { GetMyNotificationsDto } from './dto/notification.dto.js';
import { NotificationMessages } from '../../common/enums/message.enum.js';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,

    @Inject(REQUEST)
    private readonly request: Request & {
      user?: { id?: number; sub?: number };
    },
  ) {}

  async findMyNotifications(dto: GetMyNotificationsDto) {
    const requestUser = this.request.user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        NotificationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId });

    if (dto.status) {
      queryBuilder.andWhere('notification.status = :status', {
        status: dto.status,
      });
    }

    queryBuilder
      .orderBy('notification.createdAt', 'DESC')
      .addOrderBy('notification.id', 'DESC')
      .skip(skip)
      .take(limit);

    const [notifications, total] = await queryBuilder.getManyAndCount();

    const unreadCount = await this.notificationRepository.count({
      where: {
        userId,
        status: NotificationStatus.UNREAD,
      },
    });

    return {
      message: NotificationMessages.MY_NOTIFICATIONS_RETRIEVED,
      data: notifications,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
      summary: {
        unreadCount,
      },
    };
  }
  async markAsRead(notificationId: number) {
    const requestUser = this.request.user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        NotificationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      throw new BadRequestException(
        NotificationMessages.INVALID_NOTIFICATION_ID,
      );
    }

    const notification = await this.notificationRepository.findOne({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      throw new NotFoundException(NotificationMessages.NOTIFICATION_NOT_FOUND);
    }

    if (notification.status === NotificationStatus.READ) {
      return {
        message: NotificationMessages.NOTIFICATION_ALREADY_READ,
        data: notification,
      };
    }

    notification.status = NotificationStatus.READ;
    notification.readAt = new Date();

    const updatedNotification =
      await this.notificationRepository.save(notification);

    return {
      message: NotificationMessages.NOTIFICATION_MARKED_AS_READ,
      data: updatedNotification,
    };
  }
  async markAllAsRead() {
    const requestUser = this.request.user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        NotificationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const readAt = new Date();

    const result = await this.notificationRepository
      .createQueryBuilder()
      .update(Notification)
      .set({
        status: NotificationStatus.READ,
        readAt,
      })
      .where('"userId" = :userId', { userId })
      .andWhere('status = :status', {
        status: NotificationStatus.UNREAD,
      })
      .execute();

    return {
      message: NotificationMessages.ALL_NOTIFICATIONS_MARKED_AS_READ,
      data: {
        affected: result.affected ?? 0,
        status: NotificationStatus.READ,
        readAt,
      },
    };
  }
  async getMyUnreadCount() {
    const requestUser = this.request.user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        NotificationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    const unreadCount = await this.notificationRepository.count({
      where: {
        userId,
        status: NotificationStatus.UNREAD,
      },
    });

    return {
      message: NotificationMessages.UNREAD_COUNT_RETRIEVED,
      data: {
        unreadCount,
      },
    };
  }
  async deleteMyNotification(notificationId: number) {
    const requestUser = this.request.user;

    const userId = Number(requestUser?.sub ?? requestUser?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException(
        NotificationMessages.USER_NOT_AUTHENTICATED,
      );
    }

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      throw new BadRequestException(
        NotificationMessages.INVALID_NOTIFICATION_ID,
      );
    }

    const notification = await this.notificationRepository.findOne({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      throw new NotFoundException(NotificationMessages.NOTIFICATION_NOT_FOUND);
    }

    await this.notificationRepository.softRemove(notification);

    return {
      message: NotificationMessages.NOTIFICATION_DELETED,
      data: {
        id: notification.id,
        title: notification.title,
        status: notification.status,
        deletedAt: notification.deletedAt,
      },
    };
  }
}
