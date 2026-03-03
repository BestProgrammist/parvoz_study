// src/modules/courses/courses.controller.ts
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
import { CoursesService } from './courses.service';
import { CreateCourseDto, UpdateCourseDto } from './dto/create-course.dto';
import { CreateModuleDto, UpdateModuleDto } from './dto/create-module.dto';
import { CreateLessonDto, UpdateLessonDto } from './dto/create-lesson.dto';
import { EnrollDto, UpdateProgressDto } from './dto/enrollment.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User, UserRole } from '../../users/entities/user.entity';

@ApiTags('courses')
@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  // ============ COURSES ============

  @Post()
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi kurs yaratish' })
  async createCourse(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.createCourse(createCourseDto, user);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Barcha kurslarni olish' })
  async findAllCourses(@Query() query: any) {
    return this.coursesService.findAllCourses(query);
  }

  @Public()
  @Get('slug/:slug')
  @ApiOperation({ summary: 'Kursni slug bo\'yicha olish' })
  async findCourseBySlug(@Param('slug') slug: string) {
    return this.coursesService.findCourseBySlug(slug);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Kursni ID bo\'yicha olish' })
  async findCourseById(@Param('id') id: string) {
    return this.coursesService.findCourseById(id);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Kursni tahrirlash' })
  async updateCourse(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.updateCourse(id, updateCourseDto, user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kursni o\'chirish' })
  async deleteCourse(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.coursesService.deleteCourse(id, user);
  }

  // ============ MODULES ============

  @Post('modules')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi modul qo\'shish' })
  async createModule(
    @Body() createModuleDto: CreateModuleDto,
  ) {
    return this.coursesService.createModule(createModuleDto);
  }

  @Put('modules/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Modulni tahrirlash' })
  async updateModule(
    @Param('id') id: string,
    @Body() updateModuleDto: UpdateModuleDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.updateModule(id, updateModuleDto, user);
  }

  @Delete('modules/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Modulni o\'chirish' })
  async deleteModule(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.coursesService.deleteModule(id, user);
  }

  // ============ LESSONS ============

  @Post('lessons')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi dars qo\'shish' })
  async createLesson(
    @Body() createLessonDto: CreateLessonDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.createLesson(createLessonDto, user);
  }

  @Put('lessons/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Darsni tahrirlash' })
  async updateLesson(
    @Param('id') id: string,
    @Body() updateLessonDto: UpdateLessonDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.updateLesson(id, updateLessonDto, user);
  }

  @Delete('lessons/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Darsni o\'chirish' })
  async deleteLesson(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.coursesService.deleteLesson(id, user);
  }

  @Post('lessons/:id/complete')
  @ApiOperation({ summary: 'Darsni tugallangan deb belgilash' })
  async markLessonComplete(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.coursesService.markLessonComplete(id, user);
    return { message: 'Dars tugallandi' };
  }

  // ============ ENROLLMENT ============

  @Post('enroll')
  @ApiOperation({ summary: 'Kursga yozilish' })
  async enroll(
    @Body() enrollDto: EnrollDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.enrollStudent(enrollDto, user);
  }

  @Get('my-enrollments')
  @ApiOperation({ summary: 'Mening kurslarim' })
  async getMyEnrollments(@CurrentUser() user: User) {
    return this.coursesService.getStudentEnrollments(user);
  }

  @Get(':courseId/enrollments')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Kursga yozilgan o\'quvchilar' })
  async getCourseEnrollments(
    @Param('courseId') courseId: string,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.getCourseEnrollments(courseId, user);
  }

  @Post('progress')
  @ApiOperation({ summary: 'Progressni yangilash' })
  async updateProgress(
    @Body() updateProgressDto: UpdateProgressDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.updateProgress(updateProgressDto, user);
  }

  // ============ REVIEWS ============

  @Post('reviews')
  @ApiOperation({ summary: 'Review yozish' })
  async createReview(
    @Body() createReviewDto: CreateReviewDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.createReview(createReviewDto, user);
  }

  @Public()
  @Get(':courseId/reviews')
  @ApiOperation({ summary: 'Kurs reviewlarini olish' })
  async getCourseReviews(@Param('courseId') courseId: string) {
    return this.coursesService.getCourseReviews(courseId);
  }

  // ============ TEACHER ============

  @Get('teacher/:teacherId')
  @ApiOperation({ summary: 'Teacher kurslarini olish' })
  async getTeacherCourses(@Param('teacherId') teacherId: string) {
    return this.coursesService.getTeacherCourses(teacherId);
  }

  @Get('teacher/:teacherId/stats')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Teacher statistikasini olish' })
  async getTeacherStats(@Param('teacherId') teacherId: string) {
    return this.coursesService.getTeacherStats(teacherId);
  }
}