// src/modules/schedule/schedule.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleService } from './schedule.service';
import { ScheduleController } from './schedule.controller';
import { Lesson } from './entities/lesson.entity';
import { Attendance } from './entities/attendance.entity';
import { ScheduleTemplate } from './entities/schedule-template.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lesson, Attendance, ScheduleTemplate])
  ],
  controllers: [ScheduleController],
  providers: [ScheduleService],
  exports: [ScheduleService, TypeOrmModule],
})
export class ScheduleModule {}