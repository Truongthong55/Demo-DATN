import { Request } from 'express';

export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type PaymentMethod = 'MOCK_BANKING' | 'MOCK_MOMO' | 'MOCK_VNPAY';
export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED';
export type TransactionType = 'PURCHASE' | 'RENEWAL';
export type QuizStatus = 'DRAFT' | 'PUBLISHED';

export interface User {
  id: number;
  email: string;
  password?: string;
  fullName: string;
  avatar?: string | null;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Lesson {
  id: number;
  title: string;
  content: string;
  duration: string;
  videoUrl?: string | null;
  order: number;
  courseId: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Course {
  id: number;
  title: string;
  slug: string;
  description: string;
  price: number;
  duration: string;
  accessDurationDays?: number | null;
  level: Level;
  thumbnail: string;
  status: CourseStatus;
  categoryId: number;
  teacherId: number;
  category?: Category;
  teacher?: {
    id: number;
    fullName: string;
    avatar?: string | null;
    email: string;
  };
  lessons?: Lesson[];
  _count?: {
    lessons?: number;
    enrollments?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  status: EnrollmentStatus;
  progress: number;
  startDate?: Date | null;
  expiresAt?: Date | null;
  isExpired?: boolean;
  isLifetime?: boolean;
  daysRemaining?: number | null;
  course?: Course;
  createdAt: Date;
  updatedAt: Date;
}

export interface LessonProgress {
  id: number;
  userId: number;
  lessonId: number;
  isCompleted: boolean;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: number;
  code: string;
  userId: number;
  courseId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  type?: TransactionType;
  user?: User;
  course?: Course;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuizOption {
  id: number;
  questionId: number;
  optionText: string;
  isCorrect?: boolean;
  order: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface QuizQuestion {
  id: number;
  quizId: number;
  questionText: string;
  points: number;
  order: number;
  options?: QuizOption[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Quiz {
  id: number;
  title: string;
  description?: string | null;
  status: QuizStatus;
  courseId: number;
  createdById: number;
  course?: {
    id: number;
    title: string;
    level?: Level;
    teacherId?: number;
  };
  createdBy?: {
    id: number;
    fullName: string;
    email?: string;
  };
  questions?: QuizQuestion[];
  questionsCount?: number;
  totalPoints?: number;
  myAttempt?: {
    id: number;
    quizId: number;
    userId: number;
    totalScore: number;
    maxScore: number;
    correctCount: number;
    wrongCount: number;
    totalQuestions: number;
    percentage: number;
    submittedAt: Date;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuizAttemptAnswer {
  id: number;
  attemptId: number;
  questionId: number;
  selectedOptionId?: number | null;
  isCorrect: boolean;
  earnedPoints: number;
  aiExplanation?: string | null;
  question?: QuizQuestion;
  selectedOption?: QuizOption | null;
}

export interface QuizAttempt {
  id: number;
  quizId: number;
  userId: number;
  totalScore: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions?: number;
  percentage?: number;
  submittedAt: Date;
  quiz?: {
    id: number;
    title: string;
    courseId: number;
    course?: {
      id: number;
      title: string;
      level?: Level;
      teacherId?: number;
    };
  };
  user?: {
    id: number;
    fullName: string;
    email?: string;
    avatar?: string | null;
  };
  answers?: QuizAttemptAnswer[];
}

export interface JwtPayload {
  id: number;
  email: string;
  role: Role;
  fullName: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}
