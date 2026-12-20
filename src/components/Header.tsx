import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { ActiveTab, UserRole } from '../types/genealogy';

interface HeaderProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenAddMember: () => void;
  role: UserRole;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'tree', label: 'Cây phả hệ' },
  { id: 'members', label: 'Thành viên' },
  { id: 'anniversaries', label: 'Lịch giỗ' },
  { id: 'chronicle', label: 'Phả ký' },
];

export function Header({ activeTab, onChangeTab, onOpenAddMember, role }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E0D8C9]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('overview')}
          className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] hover:text-[#8C2318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Gia Phả họ Đào
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#8C2318] font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#8C2318]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAddMember}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md bg-[#8C2318] text-[#FBF9F5] hover:bg-[#6F1A11] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={role === 'viewer' ? 'Chuyển sang quyền Trưởng tộc để thêm thành viên' : 'Thêm thành viên mới vào gia phả'}
          >
            Thêm thành viên
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-md text-[#1C1917] hover:bg-[#F2EDE4] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Sheet */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E0D8C9] bg-[#FBF9F5] px-5 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChangeTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#F2EDE4] text-[#8C2318] font-semibold'
                    : 'text-[#57534E] hover:bg-[#F2EDE4]/60 hover:text-[#1C1917]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E0D8C9]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAddMember();
              }}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-md bg-[#8C2318] text-[#FBF9F5] hover:bg-[#6F1A11] transition-colors"
            >
              Thêm thành viên
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
