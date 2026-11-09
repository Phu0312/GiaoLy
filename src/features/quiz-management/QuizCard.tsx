import React from 'react';
import {
  Play,
  Edit3,
  Copy,
  Trash2,
  Calendar,
  HelpCircle,
} from 'lucide-react';
import { Quiz } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { getCategoryStyle } from '@/utils/themes';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';

interface QuizCardProps {
  quiz: Quiz;
  onPlay: (quiz: Quiz) => void;
  onEdit: (quiz: Quiz) => void;
  onDuplicate: (quiz: Quiz) => void;
  onDeleteRequest: (quiz: Quiz) => void;
}

export const QuizCard: React.FC<QuizCardProps> = ({
  quiz,
  onPlay,
  onEdit,
  onDuplicate,
  onDeleteRequest,
}) => {
  const catStyle = getCategoryStyle(quiz.category);
  const formattedDate = new Date(quiz.updatedAt).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const coverSrc = quiz.coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd;

  return (
    <div className="group relative flex flex-col rounded-3xl border-3 border-slate-200/90 bg-white overflow-hidden shadow-cute hover:shadow-cute-lg transition-shadow duration-200">
      {/* Cover Image Banner */}
      <div className="relative h-40 w-full overflow-hidden bg-[#BDE7FF]/30">
        <img
          src={coverSrc}
          alt={quiz.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Category Badge */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold shadow-sm ${catStyle.bg} ${catStyle.color}`}
          >
            <span>{catStyle.emoji}</span>
            <span>{quiz.category}</span>
          </span>
        </div>

        {/* Question Count Pill */}
        <div className="absolute bottom-3 right-3 rounded-full bg-white/95 backdrop-blur px-3 py-1 text-xs font-black text-slate-800 shadow-sm flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5 text-sky-500" />
          <span>{quiz.questionCount} câu hỏi</span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1.5">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Cập nhật: {formattedDate}
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-600">
            {quiz.recommendedAge || '7–10 tuổi'}
          </span>
        </div>

        <h3 className="text-lg sm:text-xl font-black text-slate-800 line-clamp-2 mb-1.5 group-hover:text-sky-600 transition-colors">
          {quiz.title}
        </h3>

        <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 mb-4 flex-1">
          {quiz.description || 'Cùng các em thiếu nhi học giáo lý qua những câu đố vui bổ ích!'}
        </p>

        {/* Primary Play Button */}
        <Button
          type="button"
          variant="default"
          size="default"
          className="w-full mb-2.5 text-sm sm:text-base"
          onClick={() => onPlay(quiz)}
        >
          <Play className="w-4 h-4 fill-current" />
          Chơi ngay
        </Button>

        {/* Secondary Management Actions: Edit, Duplicate, Delete */}
        <div className="grid grid-cols-3 gap-2">
          <Button
            type="button"
            variant="pastelBlue"
            size="sm"
            onClick={() => onEdit(quiz)}
            className="w-full"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Chỉnh sửa
          </Button>
          <Button
            type="button"
            variant="pastelYellow"
            size="sm"
            onClick={() => onDuplicate(quiz)}
            className="w-full"
          >
            <Copy className="w-3.5 h-3.5" />
            Nhân bản
          </Button>
          <Button
            type="button"
            variant="pastelPink"
            size="sm"
            onClick={() => onDeleteRequest(quiz)}
            className="w-full text-rose-800 hover:bg-rose-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa
          </Button>
        </div>
      </div>
    </div>
  );
};
