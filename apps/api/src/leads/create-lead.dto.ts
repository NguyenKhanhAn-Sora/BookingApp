import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { Period } from '@prisma/client';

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
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Transform(normalizePhone)
  @IsString()
  @Matches(/^\+?[0-9]{9,15}$/)
  phone: string;

  @IsEnum(Period)
  preferredPeriod: Period;
}
