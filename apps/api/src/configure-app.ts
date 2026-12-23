import { INestApplication, ValidationPipe } from '@nestjs/common';
import { validationException } from './validation-errors';
import { HttpExceptionFilter } from './http-exception.filter';
import { configureSwagger } from './swagger';

export function configureApp(app: INestApplication) {
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: validationException,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  configureSwagger(app);
}
