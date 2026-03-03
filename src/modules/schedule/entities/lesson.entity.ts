// src/modules/schedule/entities/lesson.entity.ts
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
// import { Course } from '../../courses/entities/course.entity';
import { Attendance } from './attendance.entity';
import { Course } from 'src/modules/courses/entities/course.entity';

export enum LessonType {
  LECTURE = 'lecture',
  PRACTICE = 'practice',
  LAB = 'lab',
  EXAM = 'exam',
  CONSULTATION = 'consultation'
}

export enum WeekDay {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday'
}

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: LessonType,
    default: LessonType.LECTURE
  })
  type: LessonType;

  @Column({
    type: 'enum',
    enum: WeekDay
  })
  weekDay: WeekDay;

  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column()
  room: string;

  @Column({ nullable: true })
  color: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  groupName: string;

  // Relations
  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column()
  teacherId: string;

  @ManyToOne(() => Course, { nullable: true })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column({ nullable: true })
  courseId: string;

  @OneToMany(() => Attendance, attendance => attendance.lesson)
  attendances: Attendance[];

  // Timestamps
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}