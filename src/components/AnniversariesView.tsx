import { ArrowRightLeft, CalendarDays, CalendarPlus, MessageCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { GenealogyData, Member } from '../types/genealogy';
import { computeKinship } from '../utils/kinship';
import {
  convertLunarToSolar,
  convertSolarToLunar,
  formatLunarDate,
  getCanChiYear,
  getNextAnniversarySolar,
  LUNAR_MONTH_NAMES,
} from '../utils/lunarCalendar';

import { downloadAnniversaryIcs } from '../utils/zaloReminder';

interface AnniversariesViewProps {
  data: GenealogyData;
  onSelectMember: (member: Member) => void;
  onOpenZaloReminder: (memberId?: string) => void;
  initialKinshipMemberId?: string;
}

export function AnniversariesView({
  data,
  onSelectMember,
  onOpenZaloReminder,
  initialKinshipMemberId,
}: AnniversariesViewProps) {
  const [branchFilter, setBranchFilter] = useState('all');
  const [solarInput, setSolarInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [lunarDay, setLunarDay] = useState(12);
  const [lunarMonth, setLunarMonth] = useState(11);
  const [lunarYear, setLunarYear] = useState(() => new Date().getFullYear());
  const [convertMode, setConvertMode] = useState<'s2l' | 'l2s'>('s2l');

  const sortedMembers = useMemo(
    () =>
      [...data.members].sort(
        (a, b) => a.generation - b.generation || a.fullName.localeCompare(b.fullName, 'vi')
      ),
    [data.members]
  );

  const [personAId, setPersonAId] = useState<string>(
    () => initialKinshipMemberId || sortedMembers.find((m) => m.generation >= 5)?.id || sortedMembers[0]?.id || ''
  );
  const [personBId, setPersonBId] = useState<string>(
    () => sortedMembers.find((m) => m.generation === 4)?.id || sortedMembers[1]?.id || ''
  );

  useEffect(() => {
    if (initialKinshipMemberId) {
      setPersonAId(initialKinshipMemberId);
    }
  }, [initialKinshipMemberId]);

  const branchMap = useMemo(
    () => new Map(data.meta.branches.map((b) => [b.id, b.name])),
    [data.meta.branches]
  );

  const today = useMemo(() => new Date(), []);

  const anniversaries = useMemo(() => {
    return data.members
      .filter((m) => m.status === 'deceased' && m.deathLunar)
      .filter((m) => branchFilter === 'all' || m.branchId === branchFilter)
      .map((m) => {
        const next = getNextAnniversarySolar(m.deathLunar!.day, m.deathLunar!.month, today);
        return { member: m, next };
      })
      .sort((a, b) => a.next.daysRemaining - b.next.daysRemaining);
  }, [data.members, branchFilter, today]);

  const byLunarMonth = useMemo(() => {
    const groups = new Map<number, typeof anniversaries>();
    for (const item of anniversaries) {
      const month = item.member.deathLunar!.month;
      const arr = groups.get(month) ?? [];
      arr.push(item);
      groups.set(month, arr);
    }
    return Array.from(groups.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([month, items]) => ({
        month,
        items: items.sort((a, b) => a.member.deathLunar!.day - b.member.deathLunar!.day),
      }));
  }, [anniversaries]);

  const convertedOutput = useMemo(() => {
    if (convertMode === 's2l') {
      const parts = solarInput.split('-').map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
      const l = convertSolarToLunar(parts[2], parts[1], parts[0]);
      return formatLunarDate(l, true);
    }
    const s = convertLunarToSolar(lunarDay, lunarMonth, lunarYear, false);
    if (!s.year) return 'Ngày âm không hợp lệ';
    return `${String(s.day).padStart(2, '0')}/${String(s.month).padStart(2, '0')}/${s.year} Dương lịch`;
  }, [convertMode, solarInput, lunarDay, lunarMonth, lunarYear]);

  const kinship = useMemo(() => {
    if (!personAId || !personBId) return null;
    return computeKinship(personAId, personBId, data.members);
  }, [personAId, personBId, data.members]);

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-8 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E0D8C9] pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#78350F]">Âm lịch Việt Nam (UTC+7)</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
            Lịch giỗ & Tra cứu xưng hô
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Tự động quy đổi ngày giỗ Âm lịch sang ngày Dương lịch năm nay để con cháu dễ nhớ và thu xếp lễ giỗ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
            aria-label="Lọc ngày giỗ theo chi"
          >
            <option value="all">Tất cả các chi</option>
            {data.meta.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              downloadAnniversaryIcs(
                anniversaries,
                data.meta.clanName,
                data.meta.hallAddress,
                data.meta.zaloSettings?.defaultLeadDays ?? 3
              )
            }
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors whitespace-nowrap cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            Tải lịch (.ics)
          </button>

          <button
            type="button"
            onClick={() => onOpenZaloReminder()}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-[#8C2318] text-[#FBF9F5] text-xs font-medium hover:bg-[#6F1A11] transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            Nhắc giỗ qua Zalo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Grouped Annual Death Anniversary Calendar */}
        <div className="lg:col-span-7 space-y-8">
          {byLunarMonth.length === 0 ? (
            <div className="p-8 text-center border border-[#E0D8C9] rounded-lg bg-[#FFFFFF] text-sm text-[#57534E]">
              Chưa có dữ liệu ngày giỗ Âm lịch cho chi đã chọn.
            </div>
          ) : (
            byLunarMonth.map(({ month, items }) => (
              <section key={month} className="space-y-3">
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] border-b border-[#E0D8C9] pb-2 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#8C2318]" />
                  {LUNAR_MONTH_NAMES[month - 1]} (Tháng {month} Âm lịch)
                </h2>
                <div className="divide-y divide-[#E0D8C9]">
                  {items.map(({ member, next }) => (
                    <div
                      key={member.id}
                      onClick={() => onSelectMember(member)}
                      className="py-3.5 px-2 -mx-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-[#F2EDE4]/55 rounded-md transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-lg font-medium text-[#1C1917]">{member.fullName}</p>
                        <p className="text-xs text-[#57534E]">
                          Đời {member.generation} · {branchMap.get(member.branchId)?.replace(/\s*\(.*?\)/g, '')}
                          {member.burialPlace ? ` · Mộ tại: ${member.burialPlace}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="sm:text-right">
                          <p className="font-mono text-sm font-medium text-[#8C2318] tabular-nums">
                            {String(member.deathLunar!.day).padStart(2, '0')}/{String(member.deathLunar!.month).padStart(2, '0')} ÂL
                            <span className="text-[#57534E] font-normal"> → {next.solarText}</span>
                          </p>
                          <p className="text-xs text-[#57534E] tabular-nums">
                            {next.daysRemaining === 0
                              ? 'Hôm nay là ngày giỗ'
                              : `Còn ${next.daysRemaining} ngày (năm ${getCanChiYear(next.lunarYear)})`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenZaloReminder(member.id);
                          }}
                          className="p-2 rounded-md border border-[#E0D8C9] bg-[#FFFFFF] text-[#57534E] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
                          title={`Soạn tin nhắn Zalo nhắc giỗ ${member.fullName}`}
                          aria-label={`Soạn tin nhắn Zalo nhắc giỗ ${member.fullName}`}
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Right: Kinship Calculator & Lunar Converter */}
        <div className="lg:col-span-5 space-y-8">
          {/* Vietnamese Kinship Calculator */}
          <section className="bg-[#FFFFFF] border border-[#E0D8C9] rounded-lg p-6 space-y-5">
            <div className="flex items-start gap-3">
              <ArrowRightLeft className="w-5 h-5 text-[#8C2318] mt-0.5 shrink-0" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1C1917]">Tra cứu xưng hô trong họ</h2>
                <p className="mt-1 text-sm text-[#57534E]">
                  Chọn 2 thành viên bất kỳ để tự động tính vai vế theo đúng cây gia phả.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Người A</label>
                <select
                  value={personAId}
                  onChange={(e) => setPersonAId(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
                >
                  {sortedMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} (Đời {m.generation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Người B</label>
                <select
                  value={personBId}
                  onChange={(e) => setPersonBId(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
                >
                  {sortedMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} (Đời {m.generation})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {kinship && (
              <div className="border-t border-[#E0D8C9] pt-4 space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-[#57534E]">A gọi B là</p>
                    <p className="mt-1 font-serif text-lg font-semibold text-[#8C2318]">
                      {kinship.callFromAToB}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#57534E]">B gọi A là</p>
                    <p className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                      {kinship.callFromBToA}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#57534E]">
                  {kinship.description}
                </p>
              </div>
            )}
          </section>

          {/* Offline Solar <-> Lunar Date Converter */}
          <section className="bg-[#FFFFFF] border border-[#E0D8C9] rounded-lg p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">Đổi ngày Âm ↔ Dương</h2>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2EDE4] rounded-md">
              <button
                type="button"
                onClick={() => setConvertMode('s2l')}
                className={`py-2 text-xs font-medium rounded cursor-pointer transition-colors ${
                  convertMode === 's2l'
                    ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Dương → Âm
              </button>
              <button
                type="button"
                onClick={() => setConvertMode('l2s')}
                className={`py-2 text-xs font-medium rounded cursor-pointer transition-colors ${
                  convertMode === 'l2s'
                    ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Âm → Dương
              </button>
            </div>

            {convertMode === 's2l' ? (
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Chọn ngày Dương lịch</label>
                <input
                  type="date"
                  value={solarInput}
                  onChange={(e) => setSolarInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-sm font-mono text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
                />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">Ngày ÂL</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={lunarDay}
                    onChange={(e) => setLunarDay(Math.min(30, Math.max(1, Number(e.target.value))))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">Tháng ÂL</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={lunarMonth}
                    onChange={(e) => setLunarMonth(Math.min(12, Math.max(1, Number(e.target.value))))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">Năm ÂL</label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={lunarYear}
                    onChange={(e) => setLunarYear(Number(e.target.value))}
                    className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FBF9F5] text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            )}

            <div className="border-t border-[#E0D8C9] pt-3">
              <p className="text-xs text-[#57534E]">Kết quả quy đổi</p>
              <p className="mt-1 font-mono text-sm font-medium text-[#8C2318] tabular-nums">
                {convertedOutput}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
