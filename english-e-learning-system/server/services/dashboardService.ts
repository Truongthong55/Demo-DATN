import { db } from '../db/prisma.ts';
import { computeEnrollmentAccessStatus } from '../utils/accessDuration.ts';

export const dashboardService = {
  async getAdminStats() {
    const totalUsers = await db.user.count();
    const totalCourses = await db.course.count();
    const totalEnrollments = await db.enrollment.count();

    const users = await db.user.findMany();
    const courses = await db.course.findMany();

    const roleCounts = {
      ADMIN: users.filter((u) => u.role === 'ADMIN').length,
      TEACHER: users.filter((u) => u.role === 'TEACHER').length,
      STUDENT: users.filter((u) => u.role === 'STUDENT').length,
    };

    return {
      stats: {
        totalUsers,
        totalCourses,
        totalEnrollments,
        roleCounts,
      },
      recentUsers: users.slice(0, 10),
      courses: courses.slice(0, 10),
    };
  },

  async getTeacherStats(teacherId: number) {
    const courses = await db.course.findMany({
      where: { teacherId },
    });

    const courseIds = courses.map((c) => c.id);
    let totalStudents = 0;

    for (const cId of courseIds) {
      const enrs = await db.enrollment.findMany({ where: { courseId: cId } });
      totalStudents += enrs.length;
    }

    return {
      stats: {
        totalCourses: courses.length,
        totalStudents,
        activeCourses: courses.filter((c) => c.status === 'PUBLISHED').length,
      },
      myCourses: courses,
    };
  },

  async getStudentStats(studentId: number) {
    const rawEnrollments = await db.enrollment.findMany({
      where: { userId: studentId },
    });

    const userProgress = await db.lessonProgress.findMany({
      where: { userId: studentId },
    });

    const enrollments = rawEnrollments.map((enr) => {
      const courseLessons = enr.course?.lessons || [];
      const completedCount = courseLessons.filter((l) =>
        userProgress.some((p) => p.lessonId === l.id && p.isCompleted)
      ).length;
      const calculatedProgress =
        courseLessons.length > 0
          ? Math.round((completedCount / courseLessons.length) * 100)
          : enr.progress;

      return {
        ...enr,
        progress: calculatedProgress,
        completedLessonsCount: completedCount,
        totalLessonsCount: courseLessons.length,
        ...computeEnrollmentAccessStatus(enr),
      };
    });

    const completedLessons = userProgress.filter((p) => p.isCompleted).length;
    const completedCourses = enrollments.filter((e) => (e.progress || 0) >= 100).length;

    const averageProgress = enrollments.length > 0
      ? Math.round(enrollments.reduce((acc, curr) => acc + (curr.progress || 0), 0) / enrollments.length)
      : 0;

    return {
      stats: {
        enrolledCoursesCount: enrollments.length,
        completedCoursesCount: completedCourses,
        completedLessonsCount: completedLessons,
        averageProgress,
      },
      myEnrollments: enrollments,
    };
  },
};
