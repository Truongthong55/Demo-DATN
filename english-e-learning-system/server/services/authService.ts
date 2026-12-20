import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_EXPIRES_IN, JWT_SECRET } from '../config/jwt.ts';
import { db } from '../db/prisma.ts';
import { JwtPayload, Role } from '../types/index.ts';

export const authService = {
  async register(data: { email: string; password: string; fullName: string; role?: Role }) {
    const existing = await db.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new Error('Email này đã được đăng ký trên hệ thống. Vui lòng đăng nhập.');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(data.password, salt);

    const user = await db.user.create({
      data: {
        email: data.email.toLowerCase().trim(),
        password: hashedPassword,
        fullName: data.fullName.trim(),
        role: data.role || 'STUDENT',
      },
    });

    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });

    const { password, ...safeUser } = user;
    return { user: safeUser, token };
  },

  async login(data: { email: string; password: string }) {
    const user = await db.user.findUnique({ where: { email: data.email } });
    if (!user) {
      throw new Error('Email hoặc mật khẩu không chính xác.');
    }

    const isMatch = await bcrypt.compare(data.password, user.password || '');
    if (!isMatch) {
      throw new Error('Email hoặc mật khẩu không chính xác.');
    }

    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });

    const { password, ...safeUser } = user;
    return { user: safeUser, token };
  },

  async getMe(userId: number) {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('Không tìm thấy tài khoản người dùng.');
    }
    const { password, ...safeUser } = user;
    return safeUser;
  },
};
