import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Copy,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { QuestionFormValues, validateQuestionInput } from '@/utils/validation';

export interface EditableQuestionItem extends QuestionFormValues {
  localId: string;
  id?: string;
}

interface SortableQuestionItemProps {
  item: EditableQuestionItem;
  index: number;
  isActive: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export const SortableQuestionItem: React.FC<SortableQuestionItemProps> = ({
  item,
  index,
  isActive,
  onSelect,
  onDuplicate,
  onDelete,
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
      className={`group flex items-center gap-2 rounded-xl border p-2.5 cursor-pointer transition-colors ${
        isDragging ? 'z-20 opacity-85 shadow-lg bg-blue-50 border-blue-400' : ''
      } ${
        isActive
          ? 'border-blue-600 bg-blue-50/70 shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="cursor-grab active:cursor-grabbing rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        title="Kéo thả để đổi thứ tự"
        aria-label={`Kéo thả câu hỏi ${index + 1}`}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
          isActive
            ? 'bg-blue-600 text-white'
            : 'bg-slate-100 text-slate-700'
        }`}
      >
        {index + 1}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs sm:text-sm font-semibold text-slate-900">
          {item.content.trim() || '(Chưa nhập nội dung)'}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-medium">
          <span className="text-slate-500">Đúng: {item.correctAnswer}</span>
          <span className="text-slate-300">•</span>
          {validation.valid ? (
            <span className="inline-flex items-center gap-0.5 text-emerald-600">
              <CheckCircle2 className="w-3 h-3" /> Đủ ý
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-amber-600">
              <AlertCircle className="w-3 h-3" /> Chưa đủ
            </span>
          )}
        </div>
      </div>

      <div
        className="flex items-center gap-0.5 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDuplicate}
          title="Nhân bản câu hỏi"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Xóa câu hỏi"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
