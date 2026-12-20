import { MonitorDown, X } from 'lucide-react';

interface WindowsInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WindowsInstallModal({ isOpen, onClose }: WindowsInstallModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#1C1917]/40 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-[#FBF9F5] border border-[#E0D8C9] rounded-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0D8C9] flex items-center justify-between bg-[#F7F4EE]">
          <div className="flex items-center gap-2">
            <MonitorDown className="w-5 h-5 text-[#8C2318]" />
            <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
              Cài Gia Phả họ Đào lên Windows
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#57534E] hover:bg-[#E8E0D1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm text-[#292524] leading-relaxed">
          <p className="text-[#57534E]">
            Ứng dụng đã tích hợp chuẩn <strong>Desktop PWA</strong>, cho phép cài trực tiếp thành một cửa sổ phần mềm độc lập trên Windows (có biểu tượng ngoài Desktop và thanh Taskbar, dùng được cả khi không có mạng).
          </p>

          <div className="border-t border-[#E0D8C9] pt-4 space-y-3">
            <div>
              <p className="font-semibold text-[#1C1917]">Trên Microsoft Edge (khuyên dùng trên Windows)</p>
              <p className="text-xs text-[#57534E] mt-1">
                1. Mở ứng dụng ở tab trình duyệt riêng (không trong khung nhúng).<br />
                2. Nhấn biểu tượng menu <strong>···</strong> (góc phải trên) → <strong>Apps (Ứng dụng)</strong> → <strong>Install this site as an app</strong>.<br />
                3. Đặt tên <strong>Gia Phả họ Đào</strong> → chọn <strong>Install</strong>.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#1C1917]">Trên Google Chrome</p>
              <p className="text-xs text-[#57534E] mt-1">
                1. Nhìn bên phải thanh địa chỉ nhấn biểu tượng <strong>Cài đặt ứng dụng</strong> (màn hình có mũi tên xuống).<br />
                2. Xác nhận <strong>Install (Cài đặt)</strong> để tạo lối tắt ngoài Desktop.
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E0D8C9] bg-[#F7F4EE] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-[#8C2318] text-[#FBF9F5] text-xs font-medium hover:bg-[#6F1A11] cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
