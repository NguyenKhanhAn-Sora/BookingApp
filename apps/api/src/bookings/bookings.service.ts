import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { CreateBookingDto } from './create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create({ leadId, slotId }: CreateBookingDto) {
    const [lead, slot] = await Promise.all([
      this.prisma.lead.findUnique({
        where: { id: leadId },
        select: { id: true },
      }),
      this.prisma.slot.findUnique({
        where: { id: slotId },
        select: { id: true },
      }),
    ]);

    if (!lead) throw new NotFoundException('Khách hàng không còn tồn tại.');
    if (!slot) throw new NotFoundException('Khung giờ không còn tồn tại.');

    try {
      return await this.prisma.booking.create({ data: { leadId, slotId } });
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (
          error.code === 'P2002' &&
          (await this.prisma.booking.findUnique({ where: { leadId } }))
        ) {
          throw new ConflictException('Số điện thoại này đã được đặt lịch.');
        }
        if (
          error.code === 'P2002' &&
          (await this.prisma.booking.findUnique({ where: { slotId } }))
        ) {
          throw new ConflictException(
            'Khung giờ này đã được đặt. Vui lòng chọn giờ khác.',
          );
        }
        if (error.code === 'P2003') {
          throw new NotFoundException(
            'Khách hàng hoặc khung giờ không còn tồn tại.',
          );
        }
      }
      throw error;
    }
  }
}
