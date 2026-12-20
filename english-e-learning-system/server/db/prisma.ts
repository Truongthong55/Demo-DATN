import { PrismaClient } from '@prisma/client';
import {
  initialCategories,
  initialCourses,
  initialEnrollments,
  initialLessons,
  initialQuizOptions,
  initialQuizQuestions,
  initialQuizzes,
  initialTransactions,
  initialUsers,
} from './seedData.ts';
import {
  Category,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  PaymentMethod,
  Quiz,
  QuizAttempt,
  QuizAttemptAnswer,
  QuizOption,
  QuizQuestion,
  QuizStatus,
  Transaction,
  TransactionStatus,
  TransactionType,
  User,
} from '../types/index.ts';

// In-memory fallback store for preview or when PostgreSQL is not yet configured locally
class MockStore {
  users: User[] = [...initialUsers];
  categories: Category[] = [...initialCategories];
  courses: Course[] = [...initialCourses];
  lessons: Lesson[] = [...initialLessons];
  enrollments: Enrollment[] = [...initialEnrollments];
  transactions: Transaction[] = [...initialTransactions];
  quizzes: Quiz[] = [...initialQuizzes];
  quizQuestions: QuizQuestion[] = [...initialQuizQuestions];
  quizOptions: QuizOption[] = [...initialQuizOptions];
  quizAttempts: QuizAttempt[] = [];
  quizAttemptAnswers: QuizAttemptAnswer[] = [];
  lessonProgresses: LessonProgress[] = [
    {
      id: 1,
      userId: 3,
      lessonId: 1,
      isCompleted: true,
      completedAt: new Date('2026-01-10'),
      createdAt: new Date('2026-01-10'),
      updatedAt: new Date('2026-01-10'),
    },
    {
      id: 2,
      userId: 3,
      lessonId: 2,
      isCompleted: true,
      completedAt: new Date('2026-01-11'),
      createdAt: new Date('2026-01-11'),
      updatedAt: new Date('2026-01-11'),
    },
    {
      id: 3,
      userId: 3,
      lessonId: 5,
      isCompleted: true,
      completedAt: new Date('2026-01-12'),
      createdAt: new Date('2026-01-12'),
      updatedAt: new Date('2026-01-12'),
    },
    {
      id: 4,
      userId: 3,
      lessonId: 8,
      isCompleted: true,
      completedAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
    },
  ];
}

const mockStore = new MockStore();

let prismaInstance: PrismaClient | null = null;
let usePrisma = false;

// Initialize Prisma if DATABASE_URL is present and PostgreSQL is reachable
export async function initDb() {
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl && (dbUrl.includes('postgresql://') || dbUrl.includes('postgres://'))) {
    try {
      const client = new PrismaClient();
      await client.$connect();
      prismaInstance = client;
      usePrisma = true;
      console.log('✅ PrismaClient connected to PostgreSQL database successfully.');
    } catch (err: any) {
      console.warn('⚠️ PostgreSQL is not reachable, using in-memory store for preview:', err?.message || err);
      prismaInstance = null;
      usePrisma = false;
    }
  }
}

// Background attempt for dev environments where server started before initDb
initDb().catch(() => {});

// Helper to generate SEO & unique slug
function generateCourseSlug(title: string): string {
  const cleanTitle = (title || 'khoa-hoc')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${cleanTitle || 'khoa-hoc'}-${Date.now()}-${randomSuffix}`;
}

export const db = {
  get prisma() {
    return prismaInstance;
  },

  // User operations
  user: {
    async findUnique({ where }: { where: { id?: number; email?: string } }) {
      if (usePrisma && prismaInstance) {
        try {
          const uniqueWhere: any = {};
          if (where.id !== undefined) uniqueWhere.id = Number(where.id);
          if (where.email !== undefined) uniqueWhere.email = where.email.toLowerCase().trim();
          return await (prismaInstance.user.findUnique as any)({ where: uniqueWhere });
        } catch (e) {
          console.error('Prisma error in user.findUnique:', e);
        }
      }
      return mockStore.users.find((u) => {
        if (where.id !== undefined && u.id === where.id) return true;
        if (where.email !== undefined && u.email.toLowerCase() === where.email.toLowerCase()) return true;
        return false;
      }) || null;
    },

    async findMany() {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.user.findMany({
            select: { id: true, email: true, fullName: true, role: true, avatar: true, createdAt: true, updatedAt: true },
            orderBy: { createdAt: 'desc' },
          });
        } catch (e) {
          console.error('Prisma error in user.findMany:', e);
        }
      }
      return mockStore.users.map(({ password, ...rest }) => rest);
    },

    async create({ data }: { data: Omit<User, 'id' | 'createdAt' | 'updatedAt'> }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.user.create({ data: data as any });
        } catch (e) {
          console.error('Prisma error in user.create:', e);
          throw e;
        }
      }
      const newId = mockStore.users.length ? Math.max(...mockStore.users.map((u) => u.id)) + 1 : 1;
      const newUser: User = {
        id: newId,
        email: data.email,
        password: data.password,
        fullName: data.fullName,
        role: data.role || 'STUDENT',
        avatar: data.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(data.fullName)}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.users.push(newUser);
      return newUser;
    },

    async count() {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.user.count();
        } catch (e) {
          console.error('Prisma error in user.count:', e);
        }
      }
      return mockStore.users.length;
    },
  },

  // Category operations
  category: {
    async findMany() {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.category.findMany({
            orderBy: { id: 'asc' },
          });
        } catch (e) {
          console.error('Prisma error in category.findMany:', e);
        }
      }
      return [...mockStore.categories];
    },

    async findUnique({ where }: { where: { id?: number; slug?: string } }) {
      if (usePrisma && prismaInstance) {
        try {
          const uniqueWhere: any = {};
          if (where.id !== undefined) uniqueWhere.id = Number(where.id);
          if (where.slug !== undefined) uniqueWhere.slug = where.slug;
          return await (prismaInstance.category.findUnique as any)({ where: uniqueWhere });
        } catch (e) {
          console.error('Prisma error in category.findUnique:', e);
        }
      }
      return mockStore.categories.find((c) => {
        if (where.id !== undefined && c.id === where.id) return true;
        if (where.slug !== undefined && c.slug === where.slug) return true;
        return false;
      }) || null;
    },
  },

  // Course operations
  course: {
    async findMany(params?: {
      where?: {
        level?: string;
        categoryId?: number;
        teacherId?: number;
        status?: string;
        search?: string;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          const prismaWhere: any = {};
          if (params?.where) {
            if (params.where.level && params.where.level !== 'ALL') {
              prismaWhere.level = params.where.level;
            }
            if (params.where.categoryId) {
              prismaWhere.categoryId = Number(params.where.categoryId);
            }
            if (params.where.teacherId !== undefined) {
              prismaWhere.teacherId = Number(params.where.teacherId);
            }
            if (params.where.status) {
              prismaWhere.status = params.where.status;
            }
            if (params.where.search) {
              prismaWhere.OR = [
                { title: { contains: params.where.search, mode: 'insensitive' } },
                { description: { contains: params.where.search, mode: 'insensitive' } },
              ];
            }
          }

          const courses = await prismaInstance.course.findMany({
            where: Object.keys(prismaWhere).length > 0 ? prismaWhere : undefined,
            include: {
              category: true,
              teacher: { select: { id: true, fullName: true, avatar: true, email: true } },
              lessons: { orderBy: { order: 'asc' } },
              enrollments: true,
            },
            orderBy: { createdAt: 'desc' },
          });

          return courses.map((c) => ({
            ...c,
            _count: {
              lessons: c.lessons?.length || 0,
              enrollments: c.enrollments?.length || 0,
            },
          }));
        } catch (e) {
          console.error('Prisma error in course.findMany:', e);
        }
      }

      let result = mockStore.courses.map((c) => {
        const cat = mockStore.categories.find((cat) => cat.id === c.categoryId);
        const teacher = mockStore.users.find((u) => u.id === c.teacherId);
        const lessons = mockStore.lessons.filter((l) => l.courseId === c.id);
        const enrollments = mockStore.enrollments.filter((e) => e.courseId === c.id);

        return {
          ...c,
          category: cat,
          teacher: teacher ? { id: teacher.id, fullName: teacher.fullName, avatar: teacher.avatar, email: teacher.email } : undefined,
          lessons,
          _count: {
            lessons: lessons.length,
            enrollments: enrollments.length,
          },
        };
      });

      if (params?.where) {
        const { level, categoryId, teacherId, status, search } = params.where;
        if (level && level !== 'ALL') {
          result = result.filter((c) => c.level === level);
        }
        if (categoryId && categoryId !== ('ALL' as any)) {
          result = result.filter((c) => c.categoryId === Number(categoryId));
        }
        if (teacherId !== undefined) {
          result = result.filter((c) => c.teacherId === Number(teacherId));
        }
        if (status) {
          result = result.filter((c) => c.status === status);
        }
        if (search) {
          const s = search.toLowerCase();
          result = result.filter((c) => c.title.toLowerCase().includes(s) || c.description.toLowerCase().includes(s));
        }
      }

      return result;
    },

    async findUnique({ where }: { where: { id?: number; slug?: string } }) {
      if (usePrisma && prismaInstance) {
        try {
          const uniqueWhere: any = {};
          if (where.id !== undefined) uniqueWhere.id = Number(where.id);
          if (where.slug !== undefined) uniqueWhere.slug = where.slug;

          const course = await (prismaInstance.course.findUnique as any)({
            where: uniqueWhere,
            include: {
              category: true,
              teacher: { select: { id: true, fullName: true, avatar: true, email: true } },
              lessons: { orderBy: { order: 'asc' } },
              enrollments: true,
            },
          });
          if (course) {
            return {
              ...course,
              _count: {
                lessons: course.lessons?.length || 0,
                enrollments: course.enrollments?.length || 0,
              },
            };
          }
          return null;
        } catch (e) {
          console.error('Prisma error in course.findUnique:', e);
        }
      }

      const course = mockStore.courses.find((c) => {
        if (where.id !== undefined && c.id === where.id) return true;
        if (where.slug !== undefined && c.slug === where.slug) return true;
        return false;
      });
      if (!course) return null;

      const cat = mockStore.categories.find((cat) => cat.id === course.categoryId);
      const teacher = mockStore.users.find((u) => u.id === course.teacherId);
      const lessons = mockStore.lessons
        .filter((l) => l.courseId === course.id)
        .sort((a, b) => a.order - b.order);
      const enrollments = mockStore.enrollments.filter((e) => e.courseId === course.id);

      return {
        ...course,
        category: cat,
        teacher: teacher ? { id: teacher.id, fullName: teacher.fullName, avatar: teacher.avatar, email: teacher.email } : undefined,
        lessons,
        _count: {
          lessons: lessons.length,
          enrollments: enrollments.length,
        },
      };
    },

    async create({ data }: { data: any }) {
      const generatedSlug = generateCourseSlug(data.title);

      if (usePrisma && prismaInstance) {
        try {
          const prismaData: any = {
            title: data.title.trim(),
            slug: data.slug || generatedSlug,
            description: data.description.trim(),
            price: Number(data.price) || 0,
            duration: data.duration || '30 giờ',
            accessDurationDays:
              data.accessDurationDays === null
                ? null
                : data.accessDurationDays !== undefined
                ? Number(data.accessDurationDays)
                : 90,
            level: data.level || 'B1',
            thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=600',
            status: data.status || 'PUBLISHED',
            categoryId: Number(data.categoryId),
            teacherId: Number(data.teacherId),
          };

          if (data.lessons && Array.isArray(data.lessons) && data.lessons.length > 0) {
            prismaData.lessons = {
              create: data.lessons.map((l: any, idx: number) => ({
                title: l.title || `Bài ${idx + 1}`,
                content: l.content || 'Nội dung bài học chi tiết...',
                duration: l.duration || '20 phút',
                order: l.order || idx + 1,
                videoUrl: l.videoUrl || null,
              })),
            };
          } else {
            prismaData.lessons = {
              create: [
                {
                  title: 'Bài 1: Giới thiệu khóa học & Lộ trình',
                  content: 'Nội dung mở đầu hướng dẫn học viên phương pháp học tập hiệu quả.',
                  duration: '15 phút',
                  order: 1,
                },
                {
                  title: 'Bài 2: Kiến thức nền tảng & Làm quen phương pháp',
                  content: 'Nội dung bài học chi tiết và bài tập thực hành ứng dụng.',
                  duration: '20 phút',
                  order: 2,
                },
              ],
            };
          }

          const created = await prismaInstance.course.create({
            data: prismaData,
            include: {
              category: true,
              teacher: { select: { id: true, fullName: true, avatar: true, email: true } },
              lessons: { orderBy: { order: 'asc' } },
              enrollments: true,
            },
          });

          return {
            ...created,
            _count: {
              lessons: created.lessons?.length || 0,
              enrollments: created.enrollments?.length || 0,
            },
          };
        } catch (e) {
          console.error('Prisma error creating course:', e);
          throw e;
        }
      }

      const newId = mockStore.courses.length ? Math.max(...mockStore.courses.map((c) => c.id)) + 1 : 1;
      const newCourse: Course = {
        id: newId,
        title: data.title,
        slug: data.slug || generatedSlug,
        description: data.description,
        price: Number(data.price) || 0,
        duration: data.duration || '30 giờ',
        accessDurationDays:
          data.accessDurationDays === null
            ? null
            : data.accessDurationDays !== undefined
            ? Number(data.accessDurationDays)
            : 90,
        level: data.level || 'B1',
        thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=600',
        status: data.status || 'PUBLISHED',
        categoryId: Number(data.categoryId),
        teacherId: Number(data.teacherId),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.courses.unshift(newCourse);

      // Add starter lessons in mockStore
      if (data.lessons && Array.isArray(data.lessons) && data.lessons.length > 0) {
        data.lessons.forEach((l: any, idx: number) => {
          const lId = mockStore.lessons.length ? Math.max(...mockStore.lessons.map((item) => item.id)) + 1 : 1;
          mockStore.lessons.push({
            id: lId,
            title: l.title,
            content: l.content || 'Nội dung bài học chi tiết...',
            duration: l.duration || '20 phút',
            order: idx + 1,
            courseId: newId,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        });
      } else {
        const lId = mockStore.lessons.length ? Math.max(...mockStore.lessons.map((item) => item.id)) + 1 : 1;
        mockStore.lessons.push({
          id: lId,
          title: 'Bài 1: Giới thiệu khóa học & Lộ trình',
          content: 'Nội dung mở đầu hướng dẫn học viên phương pháp học tập hiệu quả.',
          duration: '15 phút',
          order: 1,
          courseId: newId,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      return newCourse;
    },

    async update({ where, data }: { where: { id: number }; data: any }) {
      if (usePrisma && prismaInstance) {
        try {
          const updateData: any = { ...data };
          delete updateData.id;
          delete updateData.lessons;
          delete updateData.category;
          delete updateData.teacher;
          delete updateData.enrollments;
          delete updateData._count;
          if (updateData.categoryId !== undefined) updateData.categoryId = Number(updateData.categoryId);
          if (updateData.teacherId !== undefined) updateData.teacherId = Number(updateData.teacherId);
          if (updateData.price !== undefined) updateData.price = Number(updateData.price);
          if (updateData.accessDurationDays !== undefined) {
            updateData.accessDurationDays =
              updateData.accessDurationDays === null ? null : Number(updateData.accessDurationDays);
          }

          const updated = await prismaInstance.course.update({
            where: { id: Number(where.id) },
            data: updateData,
            include: {
              category: true,
              teacher: { select: { id: true, fullName: true, avatar: true, email: true } },
              lessons: { orderBy: { order: 'asc' } },
              enrollments: true,
            },
          });

          return {
            ...updated,
            _count: {
              lessons: updated.lessons?.length || 0,
              enrollments: updated.enrollments?.length || 0,
            },
          };
        } catch (e) {
          console.error('Prisma error updating course:', e);
          throw e;
        }
      }

      const index = mockStore.courses.findIndex((c) => c.id === where.id);
      if (index === -1) throw new Error('Course not found');
      mockStore.courses[index] = {
        ...mockStore.courses[index],
        ...data,
        updatedAt: new Date(),
      };
      return mockStore.courses[index];
    },

    async delete({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.course.delete({
            where: { id: Number(where.id) },
          });
        } catch (e) {
          console.error('Prisma error deleting course:', e);
          throw e;
        }
      }
      const index = mockStore.courses.findIndex((c) => c.id === where.id);
      if (index !== -1) {
        const deleted = mockStore.courses.splice(index, 1)[0];
        mockStore.lessons = mockStore.lessons.filter((l) => l.courseId !== where.id);
        mockStore.enrollments = mockStore.enrollments.filter((e) => e.courseId !== where.id);
        return deleted;
      }
      return null;
    },

    async count(params?: { where?: any }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.course.count(params);
        } catch (e) {
          console.error('Prisma error in course.count:', e);
        }
      }
      return mockStore.courses.length;
    },
  },

  // Enrollment operations
  enrollment: {
    async findMany({ where }: { where?: { userId?: number; courseId?: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          const prismaWhere: any = {};
          if (where?.userId !== undefined) prismaWhere.userId = Number(where.userId);
          if (where?.courseId !== undefined) prismaWhere.courseId = Number(where.courseId);

          return await prismaInstance.enrollment.findMany({
            where: Object.keys(prismaWhere).length > 0 ? prismaWhere : undefined,
            include: {
              course: {
                include: { category: true, teacher: { select: { id: true, fullName: true, avatar: true } }, lessons: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          });
        } catch (e) {
          console.error('Prisma error in enrollment.findMany:', e);
        }
      }

      let list = [...mockStore.enrollments];
      if (where?.userId) {
        list = list.filter((e) => e.userId === where.userId);
      }
      if (where?.courseId) {
        list = list.filter((e) => e.courseId === where.courseId);
      }

      return list.map((e) => {
        const course = mockStore.courses.find((c) => c.id === e.courseId);
        const category = course ? mockStore.categories.find((cat) => cat.id === course.categoryId) : undefined;
        const teacher = course ? mockStore.users.find((u) => u.id === course.teacherId) : undefined;
        const lessons = course ? mockStore.lessons.filter((l) => l.courseId === course.id) : [];

        return {
          ...e,
          course: course
            ? {
                ...course,
                category,
                teacher: teacher ? { id: teacher.id, fullName: teacher.fullName, avatar: teacher.avatar } : undefined,
                lessons,
              }
            : undefined,
        };
      });
    },

    async findFirst({ where }: { where: { userId: number; courseId: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.enrollment.findFirst({
            where: {
              userId: Number(where.userId),
              courseId: Number(where.courseId),
            },
          });
        } catch (e) {
          console.error('Prisma error in enrollment.findFirst:', e);
        }
      }
      return mockStore.enrollments.find((e) => e.userId === where.userId && e.courseId === where.courseId) || null;
    },

    async create({
      data,
    }: {
      data: {
        userId: number;
        courseId: number;
        status?: any;
        progress?: number;
        startDate?: Date | null;
        expiresAt?: Date | null;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.enrollment.create({
            data: {
              userId: Number(data.userId),
              courseId: Number(data.courseId),
              status: data.status || 'ACTIVE',
              progress: Number(data.progress) || 0,
              startDate: data.startDate !== undefined ? data.startDate : null,
              expiresAt: data.expiresAt !== undefined ? data.expiresAt : null,
            },
          });
        } catch (e) {
          console.error('Prisma error in enrollment.create:', e);
          throw e;
        }
      }
      const newId = mockStore.enrollments.length ? Math.max(...mockStore.enrollments.map((e) => e.id)) + 1 : 1;
      const newEnrollment: Enrollment = {
        id: newId,
        userId: data.userId,
        courseId: data.courseId,
        status: data.status || 'ACTIVE',
        progress: data.progress || 0,
        startDate: data.startDate !== undefined ? data.startDate : null,
        expiresAt: data.expiresAt !== undefined ? data.expiresAt : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.enrollments.push(newEnrollment);
      return newEnrollment;
    },

    async renewAccess(
      userId: number,
      courseId: number,
      dates: { startDate: Date; expiresAt: Date }
    ) {
      if (usePrisma && prismaInstance) {
        try {
          const existing = await prismaInstance.enrollment.findFirst({
            where: { userId: Number(userId), courseId: Number(courseId) },
          });
          if (!existing) throw new Error('Không tìm thấy thông tin ghi danh.');
          return await prismaInstance.enrollment.update({
            where: { id: existing.id },
            data: {
              startDate: dates.startDate,
              expiresAt: dates.expiresAt,
              status: existing.progress >= 100 ? 'COMPLETED' : 'ACTIVE',
            },
          });
        } catch (e) {
          console.error('Prisma error in enrollment.renewAccess:', e);
          throw e;
        }
      }

      const enrollment = mockStore.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
      if (!enrollment) throw new Error('Không tìm thấy thông tin ghi danh.');
      enrollment.startDate = dates.startDate;
      enrollment.expiresAt = dates.expiresAt;
      enrollment.status = (enrollment.progress || 0) >= 100 ? 'COMPLETED' : 'ACTIVE';
      enrollment.updatedAt = new Date();
      return enrollment;
    },

    async updateProgress(userId: number, courseId: number, progress: number) {
      if (usePrisma && prismaInstance) {
        try {
          const status = progress >= 100 ? 'COMPLETED' : 'ACTIVE';
          return await prismaInstance.enrollment.update({
            where: {
              userId_courseId: {
                userId: Number(userId),
                courseId: Number(courseId),
              },
            },
            data: {
              progress: Number(progress),
              status,
            },
          });
        } catch (e) {
          console.error('Prisma error in enrollment.updateProgress:', e);
        }
      }

      const enrollment = mockStore.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
      if (enrollment) {
        enrollment.progress = progress;
        enrollment.updatedAt = new Date();
        if (progress >= 100) enrollment.status = 'COMPLETED';
        return enrollment;
      }
      return null;
    },

    async count() {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.enrollment.count();
        } catch (e) {
          console.error('Prisma error in enrollment.count:', e);
        }
      }
      return mockStore.enrollments.length;
    },
  },

  // Lesson & Progress
  lesson: {
    async findMany({ where }: { where: { courseId: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.lesson.findMany({
            where: { courseId: Number(where.courseId) },
            orderBy: { order: 'asc' },
          });
        } catch (e) {
          console.error('Prisma error in lesson.findMany:', e);
        }
      }
      return mockStore.lessons.filter((l) => l.courseId === where.courseId);
    },

    async findUnique({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.lesson.findUnique({
            where: { id: Number(where.id) },
          });
        } catch (e) {
          console.error('Prisma error in lesson.findUnique:', e);
        }
      }
      return mockStore.lessons.find((l) => l.id === where.id) || null;
    },

    async create({ data }: { data: any }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.lesson.create({
            data: {
              title: data.title.trim(),
              content: data.content || '',
              duration: data.duration || '20 phút',
              videoUrl: data.videoUrl ? data.videoUrl.trim() : null,
              order: Number(data.order) || 1,
              courseId: Number(data.courseId),
            },
          });
        } catch (e) {
          console.error('Prisma error in lesson.create:', e);
          throw e;
        }
      }
      const newId = mockStore.lessons.length ? Math.max(...mockStore.lessons.map((l) => l.id)) + 1 : 1;
      const newLesson: Lesson = {
        id: newId,
        title: data.title,
        content: data.content || '',
        duration: data.duration || '20 phút',
        videoUrl: data.videoUrl ? data.videoUrl.trim() : null,
        order: Number(data.order) || 1,
        courseId: Number(data.courseId),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.lessons.push(newLesson);
      return newLesson;
    },

    async update({ where, data }: { where: { id: number }; data: any }) {
      if (usePrisma && prismaInstance) {
        try {
          const updateData: any = {};
          if (data.title !== undefined) updateData.title = data.title.trim();
          if (data.content !== undefined) updateData.content = data.content;
          if (data.duration !== undefined) updateData.duration = data.duration;
          if (data.videoUrl !== undefined) {
            updateData.videoUrl = data.videoUrl && data.videoUrl.trim() ? data.videoUrl.trim() : null;
          }
          if (data.order !== undefined) updateData.order = Number(data.order);

          return await prismaInstance.lesson.update({
            where: { id: Number(where.id) },
            data: updateData,
          });
        } catch (e) {
          console.error('Prisma error in lesson.update:', e);
          throw e;
        }
      }
      const index = mockStore.lessons.findIndex((l) => l.id === where.id);
      if (index === -1) throw new Error('Lesson not found');
      mockStore.lessons[index] = {
        ...mockStore.lessons[index],
        ...data,
        videoUrl: data.videoUrl !== undefined ? (data.videoUrl ? data.videoUrl.trim() : null) : mockStore.lessons[index].videoUrl,
      };
      return mockStore.lessons[index];
    },

    async delete({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.lesson.delete({
            where: { id: Number(where.id) },
          });
        } catch (e) {
          console.error('Prisma error in lesson.delete:', e);
          throw e;
        }
      }
      const index = mockStore.lessons.findIndex((l) => l.id === where.id);
      if (index !== -1) {
        return mockStore.lessons.splice(index, 1)[0];
      }
      return null;
    },
  },

  lessonProgress: {
    async findMany({ where }: { where: { userId: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.lessonProgress.findMany({
            where: { userId: Number(where.userId) },
          });
        } catch (e) {
          console.error('Prisma error in lessonProgress.findMany:', e);
        }
      }
      return mockStore.lessonProgresses.filter((lp) => lp.userId === where.userId);
    },

    async toggleProgress(userId: number, lessonId: number, isCompleted: boolean) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.lessonProgress.upsert({
            where: {
              userId_lessonId: {
                userId: Number(userId),
                lessonId: Number(lessonId),
              },
            },
            create: {
              userId: Number(userId),
              lessonId: Number(lessonId),
              isCompleted,
              completedAt: isCompleted ? new Date() : null,
            },
            update: {
              isCompleted,
              completedAt: isCompleted ? new Date() : null,
            },
          });
        } catch (e) {
          console.error('Prisma error in lessonProgress.toggleProgress:', e);
        }
      }

      const existing = mockStore.lessonProgresses.find((lp) => lp.userId === userId && lp.lessonId === lessonId);
      if (existing) {
        existing.isCompleted = isCompleted;
        existing.completedAt = isCompleted ? new Date() : null;
        existing.updatedAt = new Date();
        return existing;
      } else {
        const newId = mockStore.lessonProgresses.length ? Math.max(...mockStore.lessonProgresses.map((p) => p.id)) + 1 : 1;
        const newP: LessonProgress = {
          id: newId,
          userId,
          lessonId,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mockStore.lessonProgresses.push(newP);
        return newP;
      }
    },
  },

  // Transaction operations (GIAI ĐOẠN 2)
  transaction: {
    async create({
      data,
    }: {
      data: {
        code: string;
        userId: number;
        courseId: number;
        amount: number;
        paymentMethod: PaymentMethod;
        status: TransactionStatus;
        type?: TransactionType;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).transaction.create)({
            data: {
              code: data.code,
              userId: Number(data.userId),
              courseId: Number(data.courseId),
              amount: Number(data.amount),
              paymentMethod: data.paymentMethod,
              status: data.status,
              type: data.type || 'PURCHASE',
            },
            include: {
              user: { select: { id: true, fullName: true, email: true } },
              course: { select: { id: true, title: true, price: true } },
            },
          });
        } catch (e) {
          console.error('Prisma error in transaction.create:', e);
          // Strict requirement: Ensure database errors are recorded and thrown,
          // not faking success or silently falling back to mock when PostgreSQL fails.
          throw e;
        }
      }

      // Mock store for preview environment
      const newId = mockStore.transactions.length ? Math.max(...mockStore.transactions.map((t) => t.id)) + 1 : 1;
      const user = mockStore.users.find((u) => u.id === data.userId);
      const course = mockStore.courses.find((c) => c.id === data.courseId);

      const newTx: Transaction = {
        id: newId,
        code: data.code,
        userId: data.userId,
        courseId: data.courseId,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        status: data.status,
        type: data.type || 'PURCHASE',
        user: user ? { ...user } : undefined,
        course: course ? { ...course } : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockStore.transactions.unshift(newTx);
      return newTx;
    },

    async deleteById(id: number) {
      if (!usePrisma) {
        const idx = mockStore.transactions.findIndex((t) => t.id === id);
        if (idx !== -1) mockStore.transactions.splice(idx, 1);
      }
    },

    async findUnique({ where }: { where: { id?: number; code?: string } }) {
      if (usePrisma && prismaInstance) {
        try {
          const uniqueWhere: any = {};
          if (where.id !== undefined) uniqueWhere.id = Number(where.id);
          if (where.code !== undefined) uniqueWhere.code = where.code;
          return await ((prismaInstance as any).transaction.findUnique)({
            where: uniqueWhere,
            include: {
              user: { select: { id: true, fullName: true, email: true } },
              course: { select: { id: true, title: true, price: true } },
            },
          });
        } catch (e) {
          console.error('Prisma error in transaction.findUnique:', e);
          throw e;
        }
      }

      return mockStore.transactions.find((t) => {
        if (where.id !== undefined && t.id === where.id) return true;
        if (where.code !== undefined && t.code === where.code) return true;
        return false;
      }) || null;
    },

    async findMany(params?: {
      where?: {
        userId?: number;
        courseId?: number;
        status?: TransactionStatus;
        search?: string;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          const prismaWhere: any = {};
          if (params?.where?.userId !== undefined) prismaWhere.userId = Number(params.where.userId);
          if (params?.where?.courseId !== undefined) prismaWhere.courseId = Number(params.where.courseId);
          if (params?.where?.status) prismaWhere.status = params.where.status;

          if (params?.where?.search) {
            const query = params.where.search.trim();
            prismaWhere.OR = [
              { code: { contains: query, mode: 'insensitive' } },
              { user: { email: { contains: query, mode: 'insensitive' } } },
              { user: { fullName: { contains: query, mode: 'insensitive' } } },
              { course: { title: { contains: query, mode: 'insensitive' } } },
            ];
          }

          return await ((prismaInstance as any).transaction.findMany)({
            where: Object.keys(prismaWhere).length > 0 ? prismaWhere : undefined,
            include: {
              user: { select: { id: true, fullName: true, email: true, avatar: true } },
              course: { select: { id: true, title: true, price: true, thumbnail: true, level: true, duration: true } },
            },
            orderBy: { createdAt: 'desc' },
          });
        } catch (e) {
          console.error('Prisma error in transaction.findMany:', e);
          throw e;
        }
      }

      let list = mockStore.transactions.map((t) => {
        const user = mockStore.users.find((u) => u.id === t.userId);
        const course = mockStore.courses.find((c) => c.id === t.courseId);
        return {
          ...t,
          user: user ? { id: user.id, fullName: user.fullName, email: user.email, avatar: user.avatar } : undefined,
          course: course ? { id: course.id, title: course.title, price: course.price, thumbnail: course.thumbnail, level: course.level, duration: course.duration } : undefined,
        };
      });

      if (params?.where?.userId !== undefined) {
        list = list.filter((t) => t.userId === params.where!.userId);
      }
      if (params?.where?.courseId !== undefined) {
        list = list.filter((t) => t.courseId === params.where!.courseId);
      }
      if (params?.where?.status) {
        list = list.filter((t) => t.status === params.where!.status);
      }
      if (params?.where?.search) {
        const q = params.where.search.toLowerCase().trim();
        list = list.filter(
          (t) =>
            t.code.toLowerCase().includes(q) ||
            (t.user?.email && t.user.email.toLowerCase().includes(q)) ||
            (t.user?.fullName && t.user.fullName.toLowerCase().includes(q)) ||
            (t.course?.title && t.course.title.toLowerCase().includes(q))
        );
      }
      return list;
    },
  },

  // Quiz operations (UC-4.1)
  quiz: {
    async findMany(params?: {
      where?: {
        courseId?: number;
        status?: QuizStatus;
        teacherId?: number;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          const prismaWhere: any = {};
          if (params?.where?.courseId !== undefined) prismaWhere.courseId = Number(params.where.courseId);
          if (params?.where?.status) prismaWhere.status = params.where.status;
          if (params?.where?.teacherId !== undefined) {
            prismaWhere.course = { teacherId: Number(params.where.teacherId) };
          }

          return await ((prismaInstance as any).quiz.findMany)({
            where: Object.keys(prismaWhere).length > 0 ? prismaWhere : undefined,
            include: {
              course: { select: { id: true, title: true, level: true, teacherId: true } },
              createdBy: { select: { id: true, fullName: true, email: true } },
              questions: {
                orderBy: { order: 'asc' },
                include: {
                  options: { orderBy: { order: 'asc' } },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          });
        } catch (e) {
          console.error('Prisma error in quiz.findMany:', e);
          throw e;
        }
      }

      let list = mockStore.quizzes.map((q) => {
        const course = mockStore.courses.find((c) => c.id === q.courseId);
        const createdBy = mockStore.users.find((u) => u.id === q.createdById);
        const questions = mockStore.quizQuestions
          .filter((qq) => qq.quizId === q.id)
          .sort((a, b) => a.order - b.order)
          .map((qq) => ({
            ...qq,
            options: mockStore.quizOptions
              .filter((o) => o.questionId === qq.id)
              .sort((a, b) => a.order - b.order)
              .map((o) => ({ ...o })),
          }));

        return {
          ...q,
          course: course
            ? { id: course.id, title: course.title, level: course.level, teacherId: course.teacherId }
            : undefined,
          createdBy: createdBy
            ? { id: createdBy.id, fullName: createdBy.fullName, email: createdBy.email }
            : undefined,
          questions,
        };
      });

      if (params?.where?.courseId !== undefined) {
        list = list.filter((q) => q.courseId === Number(params.where!.courseId));
      }
      if (params?.where?.status) {
        list = list.filter((q) => q.status === params.where!.status);
      }
      if (params?.where?.teacherId !== undefined) {
        list = list.filter((q) => q.course?.teacherId === Number(params.where!.teacherId));
      }

      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async findUnique({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quiz.findUnique)({
            where: { id: Number(where.id) },
            include: {
              course: { select: { id: true, title: true, level: true, teacherId: true } },
              createdBy: { select: { id: true, fullName: true, email: true } },
              questions: {
                orderBy: { order: 'asc' },
                include: {
                  options: { orderBy: { order: 'asc' } },
                },
              },
            },
          });
        } catch (e) {
          console.error('Prisma error in quiz.findUnique:', e);
          throw e;
        }
      }

      const found = mockStore.quizzes.find((q) => q.id === Number(where.id));
      if (!found) return null;

      const course = mockStore.courses.find((c) => c.id === found.courseId);
      const createdBy = mockStore.users.find((u) => u.id === found.createdById);
      const questions = mockStore.quizQuestions
        .filter((qq) => qq.quizId === found.id)
        .sort((a, b) => a.order - b.order)
        .map((qq) => ({
          ...qq,
          options: mockStore.quizOptions
            .filter((o) => o.questionId === qq.id)
            .sort((a, b) => a.order - b.order)
            .map((o) => ({ ...o })),
        }));

      return {
        ...found,
        course: course
          ? { id: course.id, title: course.title, level: course.level, teacherId: course.teacherId }
          : undefined,
        createdBy: createdBy
          ? { id: createdBy.id, fullName: createdBy.fullName, email: createdBy.email }
          : undefined,
        questions,
      };
    },

    async create({
      data,
    }: {
      data: {
        title: string;
        description?: string | null;
        status: QuizStatus;
        courseId: number;
        createdById: number;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quiz.create)({
            data: {
              title: data.title,
              description: data.description ?? null,
              status: data.status || 'DRAFT',
              courseId: Number(data.courseId),
              createdById: Number(data.createdById),
            },
            include: {
              course: { select: { id: true, title: true, level: true, teacherId: true } },
              createdBy: { select: { id: true, fullName: true, email: true } },
              questions: {
                orderBy: { order: 'asc' },
                include: { options: { orderBy: { order: 'asc' } } },
              },
            },
          });
        } catch (e) {
          console.error('Prisma error in quiz.create:', e);
          throw e;
        }
      }

      const newId = mockStore.quizzes.length ? Math.max(...mockStore.quizzes.map((q) => q.id)) + 1 : 1;
      const newQuiz: Quiz = {
        id: newId,
        title: data.title,
        description: data.description ?? null,
        status: data.status || 'DRAFT',
        courseId: Number(data.courseId),
        createdById: Number(data.createdById),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.quizzes.unshift(newQuiz);
      return await db.quiz.findUnique({ where: { id: newId } });
    },

    async update({
      where,
      data,
    }: {
      where: { id: number };
      data: {
        title?: string;
        description?: string | null;
        status?: QuizStatus;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quiz.update)({
            where: { id: Number(where.id) },
            data,
            include: {
              course: { select: { id: true, title: true, level: true, teacherId: true } },
              createdBy: { select: { id: true, fullName: true, email: true } },
              questions: {
                orderBy: { order: 'asc' },
                include: { options: { orderBy: { order: 'asc' } } },
              },
            },
          });
        } catch (e) {
          console.error('Prisma error in quiz.update:', e);
          throw e;
        }
      }

      const idx = mockStore.quizzes.findIndex((q) => q.id === Number(where.id));
      if (idx === -1) throw new Error('Không tìm thấy bài kiểm tra.');
      mockStore.quizzes[idx] = {
        ...mockStore.quizzes[idx],
        ...data,
        updatedAt: new Date(),
      };
      return await db.quiz.findUnique({ where: { id: Number(where.id) } });
    },

    async delete({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quiz.delete)({
            where: { id: Number(where.id) },
          });
        } catch (e) {
          console.error('Prisma error in quiz.delete:', e);
          throw e;
        }
      }

      const targetId = Number(where.id);
      const qIds = mockStore.quizQuestions.filter((qq) => qq.quizId === targetId).map((qq) => qq.id);
      mockStore.quizOptions = mockStore.quizOptions.filter((o) => !qIds.includes(o.questionId));
      mockStore.quizQuestions = mockStore.quizQuestions.filter((qq) => qq.quizId !== targetId);
      const idx = mockStore.quizzes.findIndex((q) => q.id === targetId);
      if (idx === -1) throw new Error('Không tìm thấy bài kiểm tra.');
      const [deleted] = mockStore.quizzes.splice(idx, 1);
      return deleted;
    },
  },

  quizQuestion: {
    async findUnique({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quizQuestion.findUnique)({
            where: { id: Number(where.id) },
            include: {
              options: { orderBy: { order: 'asc' } },
              quiz: {
                include: {
                  course: { select: { id: true, title: true, teacherId: true } },
                },
              },
            },
          });
        } catch (e) {
          console.error('Prisma error in quizQuestion.findUnique:', e);
          throw e;
        }
      }

      const q = mockStore.quizQuestions.find((qq) => qq.id === Number(where.id));
      if (!q) return null;
      const quiz = mockStore.quizzes.find((qz) => qz.id === q.quizId);
      const course = quiz ? mockStore.courses.find((c) => c.id === quiz.courseId) : undefined;
      return {
        ...q,
        options: mockStore.quizOptions
          .filter((o) => o.questionId === q.id)
          .sort((a, b) => a.order - b.order)
          .map((o) => ({ ...o })),
        quiz: quiz
          ? {
              ...quiz,
              course: course ? { id: course.id, title: course.title, teacherId: course.teacherId } : undefined,
            }
          : undefined,
      };
    },

    async findMany({ where }: { where: { quizId: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quizQuestion.findMany)({
            where: { quizId: Number(where.quizId) },
            include: { options: { orderBy: { order: 'asc' } } },
            orderBy: { order: 'asc' },
          });
        } catch (e) {
          console.error('Prisma error in quizQuestion.findMany:', e);
          throw e;
        }
      }

      return mockStore.quizQuestions
        .filter((qq) => qq.quizId === Number(where.quizId))
        .sort((a, b) => a.order - b.order)
        .map((qq) => ({
          ...qq,
          options: mockStore.quizOptions
            .filter((o) => o.questionId === qq.id)
            .sort((a, b) => a.order - b.order)
            .map((o) => ({ ...o })),
        }));
    },

    async create({
      data,
    }: {
      data: {
        quizId: number;
        questionText: string;
        points: number;
        order: number;
        options: Array<{ optionText: string; isCorrect: boolean; order: number }>;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quizQuestion.create)({
            data: {
              quizId: Number(data.quizId),
              questionText: data.questionText,
              points: Number(data.points),
              order: Number(data.order),
              options: {
                create: data.options.map((o) => ({
                  optionText: o.optionText,
                  isCorrect: Boolean(o.isCorrect),
                  order: Number(o.order),
                })),
              },
            },
            include: {
              options: { orderBy: { order: 'asc' } },
            },
          });
        } catch (e) {
          console.error('Prisma error in quizQuestion.create:', e);
          throw e;
        }
      }

      const newQId = mockStore.quizQuestions.length
        ? Math.max(...mockStore.quizQuestions.map((qq) => qq.id)) + 1
        : 1;
      const newQ: QuizQuestion = {
        id: newQId,
        quizId: Number(data.quizId),
        questionText: data.questionText,
        points: Number(data.points),
        order: Number(data.order),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.quizQuestions.push(newQ);

      let nextOptId = mockStore.quizOptions.length
        ? Math.max(...mockStore.quizOptions.map((o) => o.id)) + 1
        : 1;
      const createdOptions: QuizOption[] = data.options.map((o) => ({
        id: nextOptId++,
        questionId: newQId,
        optionText: o.optionText,
        isCorrect: Boolean(o.isCorrect),
        order: Number(o.order),
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      mockStore.quizOptions.push(...createdOptions);

      return { ...newQ, options: createdOptions };
    },

    async update({
      where,
      data,
    }: {
      where: { id: number };
      data: {
        questionText?: string;
        points?: number;
        order?: number;
        options?: Array<{ optionText: string; isCorrect: boolean; order: number }>;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.$transaction(async (tx: any) => {
            if (data.options) {
              await tx.quizOption.deleteMany({ where: { questionId: Number(where.id) } });
            }
            return await tx.quizQuestion.update({
              where: { id: Number(where.id) },
              data: {
                questionText: data.questionText,
                points: data.points !== undefined ? Number(data.points) : undefined,
                order: data.order !== undefined ? Number(data.order) : undefined,
                ...(data.options
                  ? {
                      options: {
                        create: data.options.map((o) => ({
                          optionText: o.optionText,
                          isCorrect: Boolean(o.isCorrect),
                          order: Number(o.order),
                        })),
                      },
                    }
                  : {}),
              },
              include: {
                options: { orderBy: { order: 'asc' } },
              },
            });
          });
        } catch (e) {
          console.error('Prisma error in quizQuestion.update:', e);
          throw e;
        }
      }

      const idx = mockStore.quizQuestions.findIndex((qq) => qq.id === Number(where.id));
      if (idx === -1) throw new Error('Không tìm thấy câu hỏi.');

      mockStore.quizQuestions[idx] = {
        ...mockStore.quizQuestions[idx],
        ...(data.questionText !== undefined ? { questionText: data.questionText } : {}),
        ...(data.points !== undefined ? { points: Number(data.points) } : {}),
        ...(data.order !== undefined ? { order: Number(data.order) } : {}),
        updatedAt: new Date(),
      };

      if (data.options) {
        mockStore.quizOptions = mockStore.quizOptions.filter((o) => o.questionId !== Number(where.id));
        let nextOptId = mockStore.quizOptions.length
          ? Math.max(...mockStore.quizOptions.map((o) => o.id)) + 1
          : 1;
        const createdOptions: QuizOption[] = data.options.map((o) => ({
          id: nextOptId++,
          questionId: Number(where.id),
          optionText: o.optionText,
          isCorrect: Boolean(o.isCorrect),
          order: Number(o.order),
          createdAt: new Date(),
          updatedAt: new Date(),
        }));
        mockStore.quizOptions.push(...createdOptions);
      }

      return {
        ...mockStore.quizQuestions[idx],
        options: mockStore.quizOptions
          .filter((o) => o.questionId === Number(where.id))
          .sort((a, b) => a.order - b.order),
      };
    },

    async delete({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quizQuestion.delete)({
            where: { id: Number(where.id) },
          });
        } catch (e) {
          console.error('Prisma error in quizQuestion.delete:', e);
          throw e;
        }
      }

      const targetId = Number(where.id);
      mockStore.quizOptions = mockStore.quizOptions.filter((o) => o.questionId !== targetId);
      const idx = mockStore.quizQuestions.findIndex((qq) => qq.id === targetId);
      if (idx === -1) throw new Error('Không tìm thấy câu hỏi.');
      const [deleted] = mockStore.quizQuestions.splice(idx, 1);
      return deleted;
    },
  },

  // Quiz Attempt operations (UC-4.2)
  quizAttempt: {
    async createWithAnswers({
      data,
    }: {
      data: {
        quizId: number;
        userId: number;
        totalScore: number;
        maxScore: number;
        correctCount: number;
        wrongCount: number;
        answers: Array<{
          questionId: number;
          selectedOptionId: number | null;
          isCorrect: boolean;
          earnedPoints: number;
        }>;
      };
    }) {
      if (usePrisma && prismaInstance) {
        try {
          return await prismaInstance.$transaction(async (tx: any) => {
            return await tx.quizAttempt.create({
              data: {
                quizId: Number(data.quizId),
                userId: Number(data.userId),
                totalScore: Number(data.totalScore),
                maxScore: Number(data.maxScore),
                correctCount: Number(data.correctCount),
                wrongCount: Number(data.wrongCount),
                answers: {
                  create: data.answers.map((ans) => ({
                    questionId: Number(ans.questionId),
                    selectedOptionId: ans.selectedOptionId !== null ? Number(ans.selectedOptionId) : null,
                    isCorrect: Boolean(ans.isCorrect),
                    earnedPoints: Number(ans.earnedPoints),
                  })),
                },
              },
              include: {
                quiz: {
                  select: {
                    id: true,
                    title: true,
                    courseId: true,
                    course: { select: { id: true, title: true, teacherId: true } },
                  },
                },
                user: { select: { id: true, fullName: true, email: true, avatar: true } },
                answers: {
                  include: {
                    question: { include: { options: { orderBy: { order: 'asc' } } } },
                    selectedOption: true,
                  },
                },
              },
            });
          });
        } catch (e) {
          console.error('Prisma error in quizAttempt.createWithAnswers:', e);
          throw e;
        }
      }

      const newAttemptId = mockStore.quizAttempts.length
        ? Math.max(...mockStore.quizAttempts.map((a) => a.id)) + 1
        : 1;
      const newAttempt: QuizAttempt = {
        id: newAttemptId,
        quizId: Number(data.quizId),
        userId: Number(data.userId),
        totalScore: Number(data.totalScore),
        maxScore: Number(data.maxScore),
        correctCount: Number(data.correctCount),
        wrongCount: Number(data.wrongCount),
        submittedAt: new Date(),
      };
      mockStore.quizAttempts.unshift(newAttempt);

      let nextAnsId = mockStore.quizAttemptAnswers.length
        ? Math.max(...mockStore.quizAttemptAnswers.map((a) => a.id)) + 1
        : 1;

      const createdAnswers: QuizAttemptAnswer[] = data.answers.map((ans) => ({
        id: nextAnsId++,
        attemptId: newAttemptId,
        questionId: Number(ans.questionId),
        selectedOptionId: ans.selectedOptionId !== null ? Number(ans.selectedOptionId) : null,
        isCorrect: Boolean(ans.isCorrect),
        earnedPoints: Number(ans.earnedPoints),
        aiExplanation: null,
      }));
      mockStore.quizAttemptAnswers.push(...createdAnswers);

      return await db.quizAttempt.findUnique({ where: { id: newAttemptId } });
    },

    async findUnique({ where }: { where: { id: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          const found = await ((prismaInstance as any).quizAttempt.findUnique)({
            where: { id: Number(where.id) },
            include: {
              quiz: {
                select: {
                  id: true,
                  title: true,
                  courseId: true,
                  course: { select: { id: true, title: true, level: true, teacherId: true } },
                },
              },
              user: { select: { id: true, fullName: true, email: true, avatar: true } },
              answers: {
                include: {
                  question: { include: { options: { orderBy: { order: 'asc' } } } },
                  selectedOption: true,
                },
              },
            },
          });
          if (found && Array.isArray(found.answers)) {
            found.answers.sort(
              (a: any, b: any) => (a.question?.order ?? 1) - (b.question?.order ?? 1)
            );
          }
          return found;
        } catch (e) {
          console.error('Prisma error in quizAttempt.findUnique:', e);
          throw e;
        }
      }

      const attempt = mockStore.quizAttempts.find((a) => a.id === Number(where.id));
      if (!attempt) return null;

      const quiz = mockStore.quizzes.find((q) => q.id === attempt.quizId);
      const course = quiz ? mockStore.courses.find((c) => c.id === quiz.courseId) : undefined;
      const user = mockStore.users.find((u) => u.id === attempt.userId);
      const answers = mockStore.quizAttemptAnswers
        .filter((ans) => ans.attemptId === attempt.id)
        .map((ans) => {
          const question = mockStore.quizQuestions.find((q) => q.id === ans.questionId);
          const options = question
            ? mockStore.quizOptions
                .filter((o) => o.questionId === question.id)
                .sort((a, b) => a.order - b.order)
            : [];
          const selectedOption =
            ans.selectedOptionId != null
              ? mockStore.quizOptions.find((o) => o.id === ans.selectedOptionId) || null
              : null;

          return {
            ...ans,
            question: question ? { ...question, options } : undefined,
            selectedOption,
          };
        })
        .sort((a, b) => (a.question?.order ?? 1) - (b.question?.order ?? 1));

      return {
        ...attempt,
        quiz: quiz
          ? {
              id: quiz.id,
              title: quiz.title,
              courseId: quiz.courseId,
              course: course
                ? {
                    id: course.id,
                    title: course.title,
                    level: course.level,
                    teacherId: course.teacherId,
                  }
                : undefined,
            }
          : undefined,
        user: user
          ? { id: user.id, fullName: user.fullName, email: user.email, avatar: user.avatar }
          : undefined,
        answers,
      };
    },

    async findFirst({ where }: { where: { quizId: number; userId: number } }) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quizAttempt.findFirst)({
            where: {
              quizId: Number(where.quizId),
              userId: Number(where.userId),
            },
            orderBy: { submittedAt: 'desc' },
          });
        } catch (e) {
          console.error('Prisma error in quizAttempt.findFirst:', e);
          throw e;
        }
      }

      const found = mockStore.quizAttempts
        .filter((a) => a.quizId === Number(where.quizId) && a.userId === Number(where.userId))
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())[0];
      return found || null;
    },

    async findMany(params?: {
      where?: {
        userId?: number;
        quizId?: number;
        courseId?: number;
        teacherId?: number;
        search?: string;
      };
    }) {
      const w = params?.where;
      const searchText = w?.search?.trim() || '';

      if (usePrisma && prismaInstance) {
        try {
          const prismaWhere: any = {};
          if (w?.userId !== undefined) prismaWhere.userId = Number(w.userId);
          if (w?.quizId !== undefined) prismaWhere.quizId = Number(w.quizId);

          const quizFilter: any = {};
          if (w?.courseId !== undefined) quizFilter.courseId = Number(w.courseId);
          if (w?.teacherId !== undefined) {
            quizFilter.course = { teacherId: Number(w.teacherId) };
          }
          if (Object.keys(quizFilter).length > 0) {
            prismaWhere.quiz = quizFilter;
          }

          if (searchText) {
            prismaWhere.OR = [
              { user: { fullName: { contains: searchText, mode: 'insensitive' } } },
              { user: { email: { contains: searchText, mode: 'insensitive' } } },
              { quiz: { title: { contains: searchText, mode: 'insensitive' } } },
              { quiz: { course: { title: { contains: searchText, mode: 'insensitive' } } } },
            ];
          }

          return await ((prismaInstance as any).quizAttempt.findMany)({
            where: Object.keys(prismaWhere).length > 0 ? prismaWhere : undefined,
            include: {
              quiz: {
                select: {
                  id: true,
                  title: true,
                  courseId: true,
                  course: { select: { id: true, title: true, level: true, teacherId: true } },
                },
              },
              user: { select: { id: true, fullName: true, email: true, avatar: true } },
            },
            orderBy: { submittedAt: 'desc' },
          });
        } catch (e) {
          console.error('Prisma error in quizAttempt.findMany:', e);
          throw e;
        }
      }

      let list = mockStore.quizAttempts.map((attempt) => {
        const quiz = mockStore.quizzes.find((q) => q.id === attempt.quizId);
        const course = quiz ? mockStore.courses.find((c) => c.id === quiz.courseId) : undefined;
        const user = mockStore.users.find((u) => u.id === attempt.userId);

        return {
          ...attempt,
          quiz: quiz
            ? {
                id: quiz.id,
                title: quiz.title,
                courseId: quiz.courseId,
                course: course
                  ? {
                      id: course.id,
                      title: course.title,
                      level: course.level,
                      teacherId: course.teacherId,
                    }
                  : undefined,
              }
            : undefined,
          user: user
            ? { id: user.id, fullName: user.fullName, email: user.email, avatar: user.avatar }
            : undefined,
        };
      });

      if (w?.userId !== undefined) {
        list = list.filter((a) => a.userId === Number(w.userId));
      }
      if (w?.quizId !== undefined) {
        list = list.filter((a) => a.quizId === Number(w.quizId));
      }
      if (w?.courseId !== undefined) {
        list = list.filter((a) => a.quiz?.courseId === Number(w.courseId));
      }
      if (w?.teacherId !== undefined) {
        list = list.filter((a) => a.quiz?.course?.teacherId === Number(w.teacherId));
      }
      if (searchText) {
        const lower = searchText.toLowerCase();
        list = list.filter(
          (a) =>
            (a.user?.fullName || '').toLowerCase().includes(lower) ||
            (a.user?.email || '').toLowerCase().includes(lower) ||
            (a.quiz?.title || '').toLowerCase().includes(lower) ||
            (a.quiz?.course?.title || '').toLowerCase().includes(lower)
        );
      }

      return list.sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    },

    async saveAiExplanation(attemptId: number, questionId: number, explanation: string) {
      if (usePrisma && prismaInstance) {
        try {
          return await ((prismaInstance as any).quizAttemptAnswer.update)({
            where: {
              attemptId_questionId: {
                attemptId: Number(attemptId),
                questionId: Number(questionId),
              },
            },
            data: {
              aiExplanation: explanation,
            },
          });
        } catch (e) {
          console.error('Prisma error in quizAttempt.saveAiExplanation:', e);
          throw e;
        }
      }

      const target = mockStore.quizAttemptAnswers.find(
        (ans) => ans.attemptId === Number(attemptId) && ans.questionId === Number(questionId)
      );
      if (!target) {
        throw new Error('Không tìm thấy câu trả lời cần lưu giải thích AI.');
      }
      target.aiExplanation = explanation;
      return target;
    },
  },
};

