import { request } from './api.ts';
import { Enrollment, LessonProgress } from '../types/index.ts';

export const enrollmentService = {
  async enroll(courseId: number) {
    return request<Enrollment>('/enrollments', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  },

  async getMyCourses() {
    return request<Enrollment[]>('/enrollments/my-courses');
  },

  async getMyProgress() {
    return request<LessonProgress[]>('/enrollments/my-progress');
  },

  async toggleLesson(lessonId: number, isCompleted: boolean) {
    return request<{ progressRecord: LessonProgress; courseProgress: number }>(
      `/enrollments/lessons/${lessonId}/toggle`,
      {
        method: 'POST',
        body: JSON.stringify({ isCompleted }),
      }
    );
  },
};
