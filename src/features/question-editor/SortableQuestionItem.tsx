import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Copy,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { QuestionFormValues, validateQuestionInput } from '@/utils/validation';

export interface EditableQuestionItem extends QuestionFormValues {
  localId: string;
  id?: string;
}

interface SortableQuestionItemProps {
  item: EditableQuestionItem;
  index: number;
  total: number;
  isActive: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onPreview: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export const SortableQuestionItem: React.FC<SortableQuestionItemProps> = ({
  item,
  index,
  total,
  isActive,
  onSelect,
  onDuplicate,
  onDelete,
  onPreview,
  onMoveUp,
  onMoveDown,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.localId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const validation = validateQuestionInput(item);

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group relative flex items-center gap-2.5 rounded-2xl border-2 p-3 cursor-pointer transition-all ${
        isDragging ? 'z-20 opacity-80 shadow-xl bg-sky-50 border-sky-400' : ''
      } ${
        isActive
          ? 'border-sky-500 bg-[#BDE7FF]/35 shadow-sm'
          : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50/80'
      }`}
    >
      {/* Drag Handle */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="cursor-grab active:cursor-grabbing rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
        title="Kéo thả để đổi thứ tự câu hỏi"
        aria-label={`Kéo thả câu hỏi ${index + 1}`}
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* Question Number Badge */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
          isActive
            ? 'bg-sky-600 text-white'
            : 'bg-slate-100 text-slate-700'
        }`}
      >
        {index + 1}
      </div>

      {/* Content Summary */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-extrabold text-slate-800">
          {item.content.trim() || '(Câu hỏi chưa có nội dung)'}
        </p>
        <div className="flex items-center gap-2 mt-0.5 text-[11px] font-bold">
          <span className="text-emerald-700">Đáp án: {item.correctAnswer}</span>
          <span className="text-slate-400">•</span>
          {validation.valid ? (
            <span className="inline-flex items-center gap-0.5 text-emerald-600">
              <CheckCircle2 className="w-3 h-3" /> Hợp lệ
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-rose-600">
              <AlertCircle className="w-3 h-3" /> Thiếu thông tin
            </span>
          )}
        </div>
      </div>

      {/* Quick Item Actions */}
      <div
        className="flex items-center gap-1 opacity-90 group-hover:opacity-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={index === 0}
          onClick={onMoveUp}
          title="Chuyển lên"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={onMoveDown}
          title="Chuyển xuống"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onPreview}
          title="Xem trước câu hỏi"
          className="rounded-lg p-1.5 text-sky-600 hover:bg-sky-100"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          title="Nhân bản câu hỏi"
          className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-100"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Xóa câu hỏi"
          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
