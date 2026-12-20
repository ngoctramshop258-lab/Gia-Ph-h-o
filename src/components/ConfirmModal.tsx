import { X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#1C1917]/40 backdrop-blur-[1px]" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-md bg-[#FBF9F5] border border-[#E0D8C9] rounded-lg shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E0D8C9] flex items-center justify-between bg-[#F7F4EE]">
          <h3 className="font-serif text-lg font-semibold text-[#1C1917]">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded text-[#57534E] hover:bg-[#E8E0D1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">
          <p className="text-sm leading-relaxed text-[#57534E]">{message}</p>
        </div>
        <div className="px-5 py-3.5 border-t border-[#E0D8C9] bg-[#F7F4EE] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-md text-xs font-medium text-[#FBF9F5] cursor-pointer ${
              danger ? 'bg-[#8C2318] hover:bg-[#6F1A11]' : 'bg-[#1C1917] hover:bg-[#292524]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
