// src/modules/schedule/dto/create-lesson.dto.ts
import { 
  IsString, 
  IsEnum, 
  IsUUID, 
  IsOptional, 
  IsTimeZone,
  IsBoolean,
  Matches, 
  IsArray
} from 'class-validator';
import { LessonType, WeekDay } from '../entities/lesson.entity';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLessonDto {
  @ApiProperty({
    description: 'Dars nomi',
    example: 'Node.js ga kirish'
  })
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Dars tavsifi',
    example: 'Node.js dasturlash platformasi haqida umumiy ma\'lumot'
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

  @ApiProperty({
    description: 'Hafta kuni',
    enum: WeekDay,
  })
  @IsEnum(WeekDay)
  weekDay: WeekDay;

  @ApiProperty({
    description: 'Dars boshlanish vaqti (masalan, "09:00")',
    example: '09:00'
  })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Vaqt formati HH:MM bo\'lishi kerak'
  })
  startTime: string;

  @ApiProperty({
    description: 'Dars tugash vaqti (masalan, "10:30")',
    example: '10:30'
  })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Vaqt formati HH:MM bo\'lishi kerak'
  })
  endTime: string;

  @ApiProperty({
    description: 'Dars xonasi',
    example: '101-a'
  })
  @IsString()
  room: string;

  @ApiPropertyOptional({
    description: 'Dars uchun maxsus eslatmalar',
    example: 'Bu darsda Node.js asoslarini o\'rganamiz, shuning uchun tayyor bo\'ling.'
  })
  @IsString()
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({
    description: 'Dars uchun maxsus eslatmalar',
    example: 'Bu darsda Node.js asoslarini o\'rganamiz, shuning uchun tayyor bo\'ling.'
  })
  @IsString()
  @IsOptional()
  groupName?: string;

  @ApiProperty({
    description: 'O\'qituvchi ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  teacherId: string;

  @ApiPropertyOptional({
    description: 'Kurs ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  courseId?: string;

  //yangi maydonlar
  @ApiPropertyOptional({
    description: 'Talaba ID si',
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid'
  })
  @IsUUID()
  @IsOptional()
  studentId?: string;

  //yangi maydonlar
  @ApiPropertyOptional({
    description: 'Dars uchun maxsus eslatmalar',
    example: 'Bu darsda Node.js asoslarini o\'rganamiz, shuning uchun tayyor bo\'ling.'
  })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({
    description: 'Dars faol yoki faolsizligi',
    example: true
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateLessonDto extends CreateLessonDto {
  @IsUUID()
  id: string;
}

export class CreateAttendanceDto {
  @IsUUID()
  lessonId: string;

  @IsUUID()
  studentId: string;

  @IsEnum(['present', 'absent', 'late', 'excused'])
  status: string;

  @IsString()
  @IsOptional()
  reason?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;
}

export class BulkAttendanceDto {
  @IsUUID()
  lessonId: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;

  @IsArray()
  attendances: Array<{
    studentId: string;
    status: string;
    reason?: string;
  }>;
}