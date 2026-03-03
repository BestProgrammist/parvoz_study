// src/modules/admin/admin.controller.ts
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
  Patch
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiBearerAuth, 
  ApiOperation, 
  ApiResponse,
  ApiQuery 
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User, UserRole, UserStatus } from '../../users/entities/user.entity';
import { CourseStatus } from '../../modules/courses/entities/course.entity';
import { CreateUserDto } from '../../users/dto/create-user.dto';
import { UpdateUserDto } from '../../users/dto/update-user.dto';

@ApiTags('admin')
@Controller('admin')
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ============ DASHBOARD ============

  @Get('dashboard')
  @ApiOperation({ summary: 'Admin dashboard ma\'lumotlari' })
  async getDashboard() {
    const [stats, systemStats] = await Promise.all([
      this.adminService.getSystemStatistics(),
      this.adminService.getSystemSettings()
    ]);

    return {
      statistics: stats,
      settings: systemStats
    };
  }

  // ============ USER MANAGEMENT ============

  @Get('users')
  @ApiOperation({ summary: 'Barcha foydalanuvchilarni olish' })
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  @ApiQuery({ name: 'status', required: false, enum: UserStatus })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async getAllUsers(@Query() query: any) {
    return this.adminService.getAllUsers(query);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Foydalanuvchi ma\'lumotlarini olish' })
  async getUserDetails(@Param('id') id: string) {
    return this.adminService.getUserDetails(id);
  }

  @Post('users')
  @ApiOperation({ summary: 'Yangi foydalanuvchi qo\'shish' })
  async createUser(@Body() createUserDto: CreateUserDto) {
    return this.adminService.createUser(createUserDto);
  }

  @Put('users/:id')
  @ApiOperation({ summary: 'Foydalanuvchi ma\'lumotlarini yangilash' })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto
  ) {
    return this.adminService.updateUser(id, updateUserDto);
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Foydalanuvchi statusini o\'zgartirish' })
  async updateUserStatus(
    @Param('id') id: string,
    @Body('status') status: UserStatus
  ) {
    return this.adminService.updateUserStatus(id, status);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Foydalanuvchi rolini o\'zgartirish' })
  async updateUserRole(
    @Param('id') id: string,
    @Body('role') role: UserRole
  ) {
    return this.adminService.updateUserRole(id, role);
  }

  @Delete('users/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Foydalanuvchini o\'chirish' })
  async deleteUser(@Param('id') id: string) {
    await this.adminService.deleteUser(id);
  }

  @Post('users/bulk')
  @ApiOperation({ summary: 'Bir nechta foydalanuvchilarni yangilash' })
  async bulkUpdateUsers(
    @Body('userIds') userIds: string[],
    @Body('action') action: string,
    @Body('data') data?: any
  ) {
    await this.adminService.bulkUpdateUsers(userIds, action, data);
    return { success: true };
  }

  // ============ COURSE MANAGEMENT ============

  @Get('courses')
  @ApiOperation({ summary: 'Barcha kurslarni olish' })
  @ApiQuery({ name: 'status', required: false, enum: CourseStatus })
  @ApiQuery({ name: 'level', required: false })
  @ApiQuery({ name: 'teacherId', required: false })
  @ApiQuery({ name: 'search', required: false })
  async getAllCourses(@Query() query: any) {
    return this.adminService.getAllCourses(query);
  }

  @Get('courses/:id')
  @ApiOperation({ summary: 'Kurs ma\'lumotlarini olish' })
  async getCourseDetails(@Param('id') id: string) {
    return this.adminService.getCourseDetails(id);
  }

  @Patch('courses/:id/status')
  @ApiOperation({ summary: 'Kurs statusini o\'zgartirish' })
  async updateCourseStatus(
    @Param('id') id: string,
    @Body('status') status: CourseStatus
  ) {
    return this.adminService.updateCourseStatus(id, status);
  }

  @Delete('courses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Kursni o\'chirish' })
  async deleteCourse(@Param('id') id: string) {
    await this.adminService.deleteCourse(id);
  }

  // ============ STATISTICS ============

  @Get('statistics/system')
  @ApiOperation({ summary: 'Sistema statistikasi' })
  async getSystemStatistics() {
    return this.adminService.getSystemStatistics();
  }

  @Get('statistics/users')
  @ApiOperation({ summary: 'Foydalanuvchilar statistikasi' })
  async getUserStatistics(@Query() query: any) {
    return this.adminService.generateUserReport(query);
  }

  @Get('statistics/courses')
  @ApiOperation({ summary: 'Kurslar statistikasi' })
  async getCourseStatistics(@Query() query: any) {
    return this.adminService.generateCourseReport(query);
  }

  @Get('statistics/financial')
  @ApiOperation({ summary: 'Moliyaviy statistika' })
  async getFinancialStatistics(@Query() query: any) {
    return this.adminService.generateFinancialReport(query);
  }

  // ============ REPORTS ============

  @Get('reports/users')
  @ApiOperation({ summary: 'Foydalanuvchilar hisoboti' })
  async getUserReport(@Query() query: any) {
    return this.adminService.generateUserReport(query);
  }

  @Get('reports/courses')
  @ApiOperation({ summary: 'Kurslar hisoboti' })
  async getCourseReport(@Query() query: any) {
    return this.adminService.generateCourseReport(query);
  }

  @Get('reports/financial')
  @ApiOperation({ summary: 'Moliyaviy hisobot' })
  async getFinancialReport(@Query() query: any) {
    return this.adminService.generateFinancialReport(query);
  }

  // ============ ACTIVITY LOGS ============

  @Get('logs')
  @ApiOperation({ summary: 'Aktivlik loglari' })
  async getActivityLogs(@Query() query: any) {
    return this.adminService.getActivityLogs(query);
  }

  // ============ SYSTEM SETTINGS ============

  @Get('settings')
  @ApiOperation({ summary: 'Sistema sozlamalarini olish' })
  async getSystemSettings() {
    return this.adminService.getSystemSettings();
  }

  @Put('settings')
  @ApiOperation({ summary: 'Sistema sozlamalarini yangilash' })
  async updateSystemSettings(@Body() settings: any) {
    return this.adminService.updateSystemSettings(settings);
  }

  // ============ BACKUP ============

  @Post('backup')
  @ApiOperation({ summary: 'Backup yaratish' })
  async createBackup() {
    return this.adminService.createBackup();
  }

  @Get('backups')
  @ApiOperation({ summary: 'Backuplar ro\'yxati' })
  async getBackups() {
    return this.adminService.getBackups();
  }

  @Post('backups/restore/:filename')
  @ApiOperation({ summary: 'Backupni tiklash' })
  async restoreBackup(@Param('filename') filename: string) {
    return this.adminService.restoreBackup(filename);
  }
}