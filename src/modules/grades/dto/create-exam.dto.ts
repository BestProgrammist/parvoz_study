// src/modules/grades/dto/create-exam.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsUUID, 
  IsNumber, 
  IsOptional,
  IsBoolean,
  Min,
  IsDateString,
  Matches
} from 'class-validator';
import { ExamType, ExamStatus } from '../entities/exam.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateExamDto {
  @ApiProperty({
    description: 'Imtihon nomi',
    example: 'Node.js asoslari bo\'yicha imtihon'
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Imtihon tavsifi',
    example: 'Bu imtihon Node.js asoslarini o\'rganish uchun mo\'ljallangan.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Imtihon turi',
    enum: ExamType,
  })
  @IsEnum(ExamType)
  type: ExamType;

  @ApiPropertyOptional({
    description: 'Imtihon holati',
    enum: ExamStatus,
  })
  @IsEnum(ExamStatus)
  @IsOptional()
  status?: ExamStatus;

  @ApiProperty({
    description: 'Imtihon sanasi',
    example: '2024-12-31'
  })
  @IsDateString()
  date: string;

  @ApiProperty({
    description: 'Imtihon boshlanish vaqti (masalan, "09:00")',
    example: '09:00'
  })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
  startTime: string;

  @ApiProperty({
    description: 'Imtihon tugash vaqti (masalan, "11:00")',
    example: '11:00'
  })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
  endTime: string;

    @ApiPropertyOptional({
    description: 'Imtihon davomiyligi (minutda)',
    example: 120
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  duration?: number;

  @ApiPropertyOptional({
    description: 'Imtihon uchun maksimal ball',
    example: 100
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  totalMarks?: number;

  @ApiPropertyOptional({
    description: 'Imtihon uchun o\'tish balli',
    example: 60
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  passingMarks?: number;

  @ApiPropertyOptional({
    description: 'Imtihon xonasi yoki onlayn bo\'lsa, onlayn platforma',
    example: 'Zoom' // yoki '123e4567-e89b-12d3-a456-426614174000' (agar xona UUID bo\'lsa)
  })
  @IsString()
  @IsOptional()
  room?: string;

  @ApiPropertyOptional({
    description: 'Imtihon onlayn bo\'lsa, true; aks holda false',
    example: true
  })
  @IsBoolean()
  @IsOptional()
  isOnline?: boolean;

  @ApiPropertyOptional({
    description: 'Imtihon uchun maxsus ko\'rsatmalar',
    example: 'Imtihon paytida internetga ulanishingiz mumkin emas.'
  })
  @IsString()
  @IsOptional()
  instructions?: string;

  // yangi qo'shimcha maydonlar, masalan, savollar yoki javoblar formatida
  @ApiPropertyOptional({
    description: 'Imtihon uchun qo\'shimcha ma\'lumotlar (masalan, savollar yoki javoblar formatida)',
    example: 'Savollar: 1. Node.js nima? 2. Express framework nima?'
  })
  @IsString()
  @IsOptional()
  additionalInfo?: string;

  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;
}

export class UpdateExamDto extends CreateExamDto {
  @ApiProperty({
    description: 'Imtihon ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  id: string;
}