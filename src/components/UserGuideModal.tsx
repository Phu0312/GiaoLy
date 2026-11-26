import React from 'react';
import { BookOpen, Keyboard, Tv, X, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/button';

interface UserGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E14]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#DECBB2] bg-[#FFFCF7] p-6 shadow-storybook-lg space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-[#7A6352] hover:bg-[#F5E9D5] hover:text-[#3D2C1E]"
          aria-label="Đóng hướng dẫn"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7438] mb-1">
            Hướng dẫn nhanh cho Giáo lý viên
          </p>
          <h2
            id="guide-modal-title"
            className="font-serif text-xl font-bold text-[#3D2C1E]"
          >
            Sử dụng Bé Vui Học Giáo Lý trên lớp
          </h2>
        </div>

        <div className="space-y-4 text-[#4A382B] text-sm">
          <div className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-4">
            <h3 className="flex items-center gap-2 font-serif font-bold text-[#3D2C1E] mb-2">
              <Tv className="w-4 h-4 text-[#9A7438]" />
              1. Quy tắc trình chiếu trên lớp
            </h3>
            <ol className="space-y-1.5 list-decimal list-inside">
              <li>
                Chọn bộ câu hỏi tại mục <strong>Chơi ABCD</strong> để bắt đầu Đố vui ABCD. Giáo lý viên chủ động công bố đáp án và chuyển câu.
              </li>
              <li>
                Đọc câu hỏi và mời các em thiếu nhi giơ tay trả lời miệng. Giáo lý viên có thể nhấn chọn tạm phương án em vừa nêu.
              </li>
              <li>
                Khi hết giờ, trò chơi <strong>không tự động lộ đáp án đúng</strong>. Chỉ khi Giáo lý viên nhấn <strong>&ldquo;Hiện đáp án&rdquo;</strong> (hoặc phím{' '}
                <kbd className="px-1.5 py-0.5 bg-[#FFFCF7] border border-[#DECBB2] rounded text-xs font-semibold">
                  Enter
                </kbd>
                ) thì đáp án mới hiện ra.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-4">
            <h3 className="flex items-center gap-2 font-serif font-bold text-[#3D2C1E] mb-2">
              <Keyboard className="w-4 h-4 text-[#3B6E45]" />
              2. Phím tắt điều khiển
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                ['Space', 'Bắt đầu / Tạm dừng đồng hồ'],
                ['Enter', 'Hiện đáp án đúng'],
                ['→ / ←', 'Câu tiếp theo / Câu trước'],
                ['R', 'Đặt lại thời gian'],
                ['F / Esc', 'Toàn màn hình'],
              ].map(([k, desc]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-lg bg-[#FFFCF7] border border-[#DECBB2] px-3 py-1.5"
                >
                  <span>{desc}</span>
                  <kbd className="font-bold text-[#3D2C1E]">{k}</kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-4">
            <h3 className="flex items-center gap-2 font-serif font-bold text-[#3D2C1E] mb-1.5">
              <BookOpen className="w-4 h-4 text-[#9A7438]" />
              3. Thư viện bài học, AI PowerPoint & Sao lưu
            </h3>
            <p className="text-[#5B4636] leading-relaxed">
              Nhập bài học tại <strong>Thư viện bài học</strong> để tạo câu hỏi ABCD hoặc xuất bài trình chiếu PowerPoint (.pptx). Dữ liệu được lưu ngay trên trình duyệt — hãy vào <strong>Sao lưu dữ liệu</strong> để tải tệp JSON dự phòng định kỳ.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#EFE3D2]">
          <Button variant="default" size="default" onClick={onClose}>
            <CheckCircle2 className="w-4 h-4" />
            Đã hiểu
          </Button>
        </div>
      </div>
    </div>
  );
};
