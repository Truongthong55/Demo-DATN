import { db } from '../db/prisma.ts';
import { computeEnrollmentAccessStatus } from '../utils/accessDuration.ts';

function parseAccessDurationDays(rawValue: any, fallback: number | null = 90): number | null {
  if (rawValue === null || rawValue === '') {
    return fallback;
  }
  if (rawValue === undefined) {
    return fallback;
  }
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num <= 0 || num > 3650) {
    throw new Error('Thời hạn truy cập khóa học (accessDurationDays) phải là số nguyên dương từ 1 đến 3650 ngày.');
  }
  return num;
}

export const courseService = {
  async getAllCourses(query?: {
    level?: string;
    categoryId?: string;
    search?: string;
    teacherId?: string;
    status?: string;
  }) {
    const filters: any = {};
    if (query?.level) filters.level = query.level;
    if (query?.categoryId) filters.categoryId = Number(query.categoryId);
    if (query?.teacherId) filters.teacherId = Number(query.teacherId);
    if (query?.status) filters.status = query.status;
    if (query?.search) filters.search = query.search;

    return await db.course.findMany({ where: filters });
  },

  async getCourseById(id: number, user?: { id: number; role: string }) {
    const course = await db.course.findUnique({ where: { id } });
    if (!course) {
      throw new Error('Không tìm thấy khóa học.');
    }

    const isPrivilegedManager =
      user && (user.role === 'ADMIN' || (user.role === 'TEACHER' && course.teacherId === user.id) || user.role === 'TEACHER');

    let enrollmentAccess: any = null;
    let shouldLockAllLessons = false;
    let isActiveEnrolledStudent = false;

    if (user?.role === 'STUDENT') {
      const enrollment = await db.enrollment.findFirst({
        where: { userId: user.id, courseId: id },
      });

      if (enrollment) {
        const accessStatus = computeEnrollmentAccessStatus(enrollment);
        enrollmentAccess = {
          id: enrollment.id,
          status: enrollment.status,
          progress: enrollment.progress,
          ...accessStatus,
        };
        if (accessStatus.isExpired) {
          shouldLockAllLessons = true;
        } else {
          isActiveEnrolledStudent = true;
        }
      }
    }

    const lessons = (course.lessons || []).map((lesson: any, idx: number) => {
      // Teacher/Admin or non-expired enrolled Student gets full lesson content & videoUrl
      if (isPrivilegedManager || isActiveEnrolledStudent) {
        return { ...lesson, isLocked: false };
      }

      // Expired Student: lock all lessons including sample lesson so expired access cannot view videos
      if (shouldLockAllLessons) {
        return {
          ...lesson,
          videoUrl: null,
          content: 'Thời hạn truy cập khóa học đã hết. Vui lòng gia hạn khóa học để mở khóa lại nội dung bài giảng.',
          isLocked: true,
        };
      }

      // Public guest / un-enrolled visitor: allow preview of lesson #1, lock subsequent paid lessons
      if (course.price > 0 && idx > 0) {
        return {
          ...lesson,
          videoUrl: null,
          content: 'Vui lòng đăng ký khóa học để xem toàn bộ nội dung bài giảng này.',
          isLocked: true,
        };
      }

      return { ...lesson, isLocked: false };
    });

    return {
      ...course,
      lessons,
      enrollmentAccess,
    };
  },

  async createCourse(data: any, teacherId: number) {
    if (!data.title || !data.description || !data.categoryId) {
      throw new Error('Vui lòng nhập đầy đủ tiêu đề, mô tả và danh mục khóa học.');
    }

    const accessDurationDays =
      data.accessDurationDays === null
        ? null
        : parseAccessDurationDays(data.accessDurationDays, 90);

    return await db.course.create({
      data: {
        title: data.title,
        description: data.description,
        price: Number(data.price) || 0,
        duration: data.duration || '30 giờ',
        accessDurationDays,
        level: data.level || 'B1',
        thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=600',
        status: data.status || 'PUBLISHED',
        categoryId: Number(data.categoryId),
        teacherId,
        lessons: data.lessons || [],
      },
    });
  },

  async updateCourse(id: number, data: any, user: { id: number; role: string }) {
    const course = await db.course.findUnique({ where: { id } });
    if (!course) {
      throw new Error('Khóa học không tồn tại.');
    }

    if (user.role !== 'ADMIN' && course.teacherId !== user.id) {
      throw new Error('Bạn không có quyền chỉnh sửa khóa học này.');
    }

    const updatePayload: any = {};
    if (data.title !== undefined) {
      if (!String(data.title).trim()) throw new Error('Tiêu đề khóa học không được để trống.');
      updatePayload.title = String(data.title).trim();
    }
    if (data.description !== undefined) {
      if (!String(data.description).trim()) throw new Error('Mô tả khóa học không được để trống.');
      updatePayload.description = String(data.description).trim();
    }
    if (data.price !== undefined) {
      const parsedPrice = Number(data.price);
      if (isNaN(parsedPrice) || parsedPrice < 0) throw new Error('Học phí không hợp lệ.');
      updatePayload.price = parsedPrice;
    }
    if (data.duration !== undefined) updatePayload.duration = String(data.duration).trim();
    if (data.level !== undefined) updatePayload.level = data.level;
    if (data.thumbnail !== undefined) updatePayload.thumbnail = String(data.thumbnail).trim();
    if (data.status !== undefined) updatePayload.status = data.status;
    if (data.categoryId !== undefined) updatePayload.categoryId = Number(data.categoryId);

    if (data.accessDurationDays !== undefined) {
      updatePayload.accessDurationDays =
        data.accessDurationDays === null
          ? null
          : parseAccessDurationDays(data.accessDurationDays, course.accessDurationDays ?? 90);
    }

    return await db.course.update({
      where: { id },
      data: updatePayload,
    });
  },

  async deleteCourse(id: number, user: { id: number; role: string }) {
    const course = await db.course.findUnique({ where: { id } });
    if (!course) {
      throw new Error('Khóa học không tồn tại.');
    }

    if (user.role !== 'ADMIN' && course.teacherId !== user.id) {
      throw new Error('Bạn không có quyền xóa khóa học này.');
    }

    return await db.course.delete({ where: { id } });
  },

  async getCategories() {
    return await db.category.findMany();
  },
};
