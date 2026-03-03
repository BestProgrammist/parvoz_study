// src/modules/courses/entities/review.entity.ts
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
import { Max, Min } from 'class-validator';

@Entity('reviews')
@Unique(['studentId', 'courseId'])
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  studentId: string;

  @ManyToOne(() => Course, course => course.reviews)
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  courseId: string;

  @Column({ type: 'int'})
  @Min(1, { message: 'Rating minimum 1 bo\'lishi kerak' })
  @Max(5, { message: 'Rating maximum 5 bo\'lishi kerak' })
  rating: number;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}