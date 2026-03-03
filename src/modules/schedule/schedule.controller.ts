// src/modules/schedule/schedule.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ScheduleService } from './schedule.service';
import { CreateLessonDto, UpdateLessonDto, CreateAttendanceDto, BulkAttendanceDto } from './dto/create-lesson.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User, UserRole } from '../../users/entities/user.entity';

@ApiTags('schedule')
@Controller('schedule')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  // ============ LESSONS ============

  @Post('lessons')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi dars qo\'shish' })
  async createLesson(
    @Body() createLessonDto: CreateLessonDto,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.createLesson(createLessonDto, user);
  }

  @Get('lessons')
  @ApiOperation({ summary: 'Barcha darslarni olish' })
  async findAllLessons(@Query() query: any) {
    return this.scheduleService.findAllLessons(query);
  }

  @Get('lessons/:id')
  @ApiOperation({ summary: 'Dars ma\'lumotlarini olish' })
  async findLessonById(@Param('id') id: string) {
    return this.scheduleService.findLessonById(id);
  }

  @Put('lessons/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Darsni tahrirlash' })
  async updateLesson(
    @Param('id') id: string,
    @Body() updateLessonDto: UpdateLessonDto,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.updateLesson(id, updateLessonDto, user);
  }

  @Delete('lessons/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Darsni o\'chirish' })
  async deleteLesson(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.scheduleService.deleteLesson(id, user);
  }

  // ============ STUDENT SCHEDULE ============

  @Get('student/:studentId')
  @ApiOperation({ summary: 'Student dars jadvalini olish' })
  async getStudentSchedule(@Param('studentId') studentId: string) {
    return this.scheduleService.getStudentSchedule(studentId);
  }

  @Get('student/me')
  @ApiOperation({ summary: 'Mening dars jadvalim (student)' })
  async getMySchedule(@CurrentUser() user: User) {
    if (user.role === UserRole.STUDENT) {
      return this.scheduleService.getStudentSchedule(user.id);
    } else if (user.role === UserRole.TEACHER) {
      return this.scheduleService.getTeacherSchedule(user.id);
    }
    return { message: 'Jadval topilmadi' };
  }

  @Get('teacher/:teacherId')
  @ApiOperation({ summary: 'Teacher dars jadvalini olish' })
  async getTeacherSchedule(@Param('teacherId') teacherId: string) {
    return this.scheduleService.getTeacherSchedule(teacherId);
  }

  // ============ ATTENDANCE ============

  @Post('attendance')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Davomat belgilash' })
  async markAttendance(
    @Body() createAttendanceDto: CreateAttendanceDto,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.markAttendance(createAttendanceDto, user);
  }

  @Post('attendance/bulk')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Ommaviy davomat belgilash' })
  async markBulkAttendance(
    @Body() bulkAttendanceDto: BulkAttendanceDto,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.markBulkAttendance(bulkAttendanceDto, user);
  }

  @Get('attendance/lesson/:lessonId')
  @ApiOperation({ summary: 'Dars bo\'yicha davomatni olish' })
  async getLessonAttendance(
    @Param('lessonId') lessonId: string,
    @Query('date') date: string,
  ) {
    return this.scheduleService.getLessonAttendance(lessonId, date);
  }

  @Get('attendance/student/:studentId')
  @ApiOperation({ summary: 'Student davomatini olish' })
  async getStudentAttendance(
    @Param('studentId') studentId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.scheduleService.getStudentAttendance(studentId, startDate, endDate);
  }

  @Get('attendance/me')
  @ApiOperation({ summary: 'Mening davomatim' })
  async getMyAttendance(
    @CurrentUser() user: User,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.scheduleService.getStudentAttendance(user.id, startDate, endDate);
  }

  // ============ WEEK SCHEDULE ============

  @Get('week')
  @ApiOperation({ summary: 'Haftalik jadvalni olish' })
  async getWeekSchedule(
    @Query('weekStart') weekStart: string,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.getWeekSchedule(weekStart, user);
  }

  // ============ TEMPLATES ============

  @Post('templates')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Jadval template yaratish' })
  async createTemplate(
    @Body('name') name: string,
    @Body('schedule') schedule: any,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.createTemplate(name, schedule, user);
  }

  @Post('templates/:templateId/apply')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Templateni qo\'llash' })
  async applyTemplate(
    @Param('templateId') templateId: string,
    @Body('startDate') startDate: Date,
    @CurrentUser() user: User,
  ) {
    return this.scheduleService.applyTemplate(templateId, startDate, user);
  }
}