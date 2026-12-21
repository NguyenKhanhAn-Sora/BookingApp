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

  it('prevents simultaneous bookings when both transactions see an empty slot', async () => {
    seedTestDatabase();
    const slot = await prisma.slot.findUniqueOrThrow({
      where: { startTime: '14:30' },
    });
    const firstLead = await prisma.lead.create({
      data: {
        name: 'Concurrent first',
        phone: '0900000021',
        preferredPeriod: Period.AFTERNOON,
      },
    });
    leadIds.push(firstLead.id);
    const secondLead = await prisma.lead.create({
      data: {
        name: 'Concurrent second',
        phone: '0900000022',
        preferredPeriod: Period.AFTERNOON,
      },
    });
    leadIds.push(secondLead.id);

    let releaseFirst!: () => void;
    let markFirstInserted!: (pid: number) => void;
    let markSecondRead!: (pid: number) => void;
    const waitForRelease = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const firstInserted = new Promise<number>((resolve) => {
      markFirstInserted = resolve;
    });
    const secondRead = new Promise<number>((resolve) => {
      markSecondRead = resolve;
    });

    const first = prisma
      .$transaction(
        async (transaction) => {
          expect(
            await transaction.booking.findUnique({
              where: { slotId: slot.id },
            }),
          ).toBeNull();
          const [connection] = await transaction.$queryRaw<
            { pid: number }[]
          >`SELECT pg_backend_pid() AS pid`;
          await transaction.booking.create({
            data: { leadId: firstLead.id, slotId: slot.id },
          });
          markFirstInserted(connection.pid);
          await waitForRelease;
        },
        { timeout: 15000 },
      )
      .then(
        () => null,
        (error: unknown) => error,
      );

    const firstPid = await Promise.race([
      firstInserted,
      first.then((error: unknown) => {
        throw error instanceof Error
          ? error
          : new Error('First transaction ended unexpectedly.');
      }),
    ]);
    const second = prisma
      .$transaction(
        async (transaction) => {
          expect(
            await transaction.booking.findUnique({
              where: { slotId: slot.id },
            }),
          ).toBeNull();
          const [connection] = await transaction.$queryRaw<
            { pid: number }[]
          >`SELECT pg_backend_pid() AS pid`;
          markSecondRead(connection.pid);
          await transaction.booking.create({
            data: { leadId: secondLead.id, slotId: slot.id },
          });
        },
        { timeout: 15000 },
      )
      .then(
        () => null,
        (error: unknown) => error,
      );

    let blocked = false;
    try {
      const pid = await Promise.race([
        secondRead,
        second.then((error: unknown) => {
          throw error instanceof Error
            ? error
            : new Error('Second transaction ended unexpectedly.');
        }),
      ]);
      const deadline = Date.now() + 5000;
      while (!blocked && Date.now() < deadline) {
        const [status] = await prisma.$queryRaw<
          { blocked: boolean }[]
        >`SELECT ${firstPid} = ANY(pg_blocking_pids(${pid})) AS blocked`;
        blocked = status.blocked;
        if (!blocked) await new Promise((resolve) => setTimeout(resolve, 25));
      }
    } finally {
      releaseFirst();
    }

    const [firstResult, secondError] = await Promise.all([first, second]);
    expect(blocked).toBe(true);
    expect(firstResult).toBeNull();
    expect(secondError).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect((secondError as Prisma.PrismaClientKnownRequestError).code).toBe(
      'P2002',
    );
    expect(
      await prisma.booking.findMany({ where: { slotId: slot.id } }),
    ).toMatchObject([{ leadId: firstLead.id, slotId: slot.id }]);
  }, 20000);
});
