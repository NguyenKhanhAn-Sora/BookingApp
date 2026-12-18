import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'node:path';
import { AppController } from './app.controller';
import { validateEnvironment } from './config/environment';
import { PrismaService } from './prisma.service';
import { LeadsController } from './leads/leads.controller';
import { LeadsService } from './leads/leads.service';
import { SlotsController } from './slots/slots.controller';
import { SlotsService } from './slots/slots.service';
import { BookingsController } from './bookings/bookings.controller';
import { BookingsService } from './bookings/bookings.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '.env'),
      validate: validateEnvironment,
    }),
  ],
  controllers: [
    AppController,
    LeadsController,
    SlotsController,
    BookingsController,
  ],
  providers: [PrismaService, LeadsService, SlotsService, BookingsService],
})
export class AppModule {}
