// src/modules/chat/dto/conversation-query.dto.ts
import { IsUUID, IsOptional, IsBoolean, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConversationQueryDto {
  @ApiProperty({
    description: 'Conversation ID si',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsUUID()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional({
    description: 'Arxivlangan konversatsiyalarni ham ko\'rsatish',
    example: false
  })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isArchived?: boolean;

  @ApiPropertyOptional({
    description: 'Sahifalash uchun sahifa raqami',
    example: 1,
    minimum: 1
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Sahifalash uchun sahifadagi elementlar soni',
    example: 20,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  limit?: number = 20;
}

export class MessageQueryDto {
  @ApiProperty({
    description: 'Chat konversatsiya ID',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsUUID()
  conversationId: string;

  @ApiPropertyOptional({
    description: 'Sahifalash uchun sahifa raqami',
    example: 1,
    minimum: 1
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Sahifalash uchun sahifadagi elementlar soni',
    example: 50,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  limit?: number = 50;

  @ApiPropertyOptional({
    description: 'Xabarlarni bu ID dan oldinroq yuklash',
    example: '123e4567-e89b-12d3-a456-426614174001'
  })
  @IsUUID()
  @IsOptional()
  before?: string; // Xabarlarni oldinroq yuklash
}