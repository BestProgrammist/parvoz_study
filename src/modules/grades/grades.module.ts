// src/modules/grades/grades.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GradesService } from './grades.service';
import { GradesController } from './grades.controller';
import { Grade } from './entities/grade.entity';
import { Exam } from './entities/exam.entity';
import { Assignment } from './entities/assignment.entity';
import { Submission } from './entities/submission.entity';
import { GradeAnalytics } from './entities/grade-analytics.entity';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../modules/courses/entities/course.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Grade,
      Exam,
      Assignment,
      Submission,
      GradeAnalytics,
      User,
      Course
    ])
  ],
  controllers: [GradesController],
  providers: [GradesService],
  exports: [GradesService, TypeOrmModule],
})
export class GradesModule {}