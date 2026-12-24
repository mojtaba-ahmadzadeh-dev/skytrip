import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

export class CreateChatRoomDto {
  @ApiProperty({
    description: 'شناسه تیکت موجود در سیستم',
    example: 12,
    minimum: 1,
  })
  @IsInt({ message: 'شناسه تیکت باید عدد صحیح باشد.' })
  @IsPositive({ message: 'شناسه تیکت باید بزرگ‌تر از صفر باشد.' })
  ticketId: number;
}
