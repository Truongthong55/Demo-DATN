import React, { useState, useEffect } from 'react';
import { CalendarClock, Save } from 'lucide-react';
import { Category, Course, CourseStatus, Level } from '../../types/index.ts';
import { courseService } from '../../services/courseService.ts';
import { useToast } from '../../hooks/useToast.tsx';
import { Modal } from '../ui/Modal.tsx';
import { Input } from '../ui/Input.tsx';
import { Button } from '../ui/Button.tsx';

interface CourseEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  categories?: Category[];
  onSuccess?: () => void;
}

const ALL_LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const ALL_STATUSES: { value: CourseStatus; label: string }[] = [
  { value: 'PUBLISHED', label: 'Đang mở (PUBLISHED)' },
  { value: 'DRAFT', label: 'Bản nháp (DRAFT)' },
  { value: 'ARCHIVED', label: 'Lưu trữ (ARCHIVED)' },
];

export const CourseEditModal: React.FC<CourseEditModalProps> = ({
  isOpen,
  onClose,
  course,
  categories = [],
  onSuccess,
}) => {
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<Level>('B1');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [price, setPrice] = useState<number>(0);
  const [duration, setDuration] = useState('');
  const [accessDurationDays, setAccessDurationDays] = useState<number>(90);
  const [status, setStatus] = useState<CourseStatus>('PUBLISHED');
  const [thumbnail, setThumbnail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (course) {
      setTitle(course.title || '');
      setDescription(course.description || '');
      setLevel(course.level || 'B1');
      setCategoryId(course.categoryId || 1);
      setPrice(Number(course.price) || 0);
      setDuration(course.duration || '');
      setAccessDurationDays(course.accessDurationDays ?? 90);
      setStatus(course.status || 'PUBLISHED');
      setThumbnail(course.thumbnail || '');
    }
  }, [course, isOpen]);

  if (!course) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      addToast('Tiêu đề và mô tả khóa học không được để trống.', 'error');
      return;
    }

    const parsedDays = Number(accessDurationDays);
    if (!Number.isInteger(parsedDays) || parsedDays <= 0 || parsedDays > 3650) {
      addToast('Thời hạn truy cập phải là số nguyên dương từ 1 đến 3650 ngày.', 'error');
      return;
    }

    try {
      setSaving(true);
      const res = await courseService.updateCourse(course.id, {
        title: title.trim(),
        description: description.trim(),
        level,
        categoryId: Number(categoryId),
        price: Number(price),
        duration: duration.trim(),
        accessDurationDays: parsedDays,
        status,
        thumbnail: thumbnail.trim(),
      });

      if (res.success) {
        addToast('Cập nhật thông tin & thời hạn khóa học thành công!', 'success');
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      addToast(err.message || 'Không thể cập nhật khóa học.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Chỉnh Sửa Thông Tin & Thời Hạn Khóa Học"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Tên khóa học"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Mô tả khóa học</label>
          <textarea
            rows={3}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Cấp độ (CEFR)</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as Level)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              {ALL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  Level {lvl}
                </option>
              ))}
            </select>
          </div>

          {categories.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">Danh mục</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Trạng thái</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CourseStatus)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              {ALL_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Học phí / Phí gia hạn (VND)"
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />

          <Input
            label="Thời lượng nội dung"
            placeholder="VD: 48 giờ học"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />

          <div className="space-y-1">
            <Input
              label="Thời hạn truy cập (ngày)"
              type="number"
              min={1}
              max={3650}
              value={accessDurationDays}
              onChange={(e) => setAccessDurationDays(Number(e.target.value))}
              required
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-800 flex items-start gap-2">
          <CalendarClock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>
            <strong>Thời hạn truy cập ({accessDurationDays} ngày):</strong> Dùng để tính ngày hết hạn tự động cho học viên mới đăng ký hoặc khi học viên gia hạn khóa học. Không ảnh hưởng các ghi danh cũ không giới hạn.
          </span>
        </div>

        <Input
          label="Ảnh bìa (URL Thumbnail)"
          value={thumbnail}
          onChange={(e) => setThumbnail(e.target.value)}
        />

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Hủy bỏ
          </Button>
          <Button type="submit" isLoading={saving} leftIcon={<Save className="w-4 h-4" />}>
            Lưu Thay Đổi
          </Button>
        </div>
      </form>
    </Modal>
  );
};
