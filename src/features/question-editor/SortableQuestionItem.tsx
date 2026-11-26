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
        isDragging ? 'z-20 opacity-85 shadow-lg bg-[#F5E9D5] border-[#C7A46A]' : ''
      } ${
        isActive
          ? 'border-[#5B4636] bg-[#F5E9D5]/75 shadow-sm'
          : 'border-[#E5D5BE] bg-[#FFFCF7] hover:border-[#C7A46A] hover:bg-[#F5E9D5]/40'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="cursor-grab active:cursor-grabbing rounded p-1 text-[#9A8573] hover:bg-[#F5E9D5] hover:text-[#5B4636]"
        title="Kéo thả để đổi thứ tự"
        aria-label={`Kéo thả câu hỏi ${index + 1}`}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
          isActive
            ? 'bg-[#5B4636] text-[#FFF9EE]'
            : 'bg-[#F5E9D5] text-[#5B4636]'
        }`}
      >
        {index + 1}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs sm:text-sm font-semibold text-[#3D2C1E]">
          {item.content.trim() || '(Chưa nhập nội dung)'}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-medium">
          <span className="text-[#7A6352]">Đúng: {item.correctAnswer}</span>
          <span className="text-[#DECBB2]">•</span>
          {validation.valid ? (
            <span className="inline-flex items-center gap-0.5 text-[#3B6E45]">
              <CheckCircle2 className="w-3 h-3" /> Đủ ý
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-[#9A631A]">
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
          className="rounded-lg p-1.5 text-[#7A6352] hover:bg-[#F5E9D5] hover:text-[#3D2C1E]"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Xóa câu hỏi"
          className="rounded-lg p-1.5 text-[#9A8573] hover:bg-[#EFCBD1]/45 hover:text-[#A63434]"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
