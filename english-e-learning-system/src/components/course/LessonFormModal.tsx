import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal.tsx';
import { Input } from '../ui/Input.tsx';
import { Button } from '../ui/Button.tsx';
import { Lesson } from '../../types/index.ts';
import { lessonService } from '../../services/lessonService.ts';
import { useToast } from '../../hooks/useToast.tsx';
import { Video, Youtube, HelpCircle } from 'lucide-react';
import { parseYouTubeEmbedUrl } from '../video/VideoPlayer.tsx';

interface LessonFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: number;
  lesson?: Lesson | null;
  onSuccess: () => void;
}

export const LessonFormModal: React.FC<LessonFormModalProps> = ({
  isOpen,
  onClose,
  courseId,
  lesson,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [duration, setDuration] = useState('20 phút');
  const [videoUrl, setVideoUrl] = useState('');
  const [order, setOrder] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (lesson) {
      setTitle(lesson.title || '');
      setContent(lesson.content || '');
      setDuration(lesson.duration || '20 phút');
      setVideoUrl(lesson.videoUrl || '');
      setOrder(lesson.order || 1);
    } else {
      setTitle('');
      setContent('');
      setDuration('20 phút');
      setVideoUrl('');
      setOrder(1);
    }
  }, [lesson, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      addToast('Vui lòng nhập tiêu đề bài học.', 'error');
      return;
    }

    const trimmedUrl = videoUrl.trim();
    if (trimmedUrl) {
      const { isValid, hasUrl } = parseYouTubeEmbedUrl(trimmedUrl);
      if (hasUrl && !isValid) {
        addToast('Lưu ý: Link video chưa chuẩn định dạng YouTube (youtube.com hoặc youtu.be).', 'info');
      }
    }

    try {
      setSaving(true);
      if (lesson) {
        // Update existing lesson
        const res = await lessonService.updateLesson(lesson.id, {
          title: title.trim(),
          content: content.trim() || 'Nội dung bài học chi tiết...',
          duration: duration.trim() || '20 phút',
          videoUrl: trimmedUrl || null,
          order: Number(order) || 1,
        });
        if (res.success) {
          addToast('Cập nhật bài học và video thành công!', 'success');
          onSuccess();
          onClose();
        }
      } else {
        // Create new lesson
        const res = await lessonService.createLesson(courseId, {
          title: title.trim(),
          content: content.trim() || 'Nội dung bài học chi tiết...',
          duration: duration.trim() || '20 phút',
          videoUrl: trimmedUrl || null,
          order: Number(order) || 1,
        });
        if (res.success) {
          addToast('Thêm bài học mới thành công!', 'success');
          onSuccess();
          onClose();
        }
      }
    } catch (err: any) {
      addToast(err.message || 'Lỗi khi lưu bài học.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={lesson ? 'Chỉnh Sửa Bài Học & Video' : 'Thêm Bài Học Mới Vào Khóa Học'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Tên bài học"
          placeholder="VD: Bài 1: Tổng quan cấu trúc bài thi IELTS"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="space-y-1.5">
          <label className="flex items-center justify-between text-sm font-medium text-slate-700">
            <span className="flex items-center gap-1.5">
              <Youtube className="w-4 h-4 text-red-600" />
              <span>Video URL (YouTube)</span>
              <span className="text-xs text-slate-400 font-normal">(Không bắt buộc)</span>
            </span>
          </label>
          <input
            type="text"
            className="w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs text-slate-800 placeholder:text-slate-400"
            placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
          />
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <HelpCircle className="w-3 h-3 text-slate-400" />
            Hỗ trợ video YouTube công khai hoặc unlisted (youtube.com/watch?v=, youtu.be/ hoặc embed).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Thời lượng bài học"
            placeholder="VD: 25 phút"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
          <Input
            label="Thứ tự hiển thị (Order)"
            type="number"
            min={1}
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            Nội dung lý thuyết & Hướng dẫn học tập
          </label>
          <textarea
            rows={4}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Ghi chú kiến thức trọng tâm, bài tập và từ vựng cần nhớ..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
        </div>

        <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button type="submit" isLoading={saving}>
            {lesson ? 'Lưu Thay Đổi' : 'Thêm Bài Học'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
