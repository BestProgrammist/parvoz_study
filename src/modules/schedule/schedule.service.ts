// src/modules/schedule/schedule.service.ts
import { 
  Injectable, 
  NotFoundException, 
  BadRequestException,
  ForbiddenException,
  Logger 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Lesson, LessonType, WeekDay } from './entities/lesson.entity';
import { Attendance, AttendanceStatus } from './entities/attendance.entity';
import { ScheduleTemplate } from './entities/schedule-template.entity';
import { CreateLessonDto, UpdateLessonDto, CreateAttendanceDto, BulkAttendanceDto } from './dto/create-lesson.dto';
import { User, UserRole } from '../../users/entities/user.entity';

@Injectable()
export class ScheduleService {
  private readonly logger = new Logger(ScheduleService.name);

  constructor(
    @InjectRepository(Lesson)
    private lessonRepository: Repository<Lesson>,
    @InjectRepository(Attendance)
    private attendanceRepository: Repository<Attendance>,
    @InjectRepository(ScheduleTemplate)
    private templateRepository: Repository<ScheduleTemplate>,
  ) {}

  // ============ LESSON CRUD ============

  async createLesson(createLessonDto: CreateLessonDto, user: User): Promise<Lesson> {
    this.logger.log(`Creating lesson by user: ${user.id}`);

    // Check if teacher exists and has TEACHER role
    if (createLessonDto.teacherId) {
      // You might want to verify teacher exists and has TEACHER role
    }

    const lesson = this.lessonRepository.create({
      ...createLessonDto,
      isActive: createLessonDto.isActive ?? true,
    });

    const savedLesson = await this.lessonRepository.save(lesson);
    this.logger.log(`Lesson created with ID: ${savedLesson.id}`);

    return savedLesson;
  }

  async findAllLessons(query: any): Promise<{ lessons: Lesson[]; total: number }> {
    const { 
      weekDay, 
      teacherId, 
      courseId, 
      groupName,
      page = 1, 
      limit = 20 
    } = query;

    const where: any = { isActive: true };

    if (weekDay) where.weekDay = weekDay;
    if (teacherId) where.teacherId = teacherId;
    if (courseId) where.courseId = courseId;
    if (groupName) where.groupName = groupName;

    const [lessons, total] = await this.lessonRepository.findAndCount({
      where,
      relations: ['teacher', 'course'],
      skip: (page - 1) * limit,
      take: limit,
      order: {
        weekDay: 'ASC',
        startTime: 'ASC'
      }
    });

    return { lessons, total };
  }

  async findLessonById(id: string): Promise<Lesson> {
    const lesson = await this.lessonRepository.findOne({
      where: { id },
      relations: ['teacher', 'course']
    });

    if (!lesson) {
      throw new NotFoundException(`Dars topilmadi`);
    }

    return lesson;
  }

  async getStudentSchedule(studentId: string): Promise<any> {
    // Get student's courses and groups
    // This is simplified - you'll need to implement based on your enrollment system
    const lessons = await this.lessonRepository.find({
      where: [
        { groupName: '9B', isActive: true }, // Example
      ],
      relations: ['teacher', 'course'],
      order: {
        weekDay: 'ASC',
        startTime: 'ASC'
      }
    });

    // Group by week day
    const schedule = {
      monday: lessons.filter(l => l.weekDay === WeekDay.MONDAY),
      tuesday: lessons.filter(l => l.weekDay === WeekDay.TUESDAY),
      wednesday: lessons.filter(l => l.weekDay === WeekDay.WEDNESDAY),
      thursday: lessons.filter(l => l.weekDay === WeekDay.THURSDAY),
      friday: lessons.filter(l => l.weekDay === WeekDay.FRIDAY),
      saturday: lessons.filter(l => l.weekDay === WeekDay.SATURDAY),
      sunday: lessons.filter(l => l.weekDay === WeekDay.SUNDAY),
    };

    return schedule;
  }

  async getTeacherSchedule(teacherId: string): Promise<any> {
    const lessons = await this.lessonRepository.find({
      where: { teacherId, isActive: true },
      relations: ['course'],
      order: {
        weekDay: 'ASC',
        startTime: 'ASC'
      }
    });

    // Group by week day
    const schedule = {
      monday: lessons.filter(l => l.weekDay === WeekDay.MONDAY),
      tuesday: lessons.filter(l => l.weekDay === WeekDay.TUESDAY),
      wednesday: lessons.filter(l => l.weekDay === WeekDay.WEDNESDAY),
      thursday: lessons.filter(l => l.weekDay === WeekDay.THURSDAY),
      friday: lessons.filter(l => l.weekDay === WeekDay.FRIDAY),
      saturday: lessons.filter(l => l.weekDay === WeekDay.SATURDAY),
      sunday: lessons.filter(l => l.weekDay === WeekDay.SUNDAY),
    };

    return schedule;
  }

  async updateLesson(id: string, updateLessonDto: UpdateLessonDto, user: User): Promise<Lesson> {
    const lesson = await this.findLessonById(id);

    // Check permissions (admin or teacher who owns this lesson)
    if (user.role !== UserRole.ADMIN && lesson.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu darsni tahrirlay olmaysiz');
    }

    await this.lessonRepository.update(id, updateLessonDto);
    return this.findLessonById(id);
  }

  async deleteLesson(id: string, user: User): Promise<void> {
    const lesson = await this.findLessonById(id);

    // Check permissions
    if (user.role !== UserRole.ADMIN && lesson.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu darsni o\'chira olmaysiz');
    }

    // Soft delete by setting isActive to false
    await this.lessonRepository.update(id, { isActive: false });
    this.logger.log(`Lesson ${id} deactivated by user ${user.id}`);
  }

  // ============ ATTENDANCE ============

  async markAttendance(createAttendanceDto: CreateAttendanceDto, user: User): Promise<Attendance> {
    this.logger.log(`Marking attendance for lesson: ${createAttendanceDto.lessonId}`);

    const lesson = await this.findLessonById(createAttendanceDto.lessonId);
        // Date ni to'g'ri formatda olish
    const attendanceDate = createAttendanceDto.date ? new Date(createAttendanceDto.date) : new Date();

    // Check if teacher is marking attendance for their lesson
    if (user.role !== UserRole.ADMIN && lesson.teacherId !== user.id) {
      throw new ForbiddenException('Siz faqat o\'z darslaringizga davomat belgilay olasiz');
    }

    // Check if attendance already marked for this date
    const existing = await this.attendanceRepository.findOne({
      where: {
        lessonId: createAttendanceDto.lessonId,
        studentId: createAttendanceDto.studentId,
        date: attendanceDate,
      }
    });

    if (existing) {
      // Update existing
      existing.status = createAttendanceDto.status as AttendanceStatus;
      existing.reason = createAttendanceDto.reason as string;
      existing.markedAt = new Date();
      existing.markedById = user.id;
      
      return this.attendanceRepository.save(existing);
    }

    // Create new
    const attendance = this.attendanceRepository.create({
      ...createAttendanceDto,
      status: createAttendanceDto.status as AttendanceStatus,
      markedById: user.id,
      markedAt: new Date(),
    });

    return this.attendanceRepository.save(attendance);
  }

  async markBulkAttendance(bulkAttendanceDto: BulkAttendanceDto, user: User): Promise<Attendance[]> {
    const lesson = await this.findLessonById(bulkAttendanceDto.lessonId);
     // Date ni to'g'ri formatda olish
    const bulkattendanceDate = bulkAttendanceDto.date ? new Date(bulkAttendanceDto.date) : new Date();

    // Check permissions
    if (user.role !== UserRole.ADMIN && lesson.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu darsga davomat belgilay olmaysiz');
    }

    const attendances = [] as any[];

    for (const att of bulkAttendanceDto.attendances) {
      const existing = await this.attendanceRepository.findOne({
        where: {
          lessonId: bulkAttendanceDto.lessonId,
          studentId: att.studentId,
          date: bulkattendanceDate,
        }
      });

      if (existing) {
        existing.status = att.status as AttendanceStatus;
        existing.reason = att.reason as string;
        existing.markedAt = new Date();
        existing.markedById = user.id;
        attendances.push(await this.attendanceRepository.save(existing));
      } else {
        const attendance = this.attendanceRepository.create({
          lessonId: bulkAttendanceDto.lessonId,
          studentId: att.studentId,
          status: att.status as AttendanceStatus,
          reason: att.reason,
          date: bulkattendanceDate,
          markedById: user.id,
          markedAt: new Date(),
        });
        attendances.push(await this.attendanceRepository.save(attendance));
      }
    }

    return attendances;
  }

  async getLessonAttendance(lessonId: string, date: string): Promise<Attendance[]> {
    const isdate = date ? new Date(date) : new Date();
    const attendances = await this.attendanceRepository.find({
      where: {
        lessonId,
        date: isdate,
      },
      relations: ['student'],
      order: {
        student: { firstName: 'ASC' }
      }
    });

    return attendances;
  }

  async getStudentAttendance(studentId: string, startDate?: string, endDate?: string): Promise<any> {
    const where: any = { studentId };

    if (startDate && endDate) {
      where.date = Between(startDate, endDate);
    }

    const attendances = await this.attendanceRepository.find({
      where,
      relations: ['lesson'],
      order: {
        date: 'DESC'
      }
    });

    // Calculate statistics
    const total = attendances.length;
    const present = attendances.filter(a => a.status === AttendanceStatus.PRESENT).length;
    const absent = attendances.filter(a => a.status === AttendanceStatus.ABSENT).length;
    const late = attendances.filter(a => a.status === AttendanceStatus.LATE).length;
    const excused = attendances.filter(a => a.status === AttendanceStatus.EXCUSED).length;

    return {
      attendances,
      stats: {
        total,
        present,
        absent,
        late,
        excused,
        percentage: total > 0 ? ((present + late + excused) / total * 100).toFixed(1) : 0
      }
    };
  }

  // ============ WEEK SCHEDULE ============

  async getWeekSchedule(weekStart: string, user: User): Promise<any> {
    const startDate = new Date(weekStart);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 6);

    const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const schedule = {};

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + i);
      
      const dayLessons = await this.lessonRepository.find({
        where: {
          weekDay: weekDays[i] as WeekDay,
          isActive: true,
        },
        relations: ['teacher', 'course']
      });

      schedule[weekDays[i]] = {
        date: currentDate.toISOString().split('T')[0],
        lessons: dayLessons.map(lesson => ({
          ...lesson,
          // Check if attendance marked for this date
        }))
      };
    }

    return schedule;
  }

  // ============ TEMPLATES ============

  async createTemplate(name: string, schedule: any, user: User): Promise<ScheduleTemplate> {
    const template = this.templateRepository.create({
      name,
      schedule,
      createdById: user.id,
    });

    return this.templateRepository.save(template);
  }

  async applyTemplate(templateId: string, startDate: Date, user: User): Promise<Lesson[]> {
    const template = await this.templateRepository.findOne({ where: { id: templateId } });
    
    if (!template) {
      throw new NotFoundException('Template topilmadi');
    }

    const lessons = [];

    // Create lessons from template
    // This is simplified - you'll need to implement based on your template structure
    
    return lessons;
  }
}