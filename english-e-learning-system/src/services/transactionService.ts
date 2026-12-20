import { request } from './api.ts';
import { PaymentMethod, Transaction } from '../types/index.ts';

export interface CheckoutData {
  mode: 'PURCHASE' | 'RENEWAL';
  course: {
    id: number;
    title: string;
    slug: string;
    price: number;
    level: string;
    duration: string;
    accessDurationDays?: number | null;
    thumbnail: string;
    description: string;
    teacher?: {
      id: number;
      fullName: string;
      avatar?: string | null;
      email: string;
    } | null;
  };
  student: {
    id: number;
    fullName: string;
    email: string;
  };
  totalAmount: number;
  isAlreadyEnrolled: boolean;
  enrollmentAccess?: {
    startDate: string | null;
    expiresAt: string | null;
    isExpired: boolean;
    isLifetime: boolean;
    daysRemaining: number | null;
  } | null;
  projectedRenewal?: {
    startDate: string;
    expiresAt: string;
    renewalDays: number;
  } | null;
  supportedPaymentMethods: {
    id: PaymentMethod;
    name: string;
    description: string;
    bankDetails?: {
      bankName: string;
      accountNumber: string;
      accountHolder: string;
    };
  }[];
}

export const transactionService = {
  /**
   * 2.1 & 3.3: Lấy thông tin Checkout xác thực từ backend (hỗ trợ PURCHASE và RENEWAL)
   */
  async getCheckout(
    courseId: number,
    mode: 'PURCHASE' | 'RENEWAL' = 'PURCHASE'
  ): Promise<{ success: boolean; data?: CheckoutData; message?: string }> {
    const qs = mode === 'RENEWAL' ? '?mode=RENEWAL' : '';
    return await request<CheckoutData>(`/transactions/checkout/${courseId}${qs}`);
  },

  /**
   * 2.4: Gửi yêu cầu thanh toán mô phỏng mua khóa học mới
   */
  async simulatePayment(payload: {
    courseId: number;
    paymentMethod: PaymentMethod;
  }): Promise<{ success: boolean; data?: Transaction & { enrollment?: any }; message?: string }> {
    return await request<Transaction & { enrollment?: any }>('/transactions/simulate-payment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * 3.3: Gửi yêu cầu thanh toán mô phỏng để gia hạn khóa học đã đăng ký
   */
  async renewCourse(payload: {
    courseId: number;
    paymentMethod: PaymentMethod;
    idempotencyKey?: string;
  }): Promise<{
    success: boolean;
    data?: Transaction & { enrollment?: any; renewalDays?: number };
    message?: string;
  }> {
    return await request<Transaction & { enrollment?: any; renewalDays?: number }>('/transactions/renew', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * 2.5: Lấy lịch sử giao dịch của Student
   */
  async getMyTransactions(): Promise<{ success: boolean; data?: Transaction[]; message?: string }> {
    return await request<Transaction[]>('/transactions/my-transactions');
  },

  /**
   * 2.6: Quản lý danh sách giao dịch cho Admin (hỗ trợ lọc trạng thái và tìm kiếm)
   */
  async getAllTransactions(query?: {
    status?: string;
    search?: string;
  }): Promise<{ success: boolean; data?: Transaction[]; message?: string }> {
    const params = new URLSearchParams();
    if (query?.status && query.status !== 'ALL') params.append('status', query.status);
    if (query?.search && query.search.trim()) params.append('search', query.search.trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    return await request<Transaction[]>(`/transactions/admin/all${qs}`);
  },
};
