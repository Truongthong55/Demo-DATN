import { request } from './api.ts';
import { Role, User } from '../types/index.ts';

export const authService = {
  async register(data: { email: string; password: string; fullName: string; role?: Role }) {
    return request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async login(data: { email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getMe() {
    return request<User>('/auth/me', {
      method: 'GET',
    });
  },
};
