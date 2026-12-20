import { db } from '../db/prisma.ts';
import { PaymentMethod, Role, TransactionStatus } from '../types/index.ts';
import {
  calculateRenewalDates,
  computeEnrollmentAccessStatus,
  computeInitialAccessDates,
} from '../utils/accessDuration.ts';

// Guard against rapid concurrent double-clicks on payment & renewal per (userId:courseId)
const inFlightPayments = new Set<string>();
const inFlightRenewals = new Set<string>();
const processedRenewalKeys = new Map<string, number>();

function cleanupExpiredKeys() {
  const cutoff = Date.now() - 5 * 60 * 1000;
  for (const [k, ts] of processedRenewalKeys.entries()) {
    if (ts < cutoff) processedRenewalKeys.delete(k);
  }
}

export const transactionService = {
  /**
   * Lấy thông tin Checkout xác thực từ Database
   * Hỗ trợ cả mode 'PURCHASE' (mua mới) và 'RENEWAL' (gia hạn khóa học)
   */
  async getCheckoutDetails(
    userId: number,
    userRole: Role,
    courseId: number,
    mode: 'PURCHASE' | 'RENEWAL' = 'PURCHASE'
  ) {
    if (userRole !== 'STUDENT') {
      throw new Error('Chỉ tài khoản Học viên (Student) mới có thể thực hiện thanh toán và đăng ký khóa học.');
    }

    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new Error('Khóa học không tồn tại trong hệ thống.');
    }

    const student = await db.user.findUnique({ where: { id: userId } });
    if (!student) {
      throw new Error('Thông tin học viên không hợp lệ.');
    }

    const existingEnrollment = await db.enrollment.findFirst({
      where: { userId, courseId },
    });

    const enrollmentAccess = existingEnrollment
      ? computeEnrollmentAccessStatus(existingEnrollment)
      : null;

    const projectedRenewal = existingEnrollment
      ? calculateRenewalDates(existingEnrollment, course.accessDurationDays)
      : null;

    return {
      mode,
      course: {
        id: course.id,
        title: course.title,
        slug: course.slug,
        price: course.price,
        level: course.level,
        duration: course.duration,
        accessDurationDays: course.accessDurationDays ?? 90,
        thumbnail: course.thumbnail,
        description: course.description,
        teacher: course.teacher
          ? {
              id: course.teacher.id,
              fullName: course.teacher.fullName,
              avatar: course.teacher.avatar,
              email: course.teacher.email,
            }
          : null,
      },
      student: {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
      },
      totalAmount: course.price,
      isAlreadyEnrolled: Boolean(existingEnrollment),
      enrollmentAccess,
      projectedRenewal,
      supportedPaymentMethods: [
        {
          id: 'MOCK_BANKING' as PaymentMethod,
          name: 'Chuyển khoản Ngân hàng (Mô phỏng)',
          description: 'Quét mã VietQR hoặc chuyển khoản qua tài khoản ngân hàng thử nghiệm.',
          bankDetails: {
            bankName: 'MB Bank (Ngân hàng Quân Đội)',
            accountNumber: '99998888EDU',
            accountHolder: 'EDUENGLISH LEARNING SYSTEM',
          },
        },
        {
          id: 'MOCK_MOMO' as PaymentMethod,
          name: 'Ví điện tử MoMo (Mô phỏng)',
          description: 'Thanh toán tức thì qua ví điện tử MoMo Sandbox.',
        },
        {
          id: 'MOCK_VNPAY' as PaymentMethod,
          name: 'Cổng thanh toán VNPAY (Mô phỏng)',
          description: 'Hỗ trợ thẻ ATM nội địa và thẻ quốc tế Visa / MasterCard thử nghiệm.',
        },
      ],
    };
  },

  /**
   * 2.4 & 3.1: Xử lý thanh toán mô phỏng mua khóa học mới + tự động ghi danh kèm thời hạn truy cập
   */
  async simulatePayment(params: {
    userId: number;
    userRole: Role;
    courseId: number;
    paymentMethod?: PaymentMethod;
  }) {
    const { userId, userRole, courseId, paymentMethod = 'MOCK_BANKING' } = params;

    if (userRole !== 'STUDENT') {
      throw new Error('Chỉ tài khoản Học viên (Student) mới được phép thực hiện giao dịch thanh toán.');
    }

    const lockKey = `${userId}:${courseId}`;
    if (inFlightPayments.has(lockKey)) {
      throw new Error('Giao dịch thanh toán đang được xử lý. Vui lòng không bấm nhiều lần.');
    }
    inFlightPayments.add(lockKey);

    try {
      const course = await db.course.findUnique({ where: { id: courseId } });
      if (!course) {
        throw new Error('Khóa học không tồn tại trong hệ thống.');
      }

      const existingEnrollment = await db.enrollment.findFirst({
        where: { userId, courseId },
      });
      if (existingEnrollment) {
        throw new Error('Bạn đã đăng ký khóa học này trước đó rồi. Không cần thanh toán lại.');
      }

      const amount = Number(course.price);
      if (isNaN(amount) || amount < 0) {
        throw new Error('Giá khóa học không hợp lệ trong hệ thống.');
      }

      const validMethods: PaymentMethod[] = ['MOCK_BANKING', 'MOCK_MOMO', 'MOCK_VNPAY'];
      const chosenMethod = validMethods.includes(paymentMethod) ? paymentMethod : 'MOCK_BANKING';

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const code = `TX-${Date.now()}-${randomSuffix}`;

      const { startDate, expiresAt } = computeInitialAccessDates(course.accessDurationDays);

      let transactionRecord: any;
      let enrollmentRecord: any;

      if (db.prisma) {
        try {
          const txResult = await db.prisma.$transaction(async (prismaTx) => {
            const doubleCheckEnrollment = await prismaTx.enrollment.findFirst({
              where: { userId: Number(userId), courseId: Number(courseId) },
            });
            if (doubleCheckEnrollment) {
              throw new Error('Bạn đã đăng ký khóa học này trước đó rồi. Không cần thanh toán lại.');
            }

            const newTx = await ((prismaTx as any).transaction.create)({
              data: {
                code,
                userId: Number(userId),
                courseId: Number(courseId),
                amount: Number(amount),
                paymentMethod: chosenMethod,
                status: 'SUCCESS',
                type: 'PURCHASE',
              },
              include: {
                user: { select: { id: true, fullName: true, email: true } },
                course: { select: { id: true, title: true, price: true, thumbnail: true } },
              },
            });

            const newEnr = await (prismaTx.enrollment.create as any)({
              data: {
                userId: Number(userId),
                courseId: Number(courseId),
                status: 'ACTIVE',
                progress: 0,
                startDate,
                expiresAt,
              },
            });

            return { transaction: newTx, enrollment: newEnr };
          });

          transactionRecord = txResult.transaction;
          enrollmentRecord = txResult.enrollment;
        } catch (error: any) {
          console.error('Prisma transaction error in simulatePayment:', error);
          throw error;
        }
      } else {
        transactionRecord = await db.transaction.create({
          data: {
            code,
            userId,
            courseId,
            amount,
            paymentMethod: chosenMethod,
            status: 'SUCCESS',
            type: 'PURCHASE',
          },
        });

        try {
          enrollmentRecord = await db.enrollment.create({
            data: {
              userId,
              courseId,
              status: 'ACTIVE',
              progress: 0,
              startDate,
              expiresAt,
            },
          });
        } catch (enrErr) {
          await db.transaction.deleteById(transactionRecord.id);
          throw enrErr;
        }
      }

      return {
        transaction: transactionRecord,
        enrollment: {
          ...enrollmentRecord,
          ...computeEnrollmentAccessStatus(enrollmentRecord),
        },
        courseTitle: course.title,
        paymentSuccess: true,
        message: 'Thanh toán mô phỏng thành công! Khóa học đã được kích hoạt, bạn có thể bắt đầu học ngay.',
      };
    } finally {
      inFlightPayments.delete(lockKey);
    }
  },

  /**
   * 3.3: Gia hạn khóa học cho Student đã ghi danh (dù đang còn hạn hay đã hết hạn)
   * - Lấy mức phí gia hạn và số ngày gia hạn trực tiếp từ DB (Course)
   * - Tạo Transaction (type: RENEWAL, status: SUCCESS) và cập nhật Enrollment hiện có trong cùng $transaction
   * - Nếu còn hạn -> cộng thêm vào expiresAt hiện tại; nếu đã hết hạn -> tính từ ngày gia hạn
   * - Bảo toàn tiến độ học tập hiện tại (progress và LessonProgress)
   * - Chống bấm nhiều lần đồng thời
   */
  async renewCourse(params: {
    userId: number;
    userRole: Role;
    courseId: number;
    paymentMethod?: PaymentMethod;
    idempotencyKey?: string;
  }) {
    const { userId, userRole, courseId, paymentMethod = 'MOCK_BANKING', idempotencyKey } = params;

    if (userRole !== 'STUDENT') {
      throw new Error('Chỉ tài khoản Học viên (Student) mới được phép gia hạn khóa học.');
    }

    cleanupExpiredKeys();
    const scopedIdempotencyKey = idempotencyKey ? `${userId}:${courseId}:${idempotencyKey}` : null;
    if (scopedIdempotencyKey && processedRenewalKeys.has(scopedIdempotencyKey)) {
      throw new Error('Yêu cầu gia hạn này đã được xử lý trước đó. Vui lòng không bấm nhiều lần.');
    }

    const lockKey = `${userId}:${courseId}`;
    if (inFlightRenewals.has(lockKey)) {
      throw new Error('Yêu cầu gia hạn đang được xử lý. Vui lòng không bấm nhiều lần.');
    }
    inFlightRenewals.add(lockKey);

    try {
      const course = await db.course.findUnique({ where: { id: courseId } });
      if (!course) {
        throw new Error('Khóa học không tồn tại trong hệ thống.');
      }

      const existingEnrollment = await db.enrollment.findFirst({
        where: { userId, courseId },
      });
      if (!existingEnrollment) {
        throw new Error('Bạn chưa đăng ký khóa học này. Vui lòng mua/đăng ký khóa học trước khi gia hạn.');
      }

      // Phí gia hạn lấy trực tiếp từ database (không tin giá do client gửi lên)
      const amount = Number(course.price);
      if (isNaN(amount) || amount < 0) {
        throw new Error('Mức phí gia hạn khóa học không hợp lệ trong hệ thống.');
      }

      const validMethods: PaymentMethod[] = ['MOCK_BANKING', 'MOCK_MOMO', 'MOCK_VNPAY'];
      const chosenMethod = validMethods.includes(paymentMethod) ? paymentMethod : 'MOCK_BANKING';

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const code = `TX-${Date.now()}-${randomSuffix}`;
      const now = new Date();

      let transactionRecord: any;
      let enrollmentRecord: any;
      let renewalDaysUsed = course.accessDurationDays && course.accessDurationDays > 0 ? course.accessDurationDays : 90;

      if (db.prisma) {
        try {
          const txResult = await db.prisma.$transaction(async (prismaTx) => {
            const currentEnrollment = await prismaTx.enrollment.findFirst({
              where: { userId: Number(userId), courseId: Number(courseId) },
            });
            if (!currentEnrollment) {
              throw new Error('Không tìm thấy thông tin ghi danh để gia hạn.');
            }

            const currentCourse = await prismaTx.course.findUnique({
              where: { id: Number(courseId) },
            });
            if (!currentCourse) {
              throw new Error('Khóa học không tồn tại.');
            }

            const { startDate, expiresAt, renewalDays } = calculateRenewalDates(
              currentEnrollment,
              (currentCourse as any).accessDurationDays,
              now
            );
            renewalDaysUsed = renewalDays;

            // 1. Tạo Transaction mới với type = RENEWAL
            const newTx = await ((prismaTx as any).transaction.create)({
              data: {
                code,
                userId: Number(userId),
                courseId: Number(courseId),
                amount: Number(currentCourse.price),
                paymentMethod: chosenMethod,
                status: 'SUCCESS',
                type: 'RENEWAL',
              },
              include: {
                user: { select: { id: true, fullName: true, email: true } },
                course: { select: { id: true, title: true, price: true, thumbnail: true } },
              },
            });

            // 2. Cập nhật Enrollment hiện có, giữ nguyên progress
            const updatedEnr = await (prismaTx.enrollment.update as any)({
              where: { id: currentEnrollment.id },
              data: {
                startDate,
                expiresAt,
                status: currentEnrollment.progress >= 100 ? 'COMPLETED' : 'ACTIVE',
              },
            });

            return { transaction: newTx, enrollment: updatedEnr };
          });

          transactionRecord = txResult.transaction;
          enrollmentRecord = txResult.enrollment;
        } catch (error: any) {
          console.error('Prisma transaction error in renewCourse:', error);
          throw error;
        }
      } else {
        const { startDate, expiresAt, renewalDays } = calculateRenewalDates(
          existingEnrollment,
          course.accessDurationDays,
          now
        );
        renewalDaysUsed = renewalDays;

        transactionRecord = await db.transaction.create({
          data: {
            code,
            userId,
            courseId,
            amount,
            paymentMethod: chosenMethod,
            status: 'SUCCESS',
            type: 'RENEWAL',
          },
        });

        try {
          enrollmentRecord = await db.enrollment.renewAccess(userId, courseId, {
            startDate,
            expiresAt,
          });
        } catch (enrErr) {
          await db.transaction.deleteById(transactionRecord.id);
          throw enrErr;
        }
      }

      if (scopedIdempotencyKey) {
        processedRenewalKeys.set(scopedIdempotencyKey, Date.now());
      }

      return {
        transaction: transactionRecord,
        enrollment: {
          ...enrollmentRecord,
          ...computeEnrollmentAccessStatus(enrollmentRecord),
        },
        renewalDays: renewalDaysUsed,
        courseTitle: course.title,
        paymentSuccess: true,
        message: `Gia hạn khóa học thành công (+${renewalDaysUsed} ngày)! Quyền truy cập bài học đã được cập nhật và toàn bộ tiến độ học tập cũ vẫn được giữ nguyên.`,
      };
    } finally {
      inFlightRenewals.delete(lockKey);
    }
  },

  /**
   * 2.5: Lấy lịch sử giao dịch của Student (Bảo mật: chỉ xem giao dịch của chính mình)
   */
  async getMyTransactions(userId: number) {
    return await db.transaction.findMany({
      where: { userId },
    });
  },

  /**
   * 2.6: Quản lý danh sách giao dịch cho Admin (Tìm kiếm theo mã, email, tên khóa học; lọc trạng thái)
   */
  async getAllTransactions(query?: { status?: TransactionStatus; search?: string }) {
    const where: any = {};
    if (query?.status) where.status = query.status;
    if (query?.search) where.search = query.search;
    return await db.transaction.findMany({ where });
  },
};
