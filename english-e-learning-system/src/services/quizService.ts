import { request } from './api.ts';
import { Quiz, QuizAttempt, QuizQuestion, QuizStatus } from '../types/index.ts';

export interface QuestionOptionInput {
  optionText: string;
  isCorrect: boolean;
  order?: number;
}

export interface QuestionPayload {
  questionText: string;
  points: number;
  order?: number;
  options: QuestionOptionInput[];
}

export const quizService = {
  async getManagedQuizzes(courseId?: number) {
    const query = courseId ? `?courseId=${courseId}` : '';
    return request<Quiz[]>(`/quizzes/manage${query}`);
  },

  async getQuizzesByCourse(courseId: number) {
    return request<Quiz[]>(`/quizzes/courses/${courseId}`);
  },

  async getQuizById(quizId: number) {
    return request<Quiz>(`/quizzes/${quizId}`);
  },

  async createQuiz(
    courseId: number,
    data: { title: string; description?: string; status?: QuizStatus }
  ) {
    return request<Quiz>(`/quizzes/courses/${courseId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateQuiz(
    quizId: number,
    data: { title?: string; description?: string | null; status?: QuizStatus }
  ) {
    return request<Quiz>(`/quizzes/${quizId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteQuiz(quizId: number) {
    return request(`/quizzes/${quizId}`, {
      method: 'DELETE',
    });
  },

  async addQuestion(quizId: number, data: QuestionPayload) {
    return request<QuizQuestion>(`/quizzes/${quizId}/questions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateQuestion(questionId: number, data: QuestionPayload) {
    return request<QuizQuestion>(`/quizzes/questions/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteQuestion(questionId: number) {
    return request(`/quizzes/questions/${questionId}`, {
      method: 'DELETE',
    });
  },

  async submitQuizAttempt(
    quizId: number,
    answers: Array<{ questionId: number; selectedOptionId: number | null }>
  ) {
    return request<QuizSubmitResult>(`/quizzes/${quizId}/attempts`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  },

  async getMyQuizAttempts() {
    return request<QuizAttempt[]>('/quizzes/attempts/my');
  },

  async getManagedQuizAttempts(filters?: { courseId?: number; quizId?: number; search?: string }) {
    const params = new URLSearchParams();
    if (filters?.courseId !== undefined) params.set('courseId', String(filters.courseId));
    if (filters?.quizId !== undefined) params.set('quizId', String(filters.quizId));
    if (filters?.search?.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    return request<QuizAttempt[]>(`/quizzes/attempts/manage${qs ? `?${qs}` : ''}`);
  },

  async getQuizAttemptDetail(attemptId: number) {
    return request<QuizAttempt>(`/quizzes/attempts/${attemptId}`);
  },

  async requestAiExplanation(attemptId: number, questionId: number, force = false) {
    return request<AiExplanationResult>(
      `/quizzes/attempts/${attemptId}/questions/${questionId}/ai-explain`,
      {
        method: 'POST',
        body: JSON.stringify({ force }),
      }
    );
  },
};

export interface AiExplanationResult {
  attemptId: number;
  questionId: number;
  explanation: string;
  cached: boolean;
}

export interface QuizSubmitResult {
  id: number;
  quizId: number;
  userId: number;
  totalScore: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
  quiz?: {
    id: number;
    title: string;
    courseId: number;
  };
}
