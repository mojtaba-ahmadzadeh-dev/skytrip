import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TicketCancellationStatus } from '../enums/ticket-cancellation-status.enum.js';

export class CreateTicketCancellationDto {
  @ApiProperty({
    description: 'شناسه بلیت پرواز',
    example: 12,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  flightTicketId: number;

  @ApiProperty({
    description: 'دلیل درخواست لغو بلیت',
    example: 'به دلیل تغییر برنامه سفر، امکان استفاده از بلیت را ندارم.',
    minLength: 5,
    maxLength: 1000,
  })
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  reason: string;
}

export class RejectTicketCancellationDto {
  @ApiProperty({
    description: 'دلیل رد درخواست لغو بلیت',
    example: 'این بلیت طبق قوانین شرکت هواپیمایی غیرقابل استرداد است.',
    minLength: 5,
    maxLength: 1000,
  })
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  rejectionReason: string;
}

export class TicketCancellationQueryDto {
  @ApiPropertyOptional({
    description: 'شماره صفحه',
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'تعداد درخواست‌ها در هر صفحه',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'فیلتر بر اساس وضعیت درخواست لغو',
    enum: TicketCancellationStatus,
    example: TicketCancellationStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(TicketCancellationStatus)
  status?: TicketCancellationStatus;
}
