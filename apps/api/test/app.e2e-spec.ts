import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/configure-app';
import { PrismaService } from './../src/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const prismaMock = {
    lead: { create: jest.fn(), findUnique: jest.fn() },
    slot: { findUnique: jest.fn() },
    booking: { create: jest.fn(), findUnique: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('returns the liveness status', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('serves Swagger UI and documents all API operations and schemas', async () => {
    const ui = await request(app.getHttpServer()).get('/docs/').expect(200);
    expect(ui.text).toContain('swagger-ui');

    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const document = response.body as {
      paths: Record<string, Record<string, unknown>>;
      components: { schemas: Record<string, unknown> };
    };
    expect(Object.keys(document.paths).sort()).toEqual([
      '/bookings',
      '/health',
      '/leads',
      '/slots',
    ]);
    expect(Object.keys(document.paths['/leads']).sort()).toEqual([
      'get',
      'post',
    ]);
    expect(Object.keys(document.paths['/bookings'])).toEqual(['post']);
    expect(document.paths['/health']).toHaveProperty('get');
    expect(document.paths['/slots']).toHaveProperty('get');
    expect(document.paths['/leads'].post).toMatchObject({
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateLeadDto' },
          },
        },
      },
      responses: {
        '201': {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LeadResponseDto' },
            },
          },
        },
        '400': expect.any(Object) as object,
        '409': expect.any(Object) as object,
        '500': expect.any(Object) as object,
      },
    });
    expect(document.paths['/slots'].get).toMatchObject({
      responses: {
        '200': {
          content: {
            'application/json': {
              schema: {
                type: 'array',
                items: { $ref: '#/components/schemas/SlotResponseDto' },
              },
            },
          },
        },
      },
    });
    expect(document.components.schemas.CreateLeadDto).toMatchObject({
      required: ['name', 'phone', 'preferredPeriod'],
      properties: {
        name: { type: 'string' },
        phone: { type: 'string' },
        preferredPeriod: {
          allOf: [{ $ref: '#/components/schemas/Period' }],
        },
      },
    });
    expect(document.components.schemas.CreateBookingDto).toMatchObject({
      required: ['leadId', 'slotId'],
      properties: { leadId: { format: 'uuid' }, slotId: { format: 'uuid' } },
    });
    expect(document.components.schemas.SlotResponseDto).toMatchObject({
      required: ['id', 'startTime', 'booking'],
      properties: { booking: { nullable: true } },
    });
    expect(document.components.schemas.SlotResponseDto).not.toHaveProperty(
      'properties.period',
    );
    expect(document.paths['/bookings'].post).toMatchObject({
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateBookingDto' },
          },
        },
      },
      responses: {
        '201': expect.any(Object) as object,
        '400': expect.any(Object) as object,
        '404': expect.any(Object) as object,
        '409': expect.any(Object) as object,
        '500': expect.any(Object) as object,
      },
    });
  });

  it.each(['http://localhost:3000', 'http://localhost:3001'])(
    'allows the configured frontend origin %s',
    (origin) => {
      return request(app.getHttpServer())
        .get('/health')
        .set('Origin', origin)
        .expect('Access-Control-Allow-Origin', origin);
    },
  );

  it('does not allow other origins', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', 'http://localhost:4000')
      .expect(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('returns all validation errors in Vietnamese', async () => {
    const response = await request(app.getHttpServer())
      .post('/leads')
      .send({
        name: '',
        phone: 'invalid',
        preferredPeriod: 'invalid',
        extra: true,
      })
      .expect(400);
    expect(response.body).toEqual({
      statusCode: 400,
      message: expect.arrayContaining([
        'Họ tên không hợp lệ (tối đa 100 ký tự).',
        'Số điện thoại phải có 9–15 chữ số, có thể bắt đầu bằng dấu +.',
        'Vui lòng chọn buổi mong muốn.',
        'Dữ liệu chứa trường không được hỗ trợ.',
      ]) as string[],
      error: 'Dữ liệu không hợp lệ',
    });
  });

  it('returns a Vietnamese message for malformed JSON', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400)
      .expect({
        statusCode: 400,
        message: 'Dữ liệu gửi đi không hợp lệ. Vui lòng kiểm tra lại.',
        error: 'Dữ liệu không hợp lệ',
      });
  });

  it.each([
    [null, 'Số điện thoại này đã đăng ký và đang chờ đặt lịch.'],
    [{ id: 'booking' }, 'Số điện thoại này đã được đặt lịch.'],
  ])('reports an existing phone number', async (booking, message) => {
    prismaMock.lead.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );
    prismaMock.lead.findUnique.mockResolvedValue({ booking });
    await request(app.getHttpServer())
      .post('/leads')
      .send({ name: 'An', phone: '+84901234567', preferredPeriod: 'MORNING' })
      .expect(409)
      .expect({ statusCode: 409, message, error: 'Xung đột' });
    expect(prismaMock.lead.findUnique).toHaveBeenCalledWith({
      where: { phone: '0901234567' },
      select: { booking: { select: { id: true } } },
    });
  });

  it('reports a lead that already has a booking', async () => {
    prismaMock.lead.findUnique.mockResolvedValue({ id: 'lead' });
    prismaMock.slot.findUnique.mockResolvedValue({ id: 'slot' });
    prismaMock.booking.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );
    prismaMock.booking.findUnique.mockResolvedValue({ id: 'booking' });
    await request(app.getHttpServer())
      .post('/bookings')
      .send({
        leadId: '00000000-0000-4000-8000-000000000001',
        slotId: '00000000-0000-4000-8000-000000000002',
      })
      .expect(409)
      .expect({
        statusCode: 409,
        message: 'Số điện thoại này đã được đặt lịch.',
        error: 'Xung đột',
      });
  });

  it('logs unexpected errors and returns a safe Vietnamese message', async () => {
    const log = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    try {
      await request(app.getHttpServer()).get('/leads').expect(500).expect({
        statusCode: 500,
        message: 'Hệ thống đang gặp lỗi. Vui lòng thử lại sau.',
        error: 'Lỗi máy chủ',
      });
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  afterEach(async () => {
    await app.close();
  });
});
