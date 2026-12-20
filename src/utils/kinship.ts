import type { Member } from '../types/genealogy';

export interface KinshipResult {
  callFromAToB: string; // A gọi B là gì
  callFromBToA: string; // B gọi A là gì
  description: string;
  commonAncestorName?: string;
  generationDiff: number; // B.generation - A.generation (positive means B is younger generation)
  pathNames: string[];
}

function getAncestorsMap(memberId: string, membersById: Map<string, Member>): Map<string, number> {
  const distances = new Map<string, number>();
  const queue: { id: string; dist: number }[] = [{ id: memberId, dist: 0 }];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (distances.has(curr.id)) continue;
    distances.set(curr.id, curr.dist);
    const m = membersById.get(curr.id);
    if (!m) continue;
    if (m.fatherId && membersById.has(m.fatherId)) {
      queue.push({ id: m.fatherId, dist: curr.dist + 1 });
    }
    if (m.motherId && membersById.has(m.motherId)) {
      queue.push({ id: m.motherId, dist: curr.dist + 1 });
    }
  }
  return distances;
}

function isOlderThan(a: Member, b: Member): boolean {
  if (a.birthOrder && b.birthOrder && a.fatherId && a.fatherId === b.fatherId) {
    return a.birthOrder < b.birthOrder;
  }
  const ya = a.birthSolar ? parseInt(a.birthSolar.slice(0, 4), 10) : a.birthLunar?.year;
  const yb = b.birthSolar ? parseInt(b.birthSolar.slice(0, 4), 10) : b.birthLunar?.year;
  if (ya && yb && ya !== yb) {
    return ya < yb;
  }
  return (a.birthOrder ?? 99) <= (b.birthOrder ?? 99);
}

/**
 * Determine Vietnamese traditional kinship terms within the family tree
 */
export function computeKinship(
  memberAId: string,
  memberBId: string,
  members: Member[]
): KinshipResult | null {
  const byId = new Map(members.map((m) => [m.id, m]));
  const a = byId.get(memberAId);
  const b = byId.get(memberBId);
  if (!a || !b) return null;

  if (a.id === b.id) {
    return {
      callFromAToB: 'Bản thân',
      callFromBToA: 'Bản thân',
      description: 'Hai lựa chọn đều là cùng một thành viên.',
      generationDiff: 0,
      pathNames: [a.fullName],
    };
  }

  // Direct spouse
  if (a.spouseIds.includes(b.id) || b.spouseIds.includes(a.id)) {
    return {
      callFromAToB: b.gender === 'male' ? 'Chồng' : 'Vợ',
      callFromBToA: a.gender === 'male' ? 'Chồng' : 'Vợ',
      description: 'Quan hệ hôn nhân trực tiếp (vợ chồng).',
      generationDiff: 0,
      pathNames: [a.fullName, b.fullName],
    };
  }

  // Helper to resolve blood kinship (including mapping spouse-in-law back to lineage partner)
  const ancA = getAncestorsMap(a.id, byId);
  const ancB = getAncestorsMap(b.id, byId);

  let bestAncestorId: string | null = null;
  let bestDistA = Infinity;
  let bestDistB = Infinity;

  for (const [id, dA] of ancA.entries()) {
    if (ancB.has(id)) {
      const dB = ancB.get(id)!;
      if (dA + dB < bestDistA + bestDistB) {
        bestDistA = dA;
        bestDistB = dB;
        bestAncestorId = id;
      }
    }
  }

  if (!bestAncestorId) {
    // Try resolving via spouse if one or both are spouse-in-law
    const genDiff = b.generation - a.generation;
    return {
      callFromAToB:
        genDiff < 0
          ? b.gender === 'male'
            ? 'Bậc trên (ông/chú/bác)'
            : 'Bậc trên (bà/cô/bác)'
          : genDiff > 0
            ? 'Con cháu đời sau'
            : 'Người cùng thế hệ (thông gia / dâu rể)',
      callFromBToA:
        genDiff > 0
          ? a.gender === 'male'
            ? 'Bậc trên (ông/chú/bác)'
            : 'Bậc trên (bà/cô/bác)'
          : genDiff < 0
            ? 'Con cháu đời sau'
            : 'Người cùng thế hệ (thông gia / dâu rể)',
      description: `Hai thành viên cách nhau ${Math.abs(genDiff)} đời; có thể liên kết qua quan hệ hôn nhân.`,
      generationDiff: genDiff,
      pathNames: [a.fullName, b.fullName],
    };
  }

  const lca = byId.get(bestAncestorId)!;
  const genDiff = b.generation - a.generation; // <0: B is older gen, >0: B is younger gen

  // Direct ancestor / descendant
  if (bestDistA === 0) {
    const labelB =
      bestDistB === 1
        ? b.gender === 'male'
          ? 'Con trai'
          : 'Con gái'
        : bestDistB === 2
          ? 'Cháu'
          : bestDistB === 3
            ? 'Chắt'
            : 'Chút / Hậu duệ';
    const labelA =
      bestDistB === 1
        ? a.gender === 'male'
          ? 'Cha (Bố)'
          : 'Mẹ'
        : bestDistB === 2
          ? a.gender === 'male'
            ? 'Ông nội / Ông ngoại'
            : 'Bà nội / Bà ngoại'
          : bestDistB === 3
            ? a.gender === 'male'
              ? 'Cụ ông'
              : 'Cụ bà'
            : a.gender === 'male'
              ? 'Tiên tổ / Kỵ ông'
              : 'Tiên tổ / Kỵ bà';
    return {
      callFromAToB: labelB,
      callFromBToA: labelA,
      description: `Quan hệ trực hệ: ${a.fullName} là bậc trên trực tiếp cách ${bestDistB} đời so với ${b.fullName}.`,
      commonAncestorName: lca.fullName,
      generationDiff: genDiff,
      pathNames: [a.fullName, b.fullName],
    };
  }

  if (bestDistB === 0) {
    const labelA =
      bestDistA === 1
        ? a.gender === 'male'
          ? 'Con trai'
          : 'Con gái'
        : bestDistA === 2
          ? 'Cháu'
          : bestDistA === 3
            ? 'Chắt'
            : 'Chút / Hậu duệ';
    const labelB =
      bestDistA === 1
        ? b.gender === 'male'
          ? 'Cha (Bố)'
          : 'Mẹ'
        : bestDistA === 2
          ? b.gender === 'male'
            ? 'Ông nội / Ông ngoại'
            : 'Bà nội / Bà ngoại'
          : bestDistA === 3
            ? b.gender === 'male'
              ? 'Cụ ông'
              : 'Cụ bà'
            : b.gender === 'male'
              ? 'Tiên tổ / Kỵ ông'
              : 'Tiên tổ / Kỵ bà';
    return {
      callFromAToB: labelB,
      callFromBToA: labelA,
      description: `Quan hệ trực hệ: ${b.fullName} là bậc trên trực tiếp cách ${bestDistA} đời so với ${a.fullName}.`,
      commonAncestorName: lca.fullName,
      generationDiff: genDiff,
      pathNames: [b.fullName, a.fullName],
    };
  }

  // Same generation (siblings or cousins)
  if (bestDistA === bestDistB) {
    const isSiblings = bestDistA === 1;
    const bOlder = isOlderThan(b, a);
    const suffix = isSiblings ? 'ruột' : 'họ';
    return {
      callFromAToB: bOlder
        ? b.gender === 'male'
          ? `Anh ${suffix}`
          : `Chị ${suffix}`
        : `Em ${suffix}`,
      callFromBToA: bOlder
        ? `Em ${suffix}`
        : a.gender === 'male'
          ? `Anh ${suffix}`
          : `Chị ${suffix}`,
      description: isSiblings
        ? `Anh chị em ruột cùng cha mẹ (${lca.fullName}).`
        : `Anh chị em họ cùng chung tổ tiên ${lca.fullName} (cách ${bestDistA} đời).`,
      commonAncestorName: lca.fullName,
      generationDiff: 0,
      pathNames: [a.fullName, lca.fullName, b.fullName],
    };
  }

  // Uncle/Aunt - Nephew/Niece (diff 1)
  const diff = bestDistB - bestDistA;
  if (diff === -1) {
    // B is 1 generation older than A
    const bOlderSide = b.branchId === a.branchId && b.birthOrder && b.birthOrder === 1;
    const titleB =
      b.gender === 'male'
        ? bOlderSide || bestDistA >= 3
          ? 'Bác / Chú'
          : 'Chú / Bác trai'
        : bOlderSide
          ? 'Bác gái / Cô'
          : 'Cô / Bác gái';
    return {
      callFromAToB: titleB,
      callFromBToA: 'Cháu',
      description: `${b.fullName} ở vai trên 1 đời, cùng chung tổ tiên ${lca.fullName}.`,
      commonAncestorName: lca.fullName,
      generationDiff: genDiff,
      pathNames: [a.fullName, lca.fullName, b.fullName],
    };
  }

  if (diff === 1) {
    const aOlderSide = a.branchId === b.branchId && a.birthOrder && a.birthOrder === 1;
    const titleA =
      a.gender === 'male'
        ? aOlderSide || bestDistB >= 3
          ? 'Bác / Chú'
          : 'Chú / Bác trai'
        : aOlderSide
          ? 'Bác gái / Cô'
          : 'Cô / Bác gái';
    return {
      callFromAToB: 'Cháu',
      callFromBToA: titleA,
      description: `${a.fullName} ở vai trên 1 đời, cùng chung tổ tiên ${lca.fullName}.`,
      commonAncestorName: lca.fullName,
      generationDiff: genDiff,
      pathNames: [a.fullName, lca.fullName, b.fullName],
    };
  }

  // Grand-uncle / Grand-nephew or higher
  if (diff < -1) {
    const absDiff = Math.abs(diff);
    return {
      callFromAToB:
        absDiff === 2
          ? b.gender === 'male'
            ? 'Ông chú / Ông bác'
            : 'Bà cô / Bà bác'
          : b.gender === 'male'
            ? 'Cụ ông họ'
            : 'Cụ bà họ',
      callFromBToA: absDiff === 2 ? 'Cháu' : 'Chắt họ',
      description: `Cùng chung tổ tiên ${lca.fullName}; ${b.fullName} ở trên ${absDiff} đời.`,
      commonAncestorName: lca.fullName,
      generationDiff: genDiff,
      pathNames: [a.fullName, lca.fullName, b.fullName],
    };
  }

  const absDiff = Math.abs(diff);
  return {
    callFromAToB: absDiff === 2 ? 'Cháu' : 'Chắt họ',
    callFromBToA:
      absDiff === 2
        ? a.gender === 'male'
          ? 'Ông chú / Ông bác'
          : 'Bà cô / Bà bác'
        : a.gender === 'male'
          ? 'Cụ ông họ'
          : 'Cụ bà họ',
    description: `Cùng chung tổ tiên ${lca.fullName}; ${a.fullName} ở trên ${absDiff} đời.`,
    commonAncestorName: lca.fullName,
    generationDiff: genDiff,
    pathNames: [a.fullName, lca.fullName, b.fullName],
  };
}
