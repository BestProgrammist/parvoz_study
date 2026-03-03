// src/modules/grades/entities/grade-analytics.entity.ts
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
import { Course } from '../../courses/entities/course.entity';

@Entity('grade_analytics')
@Unique(['studentId', 'courseId', 'semester'])
export class GradeAnalytics {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  studentId: string;

  @ManyToOne(() => Course)
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  courseId: string;

  @Column()
  semester: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, nullable: true })
  gpa: number; // Grade Point Average

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  totalPoints: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  maxPoints: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  percentage: number;

  @Column({ type: 'simple-json', nullable: true })
  breakdown: any; // Breakdown by grade types

  @Column({ nullable: true })
  rank: number; // Sinfdagi o'rni

  @Column({ nullable: true })
  percentile: number; // Necha foizda

  @Column({ type: 'simple-json', nullable: true })
  progress: any; // Vaqt bo'yicha progress

  @Column({ type: 'simple-json', nullable: true })
  strengths: string[]; // Kuchli tomonlari

  @Column({ type: 'simple-json', nullable: true })
  weaknesses: string[]; // Zaif tomonlari

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}