// src/modules/courses/entities/material.entity.ts
import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn 
} from 'typeorm';
import { Lesson } from './lesson.entity';

export enum MaterialType {
  PDF = 'pdf',
  DOC = 'doc',
  PPT = 'ppt',
  EXCEL = 'excel',
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  LINK = 'link'
}

@Entity('materials')
export class Material {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: MaterialType,
    default: MaterialType.PDF
  })
  type: MaterialType;

  @Column()
  fileUrl: string;

  @Column({ nullable: true })
  fileSize: number; // bytes

  @Column({ nullable: true })
  fileName: string;

  @Column({ nullable: true })
  mimeType: string;

  @ManyToOne(() => Lesson, lesson => lesson.materials, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lessonId' })
  lesson: Lesson;

  @Column()
  lessonId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}