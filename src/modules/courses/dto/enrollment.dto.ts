// src/modules/courses/dto/enrollment.dto.ts
import { IsUUID, IsEnum, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { EnrollmentStatus } from '../entities/enrollment.entity';
import { ApiProperty } from '@nestjs/swagger';

export class EnrollDto {
  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;
}

export class UpdateProgressDto {
  @ApiProperty({
    description: 'Kursga yozilish holati',
    enum: EnrollmentStatus,
    example: EnrollmentStatus.IN_PROGRESS
  })
  @IsEnum(EnrollmentStatus)
  status: EnrollmentStatus;

  @ApiProperty({
    description: 'Kursdagi progress foizda (0 dan 100 gacha)',
    example: 75
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  progress: number;

  @ApiProperty({
    description: 'Eng so\'ngi o\'rganilgan dars ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  lessonId: string;

  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;
}