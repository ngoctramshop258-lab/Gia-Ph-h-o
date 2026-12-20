import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnniversariesView } from './components/AnniversariesView';
import { ChronicleView } from './components/ChronicleView';
import { ConfirmModal } from './components/ConfirmModal';
import { FamilyTreeView } from './components/FamilyTreeView';
import { Header } from './components/Header';
import { MemberDetailDrawer } from './components/MemberDetailDrawer';
import { MemberFormModal } from './components/MemberFormModal';
import { MembersView } from './components/MembersView';
import { OverviewView } from './components/OverviewView';
import { WindowsInstallModal } from './components/WindowsInstallModal';
import { ZaloReminderModal } from './components/ZaloReminderModal';
import { SEED_GENEALOGY } from './data/seedData';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import {
  loadDemoRole,
  loadGenealogyData,
  removeMemberWithRelations,
  saveDemoRole,
  saveGenealogyData,
  upsertMemberWithRelations,
} from './services/genealogyStore';
import type { ActiveTab, GenealogyData, Member, UserRole, ZaloReminderSettings } from './types/genealogy';

export default function App() {
  const [data, setData] = useState<GenealogyData>(() => loadGenealogyData());
  const [role, setRole] = useState<UserRole>(() => loadDemoRole());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [presetRelation, setPresetRelation] = useState<
    { type: 'child'; parent: Member } | { type: 'spouse'; partner: Member } | null
  >(null);

  const [pendingDelete, setPendingDelete] = useState<Member | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [zaloModalOpen, setZaloModalOpen] = useState(false);
  const [zaloMemberId, setZaloMemberId] = useState<string | undefined>(undefined);
  const [kinshipSeedId, setKinshipSeedId] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);

  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  useEffect(() => {
    saveGenealogyData(data);
  }, [data]);

  useEffect(() => {
    saveDemoRole(role);
  }, [role]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const selectedMember = selectedMemberId
    ? data.members.find((m) => m.id === selectedMemberId) ?? null
    : null;

  const ensureCanEdit = (): boolean => {
    if (role === 'viewer') {
      showToast('Chế độ Thành viên chỉ xem — hãy chuyển sang Trưởng tộc ở trang Tổng quan để chỉnh sửa.');
      return false;
    }
    return true;
  };

  const handleOpenAddMember = () => {
    if (!ensureCanEdit()) return;
    setEditingMember(null);
    setPresetRelation(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (member: Member) => {
    if (!ensureCanEdit()) return;
    setEditingMember(member);
    setPresetRelation(null);
    setFormOpen(true);
  };

  const handleAddChild = (parent: Member) => {
    if (!ensureCanEdit()) return;
    setEditingMember(null);
    setPresetRelation({ type: 'child', parent });
    setSelectedMemberId(null);
    setFormOpen(true);
  };

  const handleAddSpouse = (partner: Member) => {
    if (!ensureCanEdit()) return;
    setEditingMember(null);
    setPresetRelation({ type: 'spouse', partner });
    setSelectedMemberId(null);
    setFormOpen(true);
  };

  const handleSaveMember = (nextMember: Member) => {
    setData((prev) => ({
      ...prev,
      members: upsertMemberWithRelations(prev.members, nextMember),
    }));
    setFormOpen(false);
    setEditingMember(null);
    setPresetRelation(null);
    setSelectedMemberId(nextMember.id);
    showToast(editingMember ? `Đã cập nhật hồ sơ ${nextMember.fullName}.` : `Đã thêm ${nextMember.fullName} vào gia phả.`);
  };

  const handleRequestDelete = (member: Member) => {
    if (role !== 'admin') {
      showToast('Chỉ vai trò Trưởng tộc mới được xóa thành viên.');
      return;
    }
    setPendingDelete(member);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const name = pendingDelete.fullName;
    const id = pendingDelete.id;
    setData((prev) => ({
      ...prev,
      members: removeMemberWithRelations(prev.members, id),
    }));
    if (selectedMemberId === id) setSelectedMemberId(null);
    setPendingDelete(null);
    showToast(`Đã xóa ${name} khỏi gia phả.`);
  };

  const handleImportJson = (raw: string) => {
    try {
      const parsed = JSON.parse(raw) as GenealogyData;
      if (!parsed?.meta || !Array.isArray(parsed?.members)) {
        showToast('File JSON không đúng cấu trúc gia phả.');
        return;
      }
      setData(parsed);
      setSelectedMemberId(null);
      showToast(`Đã khôi phục ${parsed.members.length} thành viên từ bản sao lưu.`);
    } catch {
      showToast('Không thể đọc file sao lưu JSON.');
    }
  };

  const handleResetSeed = () => {
    setData(SEED_GENEALOGY);
    setSelectedMemberId(null);
    setConfirmResetOpen(false);
    showToast('Đã khôi phục dữ liệu mẫu ban đầu của họ Đào.');
  };

  const handleUpdatePatriarchNote = (note: string) => {
    setData((prev) => ({
      ...prev,
      meta: { ...prev.meta, patriarchNote: note },
    }));
    showToast('Đã cập nhật lời dặn của Trưởng tộc.');
  };

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) showToast('Đã cài đặt Gia Phả họ Đào lên Windows.');
    } else {
      setInstallModalOpen(true);
    }
  };

  const handleOpenKinship = (member: Member) => {
    setKinshipSeedId(member.id);
    setSelectedMemberId(null);
    setActiveTab('anniversaries');
  };

  const handleOpenZaloReminder = (memberId?: string) => {
    setZaloMemberId(memberId);
    setSelectedMemberId(null);
    setZaloModalOpen(true);
  };

  const handleSaveZaloSettings = (settings: ZaloReminderSettings) => {
    setData((prev) => ({
      ...prev,
      meta: { ...prev.meta, zaloSettings: settings },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenAddMember={handleOpenAddMember}
        role={role}
      />

      <main className="flex-1">
        {activeTab === 'overview' && (
          <OverviewView
            data={data}
            role={role}
            onChangeRole={(r) => {
              setRole(r);
              showToast(
                r === 'admin'
                  ? 'Đã chuyển sang vai trò Trưởng tộc.'
                  : r === 'editor'
                    ? 'Đã chuyển sang vai trò Thư ký họ.'
                    : 'Đã chuyển sang vai trò Thành viên xem.'
              );
            }}
            onNavigate={setActiveTab}
            onSelectMember={(m) => setSelectedMemberId(m.id)}
            onImportJson={handleImportJson}
            onTriggerInstall={handleTriggerInstall}
            onOpenZaloReminder={handleOpenZaloReminder}
            isPWAInstallable={isInstallable}
            isPWAInstalled={isInstalled}
          />
        )}

        {activeTab === 'tree' && (
          <FamilyTreeView
            members={data.members}
            branches={data.meta.branches}
            onSelectMember={(m) => setSelectedMemberId(m.id)}
          />
        )}

        {activeTab === 'members' && (
          <MembersView
            data={data}
            role={role}
            onSelectMember={(m) => setSelectedMemberId(m.id)}
            onEditMember={handleOpenEdit}
            onDeleteMember={handleRequestDelete}
            onOpenAddMember={handleOpenAddMember}
          />
        )}

        {activeTab === 'anniversaries' && (
          <AnniversariesView
            data={data}
            onSelectMember={(m) => setSelectedMemberId(m.id)}
            onOpenZaloReminder={handleOpenZaloReminder}
            initialKinshipMemberId={kinshipSeedId}
          />
        )}

        {activeTab === 'chronicle' && (
          <ChronicleView
            data={data}
            role={role}
            onUpdatePatriarchNote={handleUpdatePatriarchNote}
            onImportJson={handleImportJson}
            onResetSeed={() => setConfirmResetOpen(true)}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#E0D8C9] bg-[#F7F4EE] mt-12">
        <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#57534E]">
          <p className="font-serif text-sm text-[#1C1917]">Gia Phả họ Đào · {data.meta.originPlace}</p>
          <p>Hỗ trợ cài đặt cửa sổ độc lập trên Windows · Xuất Excel & in phả đồ</p>
        </div>
      </footer>

      {/* Member Detail Slide-over */}
      <MemberDetailDrawer
        member={selectedMember}
        allMembers={data.members}
        branches={data.meta.branches}
        role={role}
        onClose={() => setSelectedMemberId(null)}
        onSelectMember={(m) => setSelectedMemberId(m.id)}
        onEdit={handleOpenEdit}
        onDelete={handleRequestDelete}
        onAddChild={handleAddChild}
        onAddSpouse={handleAddSpouse}
        onOpenKinship={handleOpenKinship}
        onOpenZaloReminder={handleOpenZaloReminder}
      />

      {/* Add / Edit Member Modal */}
      <MemberFormModal
        isOpen={formOpen}
        editingMember={editingMember}
        presetRelation={presetRelation}
        allMembers={data.members}
        branches={data.meta.branches}
        onClose={() => {
          setFormOpen(false);
          setEditingMember(null);
          setPresetRelation(null);
        }}
        onSave={handleSaveMember}
      />

      {/* Confirm Delete Member */}
      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title="Xóa thành viên"
        message={
          pendingDelete
            ? `Bạn có chắc muốn xóa hồ sơ "${pendingDelete.fullName}" khỏi gia phả? Các liên kết cha/mẹ và vợ/chồng sẽ tự động được gỡ bỏ.`
            : ''
        }
        confirmLabel="Xóa hồ sơ"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Confirm Reset Demo Data */}
      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Khôi phục dữ liệu mẫu"
        message="Thao tác này sẽ thay thế toàn bộ danh sách hiện tại bằng dữ liệu mẫu ban đầu của họ Đào. Bạn nên sao lưu file JSON trước khi thực hiện."
        confirmLabel="Khôi phục mẫu"
        danger
        onConfirm={handleResetSeed}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {/* Windows PWA Install Instructions */}
      <WindowsInstallModal isOpen={installModalOpen} onClose={() => setInstallModalOpen(false)} />

      {/* Zalo Anniversary Reminder Modal */}
      <ZaloReminderModal
        isOpen={zaloModalOpen}
        data={data}
        initialMemberId={zaloMemberId}
        onClose={() => setZaloModalOpen(false)}
        onSaveSettings={handleSaveZaloSettings}
        onNotify={showToast}
      />

      {/* Offline Status Notice */}
      {!isOnline && (
        <div className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md bg-[#78350F] px-3.5 py-2 text-xs font-medium text-[#FBF9F5] shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          Đang dùng ngoại tuyến — dữ liệu lưu trên máy vẫn hoạt động bình thường.
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-[70] max-w-sm rounded-md bg-[#1C1917] text-[#FBF9F5] px-4 py-2.5 text-xs font-medium shadow-lg border border-[#3F3A35]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
