import React from 'react';
import { Level, Role } from '../../types/index.ts';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'info';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'sm',
  className = '',
}) => {
  const variantStyles = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    primary: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    info: 'bg-sky-50 text-sky-700 border-sky-200',
  };

  const sizeStyles = {
    sm: 'text-xs px-2.5 py-0.5 font-semibold',
    md: 'text-sm px-3 py-1 font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border whitespace-nowrap ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const LevelBadge: React.FC<{ level: Level; size?: 'sm' | 'md' }> = ({ level, size = 'sm' }) => {
  const levelConfig: Record<Level, { label: string; variant: BadgeProps['variant'] }> = {
    A1: { label: 'A1 Beginner', variant: 'info' },
    A2: { label: 'A2 Elementary', variant: 'primary' },
    B1: { label: 'B1 Intermediate', variant: 'success' },
    B2: { label: 'B2 Upper-Int', variant: 'warning' },
    C1: { label: 'C1 Advanced', variant: 'purple' },
    C2: { label: 'C2 Mastery', variant: 'danger' },
  };

  const config = levelConfig[level] || { label: level, variant: 'default' };

  return (
    <Badge variant={config.variant} size={size}>
      {config.label}
    </Badge>
  );
};

export const RoleBadge: React.FC<{ role: Role }> = ({ role }) => {
  const roleConfig: Record<Role, { label: string; variant: BadgeProps['variant'] }> = {
    ADMIN: { label: 'Quản Trị Viên', variant: 'danger' },
    TEACHER: { label: 'Giảng Viên', variant: 'purple' },
    STUDENT: { label: 'Học Viên', variant: 'success' },
  };

  const config = roleConfig[role] || { label: role, variant: 'default' };

  return <Badge variant={config.variant}>{config.label}</Badge>;
};
