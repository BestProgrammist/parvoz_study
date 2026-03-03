// src/modules/schedule/entities/schedule-template.entity.ts
import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn, 
  JoinColumn
} from 'typeorm';
import { User } from '../../../users/entities/user.entity';

@Entity('schedule_templates')
export class ScheduleTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'json' })
  schedule: any; // Haftalik jadval template

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  validFrom: Date;

  @Column({ nullable: true })
  validTo: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  createdById: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}