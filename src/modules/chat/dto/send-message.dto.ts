// src/modules/chat/dto/send-message.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsUUID, 
  IsOptional,
  IsArray,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import { MessageType } from '../entities/message.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AttachmentDto {
  @ApiProperty({
    description: 'Fayl nomi',
    example: 'darslik.pdf'
  })
  @IsString()
  fileName: string;

  @ApiProperty({
    description: 'Fayl URL manzili',
    example: 'https://example.com/darslik.pdf'
  })
  @IsString()
  fileUrl: string;

  @ApiPropertyOptional({
    description: 'Fayl hajmi baytlarda',
    example: 1048576
  })
  @IsOptional()
  fileSize?: number;

  @ApiPropertyOptional({
    description: 'Fayl MIME turi',
    example: 'application/pdf'
  })
  @IsString()
  @IsOptional()
  mimeType?: string;

  @IsString()
  @IsOptional()
  thumbnailUrl?: string;
}

export class SendMessageDto {
  
  @ApiProperty({
    description: 'Chat konversatsiya ID',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsUUID()
  conversationId: string;

  @ApiProperty({
    description: 'Xabar turi',
    enum: MessageType,
  })
  @IsEnum(MessageType)
  type: MessageType;

  @ApiPropertyOptional({
    description: 'Xabar matni (agar turi text bo\'lsa)',
    example: 'Salom, dars qachon boshlanadi?'
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    description: 'Javob berilayotgan xabar ID si (agar bu xabar javob bo\'lsa)',
    example: '123e4567-e89b-12d3-a456-426614174001'
  })
  @IsUUID()
  @IsOptional()
  replyToId?: string;

  @ApiPropertyOptional({
    description: 'Xabarga biriktirilgan fayllar',
    type: [AttachmentDto]
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  @IsOptional()
  attachments?: AttachmentDto[];

  @ApiPropertyOptional({
    description: 'Qo\'shimcha metadata (masalan, anketalar uchun)',
    example: { pollId: '123e4567-e89b-12d3-a456-426614174002' }
  })
  @IsOptional()
  metadata?: any;
}

export class EditMessageDto {
  @ApiProperty({
    description: 'Tahrirlanayotgan xabar ID si',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsUUID()
  messageId: string;
  @IsString()
  content: string;
}