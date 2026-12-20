import { Maximize2, Minus, Plus, Printer, RotateCcw, Users } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { BranchInfo, Member } from '../types/genealogy';
import { extractYear } from '../utils/lunarCalendar';
import { getInitials } from '../utils/text';

interface FamilyTreeViewProps {
  members: Member[];
  branches: BranchInfo[];
  onSelectMember: (member: Member) => void;
}

interface TreeNodeLayout {
  primary: Member;
  spouses: Member[];
  children: TreeNodeLayout[];
  width: number; // total subtree width
  x: number; // center x of this couple box
  y: number; // top y of this couple box
}

const CARD_SINGLE_W = 196;
const CARD_COUPLE_GAP = 14;
const CARD_H = 88;
const SIBLING_GAP = 42;
const LEVEL_GAP = 104;

function getCoupleWidth(node: { spouses: Member[] }): number {
  const count = 1 + node.spouses.length;
  return count * CARD_SINGLE_W + (count - 1) * CARD_COUPLE_GAP;
}

export function FamilyTreeView({ members, branches, onSelectMember }: FamilyTreeViewProps) {
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [maxGen, setMaxGen] = useState<number>(0); // 0 = show all
  const [showSpouses, setShowSpouses] = useState<boolean>(true);
  const [scale, setScale] = useState<number>(0.88);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 24 });
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);
  const highestGen = useMemo(
    () => members.reduce((max, m) => Math.max(max, m.generation), 1),
    [members]
  );

  // Build hierarchical forest based on filters
  const layoutResult = useMemo(() => {
    const byId = new Map(members.map((m) => [m.id, m]));
    const visited = new Set<string>();

    const matchesFilter = (m: Member): boolean => {
      if (maxGen > 0 && m.generation > maxGen) return false;
      if (branchFilter === 'all') return true;
      return m.branchId === branchFilter || m.branchId === 'branch-main';
    };

    // Determine primary lineage members (exclude spouses-in-law who are attached to a lineage spouse)
    const lineageRoots = members
      .filter((m) => {
        if (!matchesFilter(m)) return false;
        if (m.isSpouseInLaw && m.spouseIds.some((sid) => byId.has(sid))) return false;
        const hasVisibleFather = m.fatherId && byId.has(m.fatherId) && matchesFilter(byId.get(m.fatherId)!);
        const hasVisibleMother = m.motherId && byId.has(m.motherId) && matchesFilter(byId.get(m.motherId)!);
        return !hasVisibleFather && !hasVisibleMother;
      })
      .sort((a, b) => a.generation - b.generation || (a.birthOrder ?? 99) - (b.birthOrder ?? 99));

    const buildSubtree = (primary: Member): TreeNodeLayout | null => {
      if (visited.has(primary.id)) return null;
      visited.add(primary.id);

      const spouses: Member[] = [];
      if (showSpouses) {
        for (const sid of primary.spouseIds) {
          const sp = byId.get(sid);
          if (sp && !visited.has(sp.id)) {
            visited.add(sp.id);
            spouses.push(sp);
          }
        }
      }

      const spouseIdSet = new Set([primary.id, ...spouses.map((s) => s.id)]);
      const childCandidates = members
        .filter((m) => {
          if (visited.has(m.id) || !matchesFilter(m)) return false;
          if (m.isSpouseInLaw && m.spouseIds.some((sid) => !spouseIdSet.has(sid) && byId.has(sid))) {
            return false;
          }
          return (
            (m.fatherId && spouseIdSet.has(m.fatherId)) ||
            (m.motherId && spouseIdSet.has(m.motherId))
          );
        })
        .sort((a, b) => (a.birthOrder ?? 99) - (b.birthOrder ?? 99) || (extractYear(a.birthSolar, a.birthLunar) ?? 0) - (extractYear(b.birthSolar, b.birthLunar) ?? 0));

      const children: TreeNodeLayout[] = [];
      for (const ch of childCandidates) {
        const sub = buildSubtree(ch);
        if (sub) children.push(sub);
      }

      const ownWidth = getCoupleWidth({ spouses });
      const childrenTotalWidth =
        children.length > 0
          ? children.reduce((acc, c) => acc + c.width, 0) + (children.length - 1) * SIBLING_GAP
          : 0;

      return {
        primary,
        spouses,
        children,
        width: Math.max(ownWidth, childrenTotalWidth),
        x: 0,
        y: 0,
      };
    };

    const roots: TreeNodeLayout[] = [];
    for (const r of lineageRoots) {
      const node = buildSubtree(r);
      if (node) roots.push(node);
    }

    // Assign coordinates
    const nodesFlat: TreeNodeLayout[] = [];
    const edges: { key: string; path: string }[] = [];
    let maxY = 0;

    const assignCoords = (node: TreeNodeLayout, startX: number, depth: number) => {
      node.y = depth * (CARD_H + LEVEL_GAP);
      maxY = Math.max(maxY, node.y + CARD_H);

      if (node.children.length === 0) {
        node.x = startX + node.width / 2;
      } else {
        const childrenTotalW =
          node.children.reduce((acc, c) => acc + c.width, 0) + (node.children.length - 1) * SIBLING_GAP;
        let childStart = startX + (node.width - childrenTotalW) / 2;
        for (const ch of node.children) {
          assignCoords(ch, childStart, depth + 1);
          childStart += ch.width + SIBLING_GAP;
        }
        const firstChild = node.children[0];
        const lastChild = node.children[node.children.length - 1];
        node.x = (firstChild.x + lastChild.x) / 2;

        const parentBottomY = node.y + CARD_H;
        const midY = parentBottomY + LEVEL_GAP / 2;

        // Vertical drop from parent center
        edges.push({
          key: `drop-${node.primary.id}`,
          path: `M ${node.x} ${parentBottomY} L ${node.x} ${midY}`,
        });

        // Horizontal bar linking children
        if (node.children.length > 1) {
          edges.push({
            key: `bar-${node.primary.id}`,
            path: `M ${firstChild.x} ${midY} L ${lastChild.x} ${midY}`,
          });
        }

        // Drops to each child
        for (const ch of node.children) {
          edges.push({
            key: `child-${node.primary.id}-${ch.primary.id}`,
            path: `M ${ch.x} ${midY} L ${ch.x} ${ch.y}`,
          });
        }
      }

      nodesFlat.push(node);
    };

    let cursorX = 40;
    for (const root of roots) {
      assignCoords(root, cursorX, 0);
      cursorX += root.width + 80;
    }

    return {
      nodes: nodesFlat,
      edges,
      canvasWidth: Math.max(cursorX + 40, 800),
      canvasHeight: Math.max(maxY + 80, 480),
    };
  }, [members, branchFilter, maxGen, showSpouses]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    setPan({ x: draggingRef.current.origX + dx, y: draggingRef.current.origY + dy });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setScale((prev) => Math.min(1.6, Math.max(0.35, Number((prev + delta).toFixed(2)))));
    }
  };

  const resetView = () => {
    setScale(0.88);
    setPan({ x: 40, y: 24 });
  };

  const fitView = () => {
    const viewportW = Math.min(window.innerWidth - 96, 1320);
    const ratio = Math.min(1.05, Math.max(0.38, viewportW / layoutResult.canvasWidth));
    setScale(Number(ratio.toFixed(2)));
    setPan({ x: 24, y: 24 });
  };

  const renderMemberCard = (member: Member, isSpouse: boolean) => {
    const birthY = extractYear(member.birthSolar, member.birthLunar);
    const deathY = extractYear(member.deathSolar, member.deathLunar);
    const lifeSpan = birthY
      ? member.status === 'deceased'
        ? `${birthY}–${deathY ?? '?'}`
        : `sn ${birthY}`
      : member.status === 'deceased'
        ? `mất ${deathY ?? '?'}`
        : 'Còn sống';

    return (
      <button
        key={member.id}
        type="button"
        onClick={() => onSelectMember(member)}
        style={{ width: `${CARD_SINGLE_W}px`, height: `${CARD_H}px` }}
        className={`group flex items-center gap-3 px-3 py-2.5 text-left rounded-md border transition-all cursor-pointer shrink-0 ${
          member.status === 'deceased'
            ? 'bg-[#F8F5EF] border-[#CFC5B3] hover:border-[#8C2318]'
            : 'bg-[#FFFFFF] border-[#DED5C5] hover:border-[#8C2318]'
        } ${isSpouse ? 'border-dashed' : ''}`}
      >
        <div className="w-11 h-11 rounded-full overflow-hidden border border-[#D4C9B8] bg-[#EFE9DD] shrink-0 flex items-center justify-center">
          {member.portraitUrl ? (
            <img
              src={member.portraitUrl}
              alt={member.fullName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-serif text-sm font-semibold text-[#78350F]">
              {getInitials(member.fullName)}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-[0.95rem] font-semibold text-[#1C1917] group-hover:text-[#8C2318] truncate leading-snug">
            {member.fullName}
          </p>
          <p className="mt-0.5 text-[11px] font-mono text-[#57534E] tabular-nums truncate">
            Đời {member.generation} · {lifeSpan}
          </p>
          <p className="mt-0.5 text-[11px] text-[#78350F] truncate">
            {isSpouse
              ? member.gender === 'female'
                ? 'Vợ'
                : 'Chồng'
              : member.status === 'deceased'
                ? 'Đã khuất'
                : branchMap.get(member.branchId)?.replace(/\s*\(.*?\)/g, '') ?? 'Họ Đào'}
          </p>
        </div>
      </button>
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-6 space-y-5">
      {/* Tree Workspace Toolbar */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E0D8C9] pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
            Sơ đồ cây phả hệ họ Đào
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#57534E]">
            Kéo chuột để di chuyển · Nhấn vào từng thành viên để xem hồ sơ chi tiết hoặc thêm con cháu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Branch segmented filter */}
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-md">
            <button
              type="button"
              onClick={() => setBranchFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                branchFilter === 'all'
                  ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Tất cả
            </button>
            {branches
              .filter((b) => b.id !== 'branch-main')
              .map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBranchFilter(b.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                    branchFilter === b.id
                      ? 'bg-[#FFFFFF] text-[#8C2318] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {b.name.replace(/\s*\(.*?\)/g, '')}
                </button>
              ))}
          </div>

          <select
            value={maxGen}
            onChange={(e) => setMaxGen(Number(e.target.value))}
            className="h-9 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
            aria-label="Lọc số đời"
          >
            <option value={0}>Tất cả {highestGen} đời</option>
            {Array.from({ length: highestGen }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Đến Đời {g}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowSpouses((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              showSpouses
                ? 'border-[#8C2318]/40 bg-[#8C2318]/5 text-[#8C2318]'
                : 'border-[#D4C9B8] bg-[#FFFFFF] text-[#57534E]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            {showSpouses ? 'Hiện vợ/chồng' : 'Ẩn vợ/chồng'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] whitespace-nowrap cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            In phả đồ
          </button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Tree Canvas */}
      <div className="print-area relative rounded-lg border border-[#E0D8C9] bg-[#F5F1E9] overflow-hidden h-[calc(100vh-250px)] min-h-[520px] select-none">
        {/* Print-only Header */}
        <div className="hidden print:block text-center py-4 border-b border-[#E0D8C9]">
          <h2 className="font-serif text-2xl font-bold text-[#1C1917]">Phả Đồ Dòng Tộc Họ Đào</h2>
          <p className="text-xs text-[#57534E] mt-1">In từ ứng dụng Gia Phả họ Đào</p>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
          className="w-full h-full cursor-grab active:cursor-grabbing relative"
          style={{
            backgroundImage: 'radial-gradient(#D8CEBD 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        >
          <div
            style={{
              width: `${layoutResult.canvasWidth}px`,
              height: `${layoutResult.canvasHeight}px`,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
              transformOrigin: '0 0',
            }}
            className="relative"
          >
            {/* Connector SVG Layer */}
            <svg
              width={layoutResult.canvasWidth}
              height={layoutResult.canvasHeight}
              className="absolute inset-0 pointer-events-none"
            >
              {layoutResult.edges.map((edge) => (
                <path
                  key={edge.key}
                  d={edge.path}
                  fill="none"
                  stroke="#9C8E7A"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </svg>

            {/* Member & Couple Cards Layer */}
            {layoutResult.nodes.map((node) => {
              const coupleW = getCoupleWidth(node);
              const left = node.x - coupleW / 2;
              return (
                <div
                  key={node.primary.id}
                  style={{ left: `${left}px`, top: `${node.y}px`, width: `${coupleW}px`, height: `${CARD_H}px` }}
                  className="absolute flex items-center"
                >
                  {renderMemberCard(node.primary, false)}
                  {node.spouses.map((sp) => (
                    <div key={sp.id} className="flex items-center">
                      <div
                        style={{ width: `${CARD_COUPLE_GAP}px` }}
                        className="h-[1.5px] bg-[#9C8E7A] shrink-0"
                        aria-hidden="true"
                      />
                      {renderMemberCard(sp, true)}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="no-print absolute bottom-4 right-4 flex items-center gap-1 p-1 bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#E0D8C9] rounded-md shadow-sm">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.35, Number((s - 0.1).toFixed(2))))}
            className="p-2 rounded text-[#1C1917] hover:bg-[#F2EDE4] cursor-pointer"
            title="Thu nhỏ"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-2 text-xs font-mono text-[#1C1917] tabular-nums w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.6, Number((s + 0.1).toFixed(2))))}
            className="p-2 rounded text-[#1C1917] hover:bg-[#F2EDE4] cursor-pointer"
            title="Phóng to"
          >
            <Plus className="w-4 h-4" />
          </button>
          <div className="w-[1px] h-5 bg-[#E0D8C9] mx-0.5" />
          <button
            type="button"
            onClick={fitView}
            className="p-2 rounded text-[#1C1917] hover:bg-[#F2EDE4] cursor-pointer"
            title="Vừa màn hình"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="p-2 rounded text-[#1C1917] hover:bg-[#F2EDE4] cursor-pointer"
            title="Đặt lại góc nhìn"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Quiet Legend */}
        <div className="no-print absolute bottom-4 left-4 hidden sm:flex items-center gap-4 px-3 py-1.5 bg-[#FFFFFF]/90 border border-[#E0D8C9] rounded-md text-xs text-[#57534E]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm border border-[#DED5C5] bg-[#FFFFFF]" />
            Còn sống
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm border border-[#CFC5B3] bg-[#F8F5EF]" />
            Đã khuất
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm border border-dashed border-[#CFC5B3] bg-[#FFFFFF]" />
            Vợ / Chồng
          </span>
        </div>
      </div>
    </div>
  );
}
