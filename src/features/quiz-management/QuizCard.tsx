import React from 'react';
import {
  Play,
  Edit3,
  Copy,
  Trash2,
  MoreHorizontal,
  Gamepad2,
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
  onChooseGameMode,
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
    <div className="group flex flex-col rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-sm hover:border-slate-300 hover:shadow-md transition-all duration-150">
      {/* Clean 16:9 Cover */}
      <div className="relative h-36 w-full overflow-hidden bg-slate-100">
        <img
          src={coverSrc}
          alt={quiz.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-2.5 left-2.5">
          <Badge variant="neutral" className="bg-white/95 backdrop-blur border-slate-200/80 shadow-sm">
            {quiz.category}
          </Badge>
        </div>
        <div className="absolute bottom-2.5 right-2.5">
          <span className="rounded-md bg-slate-900/75 backdrop-blur px-2 py-0.5 text-[11px] font-semibold text-white">
            {quiz.questionCount} câu
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold text-slate-900 line-clamp-2 leading-snug mb-1 group-hover:text-blue-700 transition-colors">
          {quiz.title}
        </h3>

        <p className="text-xs text-slate-500 mb-4 flex-1">
          Cập nhật {formattedDate} • {quiz.recommendedAge || '7–10 tuổi'}
        </p>

        {/* Clean Action Footer: Primary Play + Choose Mode + Overflow Menu */}
        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="default"
            size="sm"
            className="flex-1"
            onClick={() => onPlay(quiz)}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Chơi ngay
          </Button>

          {onChooseGameMode && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid={`choose-mode-btn-${quiz.id}`}
              onClick={() => onChooseGameMode(quiz)}
              title="Chọn trò chơi khác cho bộ câu hỏi này"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-blue-600" />
              Chọn trò chơi
            </Button>
          )}

          <PopoverMenu
            align="right"
            position="bottom"
            trigger={
              <button
                type="button"
                aria-label={`Tùy chọn bộ câu hỏi ${quiz.title}`}
                className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            }
          >
            {(close) => (
              <div className="space-y-0.5 text-xs font-medium text-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onEdit(quiz);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-slate-100 text-left"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                  Chỉnh sửa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onDuplicate(quiz);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-slate-100 text-left"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  Nhân bản
                </button>
                {onExportExcel && (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onExportExcel(quiz);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-slate-100 text-left"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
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
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-slate-100 text-left"
                  >
                    <FileJson className="w-3.5 h-3.5 text-blue-600" />
                    Xuất JSON
                  </button>
                )}
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onDeleteRequest(quiz);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-rose-600 hover:bg-rose-50 text-left"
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
