// src/modules/grades/grades.service.ts
import { 
  Injectable, 
  NotFoundException, 
  BadRequestException,
  ForbiddenException,
  Logger 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, LessThan, MoreThan, FindOptionsWhere } from 'typeorm';
import { Grade, GradeType } from './entities/grade.entity';
import { Exam, ExamStatus } from './entities/exam.entity';
import { Assignment, AssignmentStatus } from './entities/assignment.entity';
import { Submission, SubmissionStatus } from './entities/submission.entity';
import { GradeAnalytics } from './entities/grade-analytics.entity';
import { User, UserRole } from '../../users/entities/user.entity';
import { Course } from '../../modules/courses/entities/course.entity';
import { 
  CreateGradeDto, 
  UpdateGradeDto, 
  BulkGradeDto 
} from './dto/create-grade.dto';
import { CreateExamDto, UpdateExamDto } from './dto/create-exam.dto';
import { CreateAssignmentDto, UpdateAssignmentDto } from './dto/create-assignment.dto';
import { CreateSubmissionDto, GradeSubmissionDto } from './dto/create-submission.dto';
import { GradeQueryDto } from './dto/grade-query.dto';

@Injectable()
export class GradesService {
  private readonly logger = new Logger(GradesService.name);

  constructor(
    @InjectRepository(Grade)
    private gradeRepository: Repository<Grade>,
    @InjectRepository(Exam)
    private examRepository: Repository<Exam>,
    @InjectRepository(Assignment)
    private assignmentRepository: Repository<Assignment>,
    @InjectRepository(Submission)
    private submissionRepository: Repository<Submission>,
    @InjectRepository(GradeAnalytics)
    private analyticsRepository: Repository<GradeAnalytics>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>
  ) {}

  // ============ GRADES CRUD ============

  async createGrade(createGradeDto: CreateGradeDto, teacherId: string): Promise<Grade> {
    this.logger.log(`Creating grade by teacher: ${teacherId}`);

    // Check if student and course exist
    const student = await this.userRepository.findOne({ where: { id: createGradeDto.studentId } });
    if (!student) {
      throw new NotFoundException('Student topilmadi');
    }

    const course = await this.courseRepository.findOne({ where: { id: createGradeDto.courseId } });
    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Check if grade already exists for this student/course/date
    const existing = await this.gradeRepository.findOne({
      where: {
        studentId: createGradeDto.studentId,
        courseId: createGradeDto.courseId,
        type: createGradeDto.type,
        date: createGradeDto.date as any
      }
    });

    if (existing) {
      throw new BadRequestException('Bu student uchun bunday baho allaqachon mavjud');
    }

    const grade = this.gradeRepository.create({
      ...createGradeDto,
      teacherId,
      maxGrade: createGradeDto.maxGrade || 100,
      weight: createGradeDto.weight || 100,
      isPublished: createGradeDto.isPublished ?? false,
      publishedAt: createGradeDto.isPublished ? new Date() : undefined
    });

    const savedGrade = await this.gradeRepository.save(grade);

    // Update analytics
    await this.updateStudentAnalytics(createGradeDto.studentId, createGradeDto.courseId);

    return this.findGradeById(savedGrade.id);
  }

  async createBulkGrades(bulkGradeDto: BulkGradeDto, teacherId: string): Promise<Grade[]> {
    this.logger.log(`Creating bulk grades for course: ${bulkGradeDto.courseId}`);

    const grades: Grade[] = [];

    for (const g of bulkGradeDto.grades) {
      const gradeData = {
        ...bulkGradeDto,
        ...g,
        teacherId,
        maxGrade: bulkGradeDto.maxGrade,
        isPublished: false
      };

      const grade = this.gradeRepository.create(gradeData);
      grades.push(grade);
    }

    const savedGrades = await this.gradeRepository.save(grades);

    // Update analytics for each student
    const studentIds = [...new Set(grades.map(g => g.studentId))];
    for (const studentId of studentIds) {
      await this.updateStudentAnalytics(studentId, bulkGradeDto.courseId);
    }

    return savedGrades;
  }

  async findAllGrades(query: GradeQueryDto): Promise<{ grades: Grade[]; total: number }> {
    const { 
      studentId, 
      courseId, 
      type, 
      semester, 
      quarter,
      page = 1, 
      limit = 50 
    } = query;

    const where: FindOptionsWhere<Grade> = {};

    if (studentId) where.studentId = studentId;
    if (courseId) where.courseId = courseId;
    if (type) where.type = type;
    if (semester) where.semester = semester;
    if (quarter) where.quarter = quarter;

    const [grades, total] = await this.gradeRepository.findAndCount({
      where,
      relations: ['student', 'teacher', 'course', 'exam', 'assignment'],
      skip: (page - 1) * limit,
      take: limit,
      order: {
        date: 'DESC',
        createdAt: 'DESC'
      }
    });

    return { grades, total };
  }

  async findGradeById(id: string): Promise<Grade> {
    const grade = await this.gradeRepository.findOne({
      where: { id },
      relations: ['student', 'teacher', 'course', 'exam', 'assignment']
    });

    if (!grade) {
      throw new NotFoundException('Baho topilmadi');
    }

    return grade;
  }

  async updateGrade(id: string, updateGradeDto: UpdateGradeDto, teacherId: string): Promise<Grade> {
    const grade = await this.findGradeById(id);

    // Check permissions
    if (grade.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z qo\'ygan baholaringizni tahrirlay olasiz');
    }

    await this.gradeRepository.update(id, {
      ...updateGradeDto,
      publishedAt: updateGradeDto.isPublished ? new Date() : grade.publishedAt
    });

    // Update analytics
    await this.updateStudentAnalytics(grade.studentId, grade.courseId);

    return this.findGradeById(id);
  }

  async deleteGrade(id: string, teacherId: string): Promise<void> {
    const grade = await this.findGradeById(id);

    // Check permissions
    if (grade.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z qo\'ygan baholaringizni o\'chira olasiz');
    }

    await this.gradeRepository.delete(id);

    // Update analytics
    await this.updateStudentAnalytics(grade.studentId, grade.courseId);
  }

  async publishGrade(id: string, teacherId: string): Promise<Grade> {
    const grade = await this.findGradeById(id);

    if (grade.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z baholaringizni publish qila olasiz');
    }

    grade.isPublished = true;
    grade.publishedAt = new Date();

    return this.gradeRepository.save(grade);
  }

  async publishBulkGrades(gradeIds: string[], teacherId: string): Promise<void> {
    await this.gradeRepository.update(
      { id: In(gradeIds), teacherId },
      { isPublished: true, publishedAt: new Date() }
    );
  }

  // ============ EXAMS ============

  async createExam(createExamDto: CreateExamDto, teacherId: string): Promise<Exam> {
    const exam = this.examRepository.create({
      ...createExamDto,
      teacherId
    });

    return this.examRepository.save(exam);
  }

  async findAllExams(courseId?: string): Promise<Exam[]> {
    const where: any = {};
    if (courseId) where.courseId = courseId;

    return this.examRepository.find({
      where,
      relations: ['course', 'teacher'],
      order: { date: 'ASC' }
    });
  }

  async findExamById(id: string): Promise<Exam> {
    const exam = await this.examRepository.findOne({
      where: { id },
      relations: ['course', 'teacher', 'grades', 'grades.student']
    });

    if (!exam) {
      throw new NotFoundException('Imtihon topilmadi');
    }

    return exam;
  }

  async updateExam(id: string, updateExamDto: UpdateExamDto, teacherId: string): Promise<Exam> {
    const exam = await this.findExamById(id);

    if (exam.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z imtihonlaringizni tahrirlay olasiz');
    }

    await this.examRepository.update(id, updateExamDto);
    return this.findExamById(id);
  }

  async deleteExam(id: string, teacherId: string): Promise<void> {
    const exam = await this.findExamById(id);

    if (exam.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z imtihonlaringizni o\'chira olasiz');
    }

    await this.examRepository.delete(id);
  }

  async startExam(id: string, teacherId: string): Promise<Exam> {
    const exam = await this.findExamById(id);

    if (exam.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z imtihonlaringizni boshqara olasiz');
    }

    exam.status = ExamStatus.ONGOING;
    return this.examRepository.save(exam);
  }

  async completeExam(id: string, teacherId: string): Promise<Exam> {
    const exam = await this.findExamById(id);

    if (exam.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z imtihonlaringizni boshqara olasiz');
    }

    exam.status = ExamStatus.COMPLETED;
    return this.examRepository.save(exam);
  }

  // ============ ASSIGNMENTS ============

  async createAssignment(createAssignmentDto: CreateAssignmentDto, teacherId: string): Promise<Assignment> {
    const assignment = this.assignmentRepository.create({
      ...createAssignmentDto,
      teacherId,
      status: AssignmentStatus.DRAFT
    });

    return this.assignmentRepository.save(assignment);
  }

  async findAllAssignments(courseId?: string): Promise<Assignment[]> {
    const where: any = {};
    if (courseId) where.courseId = courseId;

    return this.assignmentRepository.find({
      where,
      relations: ['course', 'teacher'],
      order: { dueDate: 'ASC' }
    });
  }

  async findAssignmentById(id: string): Promise<Assignment> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id },
      relations: ['course', 'teacher', 'submissions', 'submissions.student']
    });

    if (!assignment) {
      throw new NotFoundException('Topshiriq topilmadi');
    }

    return assignment;
  }

  async updateAssignment(id: string, updateAssignmentDto: UpdateAssignmentDto, teacherId: string): Promise<Assignment> {
    const assignment = await this.findAssignmentById(id);

    if (assignment.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z topshiriqlaringizni tahrirlay olasiz');
    }

    await this.assignmentRepository.update(id, updateAssignmentDto);
    return this.findAssignmentById(id);
  }

  async deleteAssignment(id: string, teacherId: string): Promise<void> {
    const assignment = await this.findAssignmentById(id);

    if (assignment.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z topshiriqlaringizni o\'chira olasiz');
    }

    await this.assignmentRepository.delete(id);
  }

  async publishAssignment(id: string, teacherId: string): Promise<Assignment> {
    const assignment = await this.findAssignmentById(id);

    if (assignment.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z topshiriqlaringizni publish qila olasiz');
    }

    assignment.status = AssignmentStatus.PUBLISHED;
    return this.assignmentRepository.save(assignment);
  }

  // ============ SUBMISSIONS ============

  async createSubmission(createSubmissionDto: CreateSubmissionDto, studentId: string): Promise<Submission> {
    const assignment = await this.findAssignmentById(createSubmissionDto.assignmentId);

    // Check if already submitted
    const existing = await this.submissionRepository.findOne({
      where: {
        assignmentId: createSubmissionDto.assignmentId,
        studentId
      }
    });

    if (existing) {
      throw new BadRequestException('Siz allaqachon topshiriqni yuborgansiz');
    }

    // Check if due date passed
    const dueDateTime = new Date(`${assignment.dueDate}T${assignment.dueTime}`);
    const now = new Date();
    const isLate = now > dueDateTime;

    const submission = this.submissionRepository.create({
      ...createSubmissionDto,
      studentId,
      status: isLate ? SubmissionStatus.LATE : SubmissionStatus.SUBMITTED,
      submittedAt: now,
      isLate
    });

    return this.submissionRepository.save(submission);
  }

  async updateSubmission(id: string, createSubmissionDto: CreateSubmissionDto, studentId: string): Promise<Submission> {
    const submission = await this.submissionRepository.findOne({
      where: { id, studentId }
    });

    if (!submission) {
      throw new NotFoundException('Topshiriq topilmadi');
    }

    if (submission.status === SubmissionStatus.GRADED) {
      throw new BadRequestException('Baholangan topshiriqni tahrirlab bo\'lmaydi');
    }

    Object.assign(submission, createSubmissionDto);
    submission.status = SubmissionStatus.RESUBMIT;

    return this.submissionRepository.save(submission);
  }

  async gradeSubmission(id: string, gradeSubmissionDto: GradeSubmissionDto, teacherId: string): Promise<Submission> {
    const submission = await this.submissionRepository.findOne({
      where: { id },
      relations: ['assignment']
    });

    if (!submission) {
      throw new NotFoundException('Topshiriq topilmadi');
    }

    if (submission.assignment.teacherId !== teacherId) {
      throw new ForbiddenException('Siz bu topshiriqni baholay olmaysiz');
    }

    submission.grade = gradeSubmissionDto.grade;
    gradeSubmissionDto.feedback && (
    submission.feedback = gradeSubmissionDto.feedback);
    submission.status = SubmissionStatus.GRADED;
    submission.gradedAt = new Date();

    const savedSubmission = await this.submissionRepository.save(submission);

    // Create grade record
    const gradeData: CreateGradeDto = {
      type: GradeType.ASSIGNMENT,
      grade: gradeSubmissionDto.grade,
      maxGrade: submission.assignment.totalPoints || 100,
      title: submission.assignment.title,
      date: new Date().toISOString().split('T')[0] as any,
      studentId: submission.studentId,
      courseId: submission.assignment.courseId,
      assignmentId: submission.assignment.id,
      isPublished: true
    };

    await this.createGrade(gradeData, teacherId);

    return savedSubmission;
  }

  async getSubmissions(assignmentId: string, teacherId: string): Promise<Submission[]> {
    const assignment = await this.findAssignmentById(assignmentId);

    if (assignment.teacherId !== teacherId) {
      throw new ForbiddenException('Siz bu topshiriq submissions larini ko\'ra olmaysiz');
    }

    return this.submissionRepository.find({
      where: { assignmentId },
      relations: ['student'],
      order: { submittedAt: 'DESC' }
    });
  }

  async getMySubmission(assignmentId: string, studentId: string): Promise<Submission | null> {
    return this.submissionRepository.findOne({
      where: { assignmentId, studentId },
      relations: ['assignment']
    });
  }

  // ============ ANALYTICS ============

  async getStudentGrades(studentId: string, courseId?: string): Promise<any> {
    const where: any = { studentId, isPublished: true };
    if (courseId) where.courseId = courseId;

    const grades = await this.gradeRepository.find({
      where,
      relations: ['course', 'exam', 'assignment'],
      order: { date: 'DESC' }
    });

    // Group by course
    const byCourse = {};
    for (const grade of grades) {
      if (!byCourse[grade.courseId]) {
        byCourse[grade.courseId] = {
          course: grade.course,
          grades: []
        };
      }
      byCourse[grade.courseId].grades.push(grade);
    }

    // Calculate averages
    for (const courseId in byCourse) {
      const courseGrades = byCourse[courseId].grades;
      const total = courseGrades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0);
      byCourse[courseId].average = (total / courseGrades.length).toFixed(1);
      byCourse[courseId].totalCredits = courseGrades.length;
    }

    return {
      grades,
      byCourse: Object.values(byCourse),
      totalGrades: grades.length,
      overallGPA: this.calculateGPA(grades)
    };
  }

  async getCourseGrades(courseId: string, teacherId: string): Promise<any> {
    const course = await this.courseRepository.findOne({ where: { id: courseId } });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Check permissions
    if (course.teacherId !== teacherId) {
      throw new ForbiddenException('Siz faqat o\'z kurslaringiz baholarini ko\'ra olasiz');
    }

    const grades = await this.gradeRepository.find({
      where: { courseId },
      relations: ['student'],
      order: { date: 'DESC' }
    });

    // Group by student
    const byStudent = {};
    for (const grade of grades) {
      if (!byStudent[grade.studentId]) {
        byStudent[grade.studentId] = {
          student: grade.student,
          grades: [],
          totalPoints: 0,
          maxPoints: 0
        };
      }
      byStudent[grade.studentId].grades.push(grade);
      byStudent[grade.studentId].totalPoints += grade.grade;
      byStudent[grade.studentId].maxPoints += grade.maxGrade;
    }

    // Calculate percentages
    for (const studentId in byStudent) {
      const s = byStudent[studentId];
      s.percentage = (s.totalPoints / s.maxPoints * 100).toFixed(1);
    }

    return {
      course,
      grades,
      byStudent: Object.values(byStudent),
      totalGrades: grades.length,
      averageGrade: (grades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0) / grades.length).toFixed(1)
    };
  }

  async getStudentAnalytics(studentId: string, courseId?: string): Promise<any> {
    const where: any = { studentId };
    if (courseId) where.courseId = courseId;

    let analytics = await this.analyticsRepository.findOne({
      where,
      relations: ['course']
    });

    if (!analytics) {
      // Calculate analytics
      const grades = await this.gradeRepository.find({
        where: { studentId, isPublished: true },
        relations: ['course']
      });

      analytics = await this.calculateAndSaveAnalytics(studentId, courseId!, grades);
    }

    return analytics;
  }

  async getTeacherAnalytics(teacherId: string): Promise<any> {
    const courses = await this.courseRepository.find({ where: { teacherId } });
    
    const analytics = {
      totalStudents: 0,
      averageGrade: 0,
      totalGrades: 0,
      courses: [{
        course: {},
        studentCount: 0,
        gradeCount: 0,
        averageGrade: '0.0'
      }]
    };

    for (const course of courses) {
      const grades = await this.gradeRepository.find({
        where: { courseId: course.id },
        relations: ['student']
      });

      const students = [...new Set(grades.map(g => g.studentId))];
      const courseAvg = grades.length > 0 
        ? grades.reduce((sum, g) => sum + (g.grade / g.maxGrade * 100), 0) / grades.length
        : 0;

      analytics.courses.push({
        course,
        studentCount: students.length,
        gradeCount: grades.length,
        averageGrade: courseAvg.toFixed(1)
      });

      analytics.totalStudents += students.length;
      analytics.totalGrades += grades.length;
      analytics.averageGrade += courseAvg;
    }

    if (courses.length > 0) {
      analytics.averageGrade = (analytics.averageGrade / courses.length);
    //   analytics.averageGrade = (analytics.averageGrade / courses.length).toFixed(1);
    }

    return analytics;
  }

  async getStudentReport(studentId: string, semester?: string): Promise<any> {
    const where: any = { studentId, isPublished: true };
    if (semester) where.semester = semester;

    const grades = await this.gradeRepository.find({
      where,
      relations: ['course', 'exam', 'assignment'],
      order: { date: 'ASC' }
    });

    // Group by course
    const courses = {};
    for (const grade of grades) {
      if (!courses[grade.courseId]) {
        courses[grade.courseId] = {
          course: grade.course,
          grades: [],
          totalPoints: 0,
          maxPoints: 0,
          percentage: 0
        };
      }
      courses[grade.courseId].grades.push(grade);
      courses[grade.courseId].totalPoints += grade.grade;
      courses[grade.courseId].maxPoints += grade.maxGrade;
    }

    for (const courseId in courses) {
      const c = courses[courseId];
      c.percentage = (c.totalPoints / c.maxPoints * 100).toFixed(1);
      c.gpa = this.convertToGPA(c.percentage);
    }

    // Calculate overall GPA
    const totalPoints = grades.reduce((sum, g) => sum + g.grade, 0);
    const maxPoints = grades.reduce((sum, g) => sum + g.maxGrade, 0);
    const overallPercentage = (totalPoints / maxPoints * 100).toFixed(1);
    const overallGPA = this.convertToGPA(overallPercentage);

    return {
      studentId,
      semester: semester || 'All',
      totalCourses: Object.keys(courses).length,
      totalGrades: grades.length,
      overallPercentage,
      overallGPA,
      courses: Object.values(courses),
      gradeHistory: grades.map(g => ({
        date: g.date,
        course: g.course.title,
        title: g.title || g.type,
        grade: g.grade,
        maxGrade: g.maxGrade,
        percentage: (g.grade / g.maxGrade * 100).toFixed(1)
      }))
    };
  }

  // ============ PRIVATE METHODS ============

  private async updateStudentAnalytics(studentId: string, courseId: string): Promise<void> {
    const grades = await this.gradeRepository.find({
      where: { studentId, courseId, isPublished: true }
    });

    await this.calculateAndSaveAnalytics(studentId, courseId, grades);
  }

  private async calculateAndSaveAnalytics(studentId: string, courseId: string, grades: Grade[]): Promise<GradeAnalytics> {
    let analytics = await this.analyticsRepository.findOne({
      where: { studentId, courseId }
    });

    if (!analytics) {
      analytics = this.analyticsRepository.create({
        studentId,
        courseId
      });
    }

    if (grades.length === 0) {
      return analytics;
    }

    // Calculate statistics
    const totalPoints = grades.reduce((sum, g) => sum + g.grade, 0);
    const maxPoints = grades.reduce((sum, g) => sum + g.maxGrade, 0);
    const percentage = (totalPoints / maxPoints * 100);
    
    // Breakdown by type
    const breakdown = {};
    for (const type of Object.values(GradeType)) {
      const typeGrades = grades.filter(g => g.type === type);
      if (typeGrades.length > 0) {
        const typeTotal = typeGrades.reduce((sum, g) => sum + g.grade, 0);
        const typeMax = typeGrades.reduce((sum, g) => sum + g.maxGrade, 0);
        breakdown[type] = {
          count: typeGrades.length,
          total: typeTotal,
          max: typeMax,
          percentage: (typeTotal / typeMax * 100).toFixed(1)
        };
      }
    }

    // Progress over time
    const progress = grades
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map(g => ({
        date: g.date,
        percentage: (g.grade / g.maxGrade * 100).toFixed(1)
      }));

    analytics.gpa = this.convertToGPA(percentage);
    analytics.totalPoints = totalPoints;
    analytics.maxPoints = maxPoints;
    analytics.percentage = percentage;
    analytics.breakdown = breakdown;
    analytics.progress = progress;

    return this.analyticsRepository.save(analytics);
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

  private convertToGPA(percentage: number | string): number {
    const percent = typeof percentage === 'string' ? parseFloat(percentage) : percentage;
    
    if (percent >= 90) return 4.0;
    if (percent >= 85) return 3.7;
    if (percent >= 80) return 3.3;
    if (percent >= 75) return 3.0;
    if (percent >= 70) return 2.7;
    if (percent >= 65) return 2.3;
    if (percent >= 60) return 2.0;
    if (percent >= 55) return 1.7;
    if (percent >= 50) return 1.0;
    return 0.0;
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