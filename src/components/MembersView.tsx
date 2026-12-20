import { Edit2, FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { GenealogyData, Member, UserRole } from '../types/genealogy';
import { formatLunarDate, formatSolarDate } from '../utils/lunarCalendar';
import { downloadMembersCsv, getInitials, normalizeVietnamese } from '../utils/text';

interface MembersViewProps {
  data: GenealogyData;
  role: UserRole;
  onSelectMember: (member: Member) => void;
  onEditMember: (member: Member) => void;
  onDeleteMember: (member: Member) => void;
  onOpenAddMember: () => void;
}

export function MembersView({
  data,
  role,
  onSelectMember,
  onEditMember,
  onDeleteMember,
  onOpenAddMember,
}: MembersViewProps) {
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [genFilter, setGenFilter] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'all' | 'living' | 'deceased'>('all');

  const branchMap = useMemo(
    () => new Map(data.meta.branches.map((b) => [b.id, b.name])),
    [data.meta.branches]
  );

  const highestGen = useMemo(
    () => data.members.reduce((max, m) => Math.max(max, m.generation), 1),
    [data.members]
  );

  const filteredMembers = useMemo(() => {
    const normQ = normalizeVietnamese(query);
    return data.members
      .filter((m) => {
        if (branchFilter !== 'all' && m.branchId !== branchFilter) return false;
        if (genFilter > 0 && m.generation !== genFilter) return false;
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (!normQ) return true;
        const haystack = normalizeVietnamese(
          `${m.fullName} ${m.courtesyName ?? ''} ${m.birthPlace ?? ''} ${m.residence ?? ''} ${m.occupation ?? ''}`
        );
        return haystack.includes(normQ);
      })
      .sort(
        (a, b) =>
          a.generation - b.generation ||
          (a.birthOrder ?? 99) - (b.birthOrder ?? 99) ||
          a.fullName.localeCompare(b.fullName, 'vi')
      );
  }, [data.members, query, branchFilter, genFilter, statusFilter]);

  const canEdit = role === 'admin' || role === 'editor';
  const canDelete = role === 'admin';

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E0D8C9] pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#78350F]">Sổ danh bạ dòng họ</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
            Danh sách thành viên
          </h1>
          <p className="mt-1 text-sm text-[#57534E] tabular-nums">
            Hiển thị {filteredMembers.length} / {data.members.length} thành viên
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadMembersCsv(data)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Xuất Excel (CSV)
          </button>
          <button
            type="button"
            onClick={onOpenAddMember}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#8C2318] text-[#FBF9F5] text-sm font-medium hover:bg-[#6F1A11] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm thành viên
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên, tên húy, quê quán, nghề nghiệp..."
            className="w-full h-10 pl-9 pr-4 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm text-[#1C1917] placeholder:text-[#8C8376] focus:outline-none focus:border-[#8C2318]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
            aria-label="Lọc chi nhánh"
          >
            <option value="all">Tất cả chi/nhánh</option>
            {data.meta.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={genFilter}
            onChange={(e) => setGenFilter(Number(e.target.value))}
            className="h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
            aria-label="Lọc theo đời"
          >
            <option value={0}>Tất cả các đời</option>
            {Array.from({ length: highestGen }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Đời {g}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-md">
            {(
              [
                ['all', 'Tất cả'],
                ['living', 'Còn sống'],
                ['deceased', 'Đã khuất'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                  statusFilter === val
                    ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Archival Ledger Table */}
      <div className="bg-[#FFFFFF] border border-[#E0D8C9] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0D8C9] bg-[#F7F4EE] text-xs font-medium uppercase tracking-wider text-[#57534E]">
                <th className="py-3.5 px-4">Thành viên</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Đời / Chi</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Sinh / Mất</th>
                <th className="py-3.5 px-4">Quê quán / Cư trú</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Tình trạng</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0D8C9] text-sm">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-[#57534E]">
                    Không tìm thấy thành viên nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => onSelectMember(m)}
                    className="hover:bg-[#FBF9F5] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-[#D4C9B8] bg-[#EFE9DD] shrink-0 flex items-center justify-center">
                          {m.portraitUrl ? (
                            <img
                              src={m.portraitUrl}
                              alt={m.fullName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="font-serif text-xs font-semibold text-[#78350F]">
                              {getInitials(m.fullName)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-serif text-[0.98rem] font-semibold text-[#1C1917] truncate">
                            {m.fullName}
                          </p>
                          <p className="text-xs text-[#57534E] truncate">
                            {m.gender === 'male' ? 'Nam' : 'Nữ'}
                            {m.isSpouseInLaw ? ' · Dâu/Rể' : ''}
                            {m.courtesyName ? ` · ${m.courtesyName}` : ''}
                            {m.occupation ? ` · ${m.occupation}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono text-xs font-medium text-[#1C1917] tabular-nums">
                        Đời {m.generation}
                      </p>
                      <p className="text-xs text-[#57534E]">
                        {branchMap.get(m.branchId)?.replace(/\s*\(.*?\)/g, '') ?? 'Họ Đào'}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono text-xs text-[#1C1917] tabular-nums">
                        Sinh: {formatSolarDate(m.birthSolar)}
                      </p>
                      {m.status === 'deceased' && (
                        <p className="font-mono text-xs text-[#8C2318] tabular-nums">
                          Giỗ: {m.deathLunar ? formatLunarDate(m.deathLunar, false) : formatSolarDate(m.deathSolar)}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[#57534E] max-w-[220px] truncate">
                      {m.status === 'living'
                        ? m.residence || m.birthPlace || '—'
                        : m.burialPlace || m.birthPlace || '—'}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                      <span
                        className={
                          m.status === 'deceased'
                            ? 'text-[#78350F] font-medium'
                            : 'text-[#1E3A2F] font-medium'
                        }
                      >
                        {m.status === 'deceased' ? 'Đã khuất' : 'Còn sống'}
                      </span>
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditMember(m)}
                            className="p-2 rounded text-[#57534E] hover:text-[#8C2318] hover:bg-[#F2EDE4] transition-colors cursor-pointer"
                            title="Chỉnh sửa hồ sơ"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteMember(m)}
                            className="p-2 rounded text-[#57534E] hover:text-[#8C2318] hover:bg-[#F2EDE4] transition-colors cursor-pointer"
                            title="Xóa thành viên"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        {!canEdit && (
                          <button
                            type="button"
                            onClick={() => onSelectMember(m)}
                            className="px-2.5 py-1 text-xs font-medium text-[#8C2318] hover:underline cursor-pointer"
                          >
                            Xem
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
