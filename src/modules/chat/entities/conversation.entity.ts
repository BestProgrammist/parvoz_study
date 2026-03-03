// src/modules/chat/entities/conversation.entity.ts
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
import { Message } from './message.entity';
import { ConversationParticipant } from './conversation-participant.entity';

export enum ConversationType {
  PRIVATE = 'private',      // Ikki kishi o'rtasida
  GROUP = 'group',          // Guruh chat
  COURSE = 'course',        // Kurs chat
  CLASS = 'class'           // Sinf chat
}

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  name: string; // Guruh nomi (group/course/class uchun)

  @Column({ nullable: true })
  avatar: string; // Guruh rasmi

  @Column({
    type: 'enum',
    enum: ConversationType,
    default: ConversationType.PRIVATE
  })
  type: ConversationType;

  @Column({ nullable: true })
  courseId: string; // Agar course type bo'lsa

  @Column({ nullable: true })
  classId: string; // Agar class type bo'lsa

  @Column({ default: false })
  isArchived: boolean;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  createdById: string;

  @OneToMany(() => Message, message => message.conversation)
  messages: Message[];

  @OneToMany(() => ConversationParticipant, participant => participant.conversation, { cascade: true })
  participants: ConversationParticipant[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  lastMessageAt: Date;
}