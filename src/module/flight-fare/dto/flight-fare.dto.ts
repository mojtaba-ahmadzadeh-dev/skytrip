import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumberString,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { FlightFareClass } from '../enums/flight-fare.enum.js';
import { Type } from 'class-transformer';

export class CreateFlightFareDto {
  @ApiProperty({ example: 15 })
  @IsInt()
  @IsPositive()
  flightId: number;

  @ApiPropertyOptional({ example: 'ECOJET' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fareName?: string;

  @ApiProperty({ enum: FlightFareClass, example: FlightFareClass.ECONOMY })
  @IsEnum(FlightFareClass)
  fareClass: FlightFareClass;

  @ApiProperty({ example: '35000000.00' })
  @IsNumberString()
  price: string;

  @ApiPropertyOptional({ example: 'IRR', default: 'IRR' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @IsInt()
  @Min(0)
  baggageAllowanceKg?: number;

  @ApiPropertyOptional({ example: 8, default: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  cabinBaggageAllowanceKg?: number;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isRefundable?: boolean;

  @ApiPropertyOptional({ example: 'This fare is non-refundable.' })
  @IsOptional()
  @IsString()
  refundPolicy?: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isChangeable?: boolean;

  @ApiPropertyOptional({ example: 'Changes are allowed with a fee.' })
  @IsOptional()
  @IsString()
  changePolicy?: string;
}

export class FlightFareQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({ example: 12, description: 'Filter by flight ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  flightId?: number;

  @ApiPropertyOptional({ enum: FlightFareClass })
  @IsOptional()
  @IsEnum(FlightFareClass)
  fareClass?: FlightFareClass;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'ECONOMY' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort: 'ASC' | 'DESC' = 'DESC';
}

export class UpdateFlightFareDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  flightId?: number;

  @ApiPropertyOptional({ example: 'Economy Flex' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fareName?: string | null;

  @ApiPropertyOptional({ enum: FlightFareClass })
  @IsOptional()
  @IsEnum(FlightFareClass)
  fareClass?: FlightFareClass;

  @ApiPropertyOptional({ example: '35000000.00' })
  @IsOptional()
  @IsNumberString()
  price?: string;

  @ApiPropertyOptional({ example: 'IRR' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  baggageAllowanceKg?: number;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cabinBaggageAllowanceKg?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isRefundable?: boolean;

  @ApiPropertyOptional({ example: 'Refund allowed with a penalty' })
  @IsOptional()
  @IsString()
  refundPolicy?: string | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isChangeable?: boolean;

  @ApiPropertyOptional({ example: 'Changes allowed with a fee' })
  @IsOptional()
  @IsString()
  changePolicy?: string | null;
}
