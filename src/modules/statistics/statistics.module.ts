// src/modules/statistics/statistics.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StatisticsService } from './statistics.service';
import { StatisticsController } from './statistics.controller';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../modules/courses/entities/course.entity';
import { Enrollment } from '../../modules/courses/entities/enrollment.entity';
import { Grade } from '../../modules/grades/entities/grade.entity';
import { Lesson } from '../../modules/schedule/entities/lesson.entity';
import { Attendance } from '../../modules/schedule/entities/attendance.entity';
import { Message } from '../../modules/chat/entities/message.entity';
import { Conversation } from '../../modules/chat/entities/conversation.entity';
import { Assignment } from '../../modules/grades/entities/assignment.entity';
import { Submission } from '../../modules/grades/entities/submission.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Course,
      Enrollment,
      Grade,
      Lesson,
      Attendance,
      Message,
      Conversation,
      Assignment,
      Submission
    ])
  ],
  controllers: [StatisticsController],
  providers: [StatisticsService],
  exports: [StatisticsService, TypeOrmModule]
})
export class StatisticsModule {}