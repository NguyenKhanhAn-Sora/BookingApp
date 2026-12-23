import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({
    description: 'UUID của khách hàng đã đăng ký.',
    format: 'uuid',
    example: 'a1f33f2a-6272-48ba-90c7-f1ca3d01f7f1',
  })
  @IsUUID('4')
  leadId: string;

  @ApiProperty({
    description: 'UUID của khung giờ cần đặt.',
    format: 'uuid',
    example: 'b98b7de2-4055-4011-85d5-f05c3f129c21',
  })
  @IsUUID('4')
  slotId: string;
}
