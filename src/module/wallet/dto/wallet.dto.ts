import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { WalletTransactionType } from '../enums/wallet-transaction-type.enum.js';
import { WalletTransactionStatus } from '../enums/wallet-transaction-status.enum.js';

export class WalletTransactionQueryDto {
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
    description: 'تعداد تراکنش در هر صفحه',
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
    description: 'نوع تراکنش',
    enum: WalletTransactionType,
    example: WalletTransactionType.DEPOSIT,
  })
  @IsOptional()
  @IsEnum(WalletTransactionType)
  type?: WalletTransactionType;

  @ApiPropertyOptional({
    description: 'وضعیت تراکنش',
    enum: WalletTransactionStatus,
    example: WalletTransactionStatus.SUCCESS,
  })
  @IsOptional()
  @IsEnum(WalletTransactionStatus)
  status?: WalletTransactionStatus;
}

export class AdminWalletTransactionQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  walletId?: number;

  @IsOptional()
  @IsEnum(WalletTransactionType)
  type?: WalletTransactionType;

  @IsOptional()
  @IsEnum(WalletTransactionStatus)
  status?: WalletTransactionStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}

export class AdminWalletDepositDto {
  @ApiProperty({
    example: '200000',
    description: 'مبلغ شارژ کیف پول به ریال (عدد صحیح و بزرگ‌تر از صفر)',
  })
  @IsString()
  @Matches(/^[1-9]\d{0,19}$/, {
    message: 'مبلغ شارژ باید یک عدد صحیح مثبت باشد.',
  })
  amount: string;

  @ApiPropertyOptional({
    example: 'شارژ دستی کیف پول توسط مدیریت',
    description: 'توضیحات مربوط به شارژ کیف پول',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
