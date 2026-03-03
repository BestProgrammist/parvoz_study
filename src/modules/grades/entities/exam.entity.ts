// src/modules/grades/entities/exam.entity.ts
import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne, 
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn 
} from 'typeorm';
import { User } from '../../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Grade } from './grade.entity';

export enum ExamType {
  MIDTERM = 'midterm',
  FINAL = 'final',
  QUIZ = 'quiz',
  TEST = 'test',
  ORAL = 'oral',
  PRACTICAL = 'practical'
}

export enum ExamStatus {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  ONGOING = 'ongoing',
  COMPLETED = 'completed',
  GRADED = 'graded',
  CANCELLED = 'cancelled'
}

@Entity('exams')
export class Exam {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: ExamType,
    default: ExamType.TEST
  })
  type: ExamType;

  @Column({
    type: 'enum',
    enum: ExamStatus,
    default: ExamStatus.DRAFT
  })
  status: ExamStatus;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column({ nullable: true })
  duration: number; // minutes

  @Column({ nullable: true })
  totalMarks: number;

  @Column({ nullable: true })
  passingMarks: number;

  @Column({ nullable: true })
  room: string;

  @Column({ type: 'simple-json', nullable: true })
  questions: any; // Test savollari (agar online test bo'lsa)

  @Column({ default: false })
  isOnline: boolean;

  @Column({ nullable: true })
  instructions: string;

  // Relations
  @ManyToOne(() => Course)
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  courseId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column()
  teacherId: string;

  @OneToMany(() => Grade, grade => grade.exam)
  grades: Grade[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}