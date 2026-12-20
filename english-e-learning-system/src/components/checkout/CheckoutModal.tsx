import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Building2,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  X,
  ShieldCheck,
  RotateCcw,
  Receipt,
  User,
  CalendarClock,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { LevelBadge } from '../ui/Badge.tsx';
import { PaymentMethod, Transaction } from '../../types/index.ts';
import { transactionService, CheckoutData } from '../../services/transactionService.ts';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: number;
  mode?: 'PURCHASE' | 'RENEWAL';
  onPaymentSuccess?: (transaction: Transaction, enrollment?: any) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  courseId,
  mode = 'PURCHASE',
  onPaymentSuccess,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MOCK_BANKING');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [attemptKey, setAttemptKey] = useState<string>('');

  // Result state
  const [resultTransaction, setResultTransaction] = useState<Transaction | null>(null);
  const [resultEnrollment, setResultEnrollment] = useState<any>(null);
  const [resultSuccess, setResultSuccess] = useState<boolean | null>(null);
  const [resultMessage, setResultMessage] = useState<string>('');

  const isRenewalMode = mode === 'RENEWAL';

  useEffect(() => {
    if (isOpen && courseId) {
      setAttemptKey(`renew-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      loadCheckoutDetails();
    } else {
      setCheckoutData(null);
      setFetchError(null);
      setResultTransaction(null);
      setResultEnrollment(null);
      setResultSuccess(null);
      setResultMessage('');
      setSubmitting(false);
      setPaymentMethod('MOCK_BANKING');
    }
  }, [isOpen, courseId, mode]);

  const loadCheckoutDetails = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await transactionService.getCheckout(
        courseId,
        isRenewalMode ? 'RENEWAL' : 'PURCHASE'
      );
      if (res.success && res.data) {
        setCheckoutData(res.data);
      } else {
        setFetchError(res.message || 'Không thể tải thông tin thanh toán.');
      }
    } catch (err: any) {
      setFetchError(err.message || 'Lỗi khi tải thông tin xác thực thanh toán từ máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    if (price === 0) return 'Miễn phí (0 ₫)';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'Không giới hạn';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  const handleConfirmPayment = async () => {
    if (submitting) return;

    setSubmitting(true);
    setFetchError(null);

    try {
      const res = isRenewalMode
        ? await transactionService.renewCourse({ courseId, paymentMethod, idempotencyKey: attemptKey })
        : await transactionService.simulatePayment({ courseId, paymentMethod });

      const tx = res.data;
      if (tx) {
        setResultTransaction(tx);
        setResultEnrollment((tx as any).enrollment || null);
      }
      setResultSuccess(true);
      setResultMessage(
        res.message ||
          (isRenewalMode
            ? 'Gia hạn khóa học thành công! Quyền truy cập của bạn đã được cập nhật.'
            : 'Thanh toán mô phỏng thành công! Bạn đã được cấp quyền học.')
      );

      if (onPaymentSuccess && tx) {
        onPaymentSuccess(tx, (tx as any).enrollment);
      }
    } catch (err: any) {
      setResultSuccess(false);
      setResultMessage(
        err.message ||
          (isRenewalMode ? 'Gia hạn khóa học thất bại.' : 'Thanh toán mô phỏng thất bại.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const purchaseBlockedAlreadyEnrolled =
    !isRenewalMode && Boolean(checkoutData?.isAlreadyEnrolled);

  const renewalBlockedNotEnrolled =
    isRenewalMode && Boolean(checkoutData && !checkoutData.isAlreadyEnrolled);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
        <div className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all sm:my-8 w-full sm:max-w-xl md:max-w-2xl border border-slate-100">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                {isRenewalMode ? (
                  <RefreshCw className="w-5 h-5" />
                ) : (
                  <Receipt className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-['Outfit']">
                  {resultSuccess !== null
                    ? 'Kết Quả Giao Dịch'
                    : isRenewalMode
                    ? 'Gia Hạn Thời Hạn Khóa Học'
                    : 'Đăng Ký & Thanh Toán Khóa Học'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isRenewalMode
                    ? 'Cộng thêm thời hạn truy cập và bảo toàn toàn bộ tiến độ học tập đã lưu'
                    : 'Thanh toán an toàn & kích hoạt khóa học ngay'}
                </p>
              </div>
            </div>
            {!submitting && (
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Modal Body */}
          <div className="px-6 py-6 max-h-[80vh] overflow-y-auto space-y-6">
            {/* 1. Loading State */}
            {loading && (
              <div className="py-12 text-center space-y-3">
                <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-semibold text-slate-600">
                  Đang lấy dữ liệu xác thực thanh toán từ hệ thống...
                </p>
              </div>
            )}

            {/* 2. Error Loading Details */}
            {!loading && fetchError && resultSuccess === null && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold">Không thể tiếp tục thanh toán</h4>
                    <p className="text-xs text-rose-700 mt-1">{fetchError}</p>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button size="sm" variant="outline" onClick={onClose}>
                    Đóng
                  </Button>
                  <Button size="sm" onClick={loadCheckoutDetails}>
                    Thử lại
                  </Button>
                </div>
              </div>
            )}

            {/* 3. Transaction Result Screen */}
            {resultSuccess !== null && (
              <div className="space-y-6 py-2">
                {resultSuccess ? (
                  <div className="space-y-4">
                    <div className="text-center space-y-2">
                      <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                        <CheckCircle2 className="w-10 h-10" />
                      </div>
                      <h4 className="text-xl font-extrabold text-slate-900 font-['Outfit']">
                        {isRenewalMode
                          ? 'Gia Hạn Khóa Học Thành Công!'
                          : 'Thanh Toán Mô Phỏng Thành Công!'}
                      </h4>
                      <p className="text-xs text-slate-600 max-w-md mx-auto">
                        {resultMessage}
                      </p>
                    </div>

                    {resultTransaction && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs">
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                          <span className="text-slate-500">Mã giao dịch (Transaction Code):</span>
                          <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {resultTransaction.code}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                          <span className="text-slate-500">Loại giao dịch:</span>
                          <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            {isRenewalMode ? 'GIA HẠN KHÓA HỌC (RENEWAL)' : 'MUA KHÓA HỌC (PURCHASE)'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                          <span className="text-slate-500">Khóa học:</span>
                          <span className="font-semibold text-slate-900 text-right max-w-[260px] truncate">
                            {checkoutData?.course.title}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                          <span className="text-slate-500">Số tiền giao dịch:</span>
                          <span className="font-extrabold text-indigo-600 text-sm">
                            {formatPrice(resultTransaction.amount)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                          <span className="text-slate-500">Phương thức thanh toán:</span>
                          <span className="font-semibold text-slate-800">
                            {resultTransaction.paymentMethod === 'MOCK_BANKING'
                              ? 'Chuyển khoản Ngân hàng (Mô phỏng)'
                              : resultTransaction.paymentMethod === 'MOCK_MOMO'
                              ? 'Ví điện tử MoMo (Mô phỏng)'
                              : 'Cổng thanh toán VNPAY (Mô phỏng)'}
                          </span>
                        </div>
                        {resultEnrollment?.expiresAt && (
                          <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                            <span className="text-slate-500">Ngày hết hạn mới:</span>
                            <span className="font-bold text-emerald-700">
                              {formatDate(resultEnrollment.expiresAt)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
                          <span className="text-slate-500">Trạng thái giao dịch:</span>
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            SUCCESS
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5">
                          <span className="text-slate-500">Thời gian ghi nhận:</span>
                          <span className="text-slate-700 font-medium">
                            {formatDate(resultTransaction.createdAt)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        {isRenewalMode ? (
                          <>
                            <strong>Gia hạn hoàn tất:</strong> Thời hạn truy cập mới đã được cập nhật và toàn bộ tiến độ bài học cũ vẫn được bảo toàn.
                          </>
                        ) : (
                          <>
                            <strong>Khóa học đã sẵn sàng:</strong> Giao dịch đã được lưu trữ và tài khoản của bạn đã được kích hoạt quyền học tập.
                          </>
                        )}
                      </span>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button className="w-full sm:w-auto" onClick={onClose}>
                        Vào học ngay
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center space-y-2">
                      <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                        <AlertCircle className="w-10 h-10" />
                      </div>
                      <h4 className="text-xl font-extrabold text-slate-900 font-['Outfit']">
                        {isRenewalMode
                          ? 'Gia Hạn Khóa Học Thất Bại'
                          : 'Thanh Toán Mô Phỏng Thất Bại'}
                      </h4>
                      <p className="text-xs text-rose-600 max-w-md mx-auto">
                        {resultMessage}
                      </p>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                      <Button variant="outline" onClick={onClose}>
                        Đóng
                      </Button>
                      <Button
                        leftIcon={<RotateCcw className="w-4 h-4" />}
                        onClick={() => {
                          setResultSuccess(null);
                          setResultTransaction(null);
                        }}
                      >
                        Thử lại
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. Checkout Form Screen */}
            {!loading && checkoutData && resultSuccess === null && (
              <div className="space-y-6">
                {/* Purchase blocked if already enrolled */}
                {purchaseBlockedAlreadyEnrolled && (
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                      <span>Học viên đã đăng ký khóa học này</span>
                    </div>
                    <p className="text-xs text-blue-700">
                      Tài khoản của bạn đã có ghi danh khóa học này. Bạn không cần mua lại mới.
                    </p>
                    <div className="pt-1">
                      <Button size="sm" onClick={onClose}>
                        Đóng
                      </Button>
                    </div>
                  </div>
                )}

                {/* Renewal blocked if not yet enrolled */}
                {renewalBlockedNotEnrolled && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                      <span>Chưa có ghi danh khóa học</span>
                    </div>
                    <p className="text-xs text-amber-800">
                      Bạn chưa đăng ký khóa học này nên không thể gia hạn. Vui lòng thực hiện đăng ký khóa học trước.
                    </p>
                  </div>
                )}

                {/* Course & Teacher Summary */}
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-3">
                  <div className="flex gap-4 items-center">
                    <img
                      src={checkoutData.course.thumbnail}
                      alt={checkoutData.course.title}
                      className="w-20 h-16 sm:w-24 sm:h-20 object-cover rounded-lg border border-slate-200 shrink-0"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <LevelBadge level={checkoutData.course.level as any} size="sm" />
                        <span className="text-xs text-slate-500">
                          {checkoutData.course.duration}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          <CalendarClock className="w-3 h-3" />
                          Thời hạn: {checkoutData.course.accessDurationDays || 90} ngày
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug truncate">
                        {checkoutData.course.title}
                      </h4>
                      {checkoutData.course.teacher && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>Giảng viên: <strong>{checkoutData.course.teacher.fullName}</strong></span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Renewal Duration Preview */}
                {isRenewalMode && checkoutData.projectedRenewal && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-900">
                      <CalendarClock className="w-4 h-4 text-emerald-600" />
                      <span>Chi Tiết Gia Hạn Thời Hạn Truy Cập</span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>Trạng thái hiện tại:</span>
                      <span className="font-bold">
                        {checkoutData.enrollmentAccess?.isExpired
                          ? 'Đã hết hạn'
                          : checkoutData.enrollmentAccess?.isLifetime
                          ? 'Không giới hạn (cũ)'
                          : `Còn hạn (${checkoutData.enrollmentAccess?.daysRemaining} ngày)`}
                      </span>
                    </div>
                    {checkoutData.enrollmentAccess?.expiresAt && (
                      <div className="flex justify-between text-slate-700">
                        <span>Ngày hết hạn hiện tại:</span>
                        <span className="font-semibold">
                          {formatDate(checkoutData.enrollmentAccess.expiresAt)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-700">
                      <span>Thời hạn cộng thêm:</span>
                      <span className="font-bold text-indigo-700">
                        +{checkoutData.projectedRenewal.renewalDays} ngày
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-900 pt-1.5 border-t border-emerald-200">
                      <span className="font-semibold">Ngày hết hạn dự kiến sau gia hạn:</span>
                      <span className="font-extrabold text-emerald-700">
                        {formatDate(checkoutData.projectedRenewal.expiresAt)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Pricing Breakdown */}
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-2.5">
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>Học viên thực hiện:</span>
                    <span className="font-semibold text-slate-800">
                      {checkoutData.student.fullName} ({checkoutData.student.email})
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>{isRenewalMode ? 'Phí gia hạn niêm yết:' : 'Giá niêm yết:'}</span>
                    <span className="font-semibold text-slate-700">
                      {formatPrice(checkoutData.totalAmount)}
                    </span>
                  </div>
                  <div className="border-t border-indigo-200/60 pt-2.5 flex justify-between items-baseline">
                    <div>
                      <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Tổng số tiền thanh toán
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Xác thực trực tiếp từ cơ sở dữ liệu
                      </p>
                    </div>
                    <span className="text-2xl font-extrabold text-indigo-600 font-['Outfit']">
                      {formatPrice(checkoutData.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Chọn Phương Thức Thanh Toán (Mô Phỏng)
                  </label>
                  <div className="grid grid-cols-1 gap-2.5">
                    {checkoutData.supportedPaymentMethods.map((method) => {
                      const isSelected = paymentMethod === method.id;
                      return (
                        <div
                          key={method.id}
                          onClick={() => setPaymentMethod(method.id)}
                          className={`p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div
                            className={`p-2 rounded-lg mt-0.5 ${
                              isSelected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {method.id === 'MOCK_BANKING' && <Building2 className="w-4 h-4" />}
                            {method.id === 'MOCK_MOMO' && <Smartphone className="w-4 h-4" />}
                            {method.id === 'MOCK_VNPAY' && <CreditCard className="w-4 h-4" />}
                          </div>
                          <div className="flex-1 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm">
                                {method.name}
                              </span>
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={isSelected}
                                onChange={() => setPaymentMethod(method.id)}
                                className="text-indigo-600 focus:ring-indigo-500"
                              />
                            </div>
                            <p className="text-slate-500 mt-0.5">{method.description}</p>
                            {isSelected && method.bankDetails && (
                              <div className="mt-2.5 p-2.5 bg-white rounded-lg border border-indigo-200 text-[11px] text-slate-700 space-y-1">
                                <p>
                                  Ngân hàng: <strong>{method.bankDetails.bankName}</strong>
                                </p>
                                <p>
                                  Số tài khoản: <strong className="font-mono text-indigo-700">{method.bankDetails.accountNumber}</strong>
                                </p>
                                <p>
                                  Chủ tài khoản: <strong>{method.bankDetails.accountHolder}</strong>
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Realistic Sandbox Notice */}
                <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/60 text-xs text-indigo-950 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="font-bold text-indigo-900">
                      Cổng Thanh Toán Mô Phỏng (Sandbox E-Learning)
                    </span>
                  </div>
                  <p className="text-[11px] text-indigo-700 leading-relaxed">
                    {isRenewalMode
                      ? 'Hệ thống sẽ tự động xử lý giao dịch gia hạn mô phỏng an toàn, lưu hóa đơn giao dịch và cộng thêm thời hạn truy cập cho khóa học của bạn.'
                      : 'Hệ thống sẽ tự động xử lý giao dịch mô phỏng an toàn, lưu mã giao dịch và kích hoạt ngay quyền học tập cho tài khoản của bạn mà không phát sinh cước phí thực tế.'}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={submitting}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    leftIcon={isRenewalMode ? <RefreshCw className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
                    onClick={handleConfirmPayment}
                    isLoading={submitting}
                    disabled={
                      submitting ||
                      purchaseBlockedAlreadyEnrolled ||
                      renewalBlockedNotEnrolled
                    }
                  >
                    {submitting
                      ? 'Đang Xử Lý Giao Dịch...'
                      : isRenewalMode
                      ? 'Xác Nhận Gia Hạn Khóa Học'
                      : 'Xác Nhận Thanh Toán'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
