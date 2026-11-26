import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DeleteConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Xóa ngay',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E14]/55 backdrop-blur-sm p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#DECBB2] bg-[#FFFCF7] p-6 shadow-storybook-lg">
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 right-4 rounded-lg bg-[#F5E9D5] p-1.5 text-[#5B4636] hover:bg-[#EAD8BA]"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFCBD1]/65 text-[#A63434] border border-[#DDA8B1]">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h3
            id="delete-confirm-title"
            className="font-serif text-lg sm:text-xl font-bold text-[#3D2C1E] mb-2"
          >
            {title}
          </h3>
          <p className="text-sm text-[#5B4636] mb-6 leading-relaxed">
            {description}
          </p>

          <div className="flex w-full gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onCancel}
            >
              Giữ lại
            </Button>
            <Button
              type="button"
              variant="danger"
              className="flex-1"
              onClick={onConfirm}
            >
              <Trash2 className="w-4 h-4" />
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
