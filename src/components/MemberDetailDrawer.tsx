import { ArrowRightLeft, Edit2, MessageCircle, Trash2, UserPlus, X } from 'lucide-react';
import { useMemo } from 'react';
import type { BranchInfo, Member, UserRole } from '../types/genealogy';
import { formatLunarDate, formatSolarDate, getNextAnniversarySolar } from '../utils/lunarCalendar';
import { getInitials } from '../utils/text';

interface MemberDetailDrawerProps {
  member: Member | null;
  allMembers: Member[];
  branches: BranchInfo[];
  role: UserRole;
  onClose: () => void;
  onSelectMember: (m: Member) => void;
  onEdit: (m: Member) => void;
  onDelete: (m: Member) => void;
  onAddChild: (parent: Member) => void;
  onAddSpouse: (member: Member) => void;
  onOpenKinship: (member: Member) => void;
  onOpenZaloReminder: (memberId: string) => void;
}

export function MemberDetailDrawer({
  member,
  allMembers,
  branches,
  role,
  onClose,
  onSelectMember,
  onEdit,
  onDelete,
  onAddChild,
  onAddSpouse,
  onOpenKinship,
  onOpenZaloReminder,
}: MemberDetailDrawerProps) {
  const byId = useMemo(() => new Map(allMembers.map((m) => [m.id, m])), [allMembers]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);

  if (!member) return null;

  const father = member.fatherId ? byId.get(member.fatherId) : undefined;
  const mother = member.motherId ? byId.get(member.motherId) : undefined;
  const spouses = member.spouseIds.map((id) => byId.get(id)).filter((m): m is Member => Boolean(m));
  const children = allMembers
    .filter((m) => m.fatherId === member.id || m.motherId === member.id)
    .sort((a, b) => (a.birthOrder ?? 99) - (b.birthOrder ?? 99));

  const nextAnniversary =
    member.status === 'deceased' && member.deathLunar
      ? getNextAnniversarySolar(member.deathLunar.day, member.deathLunar.month)
      : null;

  const canEdit = role === 'admin' || role === 'editor';
  const canDelete = role === 'admin';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#1C1917]/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-lg bg-[#FBF9F5] border-l border-[#E0D8C9] h-full overflow-y-auto flex flex-col shadow-xl">
        {/* Top bar */}
        <div className="sticky top-0 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E0D8C9] px-6 py-4 flex items-center justify-between gap-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#78350F]">
            Hồ sơ thành viên · Đời {member.generation}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#57534E] hover:bg-[#F2EDE4] hover:text-[#1C1917] cursor-pointer"
            aria-label="Đóng hồ sơ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 flex-1">
          {/* Identity header */}
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-[#CFC5B3] bg-[#EFE9DD] shrink-0 flex items-center justify-center">
              {member.portraitUrl ? (
                <img
                  src={member.portraitUrl}
                  alt={member.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-2xl font-semibold text-[#78350F]">
                  {getInitials(member.fullName)}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] leading-snug">
                {member.fullName}
              </h2>
              {member.courtesyName && (
                <p className="text-sm font-serif italic text-[#78350F]">{member.courtesyName}</p>
              )}
              <p className="text-xs text-[#57534E]">
                <span>{member.gender === 'male' ? 'Nam' : 'Nữ'}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{branchMap.get(member.branchId) ?? 'Họ Đào'}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className={member.status === 'deceased' ? 'text-[#78350F]' : 'text-[#1E3A2F]'}>
                  {member.status === 'deceased' ? 'Đã khuất' : 'Còn sống'}
                </span>
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(member)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#8C2318] text-[#FBF9F5] text-xs font-medium hover:bg-[#6F1A11] cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Sửa hồ sơ
                </button>
                <button
                  type="button"
                  onClick={() => onAddChild(member)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Thêm con
                </button>
                <button
                  type="button"
                  onClick={() => onAddSpouse(member)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
                >
                  Thêm vợ/chồng
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onOpenKinship(member)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Tra cứu xưng hô
            </button>
            {member.status === 'deceased' && member.deathLunar && (
              <button
                type="button"
                onClick={() => onOpenZaloReminder(member.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#8C2318] hover:border-[#8C2318] cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Nhắc giỗ qua Zalo
              </button>
            )}
          </div>

          {/* Accession Metadata Definition List */}
          <dl className="divide-y divide-[#E0D8C9] border-y border-[#E0D8C9] text-sm">
            <div className="py-3 grid grid-cols-3 gap-2">
              <dt className="text-[#57534E]">Ngày sinh</dt>
              <dd className="col-span-2 font-mono text-xs text-[#1C1917] tabular-nums space-y-0.5">
                <p>{formatSolarDate(member.birthSolar)}</p>
                {member.birthLunar && <p className="text-[#57534E]">{formatLunarDate(member.birthLunar)}</p>}
              </dd>
            </div>

            {member.status === 'deceased' && (
              <div className="py-3 grid grid-cols-3 gap-2">
                <dt className="text-[#57534E]">Ngày mất / Giỗ</dt>
                <dd className="col-span-2 font-mono text-xs space-y-0.5 tabular-nums">
                  {member.deathSolar && <p className="text-[#1C1917]">{formatSolarDate(member.deathSolar)}</p>}
                  {member.deathLunar && (
                    <p className="text-[#8C2318] font-medium">
                      {formatLunarDate(member.deathLunar)}
                    </p>
                  )}
                  {nextAnniversary && (
                    <p className="text-[#57534E]">
                      Giỗ sắp tới: {nextAnniversary.solarText} (còn {nextAnniversary.daysRemaining} ngày)
                    </p>
                  )}
                </dd>
              </div>
            )}

            {member.occupation && (
              <div className="py-3 grid grid-cols-3 gap-2">
                <dt className="text-[#57534E]">Nghề nghiệp</dt>
                <dd className="col-span-2 text-[#1C1917]">{member.occupation}</dd>
              </div>
            )}

            {member.birthPlace && (
              <div className="py-3 grid grid-cols-3 gap-2">
                <dt className="text-[#57534E]">Quê quán</dt>
                <dd className="col-span-2 text-[#1C1917]">{member.birthPlace}</dd>
              </div>
            )}

            {member.status === 'living' && member.residence && (
              <div className="py-3 grid grid-cols-3 gap-2">
                <dt className="text-[#57534E]">Nơi cư trú</dt>
                <dd className="col-span-2 text-[#1C1917]">{member.residence}</dd>
              </div>
            )}

            {member.status === 'deceased' && member.burialPlace && (
              <div className="py-3 grid grid-cols-3 gap-2">
                <dt className="text-[#57534E]">Nơi an táng</dt>
                <dd className="col-span-2 text-[#1C1917]">{member.burialPlace}</dd>
              </div>
            )}
          </dl>

          {/* Biography */}
          {member.bio && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-medium uppercase tracking-wider text-[#78350F]">Tiểu sử & Ghi chép</h3>
              <p className="text-sm leading-relaxed text-[#292524]">{member.bio}</p>
            </div>
          )}

          {/* Family Relations */}
          <div className="space-y-4">
            <h3 className="text-xs font-medium uppercase tracking-wider text-[#78350F]">Quan hệ huyết thống & Hôn nhân</h3>

            {(father || mother) && (
              <div className="space-y-1.5">
                <p className="text-xs text-[#57534E]">Cha / Mẹ</p>
                <div className="flex flex-wrap gap-2">
                  {[father, mother].filter((p): p is Member => Boolean(p)).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectMember(p)}
                      className="px-3 py-1.5 rounded-md border border-[#E0D8C9] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
                    >
                      {p.fullName} (Đời {p.generation})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {spouses.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-[#57534E]">Vợ / Chồng</p>
                <div className="flex flex-wrap gap-2">
                  {spouses.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => onSelectMember(sp)}
                      className="px-3 py-1.5 rounded-md border border-dashed border-[#CFC5B3] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
                    >
                      {sp.fullName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {children.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-[#57534E]">Con cái ({children.length})</p>
                <div className="flex flex-wrap gap-2">
                  {children.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onSelectMember(ch)}
                      className="px-3 py-1.5 rounded-md border border-[#E0D8C9] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
                    >
                      {ch.fullName} (Đời {ch.generation})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Delete */}
        {canDelete && (
          <div className="border-t border-[#E0D8C9] px-6 py-4 bg-[#F7F4EE]">
            <button
              type="button"
              onClick={() => onDelete(member)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C2318] hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa thành viên này khỏi gia phả
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
