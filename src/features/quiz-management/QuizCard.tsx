import React from 'react';
import {
  Play,
  Edit3,
  Copy,
  Trash2,
  MoreHorizontal,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react';
import { Quiz } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PopoverMenu } from '@/components/ui/popover-menu';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';

interface QuizCardProps {
  quiz: Quiz;
  onPlay: (quiz: Quiz) => void;
  onChooseGameMode?: (quiz: Quiz) => void;
  onEdit: (quiz: Quiz) => void;
  onDuplicate: (quiz: Quiz) => void;
  onDeleteRequest: (quiz: Quiz) => void;
  onExportExcel?: (quiz: Quiz) => void;
  onExportJson?: (quiz: Quiz) => void;
}

export const QuizCard: React.FC<QuizCardProps> = ({
  quiz,
  onPlay,
  onEdit,
  onDuplicate,
  onDeleteRequest,
  onExportExcel,
  onExportJson,
}) => {
  const formattedDate = new Date(quiz.updatedAt).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const coverSrc = quiz.coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd;

  return (
    <div className="group relative flex flex-col rounded-2xl border border-[#E5D5BE] bg-[#FFFCF7] shadow-storybook hover:border-[#C7A46A] transition-all duration-150">
      {/* Storybook 16:9 Cover */}
      <div className="relative h-36 w-full overflow-hidden rounded-t-2xl bg-[#F5E9D5] border-b border-[#EFE3D2]">
        <img
          src={coverSrc}
          alt={quiz.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute top-2.5 left-2.5">
          <Badge
            variant="neutral"
            className="bg-[#FFFCF7]/95 backdrop-blur border-[#DFCCB2] shadow-sm"
          >
            {quiz.category}
          </Badge>
        </div>
        <div className="absolute bottom-2.5 right-2.5">
          <span className="rounded-lg bg-[#3D2C1E]/80 backdrop-blur px-2 py-0.5 text-[11px] font-semibold text-[#FFF9EE]">
            {quiz.questionCount} câu
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-serif text-base font-bold text-[#3D2C1E] line-clamp-2 leading-snug mb-1 group-hover:text-[#9A7438] transition-colors">
          {quiz.title}
        </h3>

        <p className="text-xs text-[#7A6352] mb-4 flex-1">
          Cập nhật {formattedDate} • {quiz.recommendedAge || '7–10 tuổi'}
        </p>

        {/* Action Footer */}
        <div className="flex items-center gap-2 pt-3 border-t border-[#EFE3D2]">
          <Button
            type="button"
            variant="default"
            size="sm"
            className="flex-1"
            onClick={() => onPlay(quiz)}
          >
            <Play className="w-3.5 h-3.5 fill-current text-[#F5DE9B]" />
            Chơi ABCD
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit(quiz)}
            title="Chỉnh sửa bộ câu hỏi"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#5B4636]" />
            Sửa
          </Button>

          <PopoverMenu
            align="right"
            position="top"
            trigger={
              <button
                type="button"
                aria-label={`Tùy chọn bộ câu hỏi ${quiz.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636] hover:bg-[#F5E9D5] transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            }
          >
            {(close) => (
              <div className="space-y-0.5 text-xs font-medium text-[#4A382B]">
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onEdit(quiz);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#7A6352]" />
                  Chỉnh sửa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onDuplicate(quiz);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                >
                  <Copy className="w-3.5 h-3.5 text-[#7A6352]" />
                  Nhân bản
                </button>
                {onExportExcel && (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onExportExcel(quiz);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B6E45]" />
                    Xuất Excel (.xlsx)
                  </button>
                )}
                {onExportJson && (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onExportJson(quiz);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                  >
                    <FileJson className="w-3.5 h-3.5 text-[#9A7438]" />
                    Xuất JSON
                  </button>
                )}
                <div className="my-1 border-t border-[#EFE3D2]" />
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onDeleteRequest(quiz);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-[#A63434] hover:bg-[#EFCBD1]/40 text-left"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa
                </button>
              </div>
            )}
          </PopoverMenu>
        </div>
      </div>
    </div>
  );
};
