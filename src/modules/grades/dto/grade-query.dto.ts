// src/modules/grades/dto/grade-query.dto.ts
import { IsUUID, IsOptional, IsEnum, IsNumber, Min, IsString } from 'class-validator';
import { GradeType } from '../entities/grade.entity';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GradeQueryDto {
  @ApiPropertyOptional({
    description: 'Talaba ID si',
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  studentId?: string;

  @ApiPropertyOptional({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Grade turi',
    enum: GradeType,
    example: GradeType.ASSIGNMENT
  })
  @IsEnum(GradeType)
  @IsOptional()
  type?: GradeType;

  //yangi maydonlar
  @ApiPropertyOptional({
    description: 'Minimal ball qiymati',
    example: 50
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  minGrade?: number;

  @ApiPropertyOptional({
    description: 'Maksimal ball qiymati',
    example: 100
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  maxGrade?: number;

  @ApiPropertyOptional({
    description: 'Semester (masalan, "2024 Spring")',
    example: '2024 Spring'
  })
  @IsOptional()
  @IsString()
  semester?: string;

  @ApiPropertyOptional({
    description: 'Quarter (masalan, 1, 2, 3 yoki 4)',
    example: 1
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quarter?: number;

  @ApiPropertyOptional({
    description: 'Minimalpage (masalan, 2)',
    example: 1
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: "Pagedagi limitlar soni",
    example: 20
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  limit?: number = 50;
}