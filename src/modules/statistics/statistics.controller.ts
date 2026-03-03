// src/modules/statistics/statistics.controller.ts
import {
  Controller,
  Get,
  UseGuards,
  Query,
  Param
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { StatisticsService } from './statistics.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User, UserRole } from '../../users/entities/user.entity';

@ApiTags('statistics')
@Controller('statistics')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('dashboard/student')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Student dashboard statistikasi' })
  async getStudentDashboardStats(@CurrentUser() user: User) {
    return this.statisticsService.getStudentDashboardStats(user.id);
  }

  @Get('dashboard/teacher')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Teacher dashboard statistikasi' })
  async getTeacherDashboardStats(@CurrentUser() user: User) {
    return this.statisticsService.getTeacherDashboardStats(user.id);
  }

  @Get('dashboard/parent')
  @Roles(UserRole.PARENT)
  @ApiOperation({ summary: 'Parent dashboard statistikasi' })
  async getParentDashboardStats(@CurrentUser() user: User) {
    return this.statisticsService.getParentDashboardStats(user.id);
  }

  @Get('dashboard/admin')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Admin dashboard statistikasi' })
  async getAdminDashboardStats() {
    return this.statisticsService.getAdminDashboardStats();
  }

  @Get('student/:studentId')
  @Roles(UserRole.ADMIN, UserRole.TEACHER, UserRole.PARENT)
  @ApiOperation({ summary: 'Student statistikasini olish' })
  async getStudentStats(@Param('studentId') studentId: string) {
    return this.statisticsService.getStudentDashboardStats(studentId);
  }

  @Get('teacher/:teacherId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Teacher statistikasini olish' })
  async getTeacherStats(@Param('teacherId') teacherId: string) {
    return this.statisticsService.getTeacherDashboardStats(teacherId);
  }
}