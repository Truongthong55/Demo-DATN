import React from 'react';
import {
  X,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  BookOpen,
  CreditCard,
  Building2,
  Smartphone,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { Transaction } from '../../types/index.ts';
import { Button } from '../ui/Button.tsx';
import { LevelBadge } from '../ui/Badge.tsx';

interface TransactionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  onNavigateToCourse?: (courseId: number) => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  isOpen,
  onClose,
  transaction,
  onNavigateToCourse,
}) => {
  if (!isOpen || !transaction) return null;

  const formatPrice = (price: number) => {
    if (price === 0) return 'Miễn phí (0 ₫)';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr?: string | Date) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  const getMethodName = (method: string) => {
    switch (method) {
      case 'MOCK_BANKING':
        return 'Chuyển khoản Ngân hàng (Mô phỏng VietQR)';
      case 'MOCK_MOMO':
        return 'Ví điện tử MoMo (Mô phỏng Sandbox)';
      case 'MOCK_VNPAY':
        return 'Cổng thanh toán VNPAY (Mô phỏng ATM/Visa)';
      default:
        return method;
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'MOCK_BANKING':
        return <Building2 className="w-4 h-4 text-sky-600" />;
      case 'MOCK_MOMO':
        return <Smartphone className="w-4 h-4 text-pink-600" />;
      case 'MOCK_VNPAY':
        return <CreditCard className="w-4 h-4 text-blue-600" />;
      default:
        return <Receipt className="w-4 h-4 text-slate-500" />;
    }
  };

  const isSuccess = transaction.status === 'SUCCESS';
  const isFailed = transaction.status === 'FAILED';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
        <div className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all sm:my-8 w-full sm:max-w-lg border border-slate-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                  Biên Nhận Chi Tiết Giao Dịch
                </h3>
                <p className="text-xs text-slate-500">Mã hóa đơn điện tử E-Learning</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* Status Banner */}
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between ${
                isSuccess
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : isFailed
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-xs">
                {isSuccess && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                {isFailed && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                {!isSuccess && !isFailed && <Clock className="w-4 h-4 text-amber-600 shrink-0" />}
                <span>
                  {isSuccess
                    ? 'Giao dịch thành công & Đã cấp quyền học'
                    : isFailed
                    ? 'Giao dịch không thành công'
                    : 'Giao dịch đang chờ xử lý'}
                </span>
              </div>
              <span
                className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                  isSuccess
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : isFailed
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                {transaction.status}
              </span>
            </div>

            {/* Course Information */}
            {transaction.course && (
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-3">
                {transaction.course.thumbnail && (
                  <img
                    src={transaction.course.thumbnail}
                    alt={transaction.course.title}
                    className="w-16 h-12 object-cover rounded-lg border border-slate-200 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <LevelBadge level={transaction.course.level as any} size="sm" />
                    <span className="text-[11px] text-slate-400">
                      ID: #{transaction.course.id}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 truncate">
                    {transaction.course.title}
                  </h4>
                </div>
              </div>
            )}

            {/* Transaction Data Table */}
            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 text-xs">
              <div className="flex justify-between items-center p-3">
                <span className="text-slate-500">Mã giao dịch (Code):</span>
                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {transaction.code}
                </span>
              </div>

              <div className="flex justify-between items-center p-3">
                <span className="text-slate-500">Loại giao dịch:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded border ${
                    transaction.type === 'RENEWAL'
                      ? 'text-purple-700 bg-purple-50 border-purple-200'
                      : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                  }`}
                >
                  {transaction.type === 'RENEWAL' ? 'Gia hạn khóa học' : 'Mua khóa học mới'}
                </span>
              </div>

              <div className="flex justify-between items-center p-3">
                <span className="text-slate-500">Số tiền:</span>
                <span className="font-extrabold text-indigo-600 text-sm">
                  {formatPrice(transaction.amount)}
                </span>
              </div>

              <div className="flex justify-between items-center p-3">
                <span className="text-slate-500">Phương thức thanh toán:</span>
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  {getMethodIcon(transaction.paymentMethod)}
                  <span>{getMethodName(transaction.paymentMethod)}</span>
                </div>
              </div>

              {transaction.user && (
                <div className="flex justify-between items-center p-3">
                  <span className="text-slate-500">Học viên thực hiện:</span>
                  <div className="text-right">
                    <span className="font-semibold text-slate-900 block">
                      {transaction.user.fullName}
                    </span>
                    <span className="text-[11px] text-slate-500">{transaction.user.email}</span>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center p-3">
                <span className="text-slate-500">Thời gian giao dịch:</span>
                <span className="text-slate-700 font-medium">
                  {formatDate(transaction.createdAt)}
                </span>
              </div>

              {isSuccess && (
                <div className="flex justify-between items-center p-3">
                  <span className="text-slate-500">Quyền truy cập (Enrollment):</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    ACTIVE (Đã kích hoạt)
                  </span>
                </div>
              )}
            </div>

            {/* Security note */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Giao dịch được ghi nhận và lưu trữ toàn vẹn trong hệ thống cơ sở dữ liệu.
              </span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-2.5 px-6 py-4 bg-slate-50/50 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose}>
              Đóng
            </Button>
            {isSuccess && transaction.courseId && onNavigateToCourse && (
              <Button
                size="sm"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                onClick={() => {
                  onClose();
                  onNavigateToCourse(transaction.courseId);
                }}
              >
                Vào Học Khóa Này
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
