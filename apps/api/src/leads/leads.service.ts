import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLeadDto } from './create-lead.dto';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateLeadDto) {
    return this.prisma.lead.create({ data });
  }

  findAll() {
    return this.prisma.lead.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }
}
