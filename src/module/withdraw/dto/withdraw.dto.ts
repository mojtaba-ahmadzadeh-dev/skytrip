import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { WithdrawalStatus } from '../enums/withdrawal-status.enum.js';

export class CreateWithdrawalDto {
  @ApiProperty({
    example: '200000',
    description: 'مبلغ برداشت به ریال؛ عدد صحیح و مثبت',
  })
  @IsString()
  @Matches(/^[1-9]\d{0,19}$/, {
    message: 'مبلغ برداشت باید یک عدد صحیح مثبت باشد.',
  })
  amount: string;

  @ApiProperty({
    example: 'IR490000000000000000000000',
    description: 'شماره شبای حساب مقصد بدون فاصله',
  })
  @IsString()
  @Matches(/^IR\d{24}$/, {
    message: 'شماره شبا باید با IR شروع شده و ۲۴ رقم داشته باشد.',
  })
  shebaNumber: string;

  @ApiProperty({
    example: 'Test User',
    description: 'نام صاحب حساب بانکی',
  })
  @IsString()
  @Length(3, 150)
  @Matches(/^[\p{L}\s]+$/u, {
    message: 'نام صاحب حساب معتبر نیست.',
  })
  accountHolderName: string;
}

export class MyWithdrawalsQueryDto {
  @ApiPropertyOptional({
    enum: WithdrawalStatus,
    example: WithdrawalStatus.PENDING,
    description: 'فیلتر بر اساس وضعیت درخواست برداشت',
  })
  @IsOptional()
  @IsEnum(WithdrawalStatus)
  status?: WithdrawalStatus;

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
    description: 'تعداد درخواست‌ها در هر صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}

export class AdminWithdrawalsQueryDto {
  @ApiPropertyOptional({
    enum: WithdrawalStatus,
    description: 'فیلتر بر اساس وضعیت درخواست برداشت',
    example: WithdrawalStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(WithdrawalStatus)
  status?: WithdrawalStatus;

  @ApiPropertyOptional({
    description: 'شناسه کاربر',
    example: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({
    description: 'کد درخواست برداشت',
    example: 'SKYWTH-1796819684710-ABC123',
  })
  @IsOptional()
  @IsString()
  withdrawalCode?: string;

  @ApiPropertyOptional({
    description: 'شماره صفحه',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    description: 'تعداد نتایج در هر صفحه',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}

export class UpdateWithdrawalStatusDto {
  @ApiProperty({
    enum: WithdrawalStatus,
    example: WithdrawalStatus.APPROVED,
    description: 'وضعیت جدید درخواست برداشت',
  })
  @IsEnum(WithdrawalStatus)
  status: WithdrawalStatus;

  @ApiPropertyOptional({
    example: 'درخواست برداشت بررسی شد.',
    description: 'توضیحات ادمین',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;

  @ApiPropertyOptional({
    example: 'اطلاعات حساب بانکی معتبر نیست.',
    description: 'دلیل رد یا ناموفق شدن درخواست',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  rejectionReason?: string;
}