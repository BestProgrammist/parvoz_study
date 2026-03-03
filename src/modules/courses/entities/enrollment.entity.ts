// src/modules/courses/entities/enrollment.entity.ts
import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  Unique 
} from 'typeorm';
import { User } from '../../../users/entities/user.entity';
import { Course } from './course.entity';

export enum EnrollmentStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DROPPED = 'dropped',
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress'
}

@Entity('enrollments')
@Unique(['studentId', 'courseId'])
export class Enrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  studentId: string;

  @ManyToOne(() => Course, course => course.enrollments)
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  courseId: string;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.PENDING
  })
  status: EnrollmentStatus;

  @Column({ nullable: true })
  enrolledAt: Date;

  @Column({ nullable: true })
  completedAt: Date;

  @Column({ default: 0 })
  progress: number; // 0-100

  @Column({ default: 0 })
  grade: number;

  @Column({ type: 'json', nullable: true })
  completedLessons: string[]; // lesson ids

  @Column({ type: 'json', nullable: true })
  quizScores: any;

  @Column({ nullable: true })
  certificateUrl: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}