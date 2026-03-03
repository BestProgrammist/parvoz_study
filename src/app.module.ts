// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';

import { ScheduleService } from './modules/schedule/schedule.service';
import { ScheduleController } from './modules/schedule/schedule.controller';
import { ScheduleModule } from './modules/schedule/schedule.module';
import { CoursesService } from './modules/courses/courses.service';
import { CoursesController } from './modules/courses/courses.controller';
import { CoursesModule } from './modules/courses/courses.module';
import { ChatService } from './modules/chat/chat.service';
import { ChatController } from './modules/chat/chat.controller';
import { ChatModule } from './modules/chat/chat.module';
import { GradesService } from './modules/grades/grades.service';
import { GradesController } from './modules/grades/grades.controller';
import { GradesModule } from './modules/grades/grades.module';
import { StatisticsService } from './modules/statistics/statistics.service';
import { StatisticsController } from './modules/statistics/statistics.controller';
import { StatisticsModule } from './modules/statistics/statistics.module';
import { AdminService } from './modules/admin/admin.service';
import { AdminController } from './modules/admin/admin.controller';
import { AdminModule } from './modules/admin/admin.module';


@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('DB_HOST'),
        port: +configService.get('DB_PORT'),
        username: configService.get('DB_USER'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true, // development uchun, production'da false qilish kerak
        logging: true,
      }),
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    // Modules
    AuthModule,
    UsersModule,
    ScheduleModule,
    CoursesModule,
    ChatModule,
    GradesModule,
    StatisticsModule,
    AdminModule,
  ],
  providers: [ScheduleService, CoursesService, ChatService, GradesService, StatisticsService, AdminService],
  controllers: [ScheduleController, CoursesController, ChatController, GradesController, StatisticsController, AdminController],
})
export class AppModule {}