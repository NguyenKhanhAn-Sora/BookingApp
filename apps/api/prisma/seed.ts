import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Period, PrismaClient } from '@prisma/client';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to seed the database.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const slots = [
  { startTime: '09:00', period: Period.MORNING },
  { startTime: '09:30', period: Period.MORNING },
  { startTime: '10:00', period: Period.MORNING },
  { startTime: '14:00', period: Period.AFTERNOON },
  { startTime: '14:30', period: Period.AFTERNOON },
  { startTime: '15:00', period: Period.AFTERNOON },
  { startTime: '19:00', period: Period.EVENING },
  { startTime: '19:30', period: Period.EVENING },
  { startTime: '20:00', period: Period.EVENING },
];

async function seed() {
  try {
    await prisma.$transaction(
      slots.map((slot) =>
        prisma.slot.upsert({
          where: { startTime: slot.startTime },
          create: slot,
          update: { period: slot.period },
        }),
      ),
    );
    console.log('Seeded 9 booking slots.');
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error('Failed to seed booking slots:', error);
  process.exitCode = 1;
});
