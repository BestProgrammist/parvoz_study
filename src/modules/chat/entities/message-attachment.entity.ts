// src/modules/chat/entities/message-attachment.entity.ts
import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne,
  CreateDateColumn,
  JoinColumn 
} from 'typeorm';
import { Message } from './message.entity';

export enum AttachmentType {
  IMAGE = 'image',
  PDF = 'pdf',
  DOC = 'doc',
  EXCEL = 'excel',
  PPT = 'ppt',
  AUDIO = 'audio',
  VIDEO = 'video',
  OTHER = 'other'
}

@Entity('message_attachments')
export class MessageAttachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  fileName: string;

  @Column()
  fileUrl: string;

  @Column({ nullable: true })
  fileSize: number; // bytes

  @Column({
    type: 'enum',
    enum: AttachmentType,
    default: AttachmentType.OTHER
  })
  type: AttachmentType;

  @Column({ nullable: true })
  mimeType: string;

  @Column({ nullable: true })
  thumbnailUrl: string; // For images

  @Column({ nullable: true })
  duration: string; // For audio/video

  @ManyToOne(() => Message, message => message.attachments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'messageId' })
  message: Message;

  @Column()
  messageId: string;

  @CreateDateColumn()
  createdAt: Date;
}