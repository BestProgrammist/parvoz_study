// src/modules/chat/entities/conversation-participant.entity.ts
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
import { Conversation } from './conversation.entity';

export enum ParticipantRole {
  ADMIN = 'admin',
  MEMBER = 'member',
  MODERATOR = 'moderator'
}

@Entity('conversation_participants')
@Unique(['conversationId', 'userId'])
export class ConversationParticipant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Conversation, conversation => conversation.participants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversationId' })
  conversation: Conversation;

  @Column()
  conversationId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({
    type: 'enum',
    enum: ParticipantRole,
    default: ParticipantRole.MEMBER
  })
  role: ParticipantRole;

  @Column({ nullable: true })
  nickname: string; // Guruhdagi maxsus nom

  @Column({ type: 'timestamp', nullable: true })
  lastReadAt: Date; // Oxirgi o'qilgan xabar vaqti

  @Column({ default: false })
  isMuted: boolean;

  @Column({ nullable: true })
  mutedUntil: Date;

  @Column({ default: false })
  isPinned: boolean;

  @CreateDateColumn()
  joinedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}