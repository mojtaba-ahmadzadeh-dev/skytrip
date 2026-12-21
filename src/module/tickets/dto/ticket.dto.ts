import { IsString, IsNotEmpty, IsEnum, MaxLength } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { TicketPriority, TicketStatus } from '../enums/ticket.enums.js';

export class CreateTicketDto {
  @ApiProperty({
    description: 'عنوان تیکت',
    example: 'مشکل در پرداخت',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiProperty({
    description: 'توضیحات کامل درباره مشکل یا درخواست',
    example: 'من در هنگام پرداخت با مشکل مواجه شده‌ام.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'اولویت تیکت',
    enum: TicketPriority,
    example: TicketPriority.HIGH,
    default: TicketPriority.MEDIUM,
  })
  @IsEnum(TicketPriority)
  priority: TicketPriority;
}

export class UpdateTicketStatusDto {
  @ApiProperty({
    description: 'وضعیت جدید تیکت',
    enum: TicketStatus,
    example: TicketStatus.IN_PROGRESS,
  })
  @IsEnum(TicketStatus, {
    message: 'وضعیت انتخاب‌شده معتبر نیست.',
  })
  status: TicketStatus;
}

export class UpdateTicketPriorityDto {
  @ApiProperty({
    description: 'اولویت جدید تیکت',
    enum: TicketPriority,
    example: TicketPriority.HIGH,
  })
  @IsEnum(TicketPriority, {
    message: 'اولویت انتخاب‌شده معتبر نیست.',
  })
  priority: TicketPriority;
}

export class UpdateTicketDto extends PartialType(CreateTicketDto) {}
