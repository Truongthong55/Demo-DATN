import { db } from '../db/prisma.ts';
import { computeEnrollmentAccessStatus, computeInitialAccessDates } from '../utils/accessDuration.ts';

export const enrollmentService = {
  async enrollCourse(userId: number, courseId: number) {
    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new Error('Khóa học không tồn tại.');
    }

    const existing = await db.enrollment.findFirst({
      where: { userId, courseId },
    });

    if (existing) {
      const accessStatus = computeEnrollmentAccessStatus(existing);
      return {
        ...existing,
        ...accessStatus,
      };
    }

    const { startDate, expiresAt } = computeInitialAccessDates(course.accessDurationDays);

    const created = await db.enrollment.create({
      data: {
        userId,
        courseId,
        status: 'ACTIVE',
        progress: 0,
        startDate,
        expiresAt,
      },
    });

    return {
      ...created,
      ...computeEnrollmentAccessStatus(created),
    };
  },

  async getMyEnrollments(userId: number) {
    const enrollments = await db.enrollment.findMany({
      where: { userId },
    });

    const progressList = await db.lessonProgress.findMany({
      where: { userId },
    });

    return enrollments.map((enr) => {
      const courseLessons = enr.course?.lessons || [];
      const completedCount = courseLessons.filter((l) =>
        progressList.some((p) => p.lessonId === l.id && p.isCompleted)
      ).length;

      const calculatedProgress = courseLessons.length > 0
        ? Math.round((completedCount / courseLessons.length) * 100)
        : enr.progress;

      const accessStatus = computeEnrollmentAccessStatus(enr);

      return {
        ...enr,
        ...accessStatus,
        progress: calculatedProgress,
        completedLessonsCount: completedCount,
        totalLessonsCount: courseLessons.length,
      };
    });
  },

  async toggleLessonProgress(userId: number, lessonId: number, isCompleted: boolean) {
    const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) {
      throw new Error('Bài học không tồn tại.');
    }

    const enrollment = await db.enrollment.findFirst({
      where: { userId, courseId: lesson.courseId },
    });

    if (!enrollment) {
      throw new Error('FORBIDDEN: Bạn chưa đăng ký khóa học này nên không thể cập nhật tiến độ.');
    }

    const accessStatus = computeEnrollmentAccessStatus(enrollment);
    if (accessStatus.isExpired) {
      throw new Error(
        'COURSE_EXPIRED: Khóa học đã hết hạn truy cập. Vui lòng gia hạn khóa học để tiếp tục học và cập nhật tiến độ.'
      );
    }

    const progressRecord = await db.lessonProgress.toggleProgress(userId, lessonId, isCompleted);

    // Update overall course enrollment progress
    const courseLessons = await db.lesson.findMany({ where: { courseId: lesson.courseId } });
    const userProgress = await db.lessonProgress.findMany({ where: { userId } });
    const completedCount = courseLessons.filter((l) =>
      userProgress.some((p) => p.lessonId === l.id && p.isCompleted)
    ).length;

    const newPercent = courseLessons.length > 0
      ? Math.round((completedCount / courseLessons.length) * 100)
      : 0;

    await db.enrollment.updateProgress(userId, lesson.courseId, newPercent);

    return { progressRecord, courseProgress: newPercent };
  },

  async getUserLessonProgress(userId: number) {
    return await db.lessonProgress.findMany({ where: { userId } });
  },
};
