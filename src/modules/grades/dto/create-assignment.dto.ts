// src/modules/grades/dto/create-assignment.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsUUID, 
  IsNumber, 
  IsOptional,
  IsBoolean,
  Min,
  IsDateString,
  Matches,
  Max
} from 'class-validator';
import { AssignmentType, AssignmentStatus } from '../entities/assignment.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAssignmentDto {
  @ApiProperty({
    description: 'Vazifa nomi',
    example: 'Node.js asoslari bo\'yicha topshiriq'
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Vazifa tavsifi',
    example: 'Bu vazifa Node.js asoslarini o\'rganish uchun mo\'ljallangan.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Vazifa turi',
    enum: AssignmentType,
  })
  @IsEnum(AssignmentType)
  type: AssignmentType;

  @ApiPropertyOptional({
    description: 'Vazifa holati',
    enum: AssignmentStatus,
  })
  @IsEnum(AssignmentStatus)
  @IsOptional()
  status?: AssignmentStatus;

  @ApiProperty({
    description: 'Vazifa topshirish muddati',
    example: '2024-12-31T23:59:59Z'
  })
  @IsDateString()
  dueDate: string;

  @ApiProperty({
    description: 'Vazifa topshirish vaqti (masalan, "23:59")',
    example: '23:59'
  })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
  dueTime: string;

  @ApiPropertyOptional({
    description: 'Vazifa uchun maksimal ball',
    example: 100
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  totalPoints?: number;

  @ApiPropertyOptional({
    description: 'Vazifa topshirish uchun ruxsat berilgan kechikish',
    example: 80
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  passingPoints?: number;

  @ApiPropertyOptional({
    description: 'Vazifa uchun kechikish ruxsat berilganmi',
    example: true
  })
  @IsBoolean()
  @IsOptional()
  allowLateSubmission?: boolean;

  @ApiPropertyOptional({
    description: 'Vazifa uchun kechikish jarimasi (foizda)',
    example: 10
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  latePenalty?: number;

  @ApiPropertyOptional({
    description: 'Vazifa uchun taxminiy bajarish vaqti (masalan, "2 soat")',
    example: '2 soat'
  })
  @IsString()
  @IsOptional()
  estimatedTime?: string;

  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;
}

export class UpdateAssignmentDto extends CreateAssignmentDto {
  @ApiProperty({
    description: 'Vazifa ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  id: string;
}