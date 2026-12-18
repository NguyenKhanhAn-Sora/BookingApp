import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/configure-app';
import { PrismaService } from './../src/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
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
