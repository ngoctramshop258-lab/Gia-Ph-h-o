import type { BranchInfo, Member, ZaloReminderSettings } from '../types/genealogy';
import {
  getCanChiYear,
  getNextAnniversarySolar,
  LUNAR_MONTH_NAMES,
} from './lunarCalendar';

export interface AnniversaryItem {
  member: Member;
  next: ReturnType<typeof getNextAnniversarySolar>;
}

/**
 * Format a respectful Vietnamese Zalo reminder message for a single death anniversary
 */
export function buildSingleAnniversaryMessage(
  item: AnniversaryItem,
  branches: BranchInfo[],
  hallAddress: string,
  settings: ZaloReminderSettings
): string {
  const { member, next } = item;
  const branchName = branches.find((b) => b.id === member.branchId)?.name ?? 'Họ Đào';
  const lunar = member.deathLunar!;
  const dd = String(lunar.day).padStart(2, '0');
  const mm = String(lunar.month).padStart(2, '0');
  const titlePrefix = member.generation <= 2 ? 'cụ ' : member.generation === 3 ? 'ông/bà ' : '';
  const courtesy = member.courtesyName ? ` (${member.courtesyName})` : '';
  const whenLine =
    next.daysRemaining === 0
      ? 'Hôm nay là ngày giỗ!'
      : next.daysRemaining === 1
        ? 'Ngày mai là ngày giỗ.'
        : `Còn ${next.daysRemaining} ngày nữa đến ngày giỗ.`;

  const lines = [
    `[THÔNG BÁO NGÀY GIỖ - ${settings.groupName.toUpperCase()}]`,
    '',
    `Kính gửi con cháu dòng họ Đào,`,
    `Xin trân trọng nhắc lịch giỗ ${titlePrefix}${member.fullName}${courtesy} — Đời ${member.generation} (${branchName}).`,
    '',
    `• Ngày giỗ Âm lịch: ${dd}/${mm} (${LUNAR_MONTH_NAMES[lunar.month - 1]})`,
    `• Ngày Dương lịch năm nay: ${next.solarText} (năm ${getCanChiYear(next.lunarYear)})`,
    `• Lưu ý: ${whenLine}`,
  ];

  if (member.burialPlace) {
    lines.push(`• Nơi an táng: ${member.burialPlace}`);
  }
  if (hallAddress) {
    lines.push(`• Địa điểm dâng hương: ${hallAddress}`);
  }
  if (settings.gatheringNote.trim()) {
    lines.push('', settings.gatheringNote.trim());
  }
  if (settings.contactPerson?.trim()) {
    lines.push(`Liên hệ xác nhận: ${settings.contactPerson.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Format a consolidated Vietnamese Zalo message for all upcoming anniversaries within N days
 */
export function buildBatchAnniversaryMessage(
  items: AnniversaryItem[],
  leadDays: number,
  branches: BranchInfo[],
  hallAddress: string,
  settings: ZaloReminderSettings
): string {
  const branchMap = new Map(branches.map((b) => [b.id, b.name.replace(/\s*\(.*?\)/g, '')]));

  if (items.length === 0) {
    return `[THÔNG BÁO - ${settings.groupName.toUpperCase()}]\n\nTrong ${leadDays} ngày tới hiện không có ngày giỗ nào của dòng họ Đào.`;
  }

  const lines = [
    `[LỊCH GIỖ SẮP TỚI - ${settings.groupName.toUpperCase()}]`,
    `Tổng hợp các ngày giỗ trong ${leadDays} ngày tới:`,
    '',
  ];

  items.forEach(({ member, next }, idx) => {
    const lunar = member.deathLunar!;
    const dd = String(lunar.day).padStart(2, '0');
    const mm = String(lunar.month).padStart(2, '0');
    const branch = branchMap.get(member.branchId) ?? 'Họ Đào';
    const rem =
      next.daysRemaining === 0
        ? 'Hôm nay'
        : next.daysRemaining === 1
          ? 'Ngày mai'
          : `Còn ${next.daysRemaining} ngày`;
    lines.push(
      `${idx + 1}. ${member.fullName} (Đời ${member.generation} · ${branch})`,
      `   Giỗ: ${dd}/${mm} ÂL → ${next.solarText} DL (${rem})`
    );
  });

  if (hallAddress) {
    lines.push('', `Địa điểm dâng hương: ${hallAddress}`);
  }
  if (settings.gatheringNote.trim()) {
    lines.push(settings.gatheringNote.trim());
  }
  if (settings.contactPerson?.trim()) {
    lines.push(`Liên hệ: ${settings.contactPerson.trim()}`);
  }

  return lines.join('\n');
}

function formatIcsDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Generate standard .ics calendar file with VALARM alerts (3 days & 1 day before)
 * Compatible with Windows Calendar, Outlook, Google Calendar, and Apple Calendar.
 */
export function downloadAnniversaryIcs(
  items: AnniversaryItem[],
  clanName: string,
  hallAddress: string,
  leadDays: number = 3
): void {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gia Pha Ho Dao//Lich Gio//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`Lịch giỗ ${clanName}`)}`,
  ];

  for (const { member, next } of items) {
    const start = next.solarDate;
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    const lunar = member.deathLunar!;
    const dd = String(lunar.day).padStart(2, '0');
    const mm = String(lunar.month).padStart(2, '0');
    const summary = `Giỗ ${member.fullName} (Đời ${member.generation} - ${dd}/${mm} ÂL)`;
    const description = [
      `Ngày giỗ Âm lịch: ${dd}/${mm} (${LUNAR_MONTH_NAMES[lunar.month - 1]})`,
      `Ngày Dương lịch: ${next.solarText}`,
      member.burialPlace ? `Nơi an táng: ${member.burialPlace}` : '',
      hallAddress ? `Nhà thờ tổ: ${hallAddress}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:giaphahodao-${member.id}-${start.getFullYear()}@giapha.local`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${formatIcsDate(start)}`,
      `DTEND;VALUE=DATE:${formatIcsDate(end)}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      hallAddress ? `LOCATION:${escapeIcsText(hallAddress)}` : '',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `TRIGGER:-P${leadDays}D`,
      `DESCRIPTION:${escapeIcsText(`Nhắc trước ${leadDays} ngày: ${summary}`)}`,
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      `DESCRIPTION:${escapeIcsText(`Ngày mai: ${summary}`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  const content = lines.filter(Boolean).join('\r\n');
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const tag = items.length === 1 ? items[0].member.id : 'ca-nam';
  a.download = `lich-gio-ho-dao-${tag}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Copy reminder message safely to clipboard with fallback
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
