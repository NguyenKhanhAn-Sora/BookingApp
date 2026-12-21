import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { CreateLeadDto } from './create-lead.dto';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateLeadDto) {
    try {
      return await this.prisma.lead.create({ data });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.lead.findUnique({
          where: { phone: data.phone },
          select: { booking: { select: { id: true } } },
        });
        if (existing) {
          throw new ConflictException(
            existing.booking
              ? 'Số điện thoại này đã được đặt lịch.'
              : 'Số điện thoại này đã đăng ký và đang chờ đặt lịch.',
          );
        }
      }
      throw error;
    }
  }

  findAll() {
    return this.prisma.lead.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }
}
