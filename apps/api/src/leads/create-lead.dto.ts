import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { Period } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

function trimString({ value }: TransformFnParams): unknown {
  const input: unknown = value;
  return typeof input === 'string' ? input.trim() : input;
}

function normalizePhone({ value }: TransformFnParams): unknown {
  const input: unknown = value;
  return typeof input === 'string'
    ? input.trim().replace(/^(?:\+84|84)([0-9]{9})$/, '0$1')
    : input;
}

export class CreateLeadDto {
  @ApiProperty({
    description: 'Họ và tên khách hàng, không được để trống.',
    example: 'Nguyễn Văn An',
    maxLength: 100,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    description:
      'Số điện thoại gồm 9–15 chữ số, có thể bắt đầu bằng +. Số +84 hoặc 84 theo sau bởi 9 chữ số được chuẩn hóa thành 0.',
    example: '0901234567',
    pattern: '^\\+?[0-9]{9,15}$',
  })
  @Transform(normalizePhone)
  @IsString()
  @Matches(/^\+?[0-9]{9,15}$/)
  phone: string;

  @ApiProperty({
    description: 'Buổi khách hàng mong muốn: sáng, chiều hoặc tối.',
    enum: Period,
    enumName: 'Period',
    example: Period.MORNING,
  })
  @IsEnum(Period)
  preferredPeriod: Period;
}
