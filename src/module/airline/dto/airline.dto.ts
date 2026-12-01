import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
    IsBoolean,
    IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateAirlineDto {
  @ApiProperty({
    example: 'Iran Air',
    description: 'نام انگلیسی ایرلاین',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({
    example: 'ایران ایر',
    description: 'نام فارسی ایرلاین',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(150)
  persianName?: string | null;

  @ApiProperty({
    example: 'IR',
    description: 'کد دو حرفی IATA',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(2, 2)
  @Matches(/^[A-Z0-9]{2}$/)
  iataCode: string;

  @ApiPropertyOptional({
    example: 'IRA',
    description: 'کد سه حرفی ICAO',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z0-9]{3}$/)
  icaoCode?: string | null;

  @ApiProperty({
    example: 'Iran',
    description: 'کشور متعلق به ایرلاین',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  country: string;

  @ApiProperty({
    example: 'IR',
    description: 'کد دو حرفی کشور',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(2, 2)
  @Matches(/^[A-Z]{2}$/)
  countryCode: string;

  @ApiPropertyOptional({
    example: 'https://example.com/logo.png',
    description: 'آدرس لوگوی ایرلاین',
  })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  logo?: string | null;

  @ApiPropertyOptional({
    example: 'https://www.iranair.com',
    description: 'وب‌سایت رسمی ایرلاین',
  })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(255)
  website?: string | null;
}

export class AirlineQueryDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
    description: 'شماره صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    example: 20,
    default: 20,
    minimum: 1,
    maximum: 100,
    description: 'تعداد نتایج در هر صفحه',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({
    example: 'Iran Air',
    description: 'جستجو بر اساس نام یا کد ایرلاین',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(150)
  search?: string;

  @ApiPropertyOptional({
    example: 'Iran',
    description: 'فیلتر بر اساس کشور',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({
    example: 'IR',
    description: 'فیلتر بر اساس کد کشور',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MaxLength(2)
  countryCode?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'فیلتر بر اساس وضعیت فعال بودن',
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
    example: 'DESC',
    default: 'DESC',
    enum: ['ASC', 'DESC'],
    description: 'ترتیب نمایش',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sort: 'ASC' | 'DESC' = 'DESC';
}

export class UpdateAirlineDto extends PartialType(CreateAirlineDto) {}