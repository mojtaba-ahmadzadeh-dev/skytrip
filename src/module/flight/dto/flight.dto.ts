import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FlightSort } from '../enums/flight-sort.enum.js';

export class CreateFlightDto {
  @ApiProperty({
    description: 'شماره پرواز',
    example: 'IR401',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MaxLength(20)
  flightNumber: string;

  @ApiProperty({
    description: 'شناسه ایرلاین',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  airlineId: number;

  @ApiProperty({
    description: 'شناسه مدل هواپیما',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  aircraftId: number;

  @ApiProperty({
    description: 'شناسه فرودگاه مبدأ',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  originAirportId: number;

  @ApiProperty({
    description: 'شناسه فرودگاه مقصد',
    example: 2,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  destinationAirportId: number;

  @ApiProperty({
    description: 'تاریخ و ساعت حرکت با فرمت ISO 8601',
    example: '2027-01-15T08:30:00+03:30',
    type: String,
    format: 'date-time',
  })
  @Type(() => Date)
  @IsDate()
  departureAt: Date;

  @ApiProperty({
    description: 'تاریخ و ساعت رسیدن با فرمت ISO 8601',
    example: '2027-01-15T10:00:00+03:30',
    type: String,
    format: 'date-time',
  })
  @Type(() => Date)
  @IsDate()
  arrivalAt: Date;

  @ApiPropertyOptional({
    description: 'توضیحات پرواز',
    example: 'پرواز مستقیم تهران به مشهد',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class FlightQueryDto {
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
  page: number = 1;

  @ApiPropertyOptional({
    description: 'تعداد پرواز در هر صفحه',
    example: 20,
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({
    description: 'ترتیب نمایش پروازها',
    enum: FlightSort,
    example: FlightSort.DESC,
    default: FlightSort.DESC,
  })
  @IsOptional()
  @IsEnum(FlightSort)
  sort: FlightSort = FlightSort.DESC;
}

export class UpdateFlightDto extends PartialType(CreateFlightDto) {}