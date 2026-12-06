import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  Max,
  Min,
  NotEquals,
} from 'class-validator';
import { FlightFareClass } from '../../flight-fare/enums/flight-fare.enum.js';
import { FlightSearchSort } from '../enums/flight-search-sort.enum.js';

export class FlightSearchQueryDto {
  @ApiProperty({
    description: 'شناسه فرودگاه مبدأ',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  originAirportId: number;

  @ApiProperty({
    description: 'شناسه فرودگاه مقصد',
    example: 2,
  })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @NotEquals(1, {
    message: 'مبدأ و مقصد پرواز نمی‌توانند یکسان باشند.',
  })
  destinationAirportId: number;

  @ApiProperty({
    description: 'تاریخ حرکت پرواز',
    example: '2027-01-15',
  })
  @IsDateString()
  departureDate: string;

  @ApiPropertyOptional({
    description: 'تعداد بزرگسالان',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  adults: number = 1;

  @ApiPropertyOptional({
    description: 'تعداد کودکان',
    example: 0,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  children: number = 0;

  @ApiPropertyOptional({
    description: 'تعداد نوزادان',
    example: 0,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  infants: number = 0;

  @ApiPropertyOptional({
    description: 'کلاس پروازی',
    enum: FlightFareClass,
    example: FlightFareClass.ECONOMY,
  })
  @IsOptional()
  @IsEnum(FlightFareClass)
  fareClass?: FlightFareClass;

  @ApiPropertyOptional({
    description: 'شناسه ایرلاین',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  airlineId?: number;

  @ApiPropertyOptional({
    description: 'حداقل قیمت به ریال',
    example: 1000000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({
    description: 'حداکثر قیمت به ریال',
    example: 50000000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({
    description: 'مرتب‌سازی نتایج',
    enum: FlightSearchSort,
    example: FlightSearchSort.CHEAPEST,
  })
  @IsOptional()
  @IsEnum(FlightSearchSort)
  sort?: FlightSearchSort;
}
