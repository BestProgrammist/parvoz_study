// src/modules/grades/grades.controller.ts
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
import { GradesService } from './grades.service';
import { 
  CreateGradeDto, 
  UpdateGradeDto, 
  BulkGradeDto 
} from './dto/create-grade.dto';
import { CreateExamDto, UpdateExamDto } from './dto/create-exam.dto';
import { CreateAssignmentDto, UpdateAssignmentDto } from './dto/create-assignment.dto';
import { CreateSubmissionDto, GradeSubmissionDto } from './dto/create-submission.dto';
import { GradeQueryDto } from './dto/grade-query.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User, UserRole } from '../../users/entities/user.entity';

@ApiTags('grades')
@Controller('grades')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class GradesController {
  constructor(private readonly gradesService: GradesService) {}

  // ============ GRADES ============

  @Post()
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi baho qo\'shish' })
  async createGrade(
    @Body() createGradeDto: CreateGradeDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.createGrade(createGradeDto, user.id);
  }

  @Post('bulk')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Ommaviy baho qo\'shish' })
  async createBulkGrades(
    @Body() bulkGradeDto: BulkGradeDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.createBulkGrades(bulkGradeDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Baholarni olish' })
  async findAllGrades(@Query() query: GradeQueryDto) {
    return this.gradesService.findAllGrades(query);
  }

  @Get('student/:studentId')
  @ApiOperation({ summary: 'Student baholarini olish' })
  async getStudentGrades(
    @Param('studentId') studentId: string,
    @Query('courseId') courseId?: string,
  ) {
    return this.gradesService.getStudentGrades(studentId, courseId);
  }

  @Get('my-grades')
  @ApiOperation({ summary: 'Mening baholarim' })
  async getMyGrades(
    @CurrentUser() user: User,
    @Query('courseId') courseId?: string,
  ) {
    return this.gradesService.getStudentGrades(user.id, courseId);
  }

  @Get('course/:courseId')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Kurs baholarini olish' })
  async getCourseGrades(
    @Param('courseId') courseId: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.getCourseGrades(courseId, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Baho ma\'lumotlarini olish' })
  async findGradeById(@Param('id') id: string) {
    return this.gradesService.findGradeById(id);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Bahoni tahrirlash' })
  async updateGrade(
    @Param('id') id: string,
    @Body() updateGradeDto: UpdateGradeDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.updateGrade(id, updateGradeDto, user.id);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Bahoni o\'chirish' })
  async deleteGrade(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.gradesService.deleteGrade(id, user.id);
  }

  @Post(':id/publish')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Bahoni publish qilish' })
  async publishGrade(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.publishGrade(id, user.id);
  }

  @Post('publish/bulk')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Bir nechta baholarni publish qilish' })
  async publishBulkGrades(
    @Body() data: { gradeIds: string[] },
    @CurrentUser() user: User,
  ) {
    await this.gradesService.publishBulkGrades(data.gradeIds, user.id);
    return { success: true };
  }

  // ============ EXAMS ============

  @Post('exams')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi imtihon yaratish' })
  async createExam(
    @Body() createExamDto: CreateExamDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.createExam(createExamDto, user.id);
  }

  @Get('exams')
  @ApiOperation({ summary: 'Barcha imtihonlarni olish' })
  async findAllExams(@Query('courseId') courseId?: string) {
    return this.gradesService.findAllExams(courseId);
  }

  @Get('exams/:id')
  @ApiOperation({ summary: 'Imtihon ma\'lumotlarini olish' })
  async findExamById(@Param('id') id: string) {
    return this.gradesService.findExamById(id);
  }

  @Put('exams/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Imtihonni tahrirlash' })
  async updateExam(
    @Param('id') id: string,
    @Body() updateExamDto: UpdateExamDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.updateExam(id, updateExamDto, user.id);
  }

  @Delete('exams/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Imtihonni o\'chirish' })
  async deleteExam(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.gradesService.deleteExam(id, user.id);
  }

  @Post('exams/:id/start')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Imtihonni boshlash' })
  async startExam(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.startExam(id, user.id);
  }

  @Post('exams/:id/complete')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Imtihonni yakunlash' })
  async completeExam(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.completeExam(id, user.id);
  }

  // ============ ASSIGNMENTS ============

  @Post('assignments')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Yangi topshiriq yaratish' })
  async createAssignment(
    @Body() createAssignmentDto: CreateAssignmentDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.createAssignment(createAssignmentDto, user.id);
  }

  @Get('assignments')
  @ApiOperation({ summary: 'Barcha topshiriqlarni olish' })
  async findAllAssignments(@Query('courseId') courseId?: string) {
    return this.gradesService.findAllAssignments(courseId);
  }

  @Get('assignments/:id')
  @ApiOperation({ summary: 'Topshiriq ma\'lumotlarini olish' })
  async findAssignmentById(@Param('id') id: string) {
    return this.gradesService.findAssignmentById(id);
  }

  @Put('assignments/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Topshiriqni tahrirlash' })
  async updateAssignment(
    @Param('id') id: string,
    @Body() updateAssignmentDto: UpdateAssignmentDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.updateAssignment(id, updateAssignmentDto, user.id);
  }

  @Delete('assignments/:id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Topshiriqni o\'chirish' })
  async deleteAssignment(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.gradesService.deleteAssignment(id, user.id);
  }

  @Post('assignments/:id/publish')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Topshiriqni publish qilish' })
  async publishAssignment(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.publishAssignment(id, user.id);
  }

  // ============ SUBMISSIONS ============

  @Post('submissions')
  @ApiOperation({ summary: 'Topshiriq yuborish' })
  async createSubmission(
    @Body() createSubmissionDto: CreateSubmissionDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.createSubmission(createSubmissionDto, user.id);
  }

  @Put('submissions/:id')
  @ApiOperation({ summary: 'Topshiriqni yangilash' })
  async updateSubmission(
    @Param('id') id: string,
    @Body() createSubmissionDto: CreateSubmissionDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.updateSubmission(id, createSubmissionDto, user.id);
  }

  @Post('submissions/:id/grade')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Topshiriqni baholash' })
  async gradeSubmission(
    @Param('id') id: string,
    @Body() gradeSubmissionDto: GradeSubmissionDto,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.gradeSubmission(id, gradeSubmissionDto, user.id);
  }

  @Get('assignments/:assignmentId/submissions')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Topshiriq submissions larini olish' })
  async getSubmissions(
    @Param('assignmentId') assignmentId: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.getSubmissions(assignmentId, user.id);
  }

  @Get('assignments/:assignmentId/my-submission')
  @ApiOperation({ summary: 'Mening topshiriq yuborishim' })
  async getMySubmission(
    @Param('assignmentId') assignmentId: string,
    @CurrentUser() user: User,
  ) {
    return this.gradesService.getMySubmission(assignmentId, user.id);
  }

  // ============ ANALYTICS ============

  @Get('analytics/student/:studentId')
  @ApiOperation({ summary: 'Student analitikasini olish' })
  async getStudentAnalytics(
    @Param('studentId') studentId: string,
    @Query('courseId') courseId?: string,
  ) {
    return this.gradesService.getStudentAnalytics(studentId, courseId);
  }

  @Get('analytics/my')
  @ApiOperation({ summary: 'Mening analitikam' })
  async getMyAnalytics(
    @CurrentUser() user: User,
    @Query('courseId') courseId?: string,
  ) {
    return this.gradesService.getStudentAnalytics(user.id, courseId);
  }

  @Get('analytics/teacher')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiOperation({ summary: 'Teacher analitikasini olish' })
  async getTeacherAnalytics(@CurrentUser() user: User) {
    return this.gradesService.getTeacherAnalytics(user.id);
  }

  @Get('report/student/:studentId')
  @ApiOperation({ summary: 'Student hisobotini olish' })
  async getStudentReport(
    @Param('studentId') studentId: string,
    @Query('semester') semester?: string,
  ) {
    return this.gradesService.getStudentReport(studentId, semester);
  }

  @Get('report/my')
  @ApiOperation({ summary: 'Mening hisobotim' })
  async getMyReport(
    @CurrentUser() user: User,
    @Query('semester') semester?: string,
  ) {
    return this.gradesService.getStudentReport(user.id, semester);
  }
}