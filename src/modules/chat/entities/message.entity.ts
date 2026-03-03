// src/modules/chat/entities/message.entity.ts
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
import { Conversation } from './conversation.entity';
import { MessageRead } from './message-read.entity';
import { MessageAttachment } from './message-attachment.entity';

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  VIDEO = 'video',
  AUDIO = 'audio',
  SYSTEM = 'system' // System messages (user joined, left, etc)
}

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: MessageType,
    default: MessageType.TEXT
  })
  type: MessageType;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ nullable: true })
  replyToId: string; // Reply qilingan xabar ID si

  @Column({ default: false })
  isEdited: boolean;

  @Column({ nullable: true })
  editedAt: Date;

  @Column({ default: false })
  isDeleted: boolean;

  @Column({ nullable: true })
  deletedAt: Date;

  @Column({ type: 'json', nullable: true })
  metadata: any; // Qo'shimcha ma'lumotlar

  // Relations
  @ManyToOne(() => Conversation, conversation => conversation.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversationId' })
  conversation: Conversation;

  @Column()
  conversationId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'senderId' })
  sender: User;

  @Column()
  senderId: string;

  @OneToMany(() => MessageRead, read => read.message, { cascade: true })
  readBy: MessageRead[];

  @OneToMany(() => MessageAttachment, attachment => attachment.message, { cascade: true })
  attachments: MessageAttachment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}