import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class SlotsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.slot.findMany({
      orderBy: { startTime: 'asc' },
      select: {
        id: true,
        startTime: true,
        period: true,
        booking: {
          select: { id: true, lead: { select: { id: true, name: true } } },
        },
      },
    });
  }
}
