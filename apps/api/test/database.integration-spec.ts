import { PrismaPg } from '@prisma/adapter-pg';
import { Period, Prisma, PrismaClient } from '@prisma/client';
import { seedTestDatabase } from './db-test.utils';

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error('TEST_DATABASE_URL must point to a dedicated test database.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

describe('booking database', () => {
  const leadIds: string[] = [];

  afterAll(async () => {
    try {
      if (leadIds.length > 0) {
        await prisma.booking.deleteMany({ where: { leadId: { in: leadIds } } });
        await prisma.lead.deleteMany({ where: { id: { in: leadIds } } });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  it('seeds exactly the nine requested slots', async () => {
    seedTestDatabase();
    const slots = await prisma.slot.findMany({
      orderBy: { startTime: 'asc' },
      select: { startTime: true },
    });
    expect(slots).toEqual([
      { startTime: '09:00' },
      { startTime: '09:30' },
      { startTime: '10:00' },
      { startTime: '14:00' },
      { startTime: '14:30' },
      { startTime: '15:00' },
      { startTime: '19:00' },
      { startTime: '19:30' },
      { startTime: '20:00' },
    ]);
  });

  it('accepts only one concurrent booking and keeps it when reseeded', async () => {
    const slot = await prisma.slot.findUniqueOrThrow({
      where: { startTime: '09:30' },
      include: { booking: true },
    });
    expect(slot.booking).toBeNull();

    for (const [index, name] of ['Test lead one', 'Test lead two'].entries()) {
      const lead = await prisma.lead.create({
        data: {
          name,
          phone: `090000000${index}`,
          preferredPeriod: Period.MORNING,
        },
      });
      leadIds.push(lead.id);
    }

    const attempts = await Promise.allSettled(
      leadIds.map((leadId) =>
        prisma.booking.create({ data: { leadId, slotId: slot.id } }),
      ),
    );
    expect(
      attempts.filter((attempt) => attempt.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejected = attempts.find((attempt) => attempt.status === 'rejected');
    expect(rejected).toBeDefined();
    if (rejected?.status !== 'rejected')
      throw new Error('Expected one rejected booking.');
    expect(rejected.reason).toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError,
    );
    expect((rejected.reason as Prisma.PrismaClientKnownRequestError).code).toBe(
      'P2002',
    );

    const original = await prisma.booking.findUniqueOrThrow({
      where: { slotId: slot.id },
    });
    seedTestDatabase();
    const afterSeed = await prisma.booking.findUniqueOrThrow({
      where: { slotId: slot.id },
    });
    expect(afterSeed).toEqual(original);
    expect(await prisma.slot.count()).toBe(9);
  });
});
