import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsPositive,
} from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({
    example: 12,
    description: 'شناسه پرواز',
  })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  flightId: number;

  @ApiProperty({
    example: [3, 5],
    description: 'شناسه مسافران انتخاب‌شده',
    type: [Number],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  passengerIds: number[];
}