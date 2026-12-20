import { request } from './api.ts';
import { Category, Course } from '../types/index.ts';

export const courseService = {
  async getAllCourses(params?: { level?: string; categoryId?: string; search?: string; teacherId?: string }) {
    const query = new URLSearchParams();
    if (params?.level && params.level !== 'ALL') query.set('level', params.level);
    if (params?.categoryId && params.categoryId !== 'ALL') query.set('categoryId', params.categoryId);
    if (params?.search) query.set('search', params.search);
    if (params?.teacherId) query.set('teacherId', params.teacherId);

    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<Course[]>(`/courses${qs}`);
  },

  async getCourseById(id: number) {
    return request<Course>(`/courses/${id}`);
  },

  async getCategories() {
    return request<Category[]>('/courses/categories');
  },

  async createCourse(courseData: Partial<Course>) {
    return request<Course>('/courses', {
      method: 'POST',
      body: JSON.stringify(courseData),
    });
  },

  async updateCourse(id: number, courseData: Partial<Course>) {
    return request<Course>(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(courseData),
    });
  },

  async deleteCourse(id: number) {
    return request(`/courses/${id}`, {
      method: 'DELETE',
    });
  },
};
