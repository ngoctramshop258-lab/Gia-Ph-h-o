import type { GenealogyData, Member } from '../types/genealogy';
import { formatLunarDate, formatSolarDate } from './lunarCalendar';

/**
 * Strip Vietnamese diacritics for forgiving search
 */
export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'Đ';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Download JSON backup file to Windows computer
 */
export function downloadJsonBackup(data: GenealogyData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gia-pha-ho-dao-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: string | number | undefined): string {
  const str = val === undefined || val === null ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Export member list as Excel-compatible UTF-8 BOM CSV
 */
export function downloadMembersCsv(data: GenealogyData): void {
  const branchMap = new Map(data.meta.branches.map((b) => [b.id, b.name]));
  const memberMap = new Map<string, Member>(data.members.map((m) => [m.id, m]));

  const headers = [
    'Đời',
    'Chi/Nhánh',
    'Họ và tên',
    'Tên húy / Tên tự',
    'Giới tính',
    'Tình trạng',
    'Con ông/bà',
    'Vợ/Chồng',
    'Ngày sinh (Dương)',
    'Ngày sinh (Âm)',
    'Ngày mất (Dương)',
    'Ngày mất (Âm)',
    'Quê quán',
    'Nơi an táng',
    'Nghề nghiệp / Học vị',
    'Tiểu sử',
  ];

  const rows = [...data.members]
    .sort((a, b) => a.generation - b.generation || a.fullName.localeCompare(b.fullName, 'vi'))
    .map((m) => {
      const father = m.fatherId ? memberMap.get(m.fatherId)?.fullName : '';
      const mother = m.motherId ? memberMap.get(m.motherId)?.fullName : '';
      const parents = [father, mother].filter(Boolean).join(' & ');
      const spouses = m.spouseIds
        .map((id) => memberMap.get(id)?.fullName)
        .filter(Boolean)
        .join(', ');

      return [
        m.generation,
        branchMap.get(m.branchId) ?? '',
        m.fullName,
        m.courtesyName ?? '',
        m.gender === 'male' ? 'Nam' : 'Nữ',
        m.status === 'living' ? 'Còn sống' : 'Đã khuất',
        parents,
        spouses,
        formatSolarDate(m.birthSolar),
        m.birthLunar ? formatLunarDate(m.birthLunar) : '',
        m.status === 'deceased' ? formatSolarDate(m.deathSolar) : '',
        m.status === 'deceased' && m.deathLunar ? formatLunarDate(m.deathLunar) : '',
        m.birthPlace ?? '',
        m.burialPlace ?? '',
        m.occupation ?? '',
        m.bio ?? '',
      ].map(escapeCsvCell);
    });

  // Add UTF-8 BOM so Microsoft Excel on Windows displays Vietnamese accents properly
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `danh-sach-gia-pha-ho-dao-${today}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Compress uploaded portrait image to a small data URL suitable for localStorage backup
 */
export function compressPortraitFile(file: File, maxSize = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
