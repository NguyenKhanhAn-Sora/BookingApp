import { ApiProperty } from '@nestjs/swagger';
import { Period } from '@prisma/client';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok', enum: ['ok'] })
  status: 'ok';
}

export class LeadResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1f33f2a-6272-48ba-90c7-f1ca3d01f7f1',
  })
  id: string;

  @ApiProperty({ example: 'Nguyễn Văn An' })
  name: string;

  @ApiProperty({ example: '0901234567' })
  phone: string;

  @ApiProperty({ enum: Period, enumName: 'Period', example: Period.MORNING })
  preferredPeriod: Period;

  @ApiProperty({ format: 'date-time', example: '2026-12-23T09:00:00.000Z' })
  createdAt: string;
}

export class SlotLeadResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1f33f2a-6272-48ba-90c7-f1ca3d01f7f1',
  })
  id: string;

  @ApiProperty({ example: 'Nguyễn Văn An' })
  name: string;
}

export class SlotBookingResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'd8f6e543-0cb1-4d82-bdaf-c6cb62a09e87',
  })
  id: string;

  @ApiProperty({ type: SlotLeadResponseDto })
  lead: SlotLeadResponseDto;
}

export class SlotResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'b98b7de2-4055-4011-85d5-f05c3f129c21',
  })
  id: string;

  @ApiProperty({
    example: '09:30',
    description: 'Giờ bắt đầu; thời lượng 30 phút.',
  })
  startTime: string;

  @ApiProperty({
    type: SlotBookingResponseDto,
    nullable: true,
    description: 'Null khi khung giờ còn trống.',
  })
  booking: SlotBookingResponseDto | null;
}

export class BookingResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'd8f6e543-0cb1-4d82-bdaf-c6cb62a09e87',
  })
  id: string;

  @ApiProperty({
    format: 'uuid',
    example: 'a1f33f2a-6272-48ba-90c7-f1ca3d01f7f1',
  })
  leadId: string;

  @ApiProperty({
    format: 'uuid',
    example: 'b98b7de2-4055-4011-85d5-f05c3f129c21',
  })
  slotId: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-23T09:00:00.000Z' })
  createdAt: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ description: 'Mã trạng thái HTTP.', example: 400 })
  statusCode: number;

  @ApiProperty({
    description: 'Thông báo lỗi hoặc danh sách lỗi kiểm tra dữ liệu.',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiProperty({ example: 'Dữ liệu không hợp lệ' })
  error: string;
}
