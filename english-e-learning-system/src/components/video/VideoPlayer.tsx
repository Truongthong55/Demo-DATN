import React from 'react';
import { VideoOff, AlertCircle, ExternalLink } from 'lucide-react';

interface VideoPlayerProps {
  videoUrl?: string | null;
  title: string;
}

/**
 * Trích xuất YouTube Video ID chuẩn từ nhiều định dạng URL khác nhau
 * Hỗ trợ:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID&t=...
 */
export function extractYouTubeVideoId(url?: string | null): string | null {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return null;
  }

  const trimmed = url.trim();

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);

    // Định dạng youtu.be/<id>
    if (parsed.hostname === 'youtu.be' || parsed.hostname.endsWith('.youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0].split('?')[0];
      if (id && id.length === 11) return id;
    }

    // Định dạng youtube.com
    if (parsed.hostname.includes('youtube.com')) {
      // /watch?v=<id>
      const v = parsed.searchParams.get('v');
      if (v && v.length === 11) return v;

      // /embed/<id>
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/')[2];
        if (id && id.length === 11) return id;
      }

      // /shorts/<id>
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        if (id && id.length === 11) return id;
      }
    }
  } catch (err) {
    // Bỏ qua lỗi URL parse để tiếp tục regex fallback
  }

  // Regex fallback toàn diện
  const regex = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([a-zA-Z0-9_-]{11})/i;
  const match = trimmed.match(regex);
  return match ? match[1] : null;
}

export function parseYouTubeEmbedUrl(url?: string | null): {
  embedUrl: string | null;
  isValid: boolean;
  hasUrl: boolean;
  videoId: string | null;
} {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return { embedUrl: null, isValid: false, hasUrl: false, videoId: null };
  }

  const videoId = extractYouTubeVideoId(url);

  if (!videoId) {
    return { embedUrl: null, isValid: false, hasUrl: true, videoId: null };
  }

  // Cấu hình chuẩn cho YouTube embed:
  // - controls=1: Bật thanh điều khiển Play/Pause, tua video, âm lượng
  // - fs=1: Cho phép phóng to toàn màn hình
  // - rel=0: Không đề xuất video từ kênh ngoài
  // - playsinline=1: Phát trực tiếp trên trang
  const params = new URLSearchParams({
    controls: '1',
    fs: '1',
    rel: '0',
    playsinline: '1',
  });

  return {
    embedUrl: `https://www.youtube.com/embed/${videoId}?${params.toString()}`,
    isValid: true,
    hasUrl: true,
    videoId,
  };
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ videoUrl, title }) => {
  const { embedUrl, isValid, hasUrl, videoId } = parseYouTubeEmbedUrl(videoUrl);

  // Trường hợp 1: Bài học chưa có video URL
  if (!hasUrl) {
    return (
      <div className="w-full aspect-video rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center p-6 text-center text-slate-300">
        <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
          <VideoOff className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-bold text-white mb-1">Bài học chưa có video</h4>
        <p className="text-xs text-slate-400 max-w-md leading-relaxed">
          Giảng viên chưa cập nhật video trực tuyến cho bài học này. Bạn hãy theo dõi nội dung lý thuyết và ghi chú chi tiết bên dưới.
        </p>
      </div>
    );
  }

  // Trường hợp 2: Có URL nhưng không đúng định dạng YouTube
  if (!isValid || !embedUrl) {
    return (
      <div className="w-full aspect-video rounded-xl bg-amber-950/40 border border-amber-800/60 flex flex-col items-center justify-center p-6 text-center text-amber-200">
        <div className="w-12 h-12 rounded-full bg-amber-900/60 text-amber-400 flex items-center justify-center mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-bold text-white mb-1">Đường dẫn video không hợp lệ</h4>
        <p className="text-xs text-amber-300/80 max-w-md leading-relaxed mb-3">
          Hệ thống hỗ trợ video YouTube dạng <code className="bg-amber-900/60 px-1.5 py-0.5 rounded text-amber-100 font-mono text-[11px]">https://www.youtube.com/watch?v=...</code> hoặc <code className="bg-amber-900/60 px-1.5 py-0.5 rounded text-amber-100 font-mono text-[11px]">https://youtu.be/...</code>
        </p>
        {videoUrl && (
          <a
            href={videoUrl.startsWith('http') ? videoUrl : `https://${videoUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 underline font-medium"
          >
            <span>Thử mở liên kết trong tab mới</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    );
  }

  // Trường hợp 3: Phát video YouTube thật với wrapper và iframe chuẩn
  return (
    <div className="space-y-2">
      <div className="relative w-full aspect-video rounded-xl bg-black overflow-hidden shadow-lg border border-slate-800">
        <iframe
          src={embedUrl}
          title={title || 'Video bài giảng'}
          className="absolute inset-0 w-full h-full border-0 block"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      {/* Thanh thông tin phụ trợ video */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span>Trình phát YouTube chính thức (Hỗ trợ tua, âm lượng & toàn màn hình)</span>
        {videoId && (
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 transition font-medium"
          >
            <span>Mở trên YouTube</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
};
