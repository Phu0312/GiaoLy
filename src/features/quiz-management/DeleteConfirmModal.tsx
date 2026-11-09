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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="relative w-full max-w-md rounded-3xl border-4 border-rose-200 bg-[#FFFDF7] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 right-4 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h3 id="delete-confirm-title" className="text-xl font-black text-slate-800 mb-2">
            {title}
          </h3>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">{description}</p>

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
