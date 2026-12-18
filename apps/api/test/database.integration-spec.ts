import { execFileSync } from 'node:child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import { Period, Prisma, PrismaClient } from '@prisma/client';

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error('TEST_DATABASE_URL must point to a dedicated test database.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

function runSeed() {
  execFileSync(process.execPath, ['-r', 'ts-node/register', 'prisma/seed.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      TS_NODE_PROJECT: 'tsconfig.seed.json',
    },
    stdio: 'pipe',
  });
}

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
    runSeed();
    const slots = await prisma.slot.findMany({
      orderBy: { startTime: 'asc' },
      select: { startTime: true, period: true },
    });
    expect(slots).toEqual([
      { startTime: '09:00', period: Period.MORNING },
      { startTime: '09:30', period: Period.MORNING },
      { startTime: '10:00', period: Period.MORNING },
      { startTime: '14:00', period: Period.AFTERNOON },
      { startTime: '14:30', period: Period.AFTERNOON },
      { startTime: '15:00', period: Period.AFTERNOON },
      { startTime: '19:00', period: Period.EVENING },
      { startTime: '19:30', period: Period.EVENING },
      { startTime: '20:00', period: Period.EVENING },
    ]);
  });

  it('accepts only one concurrent booking and keeps it when reseeded', async () => {
    const slot = await prisma.slot.findUniqueOrThrow({
      where: { startTime: '09:30' },
      include: { booking: true },
    });
    expect(slot.booking).toBeNull();

    for (const name of ['Test lead one', 'Test lead two']) {
      const lead = await prisma.lead.create({
        data: { name, phone: '0900000000', preferredPeriod: Period.MORNING },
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
    runSeed();
    const afterSeed = await prisma.booking.findUniqueOrThrow({
      where: { slotId: slot.id },
    });
    expect(afterSeed).toEqual(original);
    expect(await prisma.slot.count()).toBe(9);
  });
});
