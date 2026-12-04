import {
  IsArray,
  ArrayNotEmpty,
  ArrayUnique,
  IsInt,
  IsPositive,
  IsOptional,
  Min,
  Max,
  IsEnum,
  MaxLength,
  IsString,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { BookingStatus } from '../enums/booking-status.enum.js';

export class CreateBookingDto {
  @ApiProperty({
    description: 'شناسه پرواز',
    example: 1,
    type: Number,
  })
  @IsInt()
  @IsPositive()
  flightId: number;

  @ApiProperty({
    description: 'شناسه نرخ پرواز',
    example: 2,
    type: Number,
  })
  @IsInt()
  @IsPositive()
  flightFareId: number;

  @ApiProperty({
    description: 'شناسه مسافران انتخاب‌شده',
    example: [1, 2],
    type: [Number],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  passengerIds: number[];
}

export class MyBookingsQueryDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'شماره صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    description: 'تعداد رزروها در هر صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({
    enum: BookingStatus,
    example: BookingStatus.PENDING,
    description: 'فیلتر بر اساس وضعیت رزرو',
  })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;
}

export class BookingListQueryDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'شماره صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    description: 'تعداد رزروها در هر صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({
    enum: BookingStatus,
    description: 'فیلتر بر اساس وضعیت رزرو',
  })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional({
    example: 2,
    description: 'فیلتر بر اساس شناسه کاربر',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'فیلتر بر اساس شناسه پرواز',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  flightId?: number;

  @ApiPropertyOptional({
    example: 'SKYMX97WP5GBE4B89',
    description: 'جستجو بر اساس کد رزرو',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  bookingCode?: string;
}