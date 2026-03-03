// src/modules/courses/dto/create-lesson.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsNumber, 
  IsUUID, 
  IsOptional,
  IsBoolean,
  IsUrl,
  IsArray
} from 'class-validator';
import { LessonType } from '../entities/lesson.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLessonDto {
  @ApiProperty({
    description: 'Dars nomi',
    example: 'Node.js ga kirish'
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Dars tavsifi',
    example: 'Bu dars Node.js frameworkini o\'rgatadi.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Dars turi',
    enum: LessonType,
  })
  @IsEnum(LessonType)
  type: LessonType;

  @ApiPropertyOptional({
    description: 'Dars uchun kontent (masalan, markdown yoki HTML)',
    example: '# Node.js ga kirish\nBu darsda Node.js frameworkini o\'rganamiz.'
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    description: 'Dars uchun video URL',
    example: 'https://example.com/lesson-video.mp4'
  })
  @IsUrl()
  @IsOptional()
  videoUrl?: string;

  @ApiPropertyOptional({
    description: 'Dars uchun video davomiyligi (masalan, "15:30")',
    example: '15:30'
  })
  @IsString()
  @IsOptional()
  videoDuration?: string;

  @ApiProperty({
    description: 'Dars tartibi',
    example: 1
  })
  @IsNumber()
  order: number;

  @ApiPropertyOptional({
    description: 'Dars bepulmi yoki yo\'qmi',
    example: true
  })
  @IsBoolean()
  @IsOptional()
  isFree?: boolean;

  @ApiPropertyOptional({
    description: 'Dars uchun qo\'shimcha resurslar URL lari',
    example: ['https://example.com/resource1.pdf', 'https://example.com/resource2.pdf']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  resources?: string[];

  @ApiPropertyOptional({
    description: 'Dars uchun savollar',
    example: 'Node.js qanday o\'rnatiladi?'
  })
  @IsString()
  @IsOptional()
  quizData?: string;

  @ApiProperty({
    description: 'Dars qaysi modulga tegishli',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  moduleId: string;
}

export class UpdateLessonDto extends CreateLessonDto {
  @ApiProperty({
    description: 'Dars ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  id: string;
}