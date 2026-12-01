import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateAircraftDto {
  @ApiProperty({
    example: 'Airbus A320',
    description: 'نام هواپیما',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiProperty({
    example: 'Airbus',
    description: 'سازنده هواپیما',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  manufacturer: string;

  @ApiProperty({
    example: 'A320',
    description: 'مدل هواپیما',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  model: string;

  @ApiProperty({
    example: '320',
    description: 'کد سه‌رقمی IATA نوع هواپیما',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(3, 3)
  @IsNotEmpty()
  iataCode: string;

  @ApiProperty({
    example: 'A320',
    description: 'کد چهارحرفی ICAO نوع هواپیما',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(4, 4)
  @IsNotEmpty()
  icaoCode: string;

  @ApiProperty({
    example: 'Narrow-body',
    description: 'نوع هواپیما',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  aircraftType: string;

  @ApiProperty({
    example: 180,
    required: false,
    description: 'ظرفیت مسافر',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  capacity?: number | null;

  @ApiProperty({
    example: 'Single aisle passenger aircraft',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string | null;
}

export class AircraftQueryDto {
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
    description: 'تعداد نتایج در هر صفحه',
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
    description: 'جستجو در اطلاعات هواپیما',
    example: 'Airbus',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(150)
  search?: string;

  @ApiPropertyOptional({
    description: 'فیلتر براساس سازنده',
    example: 'Airbus',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  manufacturer?: string;

  @ApiPropertyOptional({
    description: 'فیلتر براساس نوع هواپیما',
    example: 'Narrow-body',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(30)
  aircraftType?: string;

  @ApiPropertyOptional({
    description: 'وضعیت فعال بودن هواپیما',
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
    description: 'ترتیب مرتب‌سازی',
    example: 'DESC',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sort: 'ASC' | 'DESC' = 'DESC';
}

export class UpdateAircraftDto extends PartialType(CreateAircraftDto) {}