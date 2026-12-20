import { SEED_GENEALOGY } from '../data/seedData';
import type { GenealogyData, Member, UserRole } from '../types/genealogy';

const STORAGE_KEY = 'gia_pha_ho_dao_data_v1';
const ROLE_KEY = 'gia_pha_ho_dao_demo_role_v1';

export function loadGenealogyData(): GenealogyData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_GENEALOGY;
    const parsed = JSON.parse(raw) as GenealogyData;
    if (!parsed || !parsed.meta || !Array.isArray(parsed.members)) {
      return SEED_GENEALOGY;
    }
    return parsed;
  } catch {
    return SEED_GENEALOGY;
  }
}

export function saveGenealogyData(data: GenealogyData): void {
  try {
    const updated: GenealogyData = {
      ...data,
      meta: {
        ...data.meta,
        lastUpdated: new Date().toISOString().slice(0, 10),
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Không thể lưu dữ liệu vào bộ nhớ trình duyệt:', err);
  }
}

export function loadDemoRole(): UserRole {
  try {
    const raw = window.localStorage.getItem(ROLE_KEY);
    if (raw === 'admin' || raw === 'editor' || raw === 'viewer') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'admin';
}

export function saveDemoRole(role: UserRole): void {
  try {
    window.localStorage.setItem(ROLE_KEY, role);
  } catch {
    // ignore
  }
}

/**
 * Maintain bidirectional spouseIds consistency when adding or updating a member
 */
export function upsertMemberWithRelations(
  members: Member[],
  nextMember: Member
): Member[] {
  const exists = members.some((m) => m.id === nextMember.id);
  const oldMember = members.find((m) => m.id === nextMember.id);
  const oldSpouses = new Set(oldMember?.spouseIds ?? []);
  const newSpouses = new Set(nextMember.spouseIds);

  let updatedList = exists
    ? members.map((m) => (m.id === nextMember.id ? nextMember : m))
    : [...members, nextMember];

  // Add reciprocal links
  updatedList = updatedList.map((m) => {
    if (m.id === nextMember.id) return m;
    if (newSpouses.has(m.id) && !m.spouseIds.includes(nextMember.id)) {
      return { ...m, spouseIds: [...m.spouseIds, nextMember.id] };
    }
    if (oldSpouses.has(m.id) && !newSpouses.has(m.id)) {
      return { ...m, spouseIds: m.spouseIds.filter((sid) => sid !== nextMember.id) };
    }
    return m;
  });

  return updatedList;
}

/**
 * Safely remove a member and detach references from spouses/children
 */
export function removeMemberWithRelations(
  members: Member[],
  memberId: string
): Member[] {
  return members
    .filter((m) => m.id !== memberId)
    .map((m) => ({
      ...m,
      fatherId: m.fatherId === memberId ? undefined : m.fatherId,
      motherId: m.motherId === memberId ? undefined : m.motherId,
      spouseIds: m.spouseIds.filter((sid) => sid !== memberId),
    }));
}

export function generateMemberId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
