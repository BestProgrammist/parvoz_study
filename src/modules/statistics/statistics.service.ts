// src/modules/statistics/statistics.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan, MoreThan, In } from 'typeorm';
import { User, UserRole, UserStatus } from '../../users/entities/user.entity';
import { Course, CourseStatus } from '../../modules/courses/entities/course.entity';
import { Enrollment, EnrollmentStatus } from '../../modules/courses/entities/enrollment.entity';
import { Grade, GradeType } from '../../modules/grades/entities/grade.entity';
import { Lesson, WeekDay } from '../../modules/schedule/entities/lesson.entity';
import { Attendance } from '../../modules/schedule/entities/attendance.entity';
import { Message } from '../../modules/chat/entities/message.entity';
import { Conversation } from '../../modules/chat/entities/conversation.entity';
import { Submission } from '../../modules/grades/entities/submission.entity';
import { Assignment } from '../grades/entities/assignment.entity';

@Injectable()
export class StatisticsService {
  private readonly logger = new Logger(StatisticsService.name);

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
    @InjectRepository(Submission)
    private submissionRepository: Repository<Submission>,
    @InjectRepository(Assignment)
    private assignmentRepository: Repository<Assignment>,
  ) {}

  // ============ STUDENT DASHBOARD STATISTICS ============

  async getStudentDashboardStats(studentId: string): Promise<any> {
    this.logger.log(`Getting dashboard stats for student: ${studentId}`);

    // Get current date info
    const today = new Date();
    const startOfWeek = this.getStartOfWeek(today);
    const endOfWeek = this.getEndOfWeek(today);

    // 1. Enrollments and courses
    const enrollments = await this.enrollmentRepository.find({
      where: { studentId },
      relations: ['course']
    });

    const activeEnrollments = enrollments.filter(e => e.status === EnrollmentStatus.ACTIVE);
    const completedEnrollments = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED);

    // 2. Today's classes
    const todayLessons = await this.lessonRepository
      .createQueryBuilder('lesson')
      .innerJoin('lesson.course', 'course')
      .innerJoin('course.enrollments', 'enrollment', 'enrollment.studentId = :studentId', { studentId })
      .where('lesson.weekDay = :weekDay', { weekDay: this.getWeekDay(today) })
      .andWhere('lesson.isActive = true')
      .orderBy('lesson.startTime', 'ASC')
      .getMany();

    // 3. Upcoming classes (next 7 days)
    const upcomingLessons = await this.getUpcomingLessons(studentId, 7);

    // 4. Attendance stats
    const attendanceStats = await this.getAttendanceStats(studentId, today);

    // 5. Grades stats
    const gradesStats = await this.getGradesStats(studentId);

    // 6. Pending assignments
    const pendingAssignments = await this.getPendingAssignments(studentId);

    // 7. Unread messages
    const unreadMessages = await this.getUnreadMessages(studentId);

    // 8. Course progress
    const courseProgress = await Promise.all(
      activeEnrollments.map(async enrollment => {
        const progress = await this.calculateCourseProgress(studentId, enrollment.courseId);
        return {
          courseId: enrollment.courseId,
          courseTitle: enrollment.course.title,
          progress,
          grade: await this.getCourseAverageGrade(studentId, enrollment.courseId)
        };
      })
    );

    return {
      summary: {
        totalCourses: enrollments.length,
        activeCourses: activeEnrollments.length,
        completedCourses: completedEnrollments.length,
        todayClasses: todayLessons.length,
        pendingAssignments: pendingAssignments.length,
        unreadMessages
      },
      todayClasses: todayLessons.map(lesson => ({
        id: lesson.id,
        title: lesson.title,
        time: `${lesson.startTime} - ${lesson.endTime}`,
        room: lesson.room,
        teacher: lesson.teacher?.fullName || 'Noma\'lum'
      })),
      upcomingClasses: upcomingLessons,
      attendance: attendanceStats,
      grades: gradesStats,
      pendingAssignments,
      courseProgress,
      weeklySchedule: await this.getWeeklySchedule(studentId)
    };
  }

  // ============ TEACHER DASHBOARD STATISTICS ============

  async getTeacherDashboardStats(teacherId: string): Promise<any> {
    this.logger.log(`Getting dashboard stats for teacher: ${teacherId}`);

    const today = new Date();

    // 1. Teacher's courses
    const courses = await this.courseRepository.find({
      where: { teacherId },
      relations: ['enrollments']
    });

    // 2. Total students
    const studentIds = new Set<string>();
    courses.forEach(course => {
      course.enrollments.forEach(enrollment => {
        studentIds.add(enrollment.studentId);
      });
    });
    const totalStudents = studentIds.size;

    // 3. Today's classes
    const todayLessons = await this.lessonRepository.find({
      where: {
        teacherId,
        weekDay: this.getWeekDay(today) as WeekDay,
        isActive: true
      },
      relations: ['course']
    });

    // 4. Pending grading
    const pendingGrading = await this.getPendingGrading(teacherId);

    // 5. Recent submissions
    const recentSubmissions = await this.getRecentSubmissions(teacherId, 10);

    // 6. Attendance today
    const attendanceToday = await this.getTeacherAttendanceToday(teacherId, today);

    // 7. Course performance
    const coursePerformance = await Promise.all(
      courses.map(async course => {
        const stats = await this.getCoursePerformanceStats(course.id);
        return {
          courseId: course.id,
          courseTitle: course.title,
          ...stats
        };
      })
    );

    // 8. Unread messages
    const unreadMessages = await this.getUnreadMessages(teacherId);

    return {
      summary: {
        totalCourses: courses.length,
        totalStudents,
        todayClasses: todayLessons.length,
        pendingGrading: pendingGrading.length,
        unreadMessages
      },
      todayClasses: todayLessons.map(lesson => ({
        id: lesson.id,
        title: lesson.title,
        time: `${lesson.startTime} - ${lesson.endTime}`,
        room: lesson.room,
        course: lesson.course?.title
      })),
      pendingGrading,
      recentSubmissions,
      attendanceToday,
      coursePerformance,
      weeklySchedule: await this.getTeacherWeeklySchedule(teacherId)
    };
  }

  // ============ PARENT DASHBOARD STATISTICS ============

  async getParentDashboardStats(parentId: string): Promise<any> {
    this.logger.log(`Getting dashboard stats for parent: ${parentId}`);

    // Get parent's children (this would need a relation between parent and students)
    // For now, we'll assume we get children IDs from a separate table or service
    const childrenIds = await this.getChildrenIds(parentId);

    const childrenStats = await Promise.all(
      childrenIds.map(async childId => {
        const child = await this.userRepository.findOne({ where: { id: childId } });
        const stats = await this.getStudentDashboardStats(childId);
        
        return {
          childId,
          childName: child?.fullName || 'Noma\'lum',
          grade: child?.profile.grade || 'Noma\'lum',
          ...stats
        };
      })
    );

    return {
      children: childrenStats,
      summary: {
        totalChildren: childrenIds.length
      }
    };
  }

  // ============ ADMIN DASHBOARD STATISTICS ============

  async getAdminDashboardStats(): Promise<any> {
    this.logger.log('Getting admin dashboard stats');

    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    // 1. User statistics
    const userStats = await this.getUserStats();

    // 2. Course statistics
    const courseStats = await this.getCourseStats();

    // 3. Revenue statistics (if applicable)
    // const revenueStats = await this.getRevenueStats();

    // 4. Activity statistics
    const activityStats = await this.getActivityStats(startOfMonth, today);

    // 5. Growth trends
    const growthTrends = await this.getGrowthTrends(startOfYear, today);

    // 6. Top performing courses
    const topCourses = await this.getTopCourses(10);

    // 7. Recent activities
    const recentActivities = await this.getRecentActivities(20);

    return {
      summary: {
        totalUsers: userStats.totalUsers,
        activeUsers: userStats.activeUsers,
        totalCourses: courseStats.totalCourses,
        activeCourses: courseStats.activeCourses,
        totalEnrollments: courseStats.totalEnrollments,
        completionRate: courseStats.completionRate
      },
      userStats,
      courseStats,
      activityStats,
      growthTrends,
      topCourses,
      recentActivities,
      systemHealth: await this.getSystemHealth()
    };
  }

  // ============ HELPER METHODS ============

  private async getUserStats(): Promise<any> {
    const [totalUsers, activeUsers, byRole] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { status: UserStatus.ACTIVE } }),
      this.userRepository
        .createQueryBuilder('user')
        .select('user.role, COUNT(*) as count')
        .groupBy('user.role')
        .getRawMany()
    ]);

    const newUsersToday = await this.userRepository.count({
      where: {
        createdAt: MoreThan(this.getStartOfDay(new Date()))
      }
    });

    return {
      totalUsers,
      activeUsers,
      newUsersToday,
      byRole: byRole.reduce((acc, item) => {
        acc[item.role] = parseInt(item.count);
        return acc;
      }, {})
    };
  }

  private async getCourseStats(): Promise<any> {
    const [totalCourses, activeCourses, totalEnrollments, completedEnrollments] = await Promise.all([
      this.courseRepository.count(),
      this.courseRepository.count({ where: { status: CourseStatus.PUBLISHED } }),
      this.enrollmentRepository.count(),
      this.enrollmentRepository.count({ where: { status: EnrollmentStatus.COMPLETED } })
    ]);

    const coursesByLevel = await this.courseRepository
      .createQueryBuilder('course')
      .select('course.level, COUNT(*) as count')
      .groupBy('course.level')
      .getRawMany();

    return {
      totalCourses,
      activeCourses,
      totalEnrollments,
      completedEnrollments,
      completionRate: totalEnrollments > 0 
        ? ((completedEnrollments / totalEnrollments) * 100).toFixed(1)
        : 0,
      byLevel: coursesByLevel.reduce((acc, item) => {
        acc[item.level] = parseInt(item.count);
        return acc;
      }, {})
    };
  }

  private async getActivityStats(startDate: Date, endDate: Date): Promise<any> {
    const [logins, messages, submissions] = await Promise.all([
      this.userRepository.count({
        where: {
          lastLoginAt: Between(startDate, endDate)
        }
      }),
      this.messageRepository.count({
        where: {
          createdAt: Between(startDate, endDate)
        }
      }),
      this.submissionRepository.count({
        where: {
          submittedAt: Between(startDate, endDate)
        }
      })
    ]);

    return {
      activeUsers: logins,
      totalMessages: messages,
      totalSubmissions: submissions,
      averageMessagesPerDay: Math.round(messages / this.daysBetween(startDate, endDate))
    };
  }

  private async getGrowthTrends(startDate: Date, endDate: Date): Promise<any> {
    const months = this.getMonthsBetween(startDate, endDate);
    
    const userGrowth = await Promise.all(
      months.map(async (month, index) => {
        const count = await this.userRepository.count({
          where: {
            createdAt: LessThan(month.endDate)
          }
        });
        return {
          month: month.name,
          users: count
        };
      })
    );

    const enrollmentGrowth = await Promise.all(
      months.map(async (month, index) => {
        const count = await this.enrollmentRepository.count({
          where: {
            createdAt: LessThan(month.endDate)
          }
        });
        return {
          month: month.name,
          enrollments: count
        };
      })
    );

    return {
      users: userGrowth,
      enrollments: enrollmentGrowth
    };
  }

  private async getTopCourses(limit: number): Promise<any[]> {
    const courses = await this.courseRepository
      .createQueryBuilder('course')
      .leftJoin('course.enrollments', 'enrollment')
      .select([
        'course.id',
        'course.title',
        'COUNT(DISTINCT enrollment.id) as enrollmentCount',
        'AVG(enrollment.progress) as avgProgress',
        'course.rating'
      ])
      .groupBy('course.id')
      .orderBy('enrollmentCount', 'DESC')
      .limit(limit)
      .getRawMany();

    return courses;
  }

  private async getRecentActivities(limit: number): Promise<any[]> {
    const [recentEnrollments, recentSubmissions, recentGrades] = await Promise.all([
      this.enrollmentRepository.find({
        relations: ['student', 'course'],
        order: { createdAt: 'DESC' },
        take: 5
      }),
      this.submissionRepository.find({
        relations: ['student', 'assignment'],
        order: { submittedAt: 'DESC' },
        take: 5
      }),
      this.gradeRepository.find({
        relations: ['student', 'course'],
        order: { createdAt: 'DESC' },
        take: 5
      })
    ]);

    const activities = [
      ...recentEnrollments.map(e => ({
        type: 'enrollment',
        user: e.student?.fullName,
        course: e.course?.title,
        time: e.createdAt,
        description: `${e.student?.fullName} kursga yozildi: ${e.course?.title}`
      })),
      ...recentSubmissions.map(s => ({
        type: 'submission',
        user: s.student?.fullName,
        assignment: s.assignment?.title,
        time: s.submittedAt,
        description: `${s.student?.fullName} topshiriq yubordi: ${s.assignment?.title}`
      })),
      ...recentGrades.map(g => ({
        type: 'grade',
        user: g.student?.fullName,
        course: g.course?.title,
        grade: g.grade,
        time: g.createdAt,
        description: `${g.student?.fullName} baho oldi: ${g.grade} ball`
      }))
    ];

    return activities
      .sort((a, b) => {
    const dateA = new Date(a.time).getTime();
    const dateB = new Date(b.time).getTime();
    return dateB - dateA; // Yangidan eskiga
  })
      .slice(0, limit);
  }

  private async getSystemHealth(): Promise<any> {
    // This would integrate with your monitoring system
    return {
      status: 'healthy',
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      lastBackup: new Date().toISOString()
    };
  }

  private async getUpcomingLessons(studentId: string, days: number): Promise<any[]> {
    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + days);

    const lessons = await this.lessonRepository
      .createQueryBuilder('lesson')
      .innerJoin('lesson.course', 'course')
      .innerJoin('course.enrollments', 'enrollment', 'enrollment.studentId = :studentId', { studentId })
      .where('lesson.isActive = true')
      .getMany();

    // Filter and sort by upcoming dates
    const upcoming = [] as any[];
    for (let i = 1; i <= days; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const weekDay = this.getWeekDay(date);

      const dayLessons = lessons
        .filter(l => l.weekDay === weekDay)
        .map(l => ({
          ...l,
          date: date.toISOString().split('T')[0]
        }));

      upcoming.push(...dayLessons);
    }

    return upcoming.sort((a, b) => a.date.localeCompare(b.date));
  }

  private async getAttendanceStats(studentId: string, date: Date): Promise<any> {
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const attendances = await this.attendanceRepository.find({
      where: {
        studentId,
        date: Between(startOfMonth, endOfMonth)
      }
    });

    const total = attendances.length;
    const present = attendances.filter(a => a.status === 'present').length;
    const absent = attendances.filter(a => a.status === 'absent').length;
    const late = attendances.filter(a => a.status === 'late').length;
    const excused = attendances.filter(a => a.status === 'excused').length;

    return {
      total,
      present,
      absent,
      late,
      excused,
      percentage: total > 0 ? ((present + late + excused) / total * 100).toFixed(1) : 0
    };
  }

  private async getGradesStats(studentId: string): Promise<any> {
    const grades = await this.gradeRepository.find({
      where: { studentId, isPublished: true },
      relations: ['course']
    });

    if (grades.length === 0) {
      return {
        average: 0,
        total: 0,
        byCourse: []
      };
    }

    const totalPoints = grades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0);
    const average = (totalPoints / grades.length).toFixed(1);

    const byCourse = {};
    grades.forEach(grade => {
      if (!byCourse[grade.courseId]) {
        byCourse[grade.courseId] = {
          courseTitle: grade.course.title,
          grades: []
        };
      }
      byCourse[grade.courseId].grades.push({
        grade: grade.grade,
        maxGrade: grade.maxGrade,
        percentage: (grade.grade / grade.maxGrade * 100).toFixed(1),
        date: grade.date
      });
    });

    return {
      average,
      total: grades.length,
      gpa: this.calculateGPA(grades),
      byCourse: Object.values(byCourse)
    };
  }

  private async getPendingAssignments(studentId: string): Promise<any[]> {
    const today = new Date();

    const assignments = await this.assignmentRepository
      .createQueryBuilder('assignment')
      .innerJoin('assignment.course', 'course')
      .innerJoin('course.enrollments', 'enrollment', 'enrollment.studentId = :studentId', { studentId })
      .leftJoin('assignment.submissions', 'submission', 'submission.studentId = :studentId', { studentId })
      .where('assignment.status = :status', { status: 'published' })
      .andWhere('assignment.dueDate >= :today', { today })
      .andWhere('submission.id IS NULL')
      .orderBy('assignment.dueDate', 'ASC')
      .getMany();

    return assignments.map(a => ({
      id: a.id,
      title: a.title,
      course: a.course?.title,
      dueDate: a.dueDate,
      dueTime: a.dueTime,
      totalPoints: a.totalPoints,
      daysLeft: this.daysBetween(today, new Date(a.dueDate))
    }));
  }

  private async getUnreadMessages(userId: string): Promise<number> {
    const conversations = await this.conversationRepository
      .createQueryBuilder('conversation')
      .innerJoin('conversation.participants', 'participant', 'participant.userId = :userId', { userId })
      .getMany();

    const conversationIds = conversations.map(c => c.id);

    if (conversationIds.length === 0) return 0;

    const unreadCount = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoin('message.readBy', 'read')
      .where('message.conversationId IN (:...conversationIds)', { conversationIds })
      .andWhere('message.senderId != :userId', { userId })
      .andWhere('(read.userId IS NULL OR read.userId != :userId)', { userId })
      .getCount();

    return unreadCount;
  }

  private async calculateCourseProgress(studentId: string, courseId: string): Promise<number> {
    const totalLessons = await this.lessonRepository.count({
      where: { courseId, isActive: true }
    });

    if (totalLessons === 0) return 0;

    const completedLessons = await this.gradeRepository.count({
      where: {
        studentId,
        courseId,
        type: GradeType.LESSON_COMPLETION,
      }
    });

    return Math.round((completedLessons / totalLessons) * 100);
  }

  private async getCourseAverageGrade(studentId: string, courseId: string): Promise<string> {
    const grades = await this.gradeRepository.find({
      where: { studentId, courseId, isPublished: true }
    });

    if (grades.length === 0) return 'N/A';

    const total = grades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0);
    return (total / grades.length).toFixed(1);
  }

  private async getWeeklySchedule(studentId: string): Promise<any> {
    const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const schedule = {};

    for (const day of weekDays) {
      const lessons = await this.lessonRepository
        .createQueryBuilder('lesson')
        .innerJoin('lesson.course', 'course')
        .innerJoin('course.enrollments', 'enrollment', 'enrollment.studentId = :studentId', { studentId })
        .where('lesson.weekDay = :day', { day })
        .andWhere('lesson.isActive = true')
        .orderBy('lesson.startTime', 'ASC')
        .getMany();

      schedule[day] = lessons.map(l => ({
        id: l.id,
        title: l.title,
        startTime: l.startTime,
        endTime: l.endTime,
        room: l.room,
        teacher: l.teacher?.fullName
      }));
    }

    return schedule;
  }

  private async getTeacherWeeklySchedule(teacherId: string): Promise<any> {
    // const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const weekDays = [] as WeekDay[];
    const schedule = {};

    for (const day of weekDays) {
      const lessons = await this.lessonRepository.find({
        where: {
          teacherId,
          weekDay: day,
          isActive: true
        },
        relations: ['course'],
        order: { startTime: 'ASC' }
      });

      schedule[day] = lessons.map(l => ({
        id: l.id,
        title: l.title,
        startTime: l.startTime,
        endTime: l.endTime,
        room: l.room,
        course: l.course?.title
      }));
    }

    return schedule;
  }

  private async getPendingGrading(teacherId: string): Promise<any[]> {
    const submissions = await this.submissionRepository
      .createQueryBuilder('submission')
      .innerJoin('submission.assignment', 'assignment', 'assignment.teacherId = :teacherId', { teacherId })
      .innerJoin('submission.student', 'student')
      .where('submission.status IN (:...statuses)', { statuses: ['submitted', 'late'] })
      .orderBy('submission.submittedAt', 'ASC')
      .limit(20)
      .getMany();

    return submissions.map(s => ({
      id: s.id,
      studentName: s.student?.fullName,
      assignmentTitle: s.assignment?.title,
      submittedAt: s.submittedAt,
      isLate: s.isLate
    }));
  }

  private async getRecentSubmissions(teacherId: string, limit: number): Promise<any[]> {
    const submissions = await this.submissionRepository
      .createQueryBuilder('submission')
      .innerJoin('submission.assignment', 'assignment', 'assignment.teacherId = :teacherId', { teacherId })
      .innerJoin('submission.student', 'student')
      .orderBy('submission.submittedAt', 'DESC')
      .limit(limit)
      .getMany();

    return submissions.map(s => ({
      id: s.id,
      studentName: s.student?.fullName,
      assignmentTitle: s.assignment?.title,
      submittedAt: s.submittedAt,
      status: s.status,
      grade: s.grade
    }));
  }

  private async getTeacherAttendanceToday(teacherId: string, date: Date): Promise<any> {
    
  const weekDayString = this.getWeekDay(date); // Bu string qaytaradi: 'monday', 'tuesday', etc.
  
  // String ni enum ga o'tkazish
  const weekDayEnum = weekDayString.toUpperCase() as WeekDay; 

    const lessons = await this.lessonRepository.find({
      where: {
        teacherId,
        weekDay: weekDayEnum,
        isActive: true
      }
    });

    const lessonIds = lessons.map(l => l.id);

    if (lessonIds.length === 0) return { total: 0, present: 0 };

    const attendances = await this.attendanceRepository.find({
      where: {
        lessonId: In(lessonIds),
        date: date.toISOString().split('T')[0] as any
      },
      relations: ['student']
    });

    const present = attendances.filter(a => a.status === 'present').length;
    const total = attendances.length;

    return {
      total,
      present,
      absent: attendances.filter(a => a.status === 'absent').length,
      late: attendances.filter(a => a.status === 'late').length,
      percentage: total > 0 ? (present / total * 100).toFixed(1) : 0,
      students: attendances.map(a => ({
        name: a.student?.fullName,
        status: a.status
      }))
    };
  }

  private async getCoursePerformanceStats(courseId: string): Promise<any> {
    const enrollments = await this.enrollmentRepository.find({
      where: { courseId }
    });

    const grades = await this.gradeRepository.find({
      where: { courseId, isPublished: true }
    });

    const totalStudents = enrollments.length;
    const completedStudents = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED).length;

    const averageGrade = grades.length > 0
      ? grades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0) / grades.length
      : 0;

    const attendance = await this.attendanceRepository
      .createQueryBuilder('attendance')
      .innerJoin('attendance.lesson', 'lesson', 'lesson.courseId = :courseId', { courseId })
      .getMany();

    const attendanceRate = attendance.length > 0
      ? (attendance.filter(a => a.status === 'present').length / attendance.length * 100).toFixed(1)
      : 0;

    return {
      totalStudents,
      completedStudents,
      completionRate: totalStudents > 0 ? (completedStudents / totalStudents * 100).toFixed(1) : 0,
      averageGrade: averageGrade.toFixed(1),
      attendanceRate,
      totalGrades: grades.length
    };
  }

  private async getChildrenIds(parentId: string): Promise<string[]> {
    // This would need a relation between parent and students
    // For now, return empty array
    return [];
  }

  // ============ UTILITY METHODS ============

  private getWeekDay(date: Date): string {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[date.getDay()];
  }

  private getStartOfWeek(date: Date): Date {
    const start = new Date(date);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(start.setDate(diff));
  }

  private getEndOfWeek(date: Date): Date {
    const end = this.getStartOfWeek(date);
    end.setDate(end.getDate() + 6);
    return end;
  }

  private getStartOfDay(date: Date): Date {
    return new Date(date.setHours(0, 0, 0, 0));
  }

  private daysBetween(start: Date, end: Date): number {
    const diff = end.getTime() - start.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  private getMonthsBetween(start: Date, end: Date): Array<{ name: string; startDate: Date; endDate: Date }> {
    const months = [] as Array<{ name: string; startDate: Date; endDate: Date }>;
    const current = new Date(start);

    while (current <= end) {
      const year = current.getFullYear();
      const month = current.getMonth();
      const monthName = current.toLocaleString('uz', { month: 'long' });

      const startDate = new Date(year, month, 1);
      const endDate = new Date(year, month + 1, 0);

      months.push({
        name: `${monthName} ${year}`,
        startDate,
        endDate
      });

      current.setMonth(current.getMonth() + 1);
    }

    return months;
  }

  private calculateGPA(grades: Grade[]): number {
    if (grades.length === 0) return 0;

    let totalPoints = 0;
    let totalCredits = 0;

    for (const grade of grades) {
      const percentage = (grade.grade / grade.maxGrade) * 100;
      const points = this.percentageToGradePoints(percentage);
      totalPoints += points;
      totalCredits++;
    }

    return parseFloat((totalPoints / totalCredits).toFixed(2));
  }

  private percentageToGradePoints(percentage: number): number {
    if (percentage >= 95) return 4.0;
    if (percentage >= 90) return 3.7;
    if (percentage >= 85) return 3.3;
    if (percentage >= 80) return 3.0;
    if (percentage >= 75) return 2.7;
    if (percentage >= 70) return 2.3;
    if (percentage >= 65) return 2.0;
    if (percentage >= 60) return 1.7;
    if (percentage >= 55) return 1.3;
    if (percentage >= 50) return 1.0;
    return 0.0;
  }
}