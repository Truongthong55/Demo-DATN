import { request } from './api.ts';
import { AdminStats, StudentStats, TeacherStats } from '../types/index.ts';

export const dashboardService = {
  async getAdminStats() {
    return request<AdminStats>('/dashboard/admin');
  },

  async getTeacherStats() {
    return request<TeacherStats>('/dashboard/teacher');
  },

  async getStudentStats() {
    return request<StudentStats>('/dashboard/student');
  },
};
