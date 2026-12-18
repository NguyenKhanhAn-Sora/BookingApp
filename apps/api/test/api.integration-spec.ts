import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Period } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma.service';
import { seedTestDatabase } from './db-test.utils';

type LeadResponse = {
  id: string;
  name: string;
  phone: string;
  preferredPeriod: Period;
  createdAt: string;
};
type SlotResponse = {
  id: string;
  startTime: string;
  period: Period;
  booking: { id: string; lead: { id: string; name: string } } | null;
};
type BookingResponse = { id: string; leadId: string; slotId: string };

describe('booking API with PostgreSQL', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const leadIds: string[] = [];

  beforeAll(async () => {
    seedTestDatabase();
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (!app) return;
    try {
      await prisma.booking.deleteMany({ where: { leadId: { in: leadIds } } });
      await prisma.lead.deleteMany({ where: { id: { in: leadIds } } });
    } finally {
      await app.close();
    }
  });

  async function createLead(name: string) {
    const response = await request(app.getHttpServer())
      .post('/leads')
      .send({ name, phone: '0901234567', preferredPeriod: 'MORNING' })
      .expect(201);
    const lead = response.body as LeadResponse;
    leadIds.push(lead.id);
    return lead;
  }

  it('creates a validated lead and returns it in the lead list', async () => {
    const lead = await createLead('  Test lead  ');
    expect(lead).toEqual({
      id: expect.any(String) as string,
      name: 'Test lead',
      phone: '0901234567',
      preferredPeriod: 'MORNING',
      createdAt: expect.any(String) as string,
    });
    const response = await request(app.getHttpServer())
      .get('/leads')
      .expect(200);
    expect(response.body).toContainEqual(lead);
  });

  it.each([
    { name: '  ', phone: '0901234567', preferredPeriod: 'MORNING' },
    { name: 'Test', phone: 'not-a-phone', preferredPeriod: 'MORNING' },
    { name: 'Test', phone: '0901234567', preferredPeriod: 'morning' },
    {
      name: 'Test',
      phone: '0901234567',
      preferredPeriod: 'MORNING',
      extra: true,
    },
    { name: 123, phone: '0901234567', preferredPeriod: 'MORNING' },
    { name: 'Test', phone: '0901234567' },
  ])('rejects invalid lead input', async (body) => {
    await request(app.getHttpServer()).post('/leads').send(body).expect(400);
  });

  it('returns 400 for invalid booking IDs and 404 for missing records', async () => {
    const lead = await createLead('Test missing slot');
    await request(app.getHttpServer())
      .post('/bookings')
      .send({ leadId: 'invalid', slotId: 'invalid' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/bookings')
      .send({
        leadId: '00000000-0000-4000-8000-000000000001',
        slotId: '00000000-0000-4000-8000-000000000002',
      })
      .expect(404);
    await request(app.getHttpServer())
      .post('/bookings')
      .send({
        leadId: lead.id,
        slotId: '00000000-0000-4000-8000-000000000002',
      })
      .expect(404);
  });

  it('confirms one simultaneous booking, reports the conflict and allows another slot', async () => {
    const first = await createLead('Test first');
    const second = await createLead('Test second');
    const slotsResponse = await request(app.getHttpServer())
      .get('/slots')
      .expect(200);
    const slots = slotsResponse.body as SlotResponse[];
    expect(slots).toHaveLength(9);
    const slot = slots.find((item) => item.startTime === '09:30');
    const alternative = slots.find((item) => item.startTime === '10:00');
    expect(slot?.booking).toBeNull();
    expect(alternative?.booking).toBeNull();
    if (!slot || !alternative) throw new Error('Expected seeded slots.');

    const responses = await Promise.all([
      request(app.getHttpServer())
        .post('/bookings')
        .send({ leadId: first.id, slotId: slot.id }),
      request(app.getHttpServer())
        .post('/bookings')
        .send({ leadId: second.id, slotId: slot.id }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
    const conflict = responses.find((response) => response.status === 409);
    expect(conflict?.body).toEqual({
      statusCode: 409,
      message: 'Khung giờ này đã được đặt. Vui lòng chọn giờ khác.',
      error: 'Xung đột',
    });
    const success = responses.find((response) => response.status === 201);
    if (!success) throw new Error('Expected one successful booking.');
    const booking = success.body as BookingResponse;
    expect(await prisma.booking.count({ where: { slotId: slot.id } })).toBe(1);

    const refreshed = await request(app.getHttpServer())
      .get('/slots')
      .expect(200);
    const refreshedSlot = (refreshed.body as SlotResponse[]).find(
      (item) => item.id === slot.id,
    );
    const winner = booking.leadId === first.id ? first : second;
    expect(refreshedSlot?.booking).toEqual({
      id: booking.id,
      lead: { id: winner.id, name: winner.name },
    });
    const otherLead = winner.id === first.id ? second : first;
    await request(app.getHttpServer())
      .post('/bookings')
      .send({ leadId: otherLead.id, slotId: alternative.id })
      .expect(201);
  });
});
