import { db } from '../db/prisma.ts';
import { computeEnrollmentAccessStatus } from '../utils/accessDuration.ts';

async function verifyStudentCourseAccess(courseId: number, user: { id: number; role: string }) {
  if (user.role === 'ADMIN' || user.role === 'TEACHER') {
    return;
  }

  const enrollment = await db.enrollment.findFirst({
    where: { userId: user.id, courseId },
  });

  if (!enrollment) {
    throw new Error('FORBIDDEN: Bạn cần đăng ký khóa học để truy cập nội dung bài học.');
  }

  const accessStatus = computeEnrollmentAccessStatus(enrollment);
  if (accessStatus.isExpired) {
    throw new Error('COURSE_EXPIRED: Thời hạn truy cập khóa học đã hết. Vui lòng gia hạn khóa học để tiếp tục học.');
  }
}

export const lessonService = {
  async getLessonsByCourseId(courseId: number, user?: { id: number; role: string }) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để xem nội dung bài học.');
    }
    await verifyStudentCourseAccess(courseId, user);
    return await db.lesson.findMany({ where: { courseId } });
  },

  async getLessonById(id: number, user?: { id: number; role: string }) {
    if (!user) {
      throw new Error('UNAUTHORIZED: Yêu cầu đăng nhập để xem chi tiết bài học.');
    }

    const lesson = await db.lesson.findUnique({ where: { id } });
    if (!lesson) {
      throw new Error('Không tìm thấy bài học.');
    }

    await verifyStudentCourseAccess(lesson.courseId, user);
    return lesson;
  },

  async createLesson(courseId: number, data: any, user: { id: number; role: string }) {
    if (!data.title || !data.title.trim()) {
      throw new Error('Vui lòng nhập tiêu đề bài học.');
    }

    // Verify course exists and user has permission
    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new Error('Khóa học không tồn tại.');
    }

    if (user.role !== 'ADMIN' && course.teacherId !== user.id) {
      throw new Error('Bạn không có quyền thêm bài học vào khóa học này.');
    }

    // Validate videoUrl basic format if provided
    let videoUrl = data.videoUrl ? String(data.videoUrl).trim() : null;
    if (videoUrl === '') videoUrl = null;

    // Get current lessons count for order if not specified
    const existingLessons = await db.lesson.findMany({ where: { courseId } });
    const order = data.order !== undefined && data.order !== null ? Number(data.order) : existingLessons.length + 1;

    return await db.lesson.create({
      data: {
        title: data.title.trim(),
        content: data.content ? String(data.content).trim() : 'Nội dung bài học chi tiết...',
        duration: data.duration ? String(data.duration).trim() : '20 phút',
        videoUrl,
        order,
        courseId,
      },
    });
  },

  async updateLesson(lessonId: number, data: any, user: { id: number; role: string }) {
    const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) {
      throw new Error('Không tìm thấy bài học cần cập nhật.');
    }

    const course = await db.course.findUnique({ where: { id: lesson.courseId } });
    if (!course) {
      throw new Error('Khóa học liên kết không tồn tại.');
    }

    if (user.role !== 'ADMIN' && course.teacherId !== user.id) {
      throw new Error('Bạn không có quyền chỉnh sửa bài học này.');
    }

    let videoUrl = data.videoUrl !== undefined ? (data.videoUrl ? String(data.videoUrl).trim() : null) : undefined;

    return await db.lesson.update({
      where: { id: lessonId },
      data: {
        title: data.title ? String(data.title).trim() : undefined,
        content: data.content !== undefined ? String(data.content) : undefined,
        duration: data.duration ? String(data.duration).trim() : undefined,
        videoUrl,
        order: data.order !== undefined ? Number(data.order) : undefined,
      },
    });
  },

  async deleteLesson(lessonId: number, user: { id: number; role: string }) {
    const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) {
      throw new Error('Không tìm thấy bài học để xóa.');
    }

    const course = await db.course.findUnique({ where: { id: lesson.courseId } });
    if (!course) {
      throw new Error('Khóa học liên kết không tồn tại.');
    }

    if (user.role !== 'ADMIN' && course.teacherId !== user.id) {
      throw new Error('Bạn không có quyền xóa bài học này.');
    }

    return await db.lesson.delete({ where: { id: lessonId } });
  },
};
