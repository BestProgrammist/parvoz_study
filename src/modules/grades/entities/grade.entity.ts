// src/modules/grades/entities/grade.entity.ts
import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne, 
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  Unique 
} from 'typeorm';
import { User } from '../../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Exam } from './exam.entity';
import { Assignment } from './assignment.entity';

export enum GradeType {
  EXAM = 'exam',
  ASSIGNMENT = 'assignment',
  QUIZ = 'quiz',
  PROJECT = 'project',
  PARTICIPATION = 'participation',
  MIDTERM = 'midterm',
  FINAL = 'final',
  LESSON_COMPLETION = 'lesson_completion' // Darsni tugatish uchun baho
}

@Entity('grades')
@Unique(['studentId', 'courseId', 'type', 'date'])
export class Grade {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: GradeType,
    default: GradeType.ASSIGNMENT
  })
  type: GradeType;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  grade: number; // 0-100 yoki 0-5

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  maxGrade: number; // Maksimal ball (default: 100)

  @Column({ type: 'decimal', precision: 3, scale: 1, nullable: true })
  weight: number; // Umumiy bahodagi og'irligi (0-100%)

  @Column({ nullable: true })
  title: string; // Mavzu yoki topshiriq nomi

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'date' })
  date: Date;

  @Column({ nullable: true })
  semester: string; // "2024-1", "2024-2"

  @Column({ nullable: true })
  quarter: number; // 1, 2, 3, 4

  @Column({ type: 'text', nullable: true })
  feedback: string; // O'qituvchi izohi

  @Column({ default: false })
  isPublished: boolean; // O'quvchiga ko'rinadimi?

  @Column({ nullable: true })
  publishedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  studentId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column()
  teacherId: string;

  @ManyToOne(() => Course)
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  courseId: string;

  @ManyToOne(() => Exam, { nullable: true })
  @JoinColumn({ name: 'examId' })
  exam: Exam;

  @Column({ nullable: true })
  examId: string;

  @ManyToOne(() => Assignment, { nullable: true })
  @JoinColumn({ name: 'assignmentId' })
  assignment: Assignment;

  @Column({ nullable: true })
  assignmentId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}