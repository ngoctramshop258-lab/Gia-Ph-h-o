import { ArrowRight, Download, FileSpreadsheet, GitBranch, MessageCircle, MonitorDown, Shield, Upload } from 'lucide-react';
import { useRef } from 'react';
import { HERITAGE_IMAGES } from '../data/seedData';
import type { ActiveTab, GenealogyData, Member, UserRole } from '../types/genealogy';
import {
  convertSolarToLunar,
  getCanChiYear,
  getNextAnniversarySolar,
  LUNAR_MONTH_NAMES,
} from '../utils/lunarCalendar';
import { downloadJsonBackup, downloadMembersCsv } from '../utils/text';

interface OverviewViewProps {
  data: GenealogyData;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  onNavigate: (tab: ActiveTab) => void;
  onSelectMember: (member: Member) => void;
  onImportJson: (raw: string) => void;
  onTriggerInstall: () => void;
  onOpenZaloReminder: (memberId?: string) => void;
  isPWAInstallable: boolean;
  isPWAInstalled: boolean;
}

const ROLE_LABELS: Record<UserRole, { name: string; desc: string }> = {
  admin: { name: 'Trưởng tộc', desc: 'Toàn quyền thêm, sửa, xóa và quản lý phả ký' },
  editor: { name: 'Thư ký họ', desc: 'Được phép thêm và chỉnh sửa hồ sơ thành viên' },
  viewer: { name: 'Thành viên xem', desc: 'Chỉ xem cây phả hệ, lịch giỗ và tra cứu' },
};

export function OverviewView({
  data,
  role,
  onChangeRole,
  onNavigate,
  onSelectMember,
  onImportJson,
  onTriggerInstall,
  onOpenZaloReminder,
  isPWAInstallable,
  isPWAInstalled,
}: OverviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date();
  const todayLunar = convertSolarToLunar(today.getDate(), today.getMonth() + 1, today.getFullYear());
  const branchMap = new Map(data.meta.branches.map((b) => [b.id, b.name]));

  // Metrics
  const totalMembers = data.members.length;
  const maxGeneration = data.members.reduce((max, m) => Math.max(max, m.generation), 1);
  const livingCount = data.members.filter((m) => m.status === 'living').length;

  const upcomingAnniversaries = data.members
    .filter((m) => m.status === 'deceased' && m.deathLunar)
    .map((m) => {
      const next = getNextAnniversarySolar(m.deathLunar!.day, m.deathLunar!.month, today);
      return { member: m, next };
    })
    .sort((a, b) => a.next.daysRemaining - b.next.daysRemaining);

  const within30Days = upcomingAnniversaries.filter((x) => x.next.daysRemaining <= 30).length;
  const topAnniversaries = upcomingAnniversaries.slice(0, 5);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-8 md:py-12 space-y-12">
      {/* Asymmetric Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wider uppercase text-[#78350F]">
              <span>{data.meta.originPlace}</span>
              <span aria-hidden="true">·</span>
              <span>{data.meta.foundedYear}</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold leading-[1.12] tracking-tight text-[#1C1917]">
              Gia phả dòng tộc họ Đào
            </h1>

            <p className="text-base sm:text-[1.0625rem] leading-relaxed text-[#57534E] max-w-[60ch]">
              {data.meta.patriarchNote} Bản số hóa lưu giữ cây phả hệ nhiều đời, hồ sơ từng thành viên, lịch giỗ quy đổi Âm–Dương và tư liệu phả ký dùng trực tiếp trên máy tính Windows.
            </p>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#57534E] border-t border-[#E0D8C9] pt-5">
              <span>Hôm nay:</span>
              <span className="font-mono text-[#1C1917] tabular-nums">
                {String(today.getDate()).padStart(2, '0')}/{String(today.getMonth() + 1).padStart(2, '0')}/{today.getFullYear()} Dương lịch
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#8C2318] tabular-nums">
                {String(todayLunar.day).padStart(2, '0')}/{String(todayLunar.month).padStart(2, '0')} {LUNAR_MONTH_NAMES[todayLunar.month - 1]} năm {getCanChiYear(todayLunar.year)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-8">
            <button
              type="button"
              onClick={() => onNavigate('tree')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#8C2318] text-[#FBF9F5] text-sm font-medium hover:bg-[#6F1A11] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GitBranch className="w-4 h-4" />
              Xem cây phả hệ
            </button>

            {!isPWAInstalled && (
              <button
                type="button"
                onClick={onTriggerInstall}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-[#1C1917] text-sm font-medium hover:border-[#8C2318] hover:text-[#8C2318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MonitorDown className="w-4 h-4" />
                {isPWAInstallable ? 'Cài đặt lên Windows' : 'Hướng dẫn cài trên Windows'}
              </button>
            )}
          </div>
        </div>

        <figure className="lg:col-span-6 flex flex-col">
          <div className="relative overflow-hidden rounded-lg border border-[#E0D8C9] bg-[#F2EDE4] aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[360px]">
            <img
              src={HERITAGE_IMAGES.ancestralHall}
              alt="Nhà thờ tổ dòng họ Đào"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <figcaption className="mt-2.5 text-xs text-[#57534E] font-serif italic">
            Nhà thờ tổ họ Đào — {data.meta.hallAddress} (ảnh minh họa kiến trúc từ đường Bắc Bộ).
          </figcaption>
        </figure>
      </section>

      {/* Full-width 4-Column Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#E0D8C9] divide-y lg:divide-y-0 lg:divide-x divide-[#E0D8C9]">
        <div className="py-6 pr-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#57534E]">Tổng thành viên</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] tabular-nums">{totalMembers}</p>
          <p className="mt-1 text-xs text-[#57534E] tabular-nums">{livingCount} người còn sống · {totalMembers - livingCount} cụ đã khuất</p>
        </div>
        <div className="py-6 lg:px-6 pl-4 sm:pl-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#57534E]">Số đời ghi nhận</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] tabular-nums">{maxGeneration} đời</p>
          <p className="mt-1 text-xs text-[#57534E]">Từ cụ Thủy tổ đến thế hệ hiện tại</p>
        </div>
        <div className="py-6 pr-6 lg:px-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#57534E]">Chi / nhánh</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] tabular-nums">{data.meta.branches.length}</p>
          <p className="mt-1 text-xs text-[#57534E] truncate">Đại Tông, Chi Giáp, Chi Ất</p>
        </div>
        <div className="py-6 pl-4 sm:pl-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#57534E]">Ngày giỗ 30 ngày tới</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#8C2318] tabular-nums">{within30Days}</p>
          <p className="mt-1 text-xs text-[#57534E]">Quy đổi tự động Âm → Dương lịch</p>
        </div>
      </section>

      {/* Main Two-Column Archival Content */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left: Upcoming Anniversaries Ledger */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-end justify-between border-b border-[#E0D8C9] pb-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#78350F]">Nhắc lịch hiếu lễ</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">Ngày giỗ sắp tới</h2>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onOpenZaloReminder()}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8C2318] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Nhắc qua Zalo
              </button>
              <button
                type="button"
                onClick={() => onNavigate('anniversaries')}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#57534E] hover:text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Xem cả năm
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#E0D8C9]">
            {topAnniversaries.map(({ member, next }) => (
              <button
                key={member.id}
                type="button"
                onClick={() => onSelectMember(member)}
                className="w-full py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-[#F2EDE4]/55 px-2 -mx-2 rounded-md transition-colors cursor-pointer"
              >
                <div>
                  <p className="font-serif text-lg font-medium text-[#1C1917]">{member.fullName}</p>
                  <p className="mt-0.5 text-xs text-[#57534E]">
                    <span>Đời {member.generation}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{branchMap.get(member.branchId) ?? 'Họ Đào'}</span>
                    {member.courtesyName && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{member.courtesyName}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="font-mono text-sm font-medium text-[#8C2318] tabular-nums">
                    {String(member.deathLunar!.day).padStart(2, '0')}/{String(member.deathLunar!.month).padStart(2, '0')} ÂL
                    <span className="text-[#57534E] font-normal"> → {next.solarText}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#57534E] tabular-nums">
                    {next.daysRemaining === 0
                      ? 'Hôm nay là ngày giỗ'
                      : `Còn ${next.daysRemaining} ngày`}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Role Preview + Backup Controls */}
        <div className="lg:col-span-5 space-y-8">
          {/* Role Switcher (Preview of Option 2 RBAC) */}
          <div className="bg-[#FFFFFF] border border-[#E0D8C9] rounded-lg p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-[#8C2318] mt-0.5 shrink-0" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1C1917]">Xem thử phân quyền</h2>
                <p className="mt-1 text-sm text-[#57534E]">
                  Mô phỏng các vai trò trong Phương án 2 khi nhiều người trong họ cùng sử dụng gia phả.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2EDE4] rounded-md">
              {(['admin', 'editor', 'viewer'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onChangeRole(r)}
                  className={`py-2 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    role === r
                      ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {ROLE_LABELS[r].name}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#57534E]">
              Quyền hiện tại: <strong className="text-[#1C1917]">{ROLE_LABELS[role].name}</strong> — {ROLE_LABELS[role].desc}.
            </p>
          </div>

          {/* Windows Data Backup & Export */}
          <div className="bg-[#FFFFFF] border border-[#E0D8C9] rounded-lg p-6 space-y-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">Sao lưu & Xuất file Excel</h2>
              <p className="mt-1 text-sm text-[#57534E]">
                Lưu dự phòng toàn bộ gia phả về máy tính Windows hoặc mở danh sách thành viên bằng Microsoft Excel.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => downloadJsonBackup(data)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Sao lưu JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Khôi phục JSON
              </button>
              <button
                type="button"
                onClick={() => downloadMembersCsv(data)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Xuất Excel (CSV)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <p className="text-xs text-[#57534E] tabular-nums">
              Cập nhật gần nhất: {data.meta.lastUpdated} · Dữ liệu demo đang lưu cục bộ trên trình duyệt này.
            </p>
          </div>
        </div>
      </section>

      {/* Editorial Feature Preview */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center border-t border-[#E0D8C9] pt-10">
        <div className="md:col-span-5">
          <div className="overflow-hidden rounded-lg border border-[#E0D8C9] aspect-[4/3] bg-[#F2EDE4]">
            <img
              src={HERITAGE_IMAGES.genealogyBook}
              alt="Sách gia phả cổ họ Đào"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        <div className="md:col-span-7 space-y-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#78350F]">Phả ký & Tộc ước</p>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
            Lưu truyền nguồn cội qua từng thế hệ
          </h2>
          <p className="text-base leading-relaxed text-[#57534E] max-w-[60ch]">
            Ngoài sơ đồ cây phả hệ, ứng dụng dành riêng không gian trang trọng để lưu giữ lời Phả ký, 4 điều Tộc ước của dòng họ Đào và công cụ tự động tra cứu cách xưng hô giữa hai thành viên bất kỳ.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('chronicle')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8C2318] hover:underline cursor-pointer"
          >
            Đọc Phả ký & Tộc ước
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
