export type Gender = 'male' | 'female';

export type MemberStatus = 'living' | 'deceased';

export type UserRole = 'admin' | 'editor' | 'viewer';

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  leap?: boolean;
}

export interface BranchInfo {
  id: string;
  name: string;
  description: string;
  founderName?: string;
}

export interface Member {
  id: string;
  fullName: string;
  courtesyName?: string; // Tên húy / Tên tự / Pháp danh
  gender: Gender;
  generation: number; // Đời thứ (1, 2, 3...)
  branchId: string; // ID Chi/Nhánh
  status: MemberStatus;
  fatherId?: string;
  motherId?: string;
  spouseIds: string[];
  birthOrder?: number; // Thứ tự con trong gia đình (1: trưởng, 2: thứ...)
  birthSolar?: string; // YYYY-MM-DD hoặc YYYY
  birthLunar?: LunarDate;
  deathSolar?: string; // YYYY-MM-DD hoặc YYYY
  deathLunar?: LunarDate;
  birthPlace?: string;
  residence?: string;
  burialPlace?: string; // Nơi an táng / Mộ phần
  occupation?: string; // Nghề nghiệp / Học vị / Chức sắc
  phone?: string;
  bio?: string;
  portraitUrl?: string;
  isSpouseInLaw?: boolean; // Con dâu / Con rể (từ họ khác về)
  updatedAt: string;
}

export interface ChronicleSection {
  id: string;
  chapterLabel: string; // e.g., "Phần 01"
  title: string;
  subtitle?: string;
  content: string; // Multi-paragraph text separated by blank lines
  pullQuote?: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface ZaloReminderSettings {
  groupName: string;
  defaultLeadDays: 3 | 7 | 14 | 30;
  gatheringNote: string;
  contactPerson?: string;
}

export interface ClanMeta {
  clanName: string; // "Gia Phả họ Đào"
  originPlace: string; // "Làng Đào Xá, Bắc Ninh"
  foundedYear: string; // "Thế kỷ XVIII"
  hallAddress: string;
  patriarchNote: string;
  lastUpdated: string;
  branches: BranchInfo[];
  chronicle: ChronicleSection[];
  tocUoc: { id: string; title: string; detail: string }[];
  zaloSettings?: ZaloReminderSettings;
}

export interface GenealogyData {
  meta: ClanMeta;
  members: Member[];
}

export type ActiveTab = 'overview' | 'tree' | 'members' | 'anniversaries' | 'chronicle';
