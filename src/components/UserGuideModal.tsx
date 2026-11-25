import React from 'react';
import { BookOpen, Keyboard, Tv, X, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/button';

interface UserGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Đóng hướng dẫn"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Hướng dẫn nhanh cho Giáo lý viên
          </p>
          <h2
            id="guide-modal-title"
            className="text-xl font-bold text-slate-900"
          >
            Sử dụng Bé Vui Học Giáo Lý trên lớp
          </h2>
        </div>

        <div className="space-y-4 text-slate-700 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-900 mb-2">
              <Tv className="w-4 h-4 text-blue-600" />
              1. Quy tắc trình chiếu trên lớp
            </h3>
            <ol className="space-y-1.5 list-decimal list-inside">
              <li>
                Chọn trò chơi tại mục <strong>Trò chơi</strong> (Đố vui ABCD, Lật ô bí mật 3D, Vòng quay may mắn 3D, hoặc Hành trình núi Sinai 3D).
              </li>
              <li>
                Đọc câu hỏi và mời các em thiếu nhi giơ tay trả lời miệng. Giáo lý viên có thể nhấn chọn tạm phương án em vừa nêu.
              </li>
              <li>
                Khi hết giờ, trò chơi <strong>không tự động lộ đáp án đúng</strong>. Chỉ Giáo lý viên nhấn <strong>&ldquo;Hiện đáp án&rdquo;</strong> (hoặc phím <kbd className="px-1.5 py-0.5 bg-white border rounded text-xs font-semibold">Enter</kbd>) thì đáp án mới hiện ra.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-900 mb-2">
              <Keyboard className="w-4 h-4 text-emerald-600" />
              2. Phím tắt điều khiển
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                ['Space', 'Bắt đầu / Tạm dừng đồng hồ'],
                ['Enter', 'Hiện đáp án đúng'],
                ['→ / ←', 'Chuyển câu tiếp / câu trước'],
                ['R', 'Đặt lại thời gian'],
                ['F / Esc', 'Toàn màn hình'],
              ].map(([k, desc]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-lg bg-white border border-slate-200 px-3 py-1.5"
                >
                  <span>{desc}</span>
                  <kbd className="font-bold text-slate-900">{k}</kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-900 mb-1.5">
              <BookOpen className="w-4 h-4 text-amber-600" />
              3. Quản lý bộ câu hỏi
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Vào mục <strong>Bộ câu hỏi</strong> để tìm kiếm, tạo mới trực tiếp trên web hoặc nhập/xuất file Excel (.xlsx) và JSON. Mọi dữ liệu được lưu an toàn ngay trên trình duyệt của bạn.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button variant="default" size="default" onClick={onClose}>
            <CheckCircle2 className="w-4 h-4" />
            Đã hiểu
          </Button>
        </div>
      </div>
    </div>
  );
};
