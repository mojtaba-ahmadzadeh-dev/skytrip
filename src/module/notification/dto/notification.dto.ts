
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

import { NotificationStatus } from '../enums/notification-status.enum.js';

export class GetMyNotificationsDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'شماره صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    description: 'تعداد نوتیفیکیشن در هر صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    enum: NotificationStatus,
    example: NotificationStatus.UNREAD,
    description: 'فیلتر بر اساس وضعیت خوانده شدن',
  })
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;
}
