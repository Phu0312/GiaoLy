import React from 'react';
import {
  BookOpen,
  Keyboard,
  Tv,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Button } from './ui/button';
import { LittleAngelMascot } from './FaithDecorations';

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
      <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border-4 border-[#BDE7FF] bg-[#FFFDF7] p-5 md:p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-rose-100 hover:text-rose-600 transition-colors"
          aria-label="Đóng hướng dẫn"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 mb-5">
          <LittleAngelMascot className="w-14 h-14 shrink-0" mood="cheering" />
          <div>
            <span className="inline-block rounded-full bg-[#BDE7FF] px-3 py-0.5 text-xs font-extrabold text-sky-900 mb-1">
              CẨM NANG GIÁO LÝ VIÊN
            </span>
            <h2
              id="guide-modal-title"
              className="text-xl md:text-2xl font-black text-slate-800"
            >
              Hướng dẫn sử dụng Bé Vui Học Giáo Lý
            </h2>
          </div>
        </div>

        <div className="space-y-4 text-slate-700">
          {/* 1. Cách tổ chức trong lớp */}
          <div className="rounded-2xl bg-[#FFF1B8]/50 border-2 border-amber-200 p-4">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-amber-900 mb-2">
              <Tv className="w-5 h-5 text-amber-600" />
              1. Cách tổ chức trò chơi trên lớp Giáo lý (Laptop / Máy chiếu)
            </h3>
            <ol className="space-y-2 text-sm list-decimal list-inside font-medium">
              <li>
                <strong>Bước 1:</strong> Giáo lý viên bấm{' '}
                <span className="font-bold text-sky-700">"Chơi ngay"</span> trên bộ câu hỏi muốn dạy.
              </li>
              <li>
                <strong>Bước 2:</strong> Câu hỏi và 4 đáp án A, B, C, D tự động co giãn vừa khít màn hình laptop/máy chiếu. Giáo lý viên đọc câu hỏi và mời các em thiếu nhi{' '}
                <span className="font-bold text-pink-600">xung phong giơ tay trả lời miệng</span>.
              </li>
              <li>
                <strong>Bước 3:</strong> Giáo lý viên có thể bấm vào thẻ A/B/C/D để{' '}
                <span className="font-bold text-amber-700">đánh dấu tạm lựa chọn của em</span> (chưa lộ đáp án đúng).
              </li>
              <li>
                <strong>Bước 4:</strong> Khi muốn công bố, giáo lý viên chủ động bấm nút{' '}
                <span className="font-bold text-emerald-700">"HIỆN ĐÁP ÁN ĐÚNG"</span> (hoặc nhấn phím{' '}
                <kbd className="px-1.5 py-0.5 bg-white rounded border text-xs font-bold">Enter</kbd>).
              </li>
              <li>
                <strong>Lưu ý:</strong> Khi hết giờ, trò chơi chỉ báo{' '}
                <em>"Hết giờ rồi!"</em> chứ <strong>không tự động lộ đáp án</strong>.
              </li>
            </ol>
          </div>

          {/* 2. Phím tắt điều khiển nhanh */}
          <div className="rounded-2xl bg-[#BDE7FF]/35 border-2 border-sky-200 p-4">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-sky-900 mb-2.5">
              <Keyboard className="w-5 h-5 text-sky-600" />
              2. Phím tắt tiện lợi cho Giáo lý viên khi trình chiếu
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between bg-white/90 rounded-xl px-3 py-2 border border-sky-100">
                <span className="font-semibold">Bắt đầu / Tạm dừng giờ</span>
                <kbd className="px-2 py-0.5 rounded bg-slate-100 border font-extrabold text-slate-800">
                  Space
                </kbd>
              </div>
              <div className="flex items-center justify-between bg-white/90 rounded-xl px-3 py-2 border border-sky-100">
                <span className="font-semibold">Công bố đáp án đúng</span>
                <kbd className="px-2 py-0.5 rounded bg-emerald-100 border border-emerald-300 font-extrabold text-emerald-900">
                  Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between bg-white/90 rounded-xl px-3 py-2 border border-sky-100">
                <span className="font-semibold">Chuyển câu tiếp theo</span>
                <kbd className="px-2 py-0.5 rounded bg-slate-100 border font-extrabold text-slate-800">
                  → (Mũi tên phải)
                </kbd>
              </div>
              <div className="flex items-center justify-between bg-white/90 rounded-xl px-3 py-2 border border-sky-100">
                <span className="font-semibold">Quay lại câu trước</span>
                <kbd className="px-2 py-0.5 rounded bg-slate-100 border font-extrabold text-slate-800">
                  ← (Mũi tên trái)
                </kbd>
              </div>
              <div className="flex items-center justify-between bg-white/90 rounded-xl px-3 py-2 border border-sky-100">
                <span className="font-semibold">Đặt lại đồng hồ</span>
                <kbd className="px-2 py-0.5 rounded bg-slate-100 border font-extrabold text-slate-800">
                  R
                </kbd>
              </div>
              <div className="flex items-center justify-between bg-white/90 rounded-xl px-3 py-2 border border-sky-100">
                <span className="font-semibold">Bật / Tắt toàn màn hình</span>
                <kbd className="px-2 py-0.5 rounded bg-slate-100 border font-extrabold text-slate-800">
                  F / Esc
                </kbd>
              </div>
            </div>
          </div>

          {/* 3. Tạo bộ câu hỏi trực tiếp trên trang web */}
          <div className="rounded-2xl bg-[#CFF5D2]/40 border-2 border-emerald-200 p-4">
            <h4 className="flex items-center gap-2 font-extrabold text-emerald-900 mb-1.5 text-base">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              3. Tạo & Soạn câu hỏi trực tiếp ngay trên trang web
            </h4>
            <p className="text-sm leading-relaxed">
              Bấm nút <strong>"Tạo bộ câu hỏi mới"</strong> để nhập câu hỏi và 4 đáp án A, B, C, D trực tiếp trên trang web. Hỗ trợ 2 chế độ tiện lợi: <strong>Soạn từng câu</strong> (có kéo thả đổi thứ tự, xem trước) và <strong>Soạn nhanh cả trang</strong> (liệt kê toàn bộ câu hỏi trên 1 trang để gõ liên tục). Mọi thay đổi đều được lưu tự động trên trình duyệt.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <Button variant="default" size="default" onClick={onClose}>
            <CheckCircle2 className="w-4 h-4" />
            <Sparkles className="w-4 h-4" />
            Đã hiểu, bắt đầu thôi!
          </Button>
        </div>
      </div>
    </div>
  );
};
