import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationService } from './notification.service.js';
import { NotificationController } from './notification.controller.js';
import { Notification } from './entities/notification.entity.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Notification]), UserModule],
  controllers: [NotificationController],
  providers: [NotificationService, JwtService],
  exports: [NotificationService],
})
export class NotificationModule {}
