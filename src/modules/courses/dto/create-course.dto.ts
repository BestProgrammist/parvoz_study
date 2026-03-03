// src/modules/courses/dto/create-course.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsNumber, 
  IsOptional, 
  IsArray,
  IsUUID,
  Min,
  Max,
  IsDateString,
  IsUrl
} from 'class-validator';
import { CourseLevel, CourseStatus } from '../entities/course.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({
    description: 'Kurs nomi',
    example: 'Backend dasturlash asoslari'
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Kurs slugi (URL uchun)',
    example: 'backend-dasturlash-asoslari',
  })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({
    description: 'Kurs tavsifi',
    example: 'Bu kurs backend dasturlash asoslarini o\'rgatadi.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Kursning qisqacha tavsifi',
    example: 'Backend dasturlash asoslari kursi'
  })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiPropertyOptional({
    description: 'Kursning qamrab olgan mavzulari',
    example: ['Node.js', 'Express', 'MongoDB']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  topics?: string[];

  @ApiPropertyOptional({
    description: 'Kurs uchun cover rasm URL',
    example: 'https://example.com/cover.jpg'
  })
  @IsUrl()
  @IsOptional()
  coverImage?: string;

  @ApiProperty({
    description: 'Kurs darajasi',
    enum: CourseLevel,
    example: CourseLevel.BEGINNER
  })
  @IsEnum(CourseLevel)
  level: CourseLevel;

  @ApiPropertyOptional({
    description: 'Kurs holati',
    enum: CourseStatus,
    example: CourseStatus.DRAFT
  })
  @IsEnum(CourseStatus)
  @IsOptional()
  status?: CourseStatus;

  @ApiPropertyOptional({
    description: 'Kurs davomiyligi (masalan, "10 hafta", "3 oy")',
    example: '10 hafta'
  })
  @IsString()
  @IsOptional()
  duration?: string;

  @ApiPropertyOptional({
    description: 'Kursning umumiy soatlari',
    example: 40
  })
  @IsNumber()
  @IsOptional()
  totalHours?: number;

    @ApiPropertyOptional({
    description: 'Kurs narxi (so\'mda)',
    example: 100000
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({
    description: 'Kurs uchun chegirma narxi (so\'mda)',
    example: 80000
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discountPrice?: number;

  @ApiPropertyOptional({
    description: 'Kurs uchun maksimal talabalar soni',
    example: 100
  })
  @IsNumber()
  @Min(1)
  @IsOptional()
  maxStudents?: number;

  @ApiPropertyOptional({
    description: 'Kurs boshlanish sanasi',
    example: '2024-09-01T00:00:00Z'
  })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Kurs tugash sanasi',
    example: '2024-12-01T00:00:00Z'
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Kurs uchun talablar',
    example: ['JavaScript asoslarini bilish', 'Git bilan ishlash tajribasi']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  requirements?: string[];

  @ApiPropertyOptional({
    description: 'Kurs uchun o\'rganish natijalari',
    example: ['Node.js bilan ishlash', 'Express frameworkdan foydalanish']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  learningOutcomes?: string[];

  @ApiPropertyOptional({
    description: 'Kurs uchun teglar',
    example: ['backend', 'nodejs', 'express']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiProperty({
    description: 'O\'qituvchi ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  teacherId: string;
}

export class UpdateCourseDto extends CreateCourseDto {
  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  id: string;
}