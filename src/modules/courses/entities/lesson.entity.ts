// src/modules/courses/entities/lesson.entity.ts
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
import { CourseModule } from './course-module.entity';
import { Material } from './material.entity';

export enum LessonType {
  VIDEO = 'video',
  TEXT = 'text',
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  RESOURCE = 'resource'
}

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: LessonType,
    default: LessonType.VIDEO
  })
  type: LessonType;

  @Column({ nullable: true })
  content: string; // text yoki video URL

  @Column({ nullable: true })
  videoUrl: string;

  @Column({ nullable: true })
  videoDuration: string;

  @Column({ nullable: true })
  order: number;

  @Column({ default: false })
  isFree: boolean; // preview uchun

  @Column({ nullable: true })
  quizData: string; // JSON format

  @ManyToOne(() => CourseModule, module => module.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'moduleId' })
  module: CourseModule;

  @Column()
  moduleId: string;

  @OneToMany(() => Material, material => material.lesson, { cascade: true })
  materials: Material[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}