// src/modules/courses/dto/create-review.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsNumber, IsString, Min, Max, IsOptional } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Foydalanuvchi ID si',
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid'
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'Reyting (1 dan 5 gacha)',
    example: 4
  })
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({
    description: 'Fikr-mulohaza matni',
    example: 'Bu kurs juda foydali va yaxshi tuzilgan.'
  })
  @IsString()
  @IsOptional()
  comment?: string;
}