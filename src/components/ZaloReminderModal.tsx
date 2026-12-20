import { CalendarPlus, Check, Copy, ExternalLink, MessageCircle, Share2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { GenealogyData, Member, ZaloReminderSettings } from '../types/genealogy';
import { getNextAnniversarySolar } from '../utils/lunarCalendar';
import {
  buildBatchAnniversaryMessage,
  buildSingleAnniversaryMessage,
  copyTextToClipboard,
  downloadAnniversaryIcs,
  type AnniversaryItem,
} from '../utils/zaloReminder';

interface ZaloReminderModalProps {
  isOpen: boolean;
  data: GenealogyData;
  initialMemberId?: string;
  onClose: () => void;
  onSaveSettings: (settings: ZaloReminderSettings) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_SETTINGS: ZaloReminderSettings = {
  groupName: 'Nhóm Zalo Gia Tộc Họ Đào',
  defaultLeadDays: 7,
  gatheringNote: 'Kính mong các gia đình thu xếp thời gian về dâng hương tại Nhà thờ tổ đúng giờ.',
  contactPerson: '',
};

export function ZaloReminderModal({
  isOpen,
  data,
  initialMemberId,
  onClose,
  onSaveSettings,
  onNotify,
}: ZaloReminderModalProps) {
  const savedSettings = data.meta.zaloSettings ?? DEFAULT_SETTINGS;

  const [mode, setMode] = useState<'single' | 'batch' | 'settings'>(
    initialMemberId ? 'single' : 'batch'
  );
  const [selectedId, setSelectedId] = useState<string>(initialMemberId ?? '');
  const [leadDays, setLeadDays] = useState<3 | 7 | 14 | 30>(savedSettings.defaultLeadDays);
  const [groupName, setGroupName] = useState(savedSettings.groupName);
  const [gatheringNote, setGatheringNote] = useState(savedSettings.gatheringNote);
  const [contactPerson, setContactPerson] = useState(savedSettings.contactPerson ?? '');
  const [customMessage, setCustomMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const allAnniversaries: AnniversaryItem[] = useMemo(() => {
    const today = new Date();
    return data.members
      .filter((m): m is Member => m.status === 'deceased' && Boolean(m.deathLunar))
      .map((m) => ({
        member: m,
        next: getNextAnniversarySolar(m.deathLunar!.day, m.deathLunar!.month, today),
      }))
      .sort((a, b) => a.next.daysRemaining - b.next.daysRemaining);
  }, [data.members]);

  useEffect(() => {
    if (!isOpen) return;
    const s = data.meta.zaloSettings ?? DEFAULT_SETTINGS;
    setGroupName(s.groupName);
    setLeadDays(s.defaultLeadDays);
    setGatheringNote(s.gatheringNote);
    setContactPerson(s.contactPerson ?? '');
    setCopied(false);

    if (initialMemberId && allAnniversaries.some((x) => x.member.id === initialMemberId)) {
      setMode('single');
      setSelectedId(initialMemberId);
    } else {
      setMode('batch');
      setSelectedId(allAnniversaries[0]?.member.id ?? '');
    }
  }, [isOpen, initialMemberId, data.meta.zaloSettings, allAnniversaries]);

  const draftSettings: ZaloReminderSettings = useMemo(
    () => ({
      groupName: groupName.trim() || DEFAULT_SETTINGS.groupName,
      defaultLeadDays: leadDays,
      gatheringNote,
      contactPerson,
    }),
    [groupName, leadDays, gatheringNote, contactPerson]
  );

  const batchItems = useMemo(
    () => allAnniversaries.filter((x) => x.next.daysRemaining <= leadDays),
    [allAnniversaries, leadDays]
  );

  const selectedItem = useMemo(
    () => allAnniversaries.find((x) => x.member.id === selectedId) ?? allAnniversaries[0],
    [allAnniversaries, selectedId]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'single' && selectedItem) {
      setCustomMessage(
        buildSingleAnniversaryMessage(
          selectedItem,
          data.meta.branches,
          data.meta.hallAddress,
          draftSettings
        )
      );
    } else if (mode === 'batch') {
      setCustomMessage(
        buildBatchAnniversaryMessage(
          batchItems,
          leadDays,
          data.meta.branches,
          data.meta.hallAddress,
          draftSettings
        )
      );
    }
    setCopied(false);
  }, [isOpen, mode, selectedItem, batchItems, leadDays, data.meta.branches, data.meta.hallAddress, draftSettings]);

  if (!isOpen) return null;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(customMessage);
    if (ok) {
      setCopied(true);
      onNotify('Đã sao chép lời nhắc giỗ — hãy dán (Ctrl+V) vào nhóm Zalo họ Đào.');
      window.setTimeout(() => setCopied(false), 2600);
    } else {
      onNotify('Không sao chép tự động được, bạn vui lòng bôi đen và nhấn Ctrl+C.');
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: `Nhắc ngày giỗ - ${data.meta.clanName}`,
        text: customMessage,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const handleSavePrefs = () => {
    onSaveSettings(draftSettings);
    onNotify('Đã lưu cấu hình mẫu lời nhắc Zalo.');
  };

  const handleExportIcs = () => {
    const target = mode === 'single' && selectedItem ? [selectedItem] : allAnniversaries;
    if (target.length === 0) {
      onNotify('Chưa có ngày giỗ Âm lịch nào để tạo file lịch.');
      return;
    }
    downloadAnniversaryIcs(target, data.meta.clanName, data.meta.hallAddress, Math.min(leadDays, 7));
    onNotify(`Đã tải file lịch nhắc giỗ (${target.length} sự kiện) — mở bằng Outlook/Google Calendar.`);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#1C1917]/40 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-[#FBF9F5] border border-[#E0D8C9] rounded-lg shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E0D8C9] flex items-center justify-between bg-[#F7F4EE]">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 text-[#8C2318]" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                Nhắc nhở ngày giỗ qua Zalo
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#57534E] hover:bg-[#E8E0D1] cursor-pointer"
            aria-label="Đóng cửa sổ nhắc giỗ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Segmented Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-[#E0D8C9] bg-[#FBF9F5]">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-md">
            {(
              [
                ['batch', 'Tổng hợp sắp tới'],
                ['single', 'Nhắc 1 ngày giỗ'],
                ['settings', 'Mẫu lời nhắc & Tự động hóa'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                  mode === id
                    ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm flex-1">
          {mode !== 'settings' ? (
            <>
              {/* Selector Controls */}
              {mode === 'single' ? (
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                    Chọn ngày giỗ muốn gửi nhắc nhở
                  </label>
                  <select
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
                  >
                    {allAnniversaries.map(({ member, next }) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName} (Đời {member.generation}) — {String(member.deathLunar!.day).padStart(2, '0')}/{String(member.deathLunar!.month).padStart(2, '0')} ÂL → {next.solarText} ({next.daysRemaining === 0 ? 'Hôm nay' : `còn ${next.daysRemaining} ngày`})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#57534E]">Tổng hợp trong:</span>
                    {([3, 7, 14, 30] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setLeadDays(d)}
                        className={`px-3 py-1.5 rounded-md border text-xs font-medium tabular-nums cursor-pointer transition-colors ${
                          leadDays === d
                            ? 'border-[#8C2318] bg-[#8C2318]/5 text-[#8C2318]'
                            : 'border-[#D4C9B8] bg-[#FFFFFF] text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {d} ngày
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[#57534E] tabular-nums">
                    Có <strong className="text-[#1C1917]">{batchItems.length}</strong> ngày giỗ sắp tới
                  </p>
                </div>
              )}

              {/* Message Composer Preview */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#57534E]">
                  Nội dung tin nhắn (có thể chỉnh sửa trước khi dán vào Zalo)
                </label>
                <textarea
                  rows={10}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="w-full p-4 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm leading-relaxed text-[#1C1917] font-sans focus:outline-none focus:border-[#8C2318]"
                />
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#8C2318] text-[#FBF9F5] text-xs font-medium hover:bg-[#6F1A11] transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Đã sao chép lời nhắc' : 'Sao chép lời nhắc'}
                </button>

                <a
                  href="https://chat.zalo.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void copyTextToClipboard(customMessage);
                    onNotify('Đã sao chép tin nhắn! Hãy dán (Ctrl+V) vào nhóm Zalo họ Đào.');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Sao chép & Mở Zalo Web
                </a>

                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    Chia sẻ
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExportIcs}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4" />
                  {mode === 'single' ? 'Thêm vào Lịch (.ics)' : 'Tải lịch giỗ cả năm (.ics)'}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">
                    Tên nhóm Zalo dòng họ
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] focus:outline-none focus:border-[#8C2318]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Nhắc trước mặc định
                    </label>
                    <select
                      value={leadDays}
                      onChange={(e) => setLeadDays(Number(e.target.value) as 3 | 7 | 14 | 30)}
                      className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
                    >
                      <option value={3}>3 ngày trước lễ giỗ</option>
                      <option value={7}>7 ngày trước lễ giỗ</option>
                      <option value={14}>14 ngày trước lễ giỗ</option>
                      <option value={30}>30 ngày trước lễ giỗ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Người liên hệ xác nhận
                    </label>
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="VD: Bác Đào Đình Nam (Thư ký họ)"
                      className="w-full h-10 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">
                    Lời nhắn mặc định cuối thông báo
                  </label>
                  <textarea
                    rows={3}
                    value={gatheringNote}
                    onChange={(e) => setGatheringNote(e.target.value)}
                    className="w-full p-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] focus:outline-none focus:border-[#8C2318]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  className="px-4 py-2 rounded-md bg-[#8C2318] text-[#FBF9F5] text-xs font-medium hover:bg-[#6F1A11] cursor-pointer"
                >
                  Lưu mẫu lời nhắc
                </button>
              </div>

              <div className="border-t border-[#E0D8C9] pt-5 space-y-2.5">
                <h3 className="font-serif text-base font-semibold text-[#1C1917]">
                  Về gửi tin nhắn tự động qua Zalo OA / ZNS
                </h3>
                <p className="text-xs leading-relaxed text-[#57534E]">
                  Hiện tại ứng dụng hỗ trợ <strong>soạn sẵn & sao chép gửi vào nhóm Zalo miễn phí ngay lập tức</strong>, đồng thời xuất file lịch <strong>.ics</strong> để điện thoại và máy tính Windows tự đổ chuông nhắc trước 1–3 ngày.
                </p>
                <p className="text-xs leading-relaxed text-[#57534E]">
                  Nếu sau này dòng họ muốn hệ thống <strong>tự động gửi tin nhắn mà không cần bấm</strong>, cần đăng ký tài khoản <strong>Zalo Official Account (OA) / ZNS</strong> tại Zalo Developers và cấu hình máy chủ backend để giữ khóa bảo mật OA an toàn.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
