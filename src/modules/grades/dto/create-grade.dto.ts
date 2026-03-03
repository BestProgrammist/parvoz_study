// src/modules/grades/dto/create-grade.dto.ts
import { 
  IsUUID, 
  IsEnum, 
  IsNumber, 
  IsString, 
  IsOptional,
  IsBoolean,
  Min,
  Max,
  IsDateString,
  IsArray
} from 'class-validator';
import { GradeType } from '../entities/grade.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGradeDto {
  @ApiProperty({
    description: 'Ball turi',
    enum: GradeType,
    example: GradeType.EXAM
  })
  @IsEnum(GradeType)
  type: GradeType;

  @ApiProperty({
    description: 'Ball qiymati',
    example: 85
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  grade: number;

    @ApiPropertyOptional({
    description: 'Maksimal ball',
    example: 100
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  maxGrade?: number;

  @ApiPropertyOptional({
    description: 'Ball vazifasi (masalan, 0.5)',
    example: 0.5
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  weight?: number;

  @ApiProperty({
    description: 'Ball sanasi',
    example: '2024-12-31'
  })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({
    description: 'Ball uchun izoh yoki feedback',
    example: 'Yaxshi ishladingiz, lekin keyingi safar kodni optimallashtirishga harakat qiling.'
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'Ballni o\'quvchilarga nashr qilish yoki yashirish',
    example: true
  })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @ApiPropertyOptional({
    description: 'Ball uchun izoh yoki feedback',
    example: 'Yaxshi ishladingiz, lekin keyingi safar kodni optimallashtirishga harakat qiling.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Ball uchun semestr yoki davr',
    example: '2024-2025 o\'quv yili'
  })
  @IsString()
  @IsOptional()
  semester?: string;

  @ApiPropertyOptional({
    description: 'Ball uchun kategoriya yoki guruh',
    example: 'Matematika'
  })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Ball uchun chorak',
    example: 1
  })
  @IsNumber()
  @IsOptional()
  quarter?: number;

  @ApiPropertyOptional({
    description: 'Ball uchun izoh yoki feedback',
    example: 'Yaxshi ishladingiz, lekin keyingi safar kodni optimallashtirishga harakat qiling.'
  })
  @IsString()
  @IsOptional()
  feedback?: string;


  // Qo'shimcha maydonlar
  @ApiPropertyOptional({
    description: 'Ball uchun maksimal davomiylik (minutda)',
    example: 120
  })
  @IsNumber()
  @IsOptional()
  maxDuration?: number;

  @ApiProperty({
    description: 'O\'quvchi ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  studentId: string;

    @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;

  @ApiPropertyOptional({
    description: 'Ball qaysi imtihon yoki vazifaga tegishli (agar mavjud bo\'lsa)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  examId?: string;

  @ApiPropertyOptional({
    description: 'Ball qaysi imtihon yoki vazifaga tegishli (agar mavjud bo\'lsa)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  assignmentId?: string;
}

export class UpdateGradeDto extends CreateGradeDto {
  @ApiProperty({
    description: 'Ball ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  id: string;
}

export class BulkGradeDto {
  @ApiProperty({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;

  @ApiProperty({
    description: 'Ball sanasi',
    example: '2024-12-31'
  })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({
    description: 'Ball uchun maksimal ball',
    example: 100
  })
  @IsNumber()
  @Min(0)
  maxGrade?: number;

  @ApiProperty({
    description: 'Ball uchun nom',
    example: 'Matematika imtihoni'
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Ball uchun izoh yoki feedback',
    example: 'Yaxshi ishladingiz, lekin keyingi safar kodni optimallashtirishga harakat qiling.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Ballni o\'quvchilarga nashr qilish yoki yashirish',
    example: true
  })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @ApiPropertyOptional({
    description: 'Ball uchun semestr yoki davr',
    example: '2024-2025 o\'quv yili'
  })
  @IsString()
  @IsOptional()
  semester?: string;

  @ApiPropertyOptional({
    description: 'Ball uchun kategoriya yoki guruh',
    example: 'Matematika'
  })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Ball uchun chorak',
    example: 1
  })
  @IsNumber()
  @IsOptional()
  quarter?: number;

  @ApiPropertyOptional({
    description: 'Ball uchun izoh yoki feedback',
    example: 'Yaxshi ishladingiz, lekin keyingi safar kodni optimallashtirishga harakat qiling.'
  })
  @IsString()
  @IsOptional()
  feedback?: string;


  // Qo'shimcha maydonlar
  @ApiProperty({
    description: 'Ball turi',
    enum: GradeType,
    example: GradeType.EXAM
  })
  @IsEnum(GradeType)
  type: GradeType;

  @ApiProperty({
    description: 'Ball uchun o\'quvchilar ro\'yxati',
    example: [
      {
        studentId: '123e4567-e89b-12d3-a456-426614174000',
        grade: 85,
        feedback: 'Yaxshi ishladingiz, lekin keyingi safar kodni optimallashtirishga harakat qiling.'
      }
    ]
  })
  @IsArray()
  grades: Array<{
    studentId: string;
    grade: number;
    feedback?: string;
  }>;
}