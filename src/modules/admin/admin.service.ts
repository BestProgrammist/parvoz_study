// src/modules/admin/admin.service.ts
import { 
  Injectable, 
  Logger, 
  NotFoundException,
  BadRequestException 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, In, MoreThan, LessThan } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '../../users/entities/user.entity';
import { Course, CourseStatus } from '../../modules/courses/entities/course.entity';
import { Enrollment, EnrollmentStatus } from '../../modules/courses/entities/enrollment.entity';
import { Grade } from '../../modules/grades/entities/grade.entity';
import { Lesson } from '../../modules/schedule/entities/lesson.entity';
import { Attendance } from '../../modules/schedule/entities/attendance.entity';
import { Message } from '../../modules/chat/entities/message.entity';
import { Conversation } from '../../modules/chat/entities/conversation.entity';
import { CreateUserDto } from '../../users/dto/create-user.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(Enrollment)
    private enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(Grade)
    private gradeRepository: Repository<Grade>,
    @InjectRepository(Lesson)
    private lessonRepository: Repository<Lesson>,
    @InjectRepository(Attendance)
    private attendanceRepository: Repository<Attendance>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
  ) {}

  // ============ USER MANAGEMENT ============

  async getAllUsers(query: any): Promise<{ users: User[]; total: number }> {
    const { 
      role, 
      status, 
      search, 
      page = 1, 
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = query;

    const where: any = {};

    if (role) where.role = role;
    if (status) where.status = status;
    if (search) {
      where.username = Like(`%${search}%`);
    }

    const [users, total] = await this.userRepository.findAndCount({
      where,
      skip: (page - 1) * limit,
      take: limit,
      order: { [sortBy]: sortOrder },
      select: ['id', 'email', 'username', 'firstName', 'lastName', 'role', 'status', 'createdAt', 'lastLoginAt']
    });

    return { users, total };
  }

  async getUserDetails(userId: string): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['profile']
    });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    // Get user's courses
    const enrollments = await this.enrollmentRepository.find({
      where: { studentId: userId },
      relations: ['course']
    });

    // Get user's grades if student
    let grades = [] as Grade[];
    if (user.role === UserRole.STUDENT) {
      grades = await this.gradeRepository.find({
        where: { studentId: userId },
        relations: ['course'],
        order: { createdAt: 'DESC' },
        take: 10
      });
    }

    // Get user's attendance if student
    let attendance = [] as Attendance[];
    if (user.role === UserRole.STUDENT) {
      attendance = await this.attendanceRepository.find({
        where: { studentId: userId },
        relations: ['lesson'],
        order: { date: 'DESC' },
        take: 10
      });
    }

    // Get user's courses if teacher
    let courses = [] as Course[];
    if (user.role === UserRole.TEACHER) {
      courses = await this.courseRepository.find({
        where: { teacherId: userId }
      });
    }

    return {
      user,
      enrollments: enrollments.map(e => ({
        id: e.id,
        course: e.course.title,
        status: e.status,
        progress: e.progress,
        enrolledAt: e.createdAt
      })),
      grades: grades.map(g => ({
        id: g.id,
        course: g.course?.title,
        grade: g.grade,
        maxGrade: g.maxGrade,
        date: g.date
      })),
      attendance: attendance.map(a => ({
        id: a.id,
        lesson: a.lesson?.title,
        status: a.status,
        date: a.date
      })),
      courses: courses.map(c => ({
        id: c.id,
        title: c.title,
        status: c.status,
        students: c.enrolledStudents
      }))
    };
  }

  async createUser(createUserDto: CreateUserDto): Promise<User> {
    // Check if user exists
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createUserDto.email },
        { username: createUserDto.username }
      ]
    });

    if (existingUser) {
      throw new BadRequestException('Bunday foydalanuvchi allaqachon mavjud');
    }

    // Hash password
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(createUserDto.password, salt);

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
      status: UserStatus.ACTIVE,
      isEmailVerified: true
    });

    return this.userRepository.save(user);
  }

  async updateUser(userId: string, updateData: Partial<User>): Promise<User | null> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    // If updating email or username, check for duplicates
    if (updateData.email || updateData.username) {
      const existingUser = await this.userRepository.findOne({
        where: [
          ...(updateData.email ? [{ email: updateData.email }] : []),
          ...(updateData.username ? [{ username: updateData.username }] : [])
        ]
      });

      if (existingUser && existingUser.id !== userId) {
        throw new BadRequestException('Email yoki username allaqachon mavjud');
      }
    }

    // If updating password, hash it
    if (updateData.password) {
      const salt = await bcrypt.genSalt();
      updateData.password = await bcrypt.hash(updateData.password, salt);
    }

    await this.userRepository.update(userId, updateData);
    return this.userRepository.findOne({ where: { id: userId } });
  }

  async updateUserStatus(userId: string, status: UserStatus): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    user.status = status;
    return this.userRepository.save(user);
  }

  async updateUserRole(userId: string, role: UserRole): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    user.role = role;
    return this.userRepository.save(user);
  }

  async deleteUser(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    // Soft delete or hard delete? We'll do soft delete by changing status
    user.status = UserStatus.INACTIVE;
    await this.userRepository.save(user);
  }

  async bulkUpdateUsers(userIds: string[], action: string, data?: any): Promise<void> {
    switch (action) {
      case 'activate':
        await this.userRepository.update(
          { id: In(userIds) },
          { status: UserStatus.ACTIVE }
        );
        break;
      case 'deactivate':
        await this.userRepository.update(
          { id: In(userIds) },
          { status: UserStatus.INACTIVE }
        );
        break;
      case 'changeRole':
        if (data?.role) {
          await this.userRepository.update(
            { id: In(userIds) },
            { role: data.role }
          );
        }
        break;
      default:
        throw new BadRequestException('Noto\'g\'ri action');
    }
  }

  // ============ COURSE MANAGEMENT ============

  async getAllCourses(query: any): Promise<{ courses: Course[]; total: number }> {
    const { 
      status, 
      level, 
      teacherId,
      search,
      page = 1, 
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = query;

    const where: any = {};

    if (status) where.status = status;
    if (level) where.level = level;
    if (teacherId) where.teacherId = teacherId;
    if (search) {
      where.title = Like(`%${search}%`);
    }

    const [courses, total] = await this.courseRepository.findAndCount({
      where,
      relations: ['teacher'],
      skip: (page - 1) * limit,
      take: limit,
      order: { [sortBy]: sortOrder }
    });

    return { courses, total };
  }

  async getCourseDetails(courseId: string): Promise<any> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId },
      relations: ['teacher', 'modules', 'modules.lessons']
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Get enrollments
    const enrollments = await this.enrollmentRepository.find({
      where: { courseId },
      relations: ['student'],
      order: { createdAt: 'DESC' }
    });

    // Get grades
    const grades = await this.gradeRepository.find({
      where: { courseId },
      relations: ['student'],
      order: { createdAt: 'DESC' },
      take: 20
    });

    // Calculate statistics
    const totalStudents = enrollments.length;
    const completedStudents = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED).length;
    const activeStudents = enrollments.filter(e => e.status === EnrollmentStatus.ACTIVE).length;

    const averageGrade = grades.length > 0
      ? grades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0) / grades.length
      : 0;

    return {
      course,
      statistics: {
        totalStudents,
        activeStudents,
        completedStudents,
        completionRate: totalStudents > 0 ? (completedStudents / totalStudents * 100).toFixed(1) : 0,
        averageGrade: averageGrade.toFixed(1),
        totalLessons: course.modules?.reduce((sum, m) => sum + (m.lessons?.length || 0), 0) || 0
      },
      enrollments: enrollments.map(e => ({
        id: e.id,
        student: e.student?.fullName,
        status: e.status,
        progress: e.progress,
        enrolledAt: e.createdAt
      })),
      recentGrades: grades.map(g => ({
        id: g.id,
        student: g.student?.fullName,
        grade: g.grade,
        maxGrade: g.maxGrade,
        percentage: (g.grade / g.maxGrade * 100).toFixed(1),
        date: g.date
      }))
    };
  }

  async updateCourseStatus(courseId: string, status: CourseStatus): Promise<Course> {
    const course = await this.courseRepository.findOne({ where: { id: courseId } });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    course.status = status;
    return this.courseRepository.save(course);
  }

  async deleteCourse(courseId: string): Promise<void> {
    const course = await this.courseRepository.findOne({ where: { id: courseId } });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    await this.courseRepository.delete(courseId);
  }

  // ============ SYSTEM STATISTICS ============

  async getSystemStatistics(): Promise<any> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisYear = new Date(now.getFullYear(), 0, 1);

    const [
      totalUsers,
      activeUsers,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
      totalCourses,
      publishedCourses,
      newCoursesThisMonth,
      totalEnrollments,
      completedEnrollments,
      totalMessages,
      messagesToday,
      totalGrades,
      averageGrade
    ] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { status: UserStatus.ACTIVE } }),
      this.userRepository.count({ where: { createdAt: MoreThan(today) } }),
      this.userRepository.count({ where: { createdAt: MoreThan(thisWeek) } }),
      this.userRepository.count({ where: { createdAt: MoreThan(thisMonth) } }),
      this.courseRepository.count(),
      this.courseRepository.count({ where: { status: CourseStatus.PUBLISHED } }),
      this.courseRepository.count({ where: { createdAt: MoreThan(thisMonth) } }),
      this.enrollmentRepository.count(),
      this.enrollmentRepository.count({ where: { status: EnrollmentStatus.COMPLETED } }),
      this.messageRepository.count(),
      this.messageRepository.count({ where: { createdAt: MoreThan(today) } }),
      this.gradeRepository.count(),
      this.gradeRepository
        .createQueryBuilder('grade')
        .select('AVG(grade.grade / grade.maxGrade * 100)', 'avg')
        .getRawOne()
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        newToday: newUsersToday,
        newThisWeek: newUsersThisWeek,
        newThisMonth: newUsersThisMonth
      },
      courses: {
        total: totalCourses,
        published: publishedCourses,
        newThisMonth: newCoursesThisMonth
      },
      enrollments: {
        total: totalEnrollments,
        completed: completedEnrollments,
        completionRate: totalEnrollments > 0 
          ? (completedEnrollments / totalEnrollments * 100).toFixed(1)
          : 0
      },
      messages: {
        total: totalMessages,
        today: messagesToday
      },
      grades: {
        total: totalGrades,
        average: averageGrade?.avg ? parseFloat(averageGrade.avg).toFixed(1) : 0
      }
    };
  }

  // ============ REPORTS ============

  async generateUserReport(query: any): Promise<any> {
    const { startDate, endDate, role } = query;

    const where: any = {};
    if (startDate && endDate) {
      where.createdAt = Between(new Date(startDate), new Date(endDate));
    }
    if (role) {
      where.role = role;
    }

    const users = await this.userRepository.find({
      where,
      order: { createdAt: 'ASC' }
    });

    // Group by date
    const byDate = {};
    users.forEach(user => {
      const date = user.createdAt.toISOString().split('T')[0];
      if (!byDate[date]) {
        byDate[date] = 0;
      }
      byDate[date]++;
    });

    // Group by role
    const byRole = {};
    users.forEach(user => {
      if (!byRole[user.role]) {
        byRole[user.role] = 0;
      }
      byRole[user.role]++;
    });

    return {
      total: users.length,
      byDate: Object.entries(byDate).map(([date, count]) => ({ date, count })),
      byRole: Object.entries(byRole).map(([role, count]) => ({ role, count })),
      users: users.map(u => ({
        id: u.id,
        name: u.fullName,
        email: u.email,
        role: u.role,
        status: u.status,
        createdAt: u.createdAt
      }))
    };
  }

  async generateCourseReport(query: any): Promise<any> {
    const { startDate, endDate, status } = query;

    const where: any = {};
    if (startDate && endDate) {
      where.createdAt = Between(new Date(startDate), new Date(endDate));
    }
    if (status) {
      where.status = status;
    }

    const courses = await this.courseRepository.find({
      where,
      relations: ['teacher', 'enrollments'],
      order: { createdAt: 'ASC' }
    });

    // Statistics
    let totalStudents = 0;
    let totalRevenue = 0;

    courses.forEach(course => {
      totalStudents += course.enrolledStudents;
      totalRevenue += (course.price || 0) * course.enrolledStudents;
    });

    return {
      total: courses.length,
      totalStudents,
      totalRevenue,
      averageStudentsPerCourse: courses.length > 0 ? totalStudents / courses.length : 0,
      courses: courses.map(c => ({
        id: c.id,
        title: c.title,
        teacher: c.teacher?.fullName,
        status: c.status,
        level: c.level,
        students: c.enrolledStudents,
        price: c.price,
        rating: c.rating,
        createdAt: c.createdAt
      }))
    };
  }

  async generateFinancialReport(query: any): Promise<any> {
    const { startDate, endDate } = query;

    const where = {};
    if (startDate && endDate) {
      where['createdAt'] = Between(new Date(startDate), new Date(endDate));
    }

    // Get all enrollments with courses
    const enrollments = await this.enrollmentRepository.find({
      where,
      relations: ['course'],
      order: { createdAt: 'ASC' }
    });

    // Calculate revenue
    let totalRevenue = 0;
    let paidEnrollments = 0;

    enrollments.forEach(enrollment => {
      if (enrollment.course?.price) {
        totalRevenue += enrollment.course.price;
        paidEnrollments++;
      }
    });

    // Group by month
    const byMonth = {};
    enrollments.forEach(enrollment => {
      const month = enrollment.createdAt.toISOString().substring(0, 7);
      if (!byMonth[month]) {
        byMonth[month] = {
          enrollments: 0,
          revenue: 0
        };
      }
      byMonth[month].enrollments++;
      if (enrollment.course?.price) {
        byMonth[month].revenue += enrollment.course.price;
      }
    });

    return {
      total: {
        enrollments: enrollments.length,
        paidEnrollments,
        totalRevenue,
        averageRevenue: enrollments.length > 0 ? totalRevenue / enrollments.length : 0
      },
      byMonth: Object.entries(byMonth).map(([month, data]: [string, any]) => ({
        month,
        ...data
      }))
    };
  }

  // ============ ACTIVITY LOGS ============

  async getActivityLogs(query: any): Promise<any> {
    const { 
      userId, 
      action, 
      startDate, 
      endDate,
      page = 1, 
      limit = 50 
    } = query;

    // This would need an ActivityLog entity
    // For now, return mock data
    return {
      logs: [],
      total: 0,
      page,
      limit
    };
  }

  // ============ SYSTEM SETTINGS ============

  async getSystemSettings(): Promise<any> {
    // This would need a Settings entity
    return {
      siteName: 'Parvoz Study',
      siteUrl: 'https://parvoz.uz',
      supportEmail: 'support@parvoz.uz',
      maintenanceMode: false,
      registrationEnabled: true,
      defaultUserRole: UserRole.GUEST,
      emailVerificationRequired: true,
      maxUploadSize: 10 * 1024 * 1024, // 10MB
      allowedFileTypes: ['jpg', 'png', 'pdf', 'doc', 'docx'],
      sessionTimeout: 30, // minutes
      backupFrequency: 'daily',
      lastBackup: new Date().toISOString()
    };
  }

  async updateSystemSettings(settings: any): Promise<any> {
    // This would update settings in database
    return settings;
  }

  // ============ BACKUP ============

  async createBackup(): Promise<any> {
    this.logger.log('Creating database backup');

    // This would trigger a database backup
    // For now, return success message

    return {
      success: true,
      message: 'Backup yaratildi',
      timestamp: new Date().toISOString(),
      filename: `backup-${new Date().toISOString().split('T')[0]}.sql`
    };
  }

  async getBackups(): Promise<any> {
    // This would list available backups
    return {
      backups: [
        {
          filename: 'backup-2024-01-15.sql',
          size: '15 MB',
          created: '2024-01-15T00:00:00Z'
        },
        {
          filename: 'backup-2024-01-14.sql',
          size: '14.8 MB',
          created: '2024-01-14T00:00:00Z'
        }
      ]
    };
  }

  async restoreBackup(filename: string): Promise<any> {
    this.logger.log(`Restoring backup: ${filename}`);

    // This would restore from backup

    return {
      success: true,
      message: 'Backup tiklandi',
      filename
    };
  }
}