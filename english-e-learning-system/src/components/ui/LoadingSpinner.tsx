import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ message?: string; className?: string }> = ({
  message = 'Đang tải dữ liệu...',
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 ${className}`}>
      <Loader2 className="w-9 h-9 animate-spin text-indigo-600 mb-3" />
      <p className="text-sm font-medium text-slate-500">{message}</p>
    </div>
  );
};
