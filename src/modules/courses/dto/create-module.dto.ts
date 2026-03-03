// src/modules/courses/dto/create-module.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsUUID, IsOptional } from 'class-validator';

export class CreateModuleDto {
  @ApiProperty({
    description: 'Modul nomi',
    example: 'Node.js ga kirish'
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Modul tavsifi',
    example: 'Bu modul Node.js frameworkini o\'rgatadi.'
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Modul tartibi',
    example: 1
  })
  @IsNumber()
  order: number;

  @ApiPropertyOptional({
    description: 'Modul qaysi kursga tegishli',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsString()
  @IsOptional()
  duration?: string;

  @ApiProperty({
    description: 'Modul qaysi kursga tegishli',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  courseId: string;
}

export class UpdateModuleDto extends CreateModuleDto {
  @ApiProperty({
    description: 'Modul ID si',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid'
  })
  @IsUUID()
  id: string;
}