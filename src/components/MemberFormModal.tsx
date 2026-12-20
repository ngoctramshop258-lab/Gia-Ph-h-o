import { Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HERITAGE_IMAGES } from '../data/seedData';
import { generateMemberId } from '../services/genealogyStore';
import type { BranchInfo, Gender, Member, MemberStatus } from '../types/genealogy';
import { convertSolarToLunar, parseSolarIso } from '../utils/lunarCalendar';
import { compressPortraitFile } from '../utils/text';

interface MemberFormModalProps {
  isOpen: boolean;
  editingMember: Member | null;
  presetRelation?: { type: 'child'; parent: Member } | { type: 'spouse'; partner: Member } | null;
  allMembers: Member[];
  branches: BranchInfo[];
  onClose: () => void;
  onSave: (member: Member) => void;
}

export function MemberFormModal({
  isOpen,
  editingMember,
  presetRelation,
  allMembers,
  branches,
  onClose,
  onSave,
}: MemberFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [courtesyName, setCourtesyName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [generation, setGeneration] = useState(5);
  const [branchId, setBranchId] = useState(branches[1]?.id ?? branches[0]?.id ?? 'branch-1');
  const [status, setStatus] = useState<MemberStatus>('living');
  const [fatherId, setFatherId] = useState('');
  const [motherId, setMotherId] = useState('');
  const [spouseId, setSpouseId] = useState('');
  const [isSpouseInLaw, setIsSpouseInLaw] = useState(false);
  const [birthOrder, setBirthOrder] = useState<string>('');
  const [birthSolar, setBirthSolar] = useState('');
  const [deathSolar, setDeathSolar] = useState('');
  const [deathLunarDay, setDeathLunarDay] = useState('');
  const [deathLunarMonth, setDeathLunarMonth] = useState('');
  const [deathLunarYear, setDeathLunarYear] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [residence, setResidence] = useState('');
  const [burialPlace, setBurialPlace] = useState('');
  const [occupation, setOccupation] = useState('');
  const [bio, setBio] = useState('');
  const [portraitUrl, setPortraitUrl] = useState('');
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (editingMember) {
      setFullName(editingMember.fullName);
      setCourtesyName(editingMember.courtesyName ?? '');
      setGender(editingMember.gender);
      setGeneration(editingMember.generation);
      setBranchId(editingMember.branchId);
      setStatus(editingMember.status);
      setFatherId(editingMember.fatherId ?? '');
      setMotherId(editingMember.motherId ?? '');
      setSpouseId(editingMember.spouseIds[0] ?? '');
      setIsSpouseInLaw(Boolean(editingMember.isSpouseInLaw));
      setBirthOrder(editingMember.birthOrder ? String(editingMember.birthOrder) : '');
      setBirthSolar(editingMember.birthSolar ?? '');
      setDeathSolar(editingMember.deathSolar ?? '');
      setDeathLunarDay(editingMember.deathLunar?.day ? String(editingMember.deathLunar.day) : '');
      setDeathLunarMonth(editingMember.deathLunar?.month ? String(editingMember.deathLunar.month) : '');
      setDeathLunarYear(editingMember.deathLunar?.year ? String(editingMember.deathLunar.year) : '');
      setBirthPlace(editingMember.birthPlace ?? '');
      setResidence(editingMember.residence ?? '');
      setBurialPlace(editingMember.burialPlace ?? '');
      setOccupation(editingMember.occupation ?? '');
      setBio(editingMember.bio ?? '');
      setPortraitUrl(editingMember.portraitUrl ?? '');
    } else if (presetRelation?.type === 'child') {
      const p = presetRelation.parent;
      setFullName('');
      setCourtesyName('');
      setGender('male');
      setGeneration(p.generation + 1);
      setBranchId(p.branchId === 'branch-main' ? 'branch-1' : p.branchId);
      setStatus('living');
      setFatherId(p.gender === 'male' ? p.id : p.spouseIds[0] ?? '');
      setMotherId(p.gender === 'female' ? p.id : p.spouseIds[0] ?? '');
      setSpouseId('');
      setIsSpouseInLaw(false);
      setBirthOrder('');
      setBirthSolar('');
      setDeathSolar('');
      setDeathLunarDay('');
      setDeathLunarMonth('');
      setDeathLunarYear('');
      setBirthPlace('Đào Xá, Bắc Giang');
      setResidence('');
      setBurialPlace('');
      setOccupation('');
      setBio('');
      setPortraitUrl('');
    } else if (presetRelation?.type === 'spouse') {
      const p = presetRelation.partner;
      setFullName('');
      setCourtesyName('');
      setGender(p.gender === 'male' ? 'female' : 'male');
      setGeneration(p.generation);
      setBranchId(p.branchId);
      setStatus(p.status);
      setFatherId('');
      setMotherId('');
      setSpouseId(p.id);
      setIsSpouseInLaw(true);
      setBirthOrder('');
      setBirthSolar('');
      setDeathSolar('');
      setDeathLunarDay('');
      setDeathLunarMonth('');
      setDeathLunarYear('');
      setBirthPlace('');
      setResidence(p.residence ?? '');
      setBurialPlace(p.burialPlace ?? '');
      setOccupation('');
      setBio('');
      setPortraitUrl('');
    } else {
      setFullName('');
      setCourtesyName('');
      setGender('male');
      setGeneration(6);
      setBranchId('branch-1');
      setStatus('living');
      setFatherId('');
      setMotherId('');
      setSpouseId('');
      setIsSpouseInLaw(false);
      setBirthOrder('');
      setBirthSolar('');
      setDeathSolar('');
      setDeathLunarDay('');
      setDeathLunarMonth('');
      setDeathLunarYear('');
      setBirthPlace('Đào Xá, Bắc Giang');
      setResidence('');
      setBurialPlace('');
      setOccupation('');
      setBio('');
      setPortraitUrl('');
    }
  }, [isOpen, editingMember, presetRelation]);

  if (!isOpen) return null;

  const handleDeathSolarChange = (val: string) => {
    setDeathSolar(val);
    const parsed = parseSolarIso(val);
    if (parsed) {
      const l = convertSolarToLunar(parsed.day, parsed.month, parsed.year);
      setDeathLunarDay(String(l.day));
      setDeathLunarMonth(String(l.month));
      setDeathLunarYear(String(l.year));
    }
  };

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressPortraitFile(file);
      setPortraitUrl(dataUrl);
    } catch {
      setError('Không thể đọc ảnh đã chọn.');
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Vui lòng nhập họ và tên thành viên.');
      return;
    }

    const dDay = parseInt(deathLunarDay, 10);
    const dMonth = parseInt(deathLunarMonth, 10);
    const dYear = parseInt(deathLunarYear, 10);

    const member: Member = {
      id: editingMember?.id ?? generateMemberId(),
      fullName: fullName.trim(),
      courtesyName: courtesyName.trim() || undefined,
      gender,
      generation: Math.max(1, Number(generation) || 1),
      branchId,
      status,
      fatherId: fatherId || undefined,
      motherId: motherId || undefined,
      spouseIds: spouseId ? [spouseId] : [],
      isSpouseInLaw,
      birthOrder: birthOrder ? Number(birthOrder) : undefined,
      birthSolar: birthSolar.trim() || undefined,
      deathSolar: status === 'deceased' ? deathSolar.trim() || undefined : undefined,
      deathLunar:
        status === 'deceased' && dDay >= 1 && dDay <= 30 && dMonth >= 1 && dMonth <= 12
          ? { day: dDay, month: dMonth, year: Number.isNaN(dYear) ? new Date().getFullYear() : dYear }
          : undefined,
      birthPlace: birthPlace.trim() || undefined,
      residence: residence.trim() || undefined,
      burialPlace: status === 'deceased' ? burialPlace.trim() || undefined : undefined,
      occupation: occupation.trim() || undefined,
      bio: bio.trim() || undefined,
      portraitUrl: portraitUrl.trim() || undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onSave(member);
  };

  const maleCandidates = allMembers.filter((m) => m.gender === 'male' && m.id !== editingMember?.id);
  const femaleCandidates = allMembers.filter((m) => m.gender === 'female' && m.id !== editingMember?.id);
  const spouseCandidates = allMembers.filter((m) => m.id !== editingMember?.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#1C1917]/40 backdrop-blur-[1px]" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-[#FBF9F5] border border-[#E0D8C9] rounded-lg shadow-xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#E0D8C9] flex items-center justify-between bg-[#F7F4EE]">
          <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
            {editingMember
              ? `Chỉnh sửa: ${editingMember.fullName}`
              : presetRelation?.type === 'child'
                ? `Thêm con của ${presetRelation.parent.fullName}`
                : presetRelation?.type === 'spouse'
                  ? `Thêm vợ/chồng của ${presetRelation.partner.fullName}`
                  : 'Thêm thành viên mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#57534E] hover:bg-[#E8E0D1] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {error && (
            <p className="p-3 rounded-md bg-[#8C2318]/10 text-[#8C2318] text-xs font-medium">
              {error}
            </p>
          )}

          {/* Portrait row */}
          <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#E0D8C9]">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-[#CFC5B3] bg-[#EFE9DD] flex items-center justify-center shrink-0">
              {portraitUrl ? (
                <img src={portraitUrl} alt="Ảnh chân dung" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-[#57534E]">Chưa có</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Tải ảnh chân dung
              </button>
              <button
                type="button"
                onClick={() => setPortraitUrl(HERITAGE_IMAGES.elderMale)}
                className="px-2.5 py-1.5 rounded-md border border-[#E0D8C9] text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Ảnh cụ ông mẫu
              </button>
              <button
                type="button"
                onClick={() => setPortraitUrl(HERITAGE_IMAGES.elderFemale)}
                className="px-2.5 py-1.5 rounded-md border border-[#E0D8C9] text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Ảnh cụ bà mẫu
              </button>
              {portraitUrl && (
                <button
                  type="button"
                  onClick={() => setPortraitUrl('')}
                  className="px-2.5 py-1.5 text-xs text-[#8C2318] hover:underline cursor-pointer"
                >
                  Xóa ảnh
                </button>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePortraitUpload} className="hidden" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Họ và tên *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="VD: Đào Minh Tuấn"
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] focus:outline-none focus:border-[#8C2318]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Tên húy / Tên tự / Pháp danh</label>
              <input
                type="text"
                value={courtesyName}
                onChange={(e) => setCourtesyName(e.target.value)}
                placeholder="VD: Hiệu Phúc Thiện"
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] focus:outline-none focus:border-[#8C2318]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Giới tính</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
              >
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Đời thứ</label>
              <input
                type="number"
                min={1}
                max={30}
                value={generation}
                onChange={(e) => setGeneration(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Thứ tự con</label>
              <input
                type="number"
                min={1}
                max={20}
                value={birthOrder}
                onChange={(e) => setBirthOrder(e.target.value)}
                placeholder="1, 2..."
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Tình trạng</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MemberStatus)}
                className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
              >
                <option value="living">Còn sống</option>
                <option value="deceased">Đã khuất</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Chi / Nhánh</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 pt-5 text-xs text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isSpouseInLaw}
                onChange={(e) => setIsSpouseInLaw(e.target.checked)}
                className="w-4 h-4 accent-[#8C2318]"
              />
              Là con dâu / con rể (gắn vào vợ/chồng họ Đào)
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#E0D8C9] pt-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Cha</label>
              <select
                value={fatherId}
                onChange={(e) => setFatherId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs"
              >
                <option value="">-- Không chọn --</option>
                {maleCandidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} (Đời {m.generation})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Mẹ</label>
              <select
                value={motherId}
                onChange={(e) => setMotherId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs"
              >
                <option value="">-- Không chọn --</option>
                {femaleCandidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} (Đời {m.generation})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Vợ / Chồng</label>
              <select
                value={spouseId}
                onChange={(e) => setSpouseId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs"
              >
                <option value="">-- Không chọn --</option>
                {spouseCandidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} (Đời {m.generation})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E0D8C9] pt-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Ngày sinh Dương lịch (YYYY-MM-DD hoặc năm)</label>
              <input
                type="text"
                value={birthSolar}
                onChange={(e) => setBirthSolar(e.target.value)}
                placeholder="VD: 1978-08-14 hoặc 1978"
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono text-xs tabular-nums"
              />
            </div>

            {status === 'deceased' && (
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Ngày mất Dương lịch (tự đổi sang Âm)</label>
                <input
                  type="date"
                  value={/^\d{4}-\d{2}-\d{2}$/.test(deathSolar) ? deathSolar : ''}
                  onChange={(e) => handleDeathSolarChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono text-xs tabular-nums"
                />
              </div>
            )}
          </div>

          {status === 'deceased' && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Ngày giỗ (ÂL)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={deathLunarDay}
                  onChange={(e) => setDeathLunarDay(e.target.value)}
                  placeholder="1–30"
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Tháng giỗ (ÂL)</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={deathLunarMonth}
                  onChange={(e) => setDeathLunarMonth(e.target.value)}
                  placeholder="1–12"
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Năm mất (ÂL)</label>
                <input
                  type="number"
                  value={deathLunarYear}
                  onChange={(e) => setDeathLunarYear(e.target.value)}
                  placeholder="VD: 1995"
                  className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Quê quán</label>
              <input
                type="text"
                value={birthPlace}
                onChange={(e) => setBirthPlace(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">
                {status === 'living' ? 'Nơi cư trú hiện tại' : 'Nơi an táng (Mộ phần)'}
              </label>
              <input
                type="text"
                value={status === 'living' ? residence : burialPlace}
                onChange={(e) => (status === 'living' ? setResidence(e.target.value) : setBurialPlace(e.target.value))}
                className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Nghề nghiệp / Học vị / Chức sắc</label>
            <input
              type="text"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Tiểu sử & Ghi chú</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] focus:outline-none focus:border-[#8C2318]"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E0D8C9] bg-[#F7F4EE] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-md bg-[#8C2318] text-[#FBF9F5] text-sm font-medium hover:bg-[#6F1A11] cursor-pointer"
          >
            {editingMember ? 'Lưu thay đổi' : 'Lưu thành viên'}
          </button>
        </div>
      </form>
    </div>
  );
}
