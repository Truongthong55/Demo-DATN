import React from 'react';
import { GraduationCap, Mail, Globe, MapPin, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand & Project Mission */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-white font-['Outfit']">
                Edu<span className="text-indigo-400">English</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Hệ thống E-Learning dạy và học tiếng Anh trực tuyến hiện đại, ứng dụng khung năng lực CEFR & luyện thi chứng chỉ quốc tế IELTS. Đồ án tốt nghiệp chuyên ngành Công nghệ Thông tin.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700">
                React.js + TS
              </span>
              <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700">
                Node.js + Express
              </span>
              <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700">
                Prisma ORM + PostgreSQL
              </span>
              <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700">
                JWT Auth
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Khóa Học Trọng Tâm</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><span className="hover:text-white transition cursor-pointer">Luyện thi IELTS 7.5+</span></li>
              <li><span className="hover:text-white transition cursor-pointer">Tiếng Anh Giao Tiếp (A2-B1)</span></li>
              <li><span className="hover:text-white transition cursor-pointer">Khung Tham Chiếu CEFR</span></li>
              <li><span className="hover:text-white transition cursor-pointer">Academic Writing (C1)</span></li>
              <li><span className="hover:text-white transition cursor-pointer">Luyện thi THPT Quốc Gia</span></li>
            </ul>
          </div>

          {/* Contact / Project Info */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Thông Tin Đồ Án</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Đề tài: Hệ Thống E-Learning Tiếng Anh</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>support@edulink.vn</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Việt Nam</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800/80 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 EduEnglish System. Đồ án tốt nghiệp Đại học.</p>
          <p className="flex items-center gap-1">
            Xây dựng với <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> và kiến trúc Module chuẩn hóa.
          </p>
        </div>
      </div>
    </footer>
  );
};
