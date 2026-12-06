import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { FlightTicketStatus } from '../enums/flight-ticket-status.enum.js';

export class FlightTicketQueryDto {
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
    description: 'تعداد بلیت در هر صفحه',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({
    description: 'وضعیت بلیت',
    enum: FlightTicketStatus,
    example: FlightTicketStatus.ISSUED,
  })
  @IsOptional()
  @IsEnum(FlightTicketStatus)
  status?: FlightTicketStatus;
}