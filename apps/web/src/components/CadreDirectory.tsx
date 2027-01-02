'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Filter,
  UserCheck,
  UserX,
  Award,
  QrCode,
  Printer,
  ChevronDown,
  X,
  Shield,
  Phone,
  CreditCard,
  MapPin,
  CheckCircle,
  AlertCircle,
  UserPlus,
  Download,
  Share2,
  Sparkles
} from 'lucide-react';
import {
  CadreUser,
  GeoUnit,
  PARTY_WING_COLORS,
  PARTY_WING_LABELS_BN,
  PARTY_WING_LIST,
  PARTY_WING_SHORT_BN,
  PartyWing,
  PointActivityEntry,
  ROLE_LABELS_BN,
  ROLE_RANK_MAP,
  UserRole,
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { exportAppointmentLetterPdf, exportSmartIdCardPdf } from '@/lib/pdfExport';
import { PaginationBar } from './PaginationBar';
import { BdAddressSelect } from './BdAddressSelect';

function safeCsvCell(val: string | number | undefined): string {
  const str = String(val ?? '');
  // Prevent CSV formula injection (=, +, -, @, tab, CR)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

interface CadreDirectoryProps {
  cadres: CadreUser[];
  divisions: GeoUnit[];
  currentUser?: CadreUser;
  onUpdateStatus: (id: string, updates: Partial<CadreUser>) => void;
  onAddCadre?: (newCadre: Omit<CadreUser, 'id' | 'qr_code_token' | 'joined_at'>) => void;
  onApproveOrReject?: (cadreId: string, status: 'APPROVED' | 'REJECTED', note?: string) => Promise<void> | void;
}

export const CadreDirectory: React.FC<CadreDirectoryProps> = ({
  cadres,
  divisions,
  currentUser,
  onUpdateStatus,
  onAddCadre,
  onApproveOrReject,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedUpazila, setSelectedUpazila] = useState<string>('ALL');
  const [selectedUnion, setSelectedUnion] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [selectedWing, setSelectedWing] = useState<PartyWing | 'ALL'>('ALL');
  const [approvalFilter, setApprovalFilter] = useState<'ALL' | 'ONLINE' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISABLED' | 'EXPELLED' | 'INACTIVE_7D'>('ALL');
  const [approvalNoteDraft, setApprovalNoteDraft] = useState('কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন কর্তৃক পরিচয় যাচাই ও অনুমোদিত।');
  const [activeCadreForModal, setActiveCadreForModal] = useState<CadreUser | null>(null);
  const [showBatchPrintModal, setShowBatchPrintModal] = useState(false);
  const [showNewCadreModal, setShowNewCadreModal] = useState(false);
  const [newCadreStep, setNewCadreStep] = useState<1 | 2>(1);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Pagination state (Zero N+1 & fast rendering for large cadre lists)
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(8);
  const [pendingPage, setPendingPage] = useState(1);
  const [modalPtsPage, setModalPtsPage] = useState(1);

  // Single batched Point Activities load + O(1) Map lookup (Zero N+1 queries!)
  const [allPointActivities, setAllPointActivities] = useState<PointActivityEntry[]>([]);
  const [pointStatsMap, setPointStatsMap] = useState<
    Record<string, { count: number; earned: number; lastAction?: string }>
  >({});
  const [bonusPointsInput, setBonusPointsInput] = useState('50');
  const [bonusReasonInput, setBonusReasonInput] = useState('');
  const [editingCadre, setEditingCadre] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const [editIsFormer, setEditIsFormer] = useState(false);
  const [editTenure, setEditTenure] = useState('');
  const [savingCadreEdit, setSavingCadreEdit] = useState(false);
  const [detentionNotice, setDetentionNotice] = useState<string | null>(null);

  useEffect(() => {
    api.getPointActivities().then(({ items, statsMap }) => {
      setAllPointActivities(items);
      setPointStatsMap(statsMap);
    });
  }, [cadres.length]);

  const pointsByCadreMap = useMemo(() => {
    const map = new Map<string, PointActivityEntry[]>();
    for (const entry of allPointActivities) {
      const list = map.get(entry.cadre_id);
      if (list) list.push(entry);
      else map.set(entry.cadre_id, [entry]);
    }
    return map;
  }, [allPointActivities]);

  const handleAwardBonusPoints = async (cadre: CadreUser) => {
    const pts = Number(bonusPointsInput);
    if (!pts || !bonusReasonInput.trim()) return;
    const { entry, user } = await api.awardPoints({
      cadre_id: cadre.id,
      cadre_name: cadre.full_name,
      action_type: 'ADMIN_BONUS',
      points: pts,
      title_bn: 'নেতৃত্বের বিশেষ অবদান পয়েন্ট',
      description_bn: bonusReasonInput.trim(),
      verified_by: currentUser?.full_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'
    });
    if (entry) {
      setAllPointActivities((prev) => [entry, ...prev]);
      setPointStatsMap((prev) => ({
        ...prev,
        [cadre.id]: {
          count: (prev[cadre.id]?.count || 0) + 1,
          earned: (prev[cadre.id]?.earned || 0) + entry.points,
          lastAction: entry.title_bn
        }
      }));
      const nextPts = user ? user.loyalty_points : cadre.loyalty_points + entry.points;
      onUpdateStatus(cadre.id, { loyalty_points: nextPts });
      setActiveCadreForModal((prev) => (prev && prev.id === cadre.id ? { ...prev, loyalty_points: nextPts } : prev));
      setBonusReasonInput('');
      setActionSuccessMsg(`${cadre.full_name}-কে +${entry.points} দলীয় অবদান পয়েন্ট প্রদান করা হয়েছে!`);
      setTimeout(() => setActionSuccessMsg(null), 4000);
    }
  };

  // New Cadre Form State
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNid, setNewNid] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('CADRE_VILLAGE');
  const [newWing, setNewWing] = useState<PartyWing>('AWAMI_LEAGUE');
  const [newDesignation, setNewDesignation] = useState('তৃণমূল মাঠ কর্মী');
  const [newDivision, setNewDivision] = useState('ঢাকা');
  const [newDistrict, setNewDistrict] = useState('ঢাকা');
  const [newUpazila, setNewUpazila] = useState('সাভার');
  const [newUnion, setNewUnion] = useState('তেঁতুলঝোড়া');
  const [newVillage, setNewVillage] = useState('ঝাউচর পূর্বপাড়া');
  const [newUnit, setNewUnit] = useState('তেঁতুলঝোড়া • সাভার • ঢাকা');
  const [newBloodGroup, setNewBloodGroup] = useState('O+');
  const [hierarchyStats, setHierarchyStats] = useState<Awaited<ReturnType<typeof api.getHierarchyStats>>>(null);
  const [showPerfPanel, setShowPerfPanel] = useState(false);
  const [showOnlineList, setShowOnlineList] = useState(false);
  const [promoRoleDraft, setPromoRoleDraft] = useState<UserRole>('CADRE_VILLAGE');
  const [promoConstituencyDraft, setPromoConstituencyDraft] = useState('');
  const [promoUpazilasDraft, setPromoUpazilasDraft] = useState('');
  const [promoEndTenure, setPromoEndTenure] = useState(false);
  const [promoSaving, setPromoSaving] = useState(false);
  const [showQrVerifyModal, setShowQrVerifyModal] = useState(false);
  const [qrInputToken, setQrInputToken] = useState('');
  const [qrVerifyResult, setQrVerifyResult] = useState<Awaited<ReturnType<typeof api.verifyCadreQr>>>(null);
  const [qrVerifying, setQrVerifying] = useState(false);

  useEffect(() => {
    if (activeCadreForModal) {
      setPromoRoleDraft(activeCadreForModal.role);
      setPromoConstituencyDraft(activeCadreForModal.constituency_name_bn || '');
      setPromoUpazilasDraft((activeCadreForModal.constituency_upazilas || []).join(', '));
      setPromoEndTenure(false);
    }
  }, [activeCadreForModal?.id]);

  useEffect(() => {
    const reqId = currentUser?.id || 'user-001';
    api.getHierarchyStats(reqId).then((res) => {
      if (res) setHierarchyStats(res);
    });
  }, [currentUser?.id, cadres.length]);

  const pendingCadres = useMemo(
    () => cadres.filter((c) => c.approval_status === 'PENDING'),
    [cadres]
  );

  const pagedPendingCadres = useMemo(() => {
    const start = (pendingPage - 1) * 4;
    return pendingCadres.slice(start, start + 4);
  }, [pendingCadres, pendingPage]);

  // Dynamic cascading location options from cadres
  const districtOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of cadres) {
      if (selectedDivision !== 'ALL' && c.division_name_bn !== selectedDivision) continue;
      if (c.district_name_bn) set.add(c.district_name_bn);
      if (c.city_corporation_bn) set.add(c.city_corporation_bn);
    }
    return Array.from(set).sort();
  }, [cadres, selectedDivision]);

  const upazilaOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of cadres) {
      if (selectedDivision !== 'ALL' && c.division_name_bn !== selectedDivision) continue;
      if (selectedDistrict !== 'ALL' && c.district_name_bn !== selectedDistrict) continue;
      if (c.upazila_name_bn) set.add(c.upazila_name_bn);
    }
    return Array.from(set).sort();
  }, [cadres, selectedDivision, selectedDistrict]);

  const unionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of cadres) {
      if (selectedDivision !== 'ALL' && c.division_name_bn !== selectedDivision) continue;
      if (selectedDistrict !== 'ALL' && c.district_name_bn !== selectedDistrict && c.city_corporation_bn !== selectedDistrict) continue;
      if (selectedUpazila !== 'ALL' && c.upazila_name_bn !== selectedUpazila) continue;
      if (c.union_name_bn) set.add(c.union_name_bn);
      if (c.ward_name_bn) set.add(c.ward_name_bn);
    }
    return Array.from(set).sort();
  }, [cadres, selectedDivision, selectedDistrict, selectedUpazila]);

  // Filtered List
  const filteredCadres = useMemo(
    () =>
      cadres.filter((c) => {
        const appStatus = c.approval_status || (c.is_verified ? 'APPROVED' : 'PENDING');
        const acctStatus = c.account_status || (c.is_active ? 'ACTIVE' : 'EXPELLED');
        if (approvalFilter === 'ONLINE') {
          const lastMs = c.last_active_at ? Date.parse(c.last_active_at) : 0;
          if (!lastMs || Date.now() - lastMs > 10 * 60 * 1000) return false;
        } else if (approvalFilter === 'DISABLED') {
          if (acctStatus !== 'DISABLED') return false;
        } else if (approvalFilter === 'EXPELLED') {
          if (acctStatus !== 'EXPELLED') return false;
        } else if (approvalFilter === 'INACTIVE_7D') {
          const lastMs = c.last_active_at ? Date.parse(c.last_active_at) : 0;
          if (lastMs && Date.now() - lastMs < 7 * 86400 * 1000) return false;
        } else if (approvalFilter !== 'ALL' && appStatus !== approvalFilter) {
          return false;
        }
        if (selectedDivision !== 'ALL' && c.division_name_bn !== selectedDivision) return false;
        if (selectedDistrict !== 'ALL' && c.district_name_bn !== selectedDistrict && c.city_corporation_bn !== selectedDistrict) return false;
        if (selectedUpazila !== 'ALL' && c.upazila_name_bn !== selectedUpazila) return false;
        if (selectedUnion !== 'ALL' && c.union_name_bn !== selectedUnion && c.ward_name_bn !== selectedUnion) return false;
        if (selectedRole !== 'ALL' && c.role !== selectedRole) return false;
        if (selectedWing !== 'ALL' && (c.wing || 'AWAMI_LEAGUE') !== selectedWing) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchName = c.full_name.toLowerCase().includes(q);
          const matchPhone = c.phone.includes(q);
          const matchEmail = c.email ? c.email.toLowerCase().includes(q) : false;
          const matchNid = c.nid_number ? c.nid_number.includes(q) : false;
          const matchUnit = c.unit_name_bn ? c.unit_name_bn.toLowerCase().includes(q) : false;
          const matchGeo = [
            c.division_name_bn,
            c.district_name_bn,
            c.upazila_name_bn,
            c.union_name_bn,
            c.village_name_bn,
            c.constituency_name_bn,
            c.designation_bn,
            ROLE_LABELS_BN[c.role],
          ]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q));
          const matchApprover = c.approved_by_name ? c.approved_by_name.toLowerCase().includes(q) : false;
          const matchWing = PARTY_WING_LABELS_BN[c.wing || 'AWAMI_LEAGUE'].toLowerCase().includes(q);
          return matchName || matchPhone || matchEmail || matchNid || matchUnit || matchGeo || matchApprover || matchWing;
        }
        return true;
      }),
    [cadres, approvalFilter, selectedDivision, selectedDistrict, selectedUpazila, selectedUnion, selectedRole, selectedWing, searchQuery]
  );

  useEffect(() => {
    setTablePage(1);
  }, [searchQuery, selectedDivision, selectedDistrict, selectedUpazila, selectedUnion, selectedRole, selectedWing, approvalFilter]);

  const pagedCadres = useMemo(() => {
    const start = (tablePage - 1) * tablePageSize;
    return filteredCadres.slice(start, start + tablePageSize);
  }, [filteredCadres, tablePage, tablePageSize]);

  const handleApprovalAction = async (cadre: CadreUser, status: 'APPROVED' | 'REJECTED') => {
    if (onApproveOrReject) {
      await onApproveOrReject(cadre.id, status, approvalNoteDraft);
    }
    setActionSuccessMsg(
      status === 'APPROVED'
        ? `${cadre.full_name}-কে সফলভাবে অনুমোদন (Approve) করা হয়েছে! অনুমোদনকারী: ${currentUser?.full_name || 'অ্যাডমিনিস্ট্রেশন'}।`
        : `${cadre.full_name}-এর নিবন্ধন আবেদন বাতিল করা হয়েছে।`
    );
    setTimeout(() => setActionSuccessMsg(null), 5000);
  };

  const handleExportCsv = () => {
    const headers = [
      'ক্রমিক',
      'নাম',
      'ফোন নম্বর',
      'NID নম্বর',
      'রক্তের গ্রুপ',
      'পদবী',
      'সংগঠন / উইং',
      'সাংগঠনিক স্তর',
      'ইউনিট / এলাকা',
      'বিভাগ',
      'লয়ালটি পয়েন্ট',
      'স্মার্ট কিউআর টোকেন',
      'অনুমোদন স্ট্যাটাস',
      'অনুমোদনকারী (কে অ্যাপ্রুভ করেছে)',
      'অনুমোদনকারীর পদবী',
      'অনুমোদনের তারিখ',
      'যোগদানের তারিখ'
    ];

    const rows = filteredCadres.map((c, i) => [
      i + 1,
      safeCsvCell(c.full_name),
      safeCsvCell(c.phone),
      safeCsvCell(c.nid_number || ''),
      safeCsvCell(c.blood_group || ''),
      safeCsvCell(c.designation_bn || ''),
      safeCsvCell(PARTY_WING_LABELS_BN[c.wing || 'AWAMI_LEAGUE']),
      safeCsvCell(c.role),
      safeCsvCell(c.unit_name_bn || ''),
      safeCsvCell(c.division_name_bn || ''),
      c.loyalty_points,
      safeCsvCell(c.qr_code_token || ''),
      safeCsvCell(c.approval_status || (c.is_verified ? 'APPROVED' : 'PENDING')),
      safeCsvCell(c.approved_by_name || 'অপেক্ষমাণ'),
      safeCsvCell(c.approved_by_role || ''),
      safeCsvCell(c.approved_at || ''),
      safeCsvCell(c.joined_at || '')
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `kormishakti-cadres-export-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setActionSuccessMsg(`মোট ${filteredCadres.length} জন কর্মীর তালিকা CSV ফাইলে এক্সপোর্ট সম্পন্ন হয়েছে!`);
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const handleSetAccountStatus = (cadre: CadreUser, nextStatus: 'ACTIVE' | 'DISABLED' | 'EXPELLED') => {
    const newActiveState = nextStatus === 'ACTIVE';
    onUpdateStatus(cadre.id, { is_active: newActiveState, account_status: nextStatus });
    setActionSuccessMsg(
      nextStatus === 'ACTIVE'
        ? `${cadre.full_name}-এর অ্যাকাউন্ট পুনরায় সক্রিয় করা হয়েছে।`
        : nextStatus === 'DISABLED'
        ? `⛔ ${cadre.full_name}-এর অ্যাকাউন্ট নিষ্ক্রিয় (Disabled) করা হয়েছে — সব তথ্য সংরক্ষিত থাকবে, তবে আর কোনোভাবেই লগইন করতে পারবে না।`
        : `🚫 ${cadre.full_name}-কে স্থায়ীভাবে দল থেকে বহিষ্কার এবং স্মার্ট আইডি বাতিল করা হয়েছে।`
    );
    if (activeCadreForModal && activeCadreForModal.id === cadre.id) {
      setActiveCadreForModal({
        ...activeCadreForModal,
        is_active: newActiveState,
        account_status: nextStatus,
      });
    }
    setTimeout(() => setActionSuccessMsg(null), 5000);
  };

  const handleToggleBlock = (cadre: CadreUser) => {
    const nextStatus = cadre.is_active ? 'EXPELLED' : 'ACTIVE';
    handleSetAccountStatus(cadre, nextStatus);
  };

  const handlePromote = (cadre: CadreUser) => {
    onUpdateStatus(cadre.id, {
      loyalty_points: cadre.loyalty_points + 50,
      designation_bn: 'উপদেষ্টা ও সিনিয়র সমন্বয়ক'
    });
    setActionSuccessMsg(`${cadre.full_name}-কে পদোন্নতি ও ৫০ মেম্বারশিপ পয়েন্ট প্রদান করা হয়েছে।`);
    if (activeCadreForModal && activeCadreForModal.id === cadre.id) {
      setActiveCadreForModal({
        ...activeCadreForModal,
        loyalty_points: activeCadreForModal.loyalty_points + 50,
        designation_bn: 'উপদেষ্টা ও সিনিয়র সমন্বয়ক'
      });
    }
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  const handlePrintDirectoryPdf = () => {
    const win = window.open('', '_blank', 'width=1000,height=750');
    if (!win) {
      window.print();
      return;
    }
    const rowsHtml = filteredCadres
      .map(
        (c, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${c.full_name}</strong><br/><small>${c.phone}</small></td>
        <td>${c.designation_bn || ''} (${PARTY_WING_SHORT_BN[c.wing || 'AWAMI_LEAGUE']})</td>
        <td>${c.unit_name_bn || ''} (${c.division_name_bn || 'ঢাকা'})</td>
        <td>${c.account_status === 'DISABLED' ? '⛔ Disabled' : c.is_active ? '✅ সক্রিয়' : '🚫 বহিষ্কৃত'}</td>
        <td>${c.loyalty_points}</td>
      </tr>`
      )
      .join('');
    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>বাংলাদেশ আওয়ামী লীগ — কর্মী তালিকা রিপোর্ট</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
  h2 { color: #006A4E; margin-bottom: 4px; }
  p { color: #475569; font-size: 12px; margin-top: 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
  th { background: #006A4E; color: #fff; }
</style></head>
<body>
  <h2>⛵ বাংলাদেশ আওয়ামী লীগ — কর্মী ও নেতৃত্ব রিপোর্ট</h2>
  <p>মোট কর্মী: ${filteredCadres.length} জন • বিভাগ: ${selectedDivision} • স্ট্যাটাস: ${approvalFilter} • তারিখ: ${new Date().toLocaleDateString('bn-BD')}</p>
  <table>
    <thead><tr><th>#</th><th>নাম ও মোবাইল</th><th>পদবি ও সংগঠন</th><th>এলাকা</th><th>স্ট্যাটাস</th><th>পয়েন্ট</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 350);
  };

  const handlePrintCard = () => {
    if (activeCadreForModal) {
      exportSmartIdCardPdf(activeCadreForModal);
      return;
    }
    window.print();
  };

  const handleCreateNewCadreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName || !newPhone) return;

    if (onAddCadre) {
      onAddCadre({
        full_name: newFullName,
        phone: newPhone,
        nid_number: newNid || '19952692500000',
        role: newRole,
        wing: newWing,
        designation_bn: newDesignation,
        division_name_bn: newDivision,
        district_name_bn: newDistrict,
        upazila_name_bn: newUpazila,
        union_name_bn: newUnion,
        village_name_bn: newVillage,
        unit_id: 'unit-custom',
        unit_name_bn: [newVillage, newUnion, newUpazila, newDistrict].filter(Boolean).join(' • ') || newUnit,
        blood_group: newBloodGroup,
        is_verified: true,
        is_active: true,
        loyalty_points: 100,
        avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
      });
    }

    setActionSuccessMsg(`নতুন কর্মী ${newFullName} সফলভাবে নিবন্ধিত হয়েছেন এবং ডিজিটাল স্মার্ট আইডি ইস্যু করা হয়েছে!`);
    setShowNewCadreModal(false);
    setNewCadreStep(1);
    setNewFullName('');
    setNewPhone('');
    setNewNid('');
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Alert Feedback */}
      {actionSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{actionSuccessMsg}</span>
          </div>
          <button onClick={() => setActionSuccessMsg(null)}>
            <X className="w-4 h-4 text-slate-400 hover:text-white" />
          </button>
        </div>
      )}

      {/* PENDING CADRE APPROVALS PANEL (Strict Hierarchical Verification) */}
      {pendingCadres.length > 0 && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/35 via-obsidian-900 to-obsidian-900 border border-amber-500/40 space-y-4 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 animate-pulse" />
                <span>⏳ নতুন কর্মী অনুমোদন অপেক্ষমাণ ({pendingCadres.length} জন আবেদনকারী)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                অনুমোদন ছাড়া এরা মোবাইল অ্যাপে প্রবেশ করতে পারবে না। অ্যাপ্রুভ করলে আপনার নাম, পদবি ও সময় স্থায়ী অডিট রেকর্ডে সংরক্ষিত হবে।
              </p>
            </div>
            <input
              type="text"
              value={approvalNoteDraft}
              onChange={(e) => setApprovalNoteDraft(e.target.value)}
              placeholder="অনুমোদন / যাচাই নোট লিখুন..."
              className="md:w-80 px-3.5 py-2 rounded-xl bg-obsidian-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {pagedPendingCadres.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-obsidian-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-black text-white flex flex-wrap items-center gap-2">
                    <span>{p.full_name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono">
                      {p.auth_provider || 'phone'}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                      {p.designation_bn || p.role}
                    </span>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full font-bold text-white"
                      style={{ backgroundColor: PARTY_WING_COLORS[p.wing || 'AWAMI_LEAGUE'] }}
                    >
                      {PARTY_WING_SHORT_BN[p.wing || 'AWAMI_LEAGUE']}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    📱 {p.phone} {p.email ? `• ✉️ ${p.email}` : ''}
                  </div>
                  <div className="text-[11px] text-cyan-300">
                    📍 {[
                      p.village_name_bn && `গ্রাম: ${p.village_name_bn}`,
                      p.union_name_bn && `ইউনিয়ন: ${p.union_name_bn}`,
                      p.upazila_name_bn && `থানা: ${p.upazila_name_bn}`,
                      p.district_name_bn && `জেলা: ${p.district_name_bn}`,
                      p.division_name_bn && `বিভাগ: ${p.division_name_bn}`
                    ]
                      .filter(Boolean)
                      .join(' • ') || p.unit_name_bn}
                  </div>
                  <div className="text-[11px] text-amber-300">
                    এলাকা-ভিত্তিক অনুমোদনকারী নেতা: <strong>{p.requested_leader_name || 'স্থানীয় নেতৃত্ব / অ্যাডমিন'}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleApprovalAction(p, 'APPROVED')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md"
                  >
                    ✓ অ্যাপ্রুভ করুন
                  </button>
                  <button
                    onClick={() => handleApprovalAction(p, 'REJECTED')}
                    className="px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 font-bold text-xs"
                  >
                    ✕ বাতিল
                  </button>
                </div>
              </div>
            ))}
          </div>
          {pendingCadres.length > 4 && (
            <PaginationBar
              currentPage={pendingPage}
              totalItems={pendingCadres.length}
              pageSize={4}
              onPageChange={setPendingPage}
              itemLabelBn="জন অপেক্ষমাণ আবেদনকারী"
            />
          )}
        </div>
      )}

      {/* Role Badge + Live Subordinates Online & Performance Panel */}
      {hierarchyStats && (
        <div className="glass-card p-4 rounded-2xl border border-emerald-500/25 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black text-emerald-300">
                  🛡️ আপনার রোল: {hierarchyStats.viewer.role_label_bn}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  📍 {hierarchyStats.viewer.location_label_bn}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                গ্রাম → ইউনিয়ন → উপজেলা → এমপি → জেলা → বিভাগ → কেন্দ্রীয় → প্রধানমন্ত্রী চেইন অনুযায়ী লাইভ ডাটা
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="px-3 py-1.5 rounded-xl bg-obsidian-950 border border-slate-800 text-xs">
                <span className="text-slate-400">👥 অধীনে মোট: </span>
                <strong className="text-white">{hierarchyStats.summary.subordinates_total} জন</strong>
              </div>
              <button
                type="button"
                onClick={() => setShowOnlineList((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/35 text-xs transition-colors"
                title="অনলাইনে থাকা অধীনস্থ কর্মীদের তালিকা দেখুন"
              >
                <span className="text-emerald-300">🟢 এখন অনলাইনে: </span>
                <strong className="text-emerald-200">{hierarchyStats.summary.subordinates_online} জন {showOnlineList ? '▲' : '▼'}</strong>
              </button>
              <div className="px-3 py-1.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs">
                <span className="text-amber-300">⏳ অনুমোদন বাকি: </span>
                <strong className="text-amber-200">{hierarchyStats.summary.pending_approvals} জন</strong>
              </div>
              <button
                type="button"
                onClick={() => setShowPerfPanel((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold transition-colors"
              >
                {showPerfPanel ? 'পারফরম্যান্স লুকান ▲' : '🏆 পারফরম্যান্স ও কে কতজন যুক্ত করেছে ▼'}
              </button>
            </div>
          </div>

          {showOnlineList && (
            <div className="rounded-xl bg-obsidian-950 border border-emerald-500/30 p-3 space-y-2">
              <div className="text-xs font-black text-emerald-300">
                🟢 এই মুহূর্তে অনলাইনে থাকা অধীনস্থ টিম ({hierarchyStats.online_users_list?.length || 0} জন)
              </div>
              {!hierarchyStats.online_users_list || hierarchyStats.online_users_list.length === 0 ? (
                <p className="text-[11px] text-slate-400">গত ১০ মিনিটে কোনো অধীনস্থ কর্মী অনলাইনে পাওয়া যায়নি।</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                  {hierarchyStats.online_users_list.map((ou) => (
                    <div key={ou.id} className="rounded-lg bg-slate-900/80 border border-slate-800 px-2.5 py-2 text-[11px]">
                      <div className="font-bold text-white truncate">🟢 {ou.full_name}</div>
                      <div className="text-[10px] text-emerald-300 truncate">{ou.role_label_bn}</div>
                      <div className="text-[10px] text-slate-400 truncate">📍 {ou.location_label_bn}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {showPerfPanel && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-3 border-t border-slate-800/80">
              {/* Column 1: Location Breakdown */}
              <div className="rounded-xl bg-obsidian-950 border border-slate-800 p-3 space-y-2">
                <div className="text-xs font-black text-cyan-300">📍 এলাকা অনুযায়ী কর্মী ও অনলাইন</div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {hierarchyStats.location_breakdown.map((loc) => (
                    <div key={loc.area_name} className="flex items-center justify-between text-[11px] bg-slate-900/70 px-2.5 py-1.5 rounded-lg">
                      <span className="text-slate-200 font-semibold truncate">{loc.area_name}</span>
                      <span className="text-slate-400 shrink-0">
                        মোট <strong className="text-white">{loc.total_cadres}</strong> •{' '}
                        <strong className="text-emerald-400">🟢 {loc.online_cadres}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 2: Top Performers */}
              <div className="rounded-xl bg-obsidian-950 border border-slate-800 p-3 space-y-2">
                <div className="text-xs font-black text-amber-300">🏆 সেরা পারফর্মার (দলের জন্য সক্রিয়)</div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {hierarchyStats.top_performers.slice(0, 8).map((p, i) => (
                    <div key={p.id} className="flex items-center justify-between text-[11px] bg-slate-900/70 px-2.5 py-1.5 rounded-lg gap-2">
                      <div className="min-w-0">
                        <div className="text-white font-bold truncate">
                          {i + 1}. {p.full_name} {p.is_online ? '🟢' : ''}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{p.role_label_bn} • {p.location_label_bn}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-amber-300 font-black">⭐ {p.performance_score}</div>
                        <div className="text-[10px] text-slate-400">কাজ: {p.tasks_count}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 3: Who Added/Approved How Many */}
              <div className="rounded-xl bg-obsidian-950 border border-slate-800 p-3 space-y-2">
                <div className="text-xs font-black text-emerald-300">👥 কে কতজন কর্মী যুক্ত ও অনুমোদন করেছেন</div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {hierarchyStats.leader_recruitment.slice(0, 8).map((l) => (
                    <div key={l.id} className="flex items-center justify-between text-[11px] bg-slate-900/70 px-2.5 py-1.5 rounded-lg gap-2">
                      <div className="min-w-0">
                        <div className="text-white font-bold truncate">
                          {l.full_name} {l.is_online ? '🟢' : ''}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{l.role_label_bn}</div>
                      </div>
                      <div className="text-right shrink-0 text-[10.5px]">
                        <span className="text-emerald-300 font-bold">যুক্ত: {l.added_count}</span> •{' '}
                        <span className="text-cyan-300 font-bold">অনুমোদন: {l.approved_count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clean 2-Row Filter, Search and Action Buttons Bar */}
      <div className="glass-card p-4 rounded-2xl space-y-3 border border-slate-800/80">
        {/* Row 1: Wide Search + Primary Action Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="নাম, ফোন নম্বর, NID বা এলাকা দিয়ে খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all whitespace-nowrap"
              title="কর্মী তালিকা CSV ফরম্যাটে ডাউনলোড করুন"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>CSV এক্সপোর্ট</span>
            </button>

            <button
              onClick={handlePrintDirectoryPdf}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all whitespace-nowrap"
              title="ফিল্টার করা কর্মী তালিকার PDF রিপোর্ট প্রিন্ট করুন"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>PDF রিপোর্ট</span>
            </button>

            <button
              onClick={() => setShowBatchPrintModal(true)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>ব্যাচ পিভিসি প্রিন্ট</span>
            </button>

            <button
              onClick={() => {
                setQrInputToken('');
                setQrVerifyResult(null);
                setShowQrVerifyModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 text-xs font-bold border border-indigo-500/40 transition-all whitespace-nowrap"
              title="QR কোড বা মোবাইল নম্বর দিয়ে কর্মীর পরিচয় যাচাই করুন"
            >
              <QrCode className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
              <span>QR যাচাই</span>
            </button>

            <button
              onClick={() => {
                setNewCadreStep(1);
                setShowNewCadreModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>নতুন কর্মী নিবন্ধন</span>
            </button>
          </div>
        </div>

        {/* Row 2: Status, Role, Wing Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value as any)}
            className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">সব স্ট্যাটাস ({cadres.length})</option>
            <option value="ONLINE">🟢 এখন অনলাইনে</option>
            <option value="PENDING">⏳ অনুমোদন অপেক্ষমাণ ({pendingCadres.length})</option>
            <option value="APPROVED">✓ অনুমোদিত</option>
            <option value="REJECTED">✕ বাতিলকৃত</option>
            <option value="DISABLED">⛔ নিষ্ক্রিয় (Disabled)</option>
            <option value="EXPELLED">🚫 বহিষ্কৃত (Expelled)</option>
            <option value="INACTIVE_7D">⏳ ৭+ দিন নিষ্ক্রিয় (Inactive)</option>
          </select>

          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">সকল পদমর্যাদা</option>
            {(Object.keys(ROLE_LABELS_BN) as UserRole[])
              .filter((r) => r !== 'PUBLIC_CITIZEN')
              .map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS_BN[r]}
                </option>
              ))}
          </select>

          <select
            value={selectedWing}
            onChange={(e) => setSelectedWing(e.target.value as PartyWing | 'ALL')}
            className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">সকল সংগঠন / উইং ({PARTY_WING_LIST.length}টি)</option>
            {PARTY_WING_LIST.map((w) => (
              <option key={w} value={w}>
                {PARTY_WING_LABELS_BN[w]}
              </option>
            ))}
          </select>
        </div>

        {/* Row 3: Cascading Location Filters (বিভাগ -> জেলা -> উপজেলা -> ইউনিয়ন) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={selectedDivision}
            onChange={(e) => {
              setSelectedDivision(e.target.value);
              setSelectedDistrict('ALL');
              setSelectedUpazila('ALL');
              setSelectedUnion('ALL');
            }}
            className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">সকল বিভাগ</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.bn_name}>
                {d.bn_name} বিভাগ
              </option>
            ))}
          </select>

          <select
            value={selectedDistrict}
            onChange={(e) => {
              setSelectedDistrict(e.target.value);
              setSelectedUpazila('ALL');
              setSelectedUnion('ALL');
            }}
            className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">সকল জেলা ({districtOptions.length}টি)</option>
            {districtOptions.map((dist) => (
              <option key={dist} value={dist}>
                {dist} জেলা
              </option>
            ))}
          </select>

          <select
            value={selectedUpazila}
            onChange={(e) => {
              setSelectedUpazila(e.target.value);
              setSelectedUnion('ALL');
            }}
            className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">সকল উপজেলা / থানা ({upazilaOptions.length}টি)</option>
            {upazilaOptions.map((upz) => (
              <option key={upz} value={upz}>
                {upz}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={selectedUnion}
              onChange={(e) => setSelectedUnion(e.target.value)}
              className="w-full bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">সকল ইউনিয়ন / ওয়ার্ড ({unionOptions.length}টি)</option>
              {unionOptions.map((uni) => (
                <option key={uni} value={uni}>
                  {uni}
                </option>
              ))}
            </select>
            {(selectedDivision !== 'ALL' || selectedDistrict !== 'ALL' || selectedUpazila !== 'ALL' || selectedUnion !== 'ALL' || selectedRole !== 'ALL' || selectedWing !== 'ALL' || approvalFilter !== 'ALL' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDivision('ALL');
                  setSelectedDistrict('ALL');
                  setSelectedUpazila('ALL');
                  setSelectedUnion('ALL');
                  setSelectedRole('ALL');
                  setSelectedWing('ALL');
                  setApprovalFilter('ALL');
                }}
                className="px-2.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-bold shrink-0"
                title="সব ফিল্টার রিসেট করুন"
              >
                রিসেট
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cadres Data Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-obsidian-950 border-b border-slate-800/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 whitespace-nowrap">কর্মীর বিবরণ ও ছবি</th>
                <th className="py-3.5 px-4 whitespace-nowrap">পদবী ও স্তর</th>
                <th className="py-3.5 px-4 whitespace-nowrap">এলাকা ও ইউনিট</th>
                <th className="py-3.5 px-4 whitespace-nowrap">অনুমোদনকারী (Audit Trail)</th>
                <th className="py-3.5 px-4 whitespace-nowrap">পয়েন্ট ও স্ট্যাটাস</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">স্মার্ট অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {pagedCadres.map((cadre) => {
                const ptStat = pointStatsMap[cadre.id];
                return (
                <tr
                  key={cadre.id}
                  className="hover:bg-slate-800/30 transition-colors group"
                >
                  {/* Photo & Name */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={cadre.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                        alt={cadre.full_name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                      />
                      <div>
                        <div className="font-extrabold text-white flex flex-wrap items-center gap-1.5">
                          <span className={cadre.account_status === 'DISABLED' ? 'text-slate-400 line-through' : ''}>
                            {cadre.full_name}
                          </span>
                          {cadre.is_verified && (
                            <span title="ভেরিফাইড">
                              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                            </span>
                          )}
                          {cadre.account_status === 'DISABLED' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black whitespace-nowrap">
                              ⛔ Disabled
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                          <span>{cadre.phone}</span>
                          {cadre.blood_group && (
                            <span className="text-[10px] bg-rose-500/10 text-rose-300 px-1.5 py-0.2 rounded font-bold">
                              🩸 {cadre.blood_group}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Role & Wing */}
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-200 flex flex-wrap items-center gap-1.5">
                      <span>{cadre.designation_bn || 'সক্রিয় কর্মী'}</span>
                      {cadre.role === 'MP_CONSTITUENCY' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          🏛️ এমপি
                        </span>
                      )}
                      {['PRIME_MINISTER', 'CENTRAL_PRESIDIUM', 'HIGH_COMMAND_CENTRAL'].includes(cadre.role) && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          🛡️ কেন্দ্রীয়
                        </span>
                      )}
                      {['LEADER_DIVISION', 'LEADER_METROPOLITAN', 'LEADER_DISTRICT', 'LEADER_UPAZILA', 'LEADER_THANA', 'LEADER_POURASHAVA', 'LEADER_UNION', 'LEADER_WARD'].includes(cadre.role) && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          ⭐ নেতা
                        </span>
                      )}
                      {['PAGE_PRAMUKH', 'POLLING_AGENT', 'CADRE_VILLAGE', 'PUBLIC_CITIZEN'].includes(cadre.role) && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          ✊ কর্মী
                        </span>
                      )}
                      {cadre.is_former_leader && (
                        <span
                          title={cadre.former_designation_bn ? `সাবেক: ${cadre.former_designation_bn}` : 'প্রাক্তন নেতা'}
                          className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40"
                        >
                          🏅 প্রাক্তন নেতা
                        </span>
                      )}
                    </div>
                    {(cadre.tenure_start_date || cadre.former_designation_bn) && (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {cadre.former_designation_bn && (
                          <span className="text-amber-300/90 mr-2">সাবেক: {cadre.former_designation_bn}</span>
                        )}
                        {cadre.tenure_start_date && (
                          <span className="font-mono">
                            ({cadre.tenure_start_date} — {cadre.tenure_end_date || 'চলমান'})
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-bold text-white whitespace-nowrap"
                        style={{ backgroundColor: PARTY_WING_COLORS[cadre.wing || 'AWAMI_LEAGUE'] }}
                      >
                        {PARTY_WING_SHORT_BN[cadre.wing || 'AWAMI_LEAGUE']}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono font-medium">
                        {cadre.role}
                      </span>
                    </div>
                  </td>

                  {/* Unit */}
                  <td className="py-3.5 px-4">
                    <div className="text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span>{cadre.unit_name_bn || 'ইউনিট নির্ধারিত নয়'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      বিভাগ: {cadre.division_name_bn || 'ঢাকা'}
                    </div>
                  </td>

                  {/* Approval Audit Trail Column */}
                  <td className="py-3.5 px-4">
                    {cadre.approval_status === 'PENDING' ? (
                      <div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                          ⏳ অনুমোদন অপেক্ষমাণ
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">
                          প্রার্থী নেতা: {cadre.requested_leader_name || 'নির্ধারিত'}
                        </div>
                      </div>
                    ) : cadre.approval_status === 'REJECTED' ? (
                      <div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
                          ✕ বাতিল — {cadre.approved_by_name}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5">{cadre.approved_at}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-xs font-bold text-emerald-300">
                          ✓ {cadre.approved_by_name || 'কেন্দ্রীয় অ্যাডমিন'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {cadre.approved_by_role || 'হাই-কমান্ড'} • {cadre.approved_at || cadre.joined_at}
                        </div>
                      </div>
                    )}
                  </td>

                  {/* Loyalty Points & Status */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 font-mono font-bold text-amber-400">
                        <Award className="w-3.5 h-3.5" />
                        {cadre.loyalty_points}
                      </span>
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap ${
                          cadre.account_status === 'DISABLED'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : cadre.is_active
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {cadre.account_status === 'DISABLED'
                          ? '⛔ Disabled (নিষ্ক্রিয়)'
                          : cadre.is_active
                          ? '✓ সক্রিয় মেম্বার'
                          : '🚫 বহিষ্কৃত / ব্লকড'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {ptStat ? `🏅 ${ptStat.count}টি দলীয় কাজ` : '🏅 কাজ ট্র্যাক চালু'}
                      {cadre.last_active_at
                        ? ` • 🕒 সক্রিয়: ${new Date(cadre.last_active_at).toLocaleDateString('bn-BD')}`
                        : ' • 🕒 এখনো লগইন করেনি'}
                      {cadre.last_device_info ? ` • 📱 ${cadre.last_device_info.slice(0, 22)}` : ''}
                    </div>
                  </td>

                  {/* Action Buttons */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setModalPtsPage(1);
                          setActiveCadreForModal(cadre);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-all whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5 shrink-0" />
                        <span>আইডি ও পয়েন্ট</span>
                      </button>

                      <button
                        onClick={() =>
                          handleSetAccountStatus(
                            cadre,
                            cadre.account_status === 'DISABLED' ? 'ACTIVE' : 'DISABLED'
                          )
                        }
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold transition-all whitespace-nowrap ${
                          cadre.account_status === 'DISABLED'
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                        }`}
                        title={
                          cadre.account_status === 'DISABLED'
                            ? 'অ্যাকাউন্ট পুনরায় সক্রিয় করুন'
                            : 'অ্যাকাউন্ট নিষ্ক্রিয় (Disable) করুন — সব তথ্য থাকবে কিন্তু লগইন করতে পারবে না'
                        }
                      >
                        {cadre.account_status === 'DISABLED' ? '✅ সক্রিয়' : '⛔ নিষ্ক্রিয়'}
                      </button>

                      <button
                        onClick={() => handleToggleBlock(cadre)}
                        className={`p-1.5 rounded-xl border transition-all shrink-0 ${
                          cadre.is_active
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                        title={cadre.is_active ? 'দল থেকে স্থায়ী বহিষ্কার' : 'পুনর্বহাল'}
                      >
                        {cadre.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={tablePage}
          totalItems={filteredCadres.length}
          pageSize={tablePageSize}
          onPageChange={setTablePage}
          onPageSizeChange={setTablePageSize}
          itemLabelBn="জন কর্মী"
        />
      </div>

      {/* Smart Digital ID Modal / Inspector */}
      {activeCadreForModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6 shadow-2xl relative space-y-5">
            <button
              onClick={() => setActiveCadreForModal(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Title */}
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-extrabold text-white">
                ডিজিটাল মেম্বারশিপ স্মার্ট আইডি কার্ড
              </h3>
            </div>

            {/* Realistic Smart PVC Card Preview */}
            <div
              id="printableSmartCard"
              className="relative rounded-2xl overflow-hidden p-6 bg-gradient-to-br from-slate-900 via-obsidian-950 to-slate-900 border-2 border-emerald-500/50 shadow-2xl text-white"
            >
              {/* Security Watermark Background */}
              <div className="absolute inset-0 opacity-5 flex items-center justify-center font-black text-6xl pointer-events-none uppercase">
                KORMISHAKTI
              </div>

              {/* Card Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/al-logo.png"
                    alt="আওয়ামী লীগ লোগো"
                    className="w-8 h-8 rounded-full bg-white p-0.5 border border-rose-500 object-contain shrink-0"
                  />
                  <div>
                    <div className="text-xs font-black tracking-wider uppercase">
                      বাংলাদেশ আওয়ামী লীগ
                    </div>
                    <div className="text-[9px] text-emerald-400">
                      {PARTY_WING_LABELS_BN[activeCadreForModal.wing || 'AWAMI_LEAGUE']}
                    </div>
                  </div>
                </div>
                <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                  {activeCadreForModal.is_active ? 'VALID ID' : 'REVOKED'}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex gap-4 items-center mt-4">
                <img
                  src={activeCadreForModal.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                  alt={activeCadreForModal.full_name}
                  className="w-20 h-20 rounded-xl object-cover border-2 border-emerald-400/80 shadow-md shrink-0"
                />
                <div className="space-y-1 min-w-0">
                  <h4 className="text-sm font-black text-white truncate">
                    {activeCadreForModal.full_name}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1">
                    <p className="text-[11px] font-bold text-emerald-400 truncate">
                      {activeCadreForModal.designation_bn}
                    </p>
                    {activeCadreForModal.is_former_leader && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                        🏅 প্রাক্তন নেতা
                      </span>
                    )}
                  </div>
                  {(activeCadreForModal.tenure_start_date || activeCadreForModal.former_designation_bn) && (
                    <p className="text-[10px] text-amber-300/90 truncate">
                      {activeCadreForModal.former_designation_bn ? `সাবেক: ${activeCadreForModal.former_designation_bn} • ` : ''}
                      {activeCadreForModal.tenure_start_date
                        ? `দায়িত্বকাল: ${activeCadreForModal.tenure_start_date} — ${activeCadreForModal.tenure_end_date || 'চলমান'}`
                        : ''}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-300 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                    {activeCadreForModal.unit_name_bn}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono pt-1">
                    <span>NID: {activeCadreForModal.nid_number || 'ভেরিফাইড'}</span>
                    <span>রক্ত: <strong className="text-rose-400">{activeCadreForModal.blood_group}</strong></span>
                  </div>
                </div>
              </div>

              {/* Dynamic QR & Chip Footer */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-[9px] text-slate-500 font-mono">আইডি টোকেন হ্যাশ:</div>
                  <div className="text-[10px] font-mono text-emerald-400 font-bold">
                    {activeCadreForModal.qr_code_token || 'KS-2026-NID-8849'}
                  </div>
                </div>
                <div className="w-12 h-12 bg-white p-1 rounded-lg flex items-center justify-center">
                  <QrCode className="w-10 h-10 text-slate-950" />
                </div>
              </div>
            </div>

            {/* Full Kormi Profile Details & Audit Trail */}
            <div className="rounded-2xl bg-obsidian-950 border border-slate-800 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-black text-emerald-300">📋 পূর্ণাঙ্গ কর্মী প্রোফাইল ও বিবরণ</span>
                {activeCadreForModal.last_active_at && Date.now() - Date.parse(activeCadreForModal.last_active_at) <= 10 * 60 * 1000 ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold">
                    🟢 এখন অনলাইনে
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">
                    সর্বশেষ সক্রিয়: {activeCadreForModal.last_active_at ? new Date(activeCadreForModal.last_active_at).toLocaleString('bn-BD') : 'অজানা'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-slate-900/70 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">রোল ও পদমর্যাদা</div>
                  <div className="text-white font-bold mt-0.5">
                    {ROLE_LABELS_BN[activeCadreForModal.role] || activeCadreForModal.role}
                  </div>
                  {activeCadreForModal.constituency_name_bn && (
                    <div className="text-[10px] text-indigo-300 mt-0.5">আসন: {activeCadreForModal.constituency_name_bn}</div>
                  )}
                </div>

                <div className="bg-slate-900/70 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">মোবাইল ও ইমেইল</div>
                  <div className="text-emerald-300 font-mono font-bold mt-0.5">{activeCadreForModal.phone}</div>
                  {activeCadreForModal.email && (
                    <div className="text-[10px] text-slate-300 truncate">{activeCadreForModal.email}</div>
                  )}
                </div>

                <div className="bg-slate-900/70 rounded-xl p-2.5 sm:col-span-2">
                  <div className="text-[10px] text-slate-400">৫-স্তরের পূর্ণ ঠিকানা</div>
                  <div className="text-cyan-300 font-semibold mt-0.5">
                    {[
                      activeCadreForModal.village_name_bn && `গ্রাম: ${activeCadreForModal.village_name_bn}`,
                      activeCadreForModal.union_name_bn && `ইউনিয়ন: ${activeCadreForModal.union_name_bn}`,
                      activeCadreForModal.upazila_name_bn && `উপজেলা/থানা: ${activeCadreForModal.upazila_name_bn}`,
                      activeCadreForModal.district_name_bn && `জেলা: ${activeCadreForModal.district_name_bn}`,
                      activeCadreForModal.division_name_bn && `বিভাগ: ${activeCadreForModal.division_name_bn}`,
                    ]
                      .filter(Boolean)
                      .join(' • ') || activeCadreForModal.unit_name_bn}
                  </div>
                </div>

                <div className="bg-slate-900/70 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">অবদান ও রিক্রুটমেন্ট</div>
                  <div className="text-amber-300 font-bold mt-0.5">
                    🏅 পয়েন্ট: {activeCadreForModal.loyalty_points} • 👥 যুক্ত করেছেন: {activeCadreForModal.referrals_count || 0} জন
                  </div>
                </div>

                <div className="bg-slate-900/70 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">অনুমোদনকারী (Audit Trail)</div>
                  <div className="text-slate-200 font-semibold mt-0.5">
                    {activeCadreForModal.approved_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'}
                  </div>
                  {activeCadreForModal.approved_at && (
                    <div className="text-[10px] text-slate-400">{activeCadreForModal.approved_at}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Role Promotion & MP Constituency Assignment (Strict RBAC) */}
            {(() => {
              const actorRole = currentUser?.role || 'HIGH_COMMAND_CENTRAL';
              const actorRank = ROLE_RANK_MAP[actorRole] ?? 0;
              const targetRank = ROLE_RANK_MAP[activeCadreForModal.role] ?? 0;
              const isTop = actorRole === 'PRIME_MINISTER' || actorRole === 'HIGH_COMMAND_CENTRAL';
              const canPromote =
                activeCadreForModal.id !== currentUser?.id &&
                (isTop || (actorRank >= 4 && actorRank > targetRank));
              if (!canPromote) return null;

              const selectableRoles = (Object.keys(ROLE_LABELS_BN) as UserRole[]).filter((r) => {
                if (r === 'PUBLIC_CITIZEN') return false;
                if (isTop) return true;
                return (ROLE_RANK_MAP[r] ?? 0) < actorRank;
              });

              return (
                <div className="rounded-2xl bg-obsidian-950 border border-indigo-500/35 p-3.5 space-y-2.5 text-xs">
                  <div className="font-black text-indigo-300">⬆️ রোল প্রমোশন ও আসন অ্যাসাইনমেন্ট</div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={promoRoleDraft}
                      onChange={(e) => setPromoRoleDraft(e.target.value as UserRole)}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 text-xs focus:outline-none focus:border-indigo-500"
                    >
                      {selectableRoles.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS_BN[r]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={promoSaving}
                      onClick={async () => {
                        setPromoSaving(true);
                        try {
                          const upzList = promoUpazilasDraft
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          const res = await api.promoteCadreRole(activeCadreForModal.id, {
                            actor_id: currentUser?.id || 'user-001',
                            role: promoRoleDraft,
                            designation_bn: ROLE_LABELS_BN[promoRoleDraft],
                            constituency_name_bn: promoRoleDraft === 'MP_CONSTITUENCY' ? promoConstituencyDraft.trim() : undefined,
                            constituency_upazilas: promoRoleDraft === 'MP_CONSTITUENCY' ? upzList : undefined,
                            end_tenure: promoEndTenure || undefined,
                          });
                          if (res.ok && res.data) {
                            onUpdateStatus(activeCadreForModal.id, res.data);
                            setActiveCadreForModal(res.data);
                            setActionSuccessMsg(res.message || 'রোল সফলভাবে আপডেট হয়েছে!');
                            setTimeout(() => setActionSuccessMsg(null), 4000);
                          }
                        } finally {
                          setPromoSaving(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shrink-0 disabled:opacity-50"
                    >
                      {promoSaving ? 'সংরক্ষণ হচ্ছে...' : 'রোল সেভ করুন'}
                    </button>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-amber-300 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={promoEndTenure}
                      onChange={(e) => setPromoEndTenure(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-rose-500"
                    />
                    <span>দায়িত্বের মেয়াদ শেষ / প্রাক্তন নেতা (🏅) হিসেবে চিহ্নিত করুন</span>
                  </label>
                  {activeCadreForModal.tenure_history && activeCadreForModal.tenure_history.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-800 space-y-1">
                      <div className="text-[10px] font-bold text-slate-400">দলীয় দায়িত্বের ইতিহাস:</div>
                      {activeCadreForModal.tenure_history.map((th, idx) => (
                        <div key={idx} className="text-[10px] text-slate-300 flex items-center justify-between bg-slate-900/60 px-2 py-1 rounded">
                          <span>{th.designation_bn} {th.unit_name_bn ? `(${th.unit_name_bn})` : ''}</span>
                          <span className="font-mono text-slate-400">{th.start_date} — {th.end_date || 'চলমান'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {promoRoleDraft === 'MP_CONSTITUENCY' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        value={promoConstituencyDraft}
                        onChange={(e) => setPromoConstituencyDraft(e.target.value)}
                        placeholder="আসন (যেমন: রাজশাহী-৩)"
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                      />
                      <input
                        type="text"
                        value={promoUpazilasDraft}
                        onChange={(e) => setPromoUpazilasDraft(e.target.value)}
                        placeholder="উপজেলাসমূহ কমা দিয়ে (যেমন: পবা, মোহনপুর)"
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Quick Wing / Associate Organization Reassignment */}
            <div className="p-3 rounded-2xl bg-obsidian-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400 font-bold whitespace-nowrap">সংগঠন / উইং:</span>
              <select
                value={activeCadreForModal.wing || 'AWAMI_LEAGUE'}
                onChange={(e) => {
                  const nextWing = e.target.value as PartyWing;
                  onUpdateStatus(activeCadreForModal.id, { wing: nextWing });
                  setActiveCadreForModal({ ...activeCadreForModal, wing: nextWing });
                  setActionSuccessMsg(
                    `${activeCadreForModal.full_name}-এর সংগঠন "${PARTY_WING_LABELS_BN[nextWing]}" হিসেবে সংরক্ষণ করা হয়েছে।`
                  );
                  setTimeout(() => setActionSuccessMsg(null), 3500);
                }}
                className="flex-1 bg-obsidian-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {PARTY_WING_LIST.map((w) => (
                  <option key={w} value={w}>
                    {PARTY_WING_LABELS_BN[w]}
                  </option>
                ))}
              </select>
            </div>

            {/* Approval Audit Trail Detail Box inside Modal */}
            <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-emerald-500/25 text-xs space-y-1">
              <div className="text-[11px] font-black text-emerald-400">
                ✅ অনুমোদন ও ভেরিফিকেশন বিবরণ (কে অ্যাপ্রুভ করেছে)
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-500">অনুমোদনকারী:</span>
                <strong className="text-white">{activeCadreForModal.approved_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'}</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-500">পদবি ও ইউনিট:</span>
                <span>{activeCadreForModal.approved_by_role || 'হাই-কমান্ড'} ({activeCadreForModal.approved_by_unit || 'ঢাকা'})</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-500">তারিখ ও সময়:</span>
                <span className="font-mono text-cyan-400">{activeCadreForModal.approved_at || activeCadreForModal.joined_at}</span>
              </div>
              {activeCadreForModal.approval_note && (
                <div className="text-[11px] text-amber-300 pt-1 border-t border-slate-800">
                  নোট: &ldquo;{activeCadreForModal.approval_note}&rdquo;
                </div>
              )}
              {activeCadreForModal.bio_bn && (
                <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-800">
                  পরিচিতি: {activeCadreForModal.bio_bn}
                </div>
              )}
              {activeCadreForModal.profile_updated_at && (
                <div className="text-[10px] text-cyan-400 pt-0.5">
                  ✏️ অ্যাপ থেকে সর্বশেষ প্রোফাইল আপডেট: {activeCadreForModal.profile_updated_at}
                </div>
              )}
            </div>

            {/* Party Contribution & Points Ledger + Bonus Award */}
            {(() => {
              const cadrePts = pointsByCadreMap.get(activeCadreForModal.id) || [];
              const pagedPts = cadrePts.slice((modalPtsPage - 1) * 4, modalPtsPage * 4);
              return (
                <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-amber-500/25 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>🏅 দলীয় কাজের অবদান ও পয়েন্ট হিস্ট্রি ({cadrePts.length}টি কাজ)</span>
                    </div>
                    <span className="font-mono font-black text-amber-400 text-sm">
                      {activeCadreForModal.loyalty_points} পয়েন্ট
                    </span>
                  </div>

                  {/* Quick Admin Bonus Award */}
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={bonusPointsInput}
                      onChange={(e) => setBonusPointsInput(e.target.value)}
                      className="w-16 px-2 py-1.5 rounded-lg bg-obsidian-900 border border-slate-700 text-xs text-amber-300 font-mono font-bold"
                      placeholder="50"
                    />
                    <input
                      type="text"
                      value={bonusReasonInput}
                      onChange={(e) => setBonusReasonInput(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-slate-700 text-xs text-white"
                      placeholder="কী কাজের জন্য পয়েন্ট দিচ্ছেন লিখুন..."
                    />
                    <button
                      type="button"
                      onClick={() => handleAwardBonusPoints(activeCadreForModal)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px]"
                    >
                      + পয়েন্ট
                    </button>
                  </div>

                  {pagedPts.length === 0 ? (
                    <div className="text-[11px] text-slate-500 text-center py-2">
                      এখনও কোনো কাজের পয়েন্ট রেকর্ড হয়নি — কর্মী অ্যাপে কাজ করলেই অটো যুক্ত হবে।
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {pagedPts.map((pt) => (
                        <div
                          key={pt.id}
                          className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-200 text-[11px]">{pt.title_bn}</div>
                            <div className="text-[10px] text-slate-400 truncate">{pt.description_bn}</div>
                            <div className="text-[9px] text-slate-500 mt-0.5">
                              {pt.created_at} • যাচাই: {pt.verified_by || 'সিস্টেম'}
                            </div>
                          </div>
                          <span className="shrink-0 font-mono font-black text-emerald-400 text-xs">
                            +{pt.points}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {cadrePts.length > 4 && (
                    <PaginationBar
                      currentPage={modalPtsPage}
                      totalItems={cadrePts.length}
                      pageSize={4}
                      onPageChange={setModalPtsPage}
                      itemLabelBn="টি কাজের রেকর্ড"
                    />
                  )}
                </div>
              );
            })()}

            {/* Actions Inside Modal */}
            <div className="flex flex-col gap-2 pt-2">
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => handlePromote(activeCadreForModal)}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>পদোন্নতি ও পয়েন্ট</span>
                </button>

                <button
                  onClick={handlePrintCard}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-cyan-600/30"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>স্মার্ট কার্ড PDF</span>
                </button>

                <button
                  onClick={() => exportAppointmentLetterPdf(activeCadreForModal)}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>📜 দায়িত্বপত্র PDF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const res = await api.revokeCadreDevice({
                    target_user_id: activeCadreForModal.id,
                    actor_id: currentUser?.id || 'user-001',
                    reason_bn: 'অ্যাডমিন প্যানেল থেকে তাৎক্ষণিক রিমোট লগআউট / সেশন বাতিল',
                  });
                  setActionSuccessMsg(res.message || 'ডিভাইস সেশন বাতিল করা হয়েছে — মোবাইল অ্যাপ স্বয়ংক্রিয়ভাবে লগআউট হবে।');
                  setTimeout(() => setActionSuccessMsg(null), 5000);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-xs font-bold transition-all"
              >
                🔒 রিমোট লগআউট (ফোন হারালে / সেশন বাতিল করুন)
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() =>
                    handleSetAccountStatus(
                      activeCadreForModal,
                      activeCadreForModal.account_status === 'DISABLED' ? 'ACTIVE' : 'DISABLED'
                    )
                  }
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeCadreForModal.account_status === 'DISABLED'
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                  }`}
                >
                  {activeCadreForModal.account_status === 'DISABLED'
                    ? '✅ অ্যাকাউন্ট সক্রিয় করুন'
                    : '⛔ অ্যাকাউন্ট নিষ্ক্রিয় (Disable)'}
                </button>

                <button
                  onClick={async () => {
                    if (!window.confirm(`${activeCadreForModal.full_name}-এর গোপন পিন রিসেট করে ডিফল্ট "1234" করতে চান?`)) return;
                    const updated = await api.updateCadre(activeCadreForModal.id, { login_pin_hash: '' } as any);
                    if (updated) {
                      onUpdateStatus(activeCadreForModal.id, updated);
                      setDetentionNotice(`🔑 ${activeCadreForModal.full_name}-এর পিন রিসেট করে "1234" করা হয়েছে।`);
                      setTimeout(() => setDetentionNotice(null), 4000);
                    }
                  }}
                  className="py-2.5 px-3 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  🔑 পিন রিসেট (1234)
                </button>

                <button
                  onClick={() => {
                    if (!editingCadre) {
                      setEditFullName(activeCadreForModal.full_name || '');
                      setEditDesignation(activeCadreForModal.designation_bn || '');
                      setEditIsFormer(Boolean((activeCadreForModal as any).is_former_leader));
                      setEditTenure((activeCadreForModal as any).tenure_bn || '');
                    }
                    setEditingCadre(!editingCadre);
                  }}
                  className="py-2.5 px-3 rounded-xl border border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  ✏️ তথ্য / প্রাক্তন পদবি এডিট
                </button>

                <button
                  onClick={async () => {
                    const created = await api.createDetention({
                      cadre_id: activeCadreForModal.id,
                      full_name: activeCadreForModal.full_name,
                      designation_bn: activeCadreForModal.designation_bn,
                      wing: activeCadreForModal.wing || 'AWAMI_LEAGUE',
                      division_name_bn: activeCadreForModal.division_name_bn || 'ঢাকা',
                      district_name_bn: activeCadreForModal.district_name_bn || 'ঢাকা',
                      upazila_name_bn: activeCadreForModal.upazila_name_bn || '',
                      union_name_bn: activeCadreForModal.union_name_bn || '',
                      village_name_bn: activeCadreForModal.village_name_bn || '',
                      current_status: 'IN_JAIL',
                      thana_or_agency_bn: `${activeCadreForModal.upazila_name_bn || activeCadreForModal.district_name_bn} থানা`,
                      reported_by_id: currentUser?.id || 'user-001',
                      reported_by_name: currentUser?.full_name || 'অ্যাডমিন'
                    });
                    if (created) {
                      setDetentionNotice(`✅ ${activeCadreForModal.full_name}-কে কারাবন্দি রেজিস্ট্রিতে যুক্ত করা হয়েছে।`);
                      setTimeout(() => setDetentionNotice(null), 4000);
                    }
                  }}
                  className="py-2.5 px-3 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  🏛️ কারাবন্দি হিসেবে যুক্ত
                </button>

                <button
                  onClick={() => handleToggleBlock(activeCadreForModal)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeCadreForModal.is_active
                      ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/30 text-rose-300'
                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                  }`}
                >
                  {activeCadreForModal.is_active ? (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      <span>🚫 স্থায়ী বহিষ্কার (Expel)</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>মেম্বারশিপ পুনর্বহাল</span>
                    </>
                  )}
                </button>
              </div>

              {detentionNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs font-bold text-emerald-300">
                  {detentionNotice}
                </div>
              )}

              {editingCadre && (
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-indigo-500/40 space-y-2.5 text-xs">
                  <p className="font-black text-indigo-300">✏️ কর্মীর নাম, পদবি ও প্রাক্তন স্ট্যাটাস সম্পাদনা</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      placeholder="পূর্ণ নাম"
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      value={editDesignation}
                      onChange={(e) => setEditDesignation(e.target.value)}
                      placeholder="পদবি"
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      value={editTenure}
                      onChange={(e) => setEditTenure(e.target.value)}
                      placeholder="দায়িত্বকাল (যেমন: ২০১৯–২০২৪)"
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editIsFormer}
                        onChange={(e) => setEditIsFormer(e.target.checked)}
                      />
                      <span>প্রাক্তন নেতা ব্যাজ দিন</span>
                    </label>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCadre(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-bold"
                    >
                      বাতিল
                    </button>
                    <button
                      type="button"
                      disabled={savingCadreEdit}
                      onClick={async () => {
                        setSavingCadreEdit(true);
                        try {
                          const updated = await api.updateCadre(activeCadreForModal.id, {
                            full_name: editFullName.trim() || activeCadreForModal.full_name,
                            designation_bn: editDesignation.trim() || activeCadreForModal.designation_bn,
                            ...(editTenure.trim() ? { tenure_bn: editTenure.trim() } : {}),
                            is_former_leader: editIsFormer
                          } as any);
                          if (updated) {
                            onUpdateStatus(activeCadreForModal.id, updated);
                            setEditingCadre(false);
                          }
                        } finally {
                          setSavingCadreEdit(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black"
                    >
                      {savingCadreEdit ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Batch PVC Card Print Modal */}
      {showBatchPrintModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-extrabold text-white">
                  উপজেলা / ইউনিয়ন ভিত্তিক ব্যাচ পিভিসি কার্ড প্রিন্ট শিট
                </h3>
              </div>
              <button
                onClick={() => setShowBatchPrintModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              মোট প্রস্তুতকৃত কার্ড: <strong>{filteredCadres.length}টি</strong>। প্রিন্ট অপশন থেকে লেআউট 'A4' এবং ব্যাকগ্রাউন্ড গ্রাফিক্স অন রেখে প্রিন্ট দিন।
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {filteredCadres.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-3 text-xs"
                >
                  <img
                    src={c.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                    alt={c.full_name}
                    className="w-12 h-12 rounded-lg object-cover border border-emerald-500/50"
                  />
                  <div className="min-w-0 flex-1">
                    <h5 className="font-extrabold text-white truncate">{c.full_name}</h5>
                    <p className="text-[10px] text-emerald-400 truncate">{c.designation_bn}</p>
                    <p className="text-[9px] text-slate-400 font-mono truncate">{c.qr_code_token}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowBatchPrintModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl"
              >
                বন্ধ করুন
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-cyan-600/30"
              >
                <Printer className="w-4 h-4" />
                <span>সবগুলো পিভিসি কার্ড প্রিন্ট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Cadre Registration Modal (2-Step Wizard with Sticky Header/Footer + Scrollable Body) */}
      {showNewCadreModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-lg max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="shrink-0 px-6 pt-5 pb-3 border-b border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-extrabold text-white">
                    নতুন কর্মী মেম্বারশিপ নিবন্ধন
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewCadreModal(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {/* 2-Step Indicator */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setNewCadreStep(1)}
                  className={`py-1.5 px-3 rounded-xl border text-left transition-all ${
                    newCadreStep === 1
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                      : 'bg-obsidian-950 border-slate-800 text-slate-400'
                  }`}
                >
                  ১. পরিচয় ও সংগঠন
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (newFullName.trim() && newPhone.trim()) setNewCadreStep(2);
                  }}
                  className={`py-1.5 px-3 rounded-xl border text-left transition-all ${
                    newCadreStep === 2
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                      : 'bg-obsidian-950 border-slate-800 text-slate-400'
                  }`}
                >
                  ২. সম্পূর্ণ ঠিকানা ও দায়িত্ব
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateNewCadreSubmit} className="flex-1 flex flex-col min-h-0 text-xs">
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5">
                {newCadreStep === 1 ? (
                  <>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">কর্মীর পূর্ণ নাম *:</label>
                      <input
                        type="text"
                        placeholder="যেমন: শফিকুল ইসলাম"
                        value={newFullName}
                        onChange={(e) => setNewFullName(e.target.value)}
                        className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">মোবাইল নম্বর *:</label>
                        <input
                          type="tel"
                          placeholder="017xxxxxxxx"
                          value={newPhone}
                          onChange={(e) => setNewPhone(e.target.value)}
                          className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">ভোটার আইডি / NID:</label>
                        <input
                          type="text"
                          placeholder="1995xxxxxxxxx"
                          value={newNid}
                          onChange={(e) => setNewNid(e.target.value)}
                          className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">সংগঠন / সহযোগী উইং:</label>
                      <select
                        value={newWing}
                        onChange={(e) => setNewWing(e.target.value as PartyWing)}
                        className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                      >
                        {PARTY_WING_LIST.map((w) => (
                          <option key={w} value={w}>
                            {PARTY_WING_LABELS_BN[w]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">সাংগঠনিক স্তর:</label>
                        <select
                          value={newRole}
                          onChange={(e) => setNewRole(e.target.value as UserRole)}
                          className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                        >
                          {(Object.keys(ROLE_LABELS_BN) as UserRole[])
                            .filter((r) => r !== 'PUBLIC_CITIZEN')
                            .map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS_BN[r]} (L{ROLE_RANK_MAP[r]})
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-300 font-bold block mb-1">রক্তের গ্রুপ:</label>
                        <select
                          value={newBloodGroup}
                          onChange={(e) => setNewBloodGroup(e.target.value)}
                          className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="A+">A+ (পজিটিভ)</option>
                          <option value="A-">A- (নেগেটিভ)</option>
                          <option value="B+">B+ (পজিটিভ)</option>
                          <option value="B-">B- (নেগেটিভ)</option>
                          <option value="O+">O+ (পজিটিভ)</option>
                          <option value="O-">O- (নেগেটিভ)</option>
                          <option value="AB+">AB+ (পজিটিভ)</option>
                          <option value="AB-">AB- (নেগেটিভ)</option>
                        </select>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="p-3 rounded-2xl bg-obsidian-950/70 border border-slate-800 space-y-2.5">
                      <div className="text-[11px] font-bold text-emerald-400">
                        📍 সম্পূর্ণ এলাকা (বিভাগ → জেলা → উপজেলা → ইউনিয়ন → গ্রাম)
                      </div>
                      <BdAddressSelect
                        compact
                        value={{
                          division: newDivision,
                          district: newDistrict,
                          upazila: newUpazila,
                          union: newUnion,
                          village: newVillage
                        }}
                        onChange={(next) => {
                          setNewDivision(next.division);
                          setNewDistrict(next.district);
                          setNewUpazila(next.upazila);
                          setNewUnion(next.union);
                          setNewVillage(next.village);
                          setNewUnit([next.village, next.union, next.upazila, next.district].filter(Boolean).join(' • '));
                        }}
                      />
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">পদবী / দায়িত্ব:</label>
                      <input
                        type="text"
                        placeholder="যেমন: সাংগঠনিক সম্পাদক, ওয়ার্ড ৩"
                        value={newDesignation}
                        onChange={(e) => setNewDesignation(e.target.value)}
                        className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-800 bg-obsidian-900">
                {newCadreStep === 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowNewCadreModal(false)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-bold"
                    >
                      বাতিল
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFullName.trim() || !newPhone.trim()) {
                          alert('কর্মীর পূর্ণ নাম ও মোবাইল নম্বর দিন।');
                          return;
                        }
                        setNewCadreStep(2);
                      }}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md shadow-emerald-600/30"
                    >
                      পরবর্তী ধাপ (ঠিকানা ও দায়িত্ব) →
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setNewCadreStep(1)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-bold"
                    >
                      ← পূর্ববর্তী
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md shadow-emerald-600/30"
                    >
                      ✅ নিবন্ধন ও স্মার্ট আইডি ইস্যু করুন
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Instant QR / Token / Phone Cadre Verification Modal */}
      {showQrVerifyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-md rounded-3xl p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setShowQrVerifyModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-black text-white">🔍 QR টোকেন / মোবাইল দিয়ে কর্মী যাচাই</h3>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={qrInputToken}
                onChange={(e) => setQrInputToken(e.target.value)}
                placeholder="QR-AL-... অথবা মোবাইল নম্বর লিখুন"
                className="flex-1 bg-obsidian-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={qrVerifying || !qrInputToken.trim()}
                onClick={async () => {
                  setQrVerifying(true);
                  try {
                    const res = await api.verifyCadreQr(qrInputToken.trim());
                    setQrVerifyResult(res);
                  } finally {
                    setQrVerifying(false);
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50"
              >
                {qrVerifying ? 'যাচাই হচ্ছে...' : 'যাচাই করুন'}
              </button>
            </div>

            {qrVerifyResult && (
              <div
                className={`rounded-2xl p-4 border text-xs space-y-2 ${
                  qrVerifyResult.valid
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                }`}
              >
                <div className="font-black text-sm">{qrVerifyResult.status_bn}</div>
                {qrVerifyResult.cadre && (
                  <div className="space-y-1 pt-2 border-t border-slate-700/60 text-slate-200">
                    <div className="font-bold text-white">{qrVerifyResult.cadre.full_name} ({qrVerifyResult.cadre.phone})</div>
                    <div className="text-emerald-300">{qrVerifyResult.cadre.designation_bn || qrVerifyResult.cadre.role}</div>
                    <div className="text-slate-300">📍 {qrVerifyResult.cadre.location_label_bn}</div>
                    <div className="text-amber-300 font-mono text-[11px]">
                      QR: {qrVerifyResult.cadre.qr_code_token} • পয়েন্ট: {qrVerifyResult.cadre.loyalty_points}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
