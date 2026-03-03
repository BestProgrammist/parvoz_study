// src/modules/grades/dto/create-submission.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsUUID, 
  IsString, 
  IsOptional,
  IsArray,
  IsNumber
} from 'class-validator';

export class CreateSubmissionDto {
  @ApiProperty({
    description: 'Vazifa ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  assignmentId: string;

  //yangi maydonlar
  @ApiProperty({
    description: 'Foydalanuvchi ID si',
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid'
  })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({
    description: 'Vazifa tarkibi',
    example: 'Bu vazifaning tarkibi...'
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    description: 'Vazifa ilovasi',
    example: ['attachment1.pdf', 'attachment2.docx']
  })
  // @IsArray()
  @IsString()
  @IsOptional()
  attachments?: string;
//   attachments?: string[];

  @ApiPropertyOptional({
    description: 'O\'qituvchi uchun maxsus eslatmalar',
    example: 'Iltimos, bu vazifani 2024-12-31 gacha topshiring.'
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class GradeSubmissionDto {
  @ApiProperty({
    description: 'Ball qiymati',
    example: 85
  })
  @IsNumber()
  grade: number;

  @ApiPropertyOptional({
    description: 'O\'qituvchi uchun maxsus eslatmalar',
    example: 'Yaxshi ishlangan, lekin ba\'zi joylarda yaxshilanish mumkin.'
  })
  @IsString()
  @IsOptional()
  feedback?: string;
}