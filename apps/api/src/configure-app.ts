import { INestApplication } from '@nestjs/common';

export function configureApp(app: INestApplication) {
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
  });
}
