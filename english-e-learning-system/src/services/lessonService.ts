import { request } from './api.ts';
import { Lesson } from '../types/index.ts';

export const lessonService = {
  async getLessonsByCourse(courseId: number) {
    return request<Lesson[]>(`/lessons/courses/${courseId}`);
  },

  async getLesson(id: number) {
    return request<Lesson>(`/lessons/${id}`);
  },

  async createLesson(courseId: number, data: {
    title: string;
    content?: string;
    duration?: string;
    videoUrl?: string | null;
    order?: number;
  }) {
    return request<Lesson>(`/lessons/courses/${courseId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateLesson(id: number, data: {
    title?: string;
    content?: string;
    duration?: string;
    videoUrl?: string | null;
    order?: number;
  }) {
    return request<Lesson>(`/lessons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteLesson(id: number) {
    return request(`/lessons/${id}`, {
      method: 'DELETE',
    });
  },
};