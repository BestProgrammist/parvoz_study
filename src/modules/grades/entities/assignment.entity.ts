// src/modules/grades/entities/assignment.entity.ts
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
import { Submission } from './submission.entity';

export enum AssignmentType {
  HOMEWORK = 'homework',
  PROJECT = 'project',
  ESSAY = 'essay',
  PRESENTATION = 'presentation',
  LAB = 'lab',
  RESEARCH = 'research'
}

export enum AssignmentStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  SUBMISSION_OPEN = 'submission_open',
  SUBMISSION_CLOSED = 'submission_closed',
  GRADING = 'grading',
  COMPLETED = 'completed'
}

@Entity('assignments')
export class Assignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: AssignmentType,
    default: AssignmentType.HOMEWORK
  })
  type: AssignmentType;

  @Column({
    type: 'enum',
    enum: AssignmentStatus,
    default: AssignmentStatus.DRAFT
  })
  status: AssignmentStatus;

  @Column({ type: 'date' })
  dueDate: Date;

  @Column({ type: 'time' })
  dueTime: string;

  @Column({ nullable: true })
  totalPoints: number;

  @Column({ nullable: true })
  passingPoints: number;

  @Column({ nullable: true })
  attachments: string; // JSON array of file URLs

  @Column({ type: 'simple-json', nullable: true })
  rubric: any; // Baholash mezoni

  @Column({ default: false })
  allowLateSubmission: boolean;

  @Column({ nullable: true })
  latePenalty: number; // % penalty for late submission

  @Column({ nullable: true })
  estimatedTime: string; // "2 hours", "3 days", etc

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

  @OneToMany(() => Grade, grade => grade.assignment)
  grades: Grade[];

  @OneToMany(() => Submission, submission => submission.assignment)
  submissions: Submission[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}