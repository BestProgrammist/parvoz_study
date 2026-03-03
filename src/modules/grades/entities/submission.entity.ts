// src/modules/grades/entities/submission.entity.ts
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
import { Assignment } from './assignment.entity';

export enum SubmissionStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  LATE = 'late',
  GRADED = 'graded',
  RETURNED = 'returned',
  RESUBMIT = 'resubmit'
}

@Entity('submissions')
@Unique(['assignmentId', 'studentId'])
export class Submission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: SubmissionStatus,
    default: SubmissionStatus.DRAFT
  })
  status: SubmissionStatus;

  @Column({ nullable: true })
  content: string; // Text submission

  @Column({ nullable: true })
  attachments: string; // JSON array of file URLs

  @Column({ type: 'text', nullable: true })
  notes: string; // Student notes

  @Column({ type: 'timestamp' })
  submittedAt: Date;

  @Column({ nullable: true })
  grade: number; // Temporary grade

  @Column({ type: 'text', nullable: true })
  feedback: string; // Teacher feedback

  @Column({ nullable: true })
  gradedAt: Date;

  @Column({ default: false })
  isLate: boolean;

  @Column({ nullable: true })
  latePenalty: number;

  // Relations
  @ManyToOne(() => Assignment, assignment => assignment.submissions)
  @JoinColumn({ name: 'assignmentId' })
  assignment: Assignment;

  @Column()
  assignmentId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  studentId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}