// src/modules/chat/dto/create-conversation.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsUUID, 
  IsOptional, 
  IsArray,
  IsBoolean
} from 'class-validator';
import { ConversationType } from '../entities/conversation.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateConversationDto {
  @ApiProperty({
    description: 'Conversation turi (individual yoki guruh)',
    enum: ConversationType,
    example: ConversationType.GROUP,
    required: true
  })
  @IsEnum(ConversationType)
  type: ConversationType;

  @ApiPropertyOptional({
    description: 'Guruh nomi (individual conversation uchun optional)',
    example: 'Backend dasturlash guruhi',
    minLength: 1,
    maxLength: 100
  })
  @IsString()
  @IsOptional()
  name?: string;

   @ApiPropertyOptional({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Guruh ID si',
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  classId?: string;

  @ApiProperty({
    description: 'Conversation a\'zolarining ID lari',
    example: [
      '123e4567-e89b-12d3-a456-426614174002',
      '123e4567-e89b-12d3-a456-426614174003'
    ],
    type: [String],
    required: true,
    minItems: 1,
    maxItems: 50
  })
  @IsArray()
  @IsUUID('all', { each: true })
  participantIds: string[]; // Guruh a'zolari

  @ApiPropertyOptional({
    description: 'Guruh rasmi URL',
    example: 'https://example.com/avatar.jpg',
    format: 'uri'
  })
  @IsString()
  @IsOptional()
  avatar?: string;
}

export class UpdateConversationDto {
  @ApiPropertyOptional({
    description: 'Yangi guruh nomi',
    example: 'Frontend dasturlash guruhi',
    minLength: 1,
    maxLength: 100
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Yangi avatar URL',
    example: 'https://example.com/new-avatar.jpg',
    format: 'uri'
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiPropertyOptional({
    description: 'Arxivlanganmi?',
    example: false,
    default: false
  })
  @IsBoolean()
  @IsOptional()
  isArchived?: boolean;
}