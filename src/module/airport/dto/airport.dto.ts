import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
    IsBoolean,
    IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateAirportDto {
  @ApiProperty({
    description: 'Airport name',
    example: 'Imam Khomeini International Airport',
    maxLength: 150,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name: string;

  @ApiProperty({
    description: 'Three-letter IATA airport code',
    example: 'IKA',
    minLength: 3,
    maxLength: 3,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z]{3}$/, {
    message: 'IATA code must contain exactly 3 uppercase letters',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  iataCode: string;

  @ApiPropertyOptional({
    description: 'Four-character ICAO airport code',
    example: 'OIIE',
    minLength: 4,
    maxLength: 4,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9]{4}$/, {
    message: 'ICAO code must contain exactly 4 uppercase letters or digits',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  icaoCode?: string | null;

  @ApiPropertyOptional({
    description: 'Airport address',
    example: 'Tehran, Iran',
    maxLength: 255,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  address?: string | null;

  @ApiProperty({
    description: 'City ID associated with the airport',
    example: 1,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cityId: number;
}

export class AirportQueryDto {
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
    description: 'تعداد فرودگاه‌ها در هر صفحه',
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
    description: 'جست‌وجو بر اساس نام فرودگاه، کد یاتا، کد ایکائو یا نام شهر',
    example: 'IKA',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  search?: string;

  @ApiPropertyOptional({
    description: 'فیلتر بر اساس شناسه شهر',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cityId?: number;

  @ApiPropertyOptional({
    description: 'فیلتر بر اساس وضعیت فعال بودن فرودگاه',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'ترتیب نمایش: جدیدترین یا قدیمی‌ترین',
    example: 'DESC',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sort: 'ASC' | 'DESC' = 'DESC';
}

export class UpdateAirportDto extends PartialType(CreateAirportDto) {}