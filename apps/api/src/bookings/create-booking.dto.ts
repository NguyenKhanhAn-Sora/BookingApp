import { IsUUID } from 'class-validator';

export class CreateBookingDto {
  @IsUUID('4')
  leadId: string;

  @IsUUID('4')
  slotId: string;
}
