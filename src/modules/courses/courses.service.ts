// src/modules/courses/courses.service.ts
import { 
  Injectable, 
  NotFoundException, 
  BadRequestException,
  ForbiddenException,
  Logger 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { Course, CourseStatus } from './entities/course.entity';
import { CourseModule } from './entities/course-module.entity';
import { Lesson } from './entities/lesson.entity';
import { Material } from './entities/material.entity';
import { Enrollment, EnrollmentStatus } from './entities/enrollment.entity';
import { Review } from './entities/review.entity';
import { User, UserRole } from '../../users/entities/user.entity';
import { 
  CreateCourseDto, 
  UpdateCourseDto 
} from './dto/create-course.dto';
import { CreateModuleDto, UpdateModuleDto } from './dto/create-module.dto';
import { CreateLessonDto, UpdateLessonDto } from './dto/create-lesson.dto';
import { EnrollDto, UpdateProgressDto } from './dto/enrollment.dto';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class CoursesService {
  private readonly logger = new Logger(CoursesService.name);

  constructor(
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(CourseModule)
    private moduleRepository: Repository<CourseModule>,
    @InjectRepository(Lesson)
    private lessonRepository: Repository<Lesson>,
    @InjectRepository(Material)
    private materialRepository: Repository<Material>,
    @InjectRepository(Enrollment)
    private enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
  ) {}

  // ============ COURSE CRUD ============

  async createCourse(createCourseDto: CreateCourseDto, user: User): Promise<Course> {
    this.logger.log(`Creating course by user: ${user.id}`);

    // Generate slug from title
    const slug = createCourseDto.slug || this.generateSlug(createCourseDto.title);

    const course = this.courseRepository.create({
      ...createCourseDto,
      slug,
      teacherId: createCourseDto.teacherId || user.id,
      status: user.role === UserRole.ADMIN ? CourseStatus.PUBLISHED : CourseStatus.DRAFT,
    });

    const savedCourse = await this.courseRepository.save(course);
    this.logger.log(`Course created with ID: ${savedCourse.id}`);

    return savedCourse;
  }

  async findAllCourses(query: any): Promise<{ courses: Course[]; total: number }> {
    const { 
      search, 
      level, 
      teacherId,
      status,
      page = 1, 
      limit = 10 
    } = query;

    const where: any = {};

    if (search) {
      where.title = Like(`%${search}%`);
    }
    if (level) {
      where.level = level;
    }
    if (teacherId) {
      where.teacherId = teacherId;
    }
    if (status) {
      where.status = status;
    }

    const [courses, total] = await this.courseRepository.findAndCount({
      where,
      relations: ['teacher'],
      skip: (page - 1) * limit,
      take: limit,
      order: {
        createdAt: 'DESC'
      }
    });

    return { courses, total };
  }

  async findCourseById(id: string): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { id },
      relations: ['teacher', 'modules', 'modules.lessons']
    });

    if (!course) {
      throw new NotFoundException(`Kurs topilmadi`);
    }

    return course;
  }

  async findCourseBySlug(slug: string): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { slug },
      relations: ['teacher', 'modules', 'modules.lessons', 'modules.lessons.materials']
    });

    if (!course) {
      throw new NotFoundException(`Kurs topilmadi`);
    }

    return course;
  }

  async updateCourse(id: string, updateCourseDto: UpdateCourseDto, user: User): Promise<Course> {
    const course = await this.findCourseById(id);

    // Check permissions
    if (user.role !== UserRole.ADMIN && course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu kursni tahrirlay olmaysiz');
    }

    await this.courseRepository.update(id, updateCourseDto);
    return this.findCourseById(id);
  }

  async deleteCourse(id: string, user: User): Promise<void> {
    const course = await this.findCourseById(id);

    // Check permissions
    if (user.role !== UserRole.ADMIN && course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu kursni o\'chira olmaysiz');
    }

    await this.courseRepository.delete(id);
    this.logger.log(`Course ${id} deleted by user ${user.id}`);
  }

  // ============ MODULES ============

  async createModule(createModuleDto: CreateModuleDto): Promise<CourseModule> {
    const module = this.moduleRepository.create(createModuleDto);
    return this.moduleRepository.save(module);
  }

  async updateModule(id: string, updateModuleDto: UpdateModuleDto, user: User): Promise<CourseModule | null> {
    const module = await this.moduleRepository.findOne({ 
      where: { id },
      relations: ['course']
    });

    if (!module) {
      throw new NotFoundException('Modul topilmadi');
    }

    // Check permissions
    if (user.role !== UserRole.ADMIN && module.course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu modulni tahrirlay olmaysiz');
    }

    await this.moduleRepository.update(id, updateModuleDto);
    return this.moduleRepository.findOne({ where: { id } });
  }

  async deleteModule(id: string, user: User): Promise<void> {
    const module = await this.moduleRepository.findOne({ 
      where: { id },
      relations: ['course']
    });

    if (!module) {
      throw new NotFoundException('Modul topilmadi');
    }

    // Check permissions
    if (user.role !== UserRole.ADMIN && module.course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu modulni o\'chira olmaysiz');
    }

    await this.moduleRepository.delete(id);
  }

  // ============ LESSONS ============

  async createLesson(createLessonDto: CreateLessonDto, user: User): Promise<Lesson> {
    const lesson = this.lessonRepository.create(createLessonDto);
    return this.lessonRepository.save(lesson);
  }

  async updateLesson(id: string, updateLessonDto: UpdateLessonDto, user: User): Promise<Lesson | null> {
    const lesson = await this.lessonRepository.findOne({ 
      where: { id },
      relations: ['module', 'module.course']
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Check permissions
    if (user.role !== UserRole.ADMIN && lesson.module.course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu darsni tahrirlay olmaysiz');
    }

    await this.lessonRepository.update(id, updateLessonDto);
    return this.lessonRepository.findOne({ where: { id } });
  }

  async deleteLesson(id: string, user: User): Promise<void> {
    const lesson = await this.lessonRepository.findOne({ 
      where: { id },
      relations: ['module', 'module.course']
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Check permissions
    if (user.role !== UserRole.ADMIN && lesson.module.course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu darsni o\'chira olmaysiz');
    }

    await this.lessonRepository.delete(id);
  }

  async markLessonComplete(lessonId: string, user: User): Promise<void> {
    // Check if user is enrolled in the course
    const lesson = await this.lessonRepository.findOne({
      where: { id: lessonId },
      relations: ['module', 'module.course']
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        studentId: user.id,
        courseId: lesson.module.course.id,
        status: EnrollmentStatus.ACTIVE
      }
    });

    if (!enrollment) {
      throw new ForbiddenException('Siz bu kursga yozilmagansiz');
    }

    // Add lesson to completed list
    const completedLessons = enrollment.completedLessons || [];
    if (!completedLessons.includes(lessonId)) {
      completedLessons.push(lessonId);
      enrollment.completedLessons = completedLessons;

      // Update progress
      const totalLessons = await this.lessonRepository.count({
        where: { module: { course: { id: lesson.module.course.id } } }
      });
      enrollment.progress = Math.round((completedLessons.length / totalLessons) * 100);

      // Check if course completed
      if (enrollment.progress === 100) {
        enrollment.status = EnrollmentStatus.COMPLETED;
        enrollment.completedAt = new Date();
      }

      await this.enrollmentRepository.save(enrollment);
    }
  }

  // ============ ENROLLMENT ============

  async enrollStudent(enrollDto: EnrollDto, user: User): Promise<Enrollment> {
    // Check if course exists and is published
    const course = await this.courseRepository.findOne({
      where: { id: enrollDto.courseId, status: CourseStatus.PUBLISHED }
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Check if already enrolled
    const existing = await this.enrollmentRepository.findOne({
      where: {
        studentId: user.id,
        courseId: enrollDto.courseId
      }
    });

    if (existing) {
      throw new BadRequestException('Siz allaqachon bu kursga yozilgansiz');
    }

    // Check max students
    if (course.enrolledStudents >= course.maxStudents) {
      throw new BadRequestException('Kursda joy qolmagan');
    }

    const enrollment = this.enrollmentRepository.create({
      studentId: user.id,
      courseId: enrollDto.courseId,
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date()
    });

    // Increment enrolled students count
    course.enrolledStudents += 1;
    await this.courseRepository.save(course);

    return this.enrollmentRepository.save(enrollment);
  }

  async getStudentEnrollments(user: User): Promise<Enrollment[]> {
    return this.enrollmentRepository.find({
      where: { studentId: user.id },
      relations: ['course', 'course.teacher'],
      order: { createdAt: 'DESC' }
    });
  }

  async getCourseEnrollments(courseId: string, user: User): Promise<Enrollment[]> {
    const course = await this.findCourseById(courseId);

    // Check permissions
    if (user.role !== UserRole.ADMIN && course.teacherId !== user.id) {
      throw new ForbiddenException('Siz bu kurs ma\'lumotlarini ko\'ra olmaysiz');
    }

    return this.enrollmentRepository.find({
      where: { courseId },
      relations: ['student'],
      order: { createdAt: 'DESC' }
    });
  }

  async updateProgress(updateProgressDto: UpdateProgressDto, user: User): Promise<Enrollment> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        studentId: user.id,
        courseId: updateProgressDto.courseId
      }
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment topilmadi');
    }

    enrollment.progress = updateProgressDto.progress;
    return this.enrollmentRepository.save(enrollment);
  }

  // ============ REVIEWS ============

  async createReview(createReviewDto: CreateReviewDto, user: User): Promise<Review> {
    // Check if user is enrolled and completed the course
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        studentId: user.id,
        courseId: createReviewDto.courseId,
        status: EnrollmentStatus.COMPLETED
      }
    });

    if (!enrollment) {
      throw new ForbiddenException('Faqat kursni tugatgan o\'quvchilar review yozishi mumkin');
    }

    // Check if already reviewed
    const existing = await this.reviewRepository.findOne({
      where: {
        studentId: user.id,
        courseId: createReviewDto.courseId
      }
    });

    if (existing) {
      throw new BadRequestException('Siz allaqachon review yozgansiz');
    }

    const review = this.reviewRepository.create({
      ...createReviewDto,
      studentId: user.id
    });

    const savedReview = await this.reviewRepository.save(review);

    // Update course rating
    await this.updateCourseRating(createReviewDto.courseId);

    return savedReview;
  }

  async getCourseReviews(courseId: string): Promise<Review[]> {
    return this.reviewRepository.find({
      where: { courseId },
      relations: ['student'],
      order: { createdAt: 'DESC' }
    });
  }

  private async updateCourseRating(courseId: string): Promise<void> {
    const reviews = await this.reviewRepository.find({ where: { courseId } });
    
    if (reviews.length === 0) return;

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    await this.courseRepository.update(courseId, {
      rating: averageRating,
      reviewCount: reviews.length
    });
  }

  // ============ TEACHER COURSES ============

  async getTeacherCourses(teacherId: string): Promise<Course[]> {
    return this.courseRepository.find({
      where: { teacherId },
      relations: ['teacher'],
      order: { createdAt: 'DESC' }
    });
  }

  async getTeacherStats(teacherId: string): Promise<any> {
    const courses = await this.courseRepository.find({
      where: { teacherId },
      relations: ['enrollments']
    });

    const totalStudents = courses.reduce((sum, course) => sum + course.enrolledStudents, 0);
    const totalCourses = courses.length;
    const averageRating = courses.reduce((sum, course) => sum + course.rating, 0) / totalCourses || 0;

    return {
      totalCourses,
      totalStudents,
      averageRating,
      courses
    };
  }

  // ============ HELPER METHODS ============

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
}