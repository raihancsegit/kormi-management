'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CadreUser,
  DetentionRecord,
  DetentionDocument,
  DetentionStatus,
  BailStatus,
  KormiSubmissionStat,
  PARTY_WING_COLORS,
  PARTY_WING_LABELS_BN,
  PARTY_WING_LIST,
  PARTY_WING_SHORT_BN,
  PartyWing,
  ROLE_LABELS_BN,
  ROLE_RANK_MAP
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { exportBengaliPdfReport } from '@/lib/pdfExport';
import { BdAddressSelect } from './BdAddressSelect';
import { PaginationBar } from './PaginationBar';
import {
  Scale,
  Plus,
  Search,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
  Calendar,
  Phone,
  Copy,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Repeat,
  Lock
} from 'lucide-react';

interface DetentionRegistryProps {
  currentUser: CadreUser;
}

const STATUS_META: Record<DetentionStatus, { label: string; cls: string }> = {
  ON_REMAND: { label: '🚨 রিমান্ডে (জরুরি)', cls: 'bg-rose-600 text-white border-rose-500' },
  RE_ARRESTED_AT_GATE: { label: '🔴 জেলগেট পুনঃগ্রেপ্তার', cls: 'bg-red-600 text-white border-red-500' },
  IN_JAIL: { label: '🏛️ কারাগারে বন্দি', cls: 'bg-amber-600/20 text-amber-300 border-amber-500/40' },
  IN_CUSTODY_THANA: { label: '🚔 থানা/ডিবি হেফাজতে', cls: 'bg-orange-600/20 text-orange-300 border-orange-500/40' },
  MISSING_UNTRACED: { label: '⚠️ নিখোঁজ / সন্ধানহীন', cls: 'bg-fuchsia-600 text-white border-fuchsia-500' },
  BAIL_GRANTED_RELEASED: { label: '✅ জামিনে মুক্ত', cls: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40' },
  INJURED_MOVEMENT: { label: '🩹 আন্দোলনে আহত', cls: 'bg-orange-600 text-white border-orange-500' },
  MARTYR_DECEASED: { label: '🕊️ শহীদ / নিহত', cls: 'bg-slate-900 text-rose-300 border-rose-500/60' }
};

const BAIL_LABELS: Record<BailStatus, string> = {
  NOT_APPLIED: 'আবেদন করা হয়নি',
  LOWER_COURT_PENDING: 'নিম্ন আদালতে বিচারাধীন',
  HIGH_COURT_PENDING: 'হাইকোর্টে বিচারাধীন',
  BAIL_REJECTED: 'জামিন নামঞ্জুর',
  BAIL_GRANTED: 'জামিন মঞ্জুর'
};

export const DetentionRegistry: React.FC<DetentionRegistryProps> = ({ currentUser }) => {
  const [records, setRecords] = useState<DetentionRecord[]>([]);
  const [kormiLeaderboard, setKormiLeaderboard] = useState<KormiSubmissionStat[]>([]);
  const [summary, setSummary] = useState({
    total_records: 0,
    currently_in_jail: 0,
    on_remand: 0,
    repeat_detainees: 0,
    re_arrested_at_gate: 0,
    released_on_bail: 0,
    martyrs_count: 0,
    injured_count: 0,
    upcoming_hearings_7d: 0,
    total_legal_fund_bdt: 0
  });
  const isLeaderOrAdmin = (ROLE_RANK_MAP[currentUser.role] ?? 0) >= 2;
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [upazilaFilter, setUpazilaFilter] = useState<string>('ALL');
  const [repeatOnly, setRepeatOnly] = useState(false);
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, repeatOnly, upcomingOnly, searchQ]);

  const pagedRecords = useMemo(() => {
    const start = (page - 1) * pageSize;
    return records.slice(start, start + pageSize);
  }, [records, page, pageSize]);

  // Create New Detainee Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesignation, setNewDesignation] = useState('ইউনিয়ন / ওয়ার্ড কর্মী');
  const [newWing, setNewWing] = useState<PartyWing>('AWAMI_LEAGUE');
  const [newGeo, setNewGeo] = useState({
    division: currentUser.division_name_bn || 'ঢাকা',
    district: currentUser.district_name_bn || 'ঢাকা',
    upazila: currentUser.upazila_name_bn || 'সাভার',
    union: currentUser.union_name_bn || '',
    village: ''
  });
  const [newStatus, setNewStatus] = useState<DetentionStatus>('IN_JAIL');
  const [newThana, setNewThana] = useState('');
  const [newFir, setNewFir] = useState('');
  const [newSections, setNewSections] = useState('');
  const [newJail, setNewJail] = useState('');
  const [newCourt, setNewCourt] = useState('');
  const [newHearing, setNewHearing] = useState('');
  const [newLawyer, setNewLawyer] = useState('');
  const [newLawyerPhone, setNewLawyerPhone] = useState('');
  const [newFamilyName, setNewFamilyName] = useState('');
  const [newFamilyPhone, setNewFamilyPhone] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Repeat-Arrest Episode Modal
  const [reArrestTarget, setReArrestTarget] = useState<DetentionRecord | null>(null);
  const [epThana, setEpThana] = useState('');
  const [epLocation, setEpLocation] = useState('');
  const [epFir, setEpFir] = useState('');
  const [epJail, setEpJail] = useState('');
  const [epHearing, setEpHearing] = useState('');
  const [epStatus, setEpStatus] = useState<DetentionStatus>('RE_ARRESTED_AT_GATE');
  const [epJailGate, setEpJailGate] = useState(true);
  const [epRemandDays, setEpRemandDays] = useState('');
  const [epNotes, setEpNotes] = useState('');

  // Upcoming 14-Day Court Hearing Calendar & Reminders + Encrypted Document Vault
  const [upcomingHearings, setUpcomingHearings] = useState<(DetentionRecord & { days_left: number })[]>([]);
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);
  const [vaultDocType, setVaultDocType] = useState<DetentionDocument['doc_type']>('FIR');
  const [vaultDocTitle, setVaultDocTitle] = useState('');
  const [uploadingVaultFor, setUploadingVaultFor] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [res, hearList] = await Promise.all([
      api.getDetentions({
        requesterId: currentUser.id,
        status: statusFilter,
        repeatOnly,
        upcomingHearing: upcomingOnly,
        query: searchQ
      }),
      api.getUpcomingHearings(currentUser.id, 14)
    ]);
    const prisonerOnly = (res.items || []).filter((r) => r.current_status !== 'MARTYR_DECEASED');
    const geoFiltered = prisonerOnly.filter((r) => {
      if (districtFilter !== 'ALL' && (r.district_name_bn || '').trim() !== districtFilter) return false;
      if (upazilaFilter !== 'ALL' && (r.upazila_name_bn || '').trim() !== upazilaFilter) return false;
      return true;
    });
    setRecords(geoFiltered);
    setSummary({
      ...res.summary,
      total_records: Math.max(0, (res.summary.total_records || 0) - (res.summary.martyrs_count || 0)),
      martyrs_count: res.summary.martyrs_count ?? 0,
      injured_count: res.summary.injured_count ?? 0,
    });
    setKormiLeaderboard(res.kormi_leaderboard || []);
    setUpcomingHearings(hearList);
    setLoading(false);
  }, [currentUser.id, statusFilter, districtFilter, upazilaFilter, repeatOnly, upcomingOnly, searchQ]);

  const handleTriggerReminders = async () => {
    const res = await api.triggerCourtReminders();
    setReminderMsg(res.message || 'রিমাইন্ডার যাচাই সম্পন্ন!');
    setTimeout(() => setReminderMsg(null), 5000);
  };

  const handleVaultFileUpload = async (recordId: string, file: File) => {
    if (file.size > 3.2 * 1024 * 1024) {
      alert('ফাইল সাইজ সর্বোচ্চ ৩ MB হতে হবে।');
      return;
    }
    setUploadingVaultFor(recordId);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl) {
        await api.uploadDetentionDocument(recordId, {
          title_bn: vaultDocTitle.trim() || file.name,
          doc_type: vaultDocType,
          file_data_url: dataUrl,
          mime_type: file.type || 'image/jpeg',
          uploaded_by_id: currentUser.id,
          uploaded_by_name: currentUser.full_name
        });
        setVaultDocTitle('');
        await loadData();
      }
      setUploadingVaultFor(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteVaultDoc = async (recordId: string, docId: string) => {
    await api.deleteDetentionDocument(recordId, docId);
    await loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newThana.trim()) return;
    const created = await api.createDetention({
      full_name: newName.trim(),
      designation_bn: newDesignation.trim(),
      wing: newWing,
      division_name_bn: newGeo.division,
      district_name_bn: newGeo.district,
      upazila_name_bn: newGeo.upazila,
      union_name_bn: newGeo.union,
      village_name_bn: newGeo.village,
      current_status: newStatus,
      thana_or_agency_bn: newThana.trim(),
      case_fir_no: newFir.trim() || 'মামলা নং অপেক্ষমাণ',
      sections_bn: newSections.trim(),
      jail_name_bn: newJail.trim(),
      court_name_bn: newCourt.trim(),
      next_hearing_date: newHearing.trim() || undefined,
      assigned_lawyer_bn: newLawyer.trim(),
      lawyer_phone: newLawyerPhone.trim(),
      family_contact_name: newFamilyName.trim(),
      family_contact_phone: newFamilyPhone.trim(),
      notes_bn: newNotes.trim(),
      reported_by_id: currentUser.id,
      reported_by_name: currentUser.full_name
    });
    if (created) {
      setShowCreateModal(false);
      setNewName('');
      setNewThana('');
      setNewFir('');
      setNewJail('');
      setNewNotes('');
      loadData();
    }
  };

  const handleAddRepeatEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reArrestTarget || !epThana.trim()) return;
    const updated = await api.addDetentionEpisode(reArrestTarget.id, {
      arrested_at: new Date().toISOString().split('T')[0],
      arrest_location_bn: epLocation.trim() || (epJailGate ? 'জেলগেট থেকে পুনঃগ্রেপ্তার' : reArrestTarget.unit_name_bn),
      thana_or_agency_bn: epThana.trim(),
      case_fir_no: epFir.trim() || 'নতুন মামলা / শ্যোন অ্যারেস্ট',
      jail_name_bn: epJail.trim() || reArrestTarget.current_jail_bn,
      next_hearing_date: epHearing.trim() || undefined,
      bail_status: 'LOWER_COURT_PENDING',
      remand_days: epRemandDays ? Number(epRemandDays) : undefined,
      was_jailgate_rearrest: epJailGate,
      notes_bn: epNotes.trim(),
      current_status: epStatus,
      actor_id: currentUser.id
    });
    if (updated) {
      setReArrestTarget(null);
      setEpThana('');
      setEpLocation('');
      setEpFir('');
      setEpNotes('');
      setExpandedId(updated.id);
      loadData();
    }
  };

  const handleQuickStatus = async (rec: DetentionRecord, nextStatus: DetentionStatus) => {
    await api.updateDetention(rec.id, {
      current_status: nextStatus,
      latest_bail_status: nextStatus === 'BAIL_GRANTED_RELEASED' ? 'BAIL_GRANTED' : undefined,
      latest_released_at: nextStatus === 'BAIL_GRANTED_RELEASED' ? new Date().toISOString().split('T')[0] : undefined,
      actor_id: currentUser.id
    });
    loadData();
  };

  const handleAddLegalFund = async (rec: DetentionRecord) => {
    const nextFund = (rec.legal_fund_disbursed_bdt || 0) + 10000;
    await api.updateDetention(rec.id, {
      legal_fund_disbursed_bdt: nextFund,
      actor_id: currentUser.id
    });
    loadData();
  };

  const copyLawyerBrief = (rec: DetentionRecord) => {
    const latest = rec.episodes[rec.episodes.length - 1];
    const txt = `⚖️ আইনি সহায়তা সংক্ষিপ্তসার\nনাম: ${rec.full_name} (${rec.designation_bn})\nইউনিট: ${rec.unit_name_bn}\nমোট গ্রেপ্তার: ${rec.arrest_count} বার\nবর্তমান অবস্থা: ${STATUS_META[rec.current_status].label}\nকারাগার/থানা: ${rec.current_jail_bn || latest?.thana_or_agency_bn || ''}\nসর্বশেষ মামলা: ${latest?.case_fir_no || ''} (${latest?.sections_bn || ''})\nপরবর্তী হাজিরা: ${rec.next_hearing_date || 'নির্ধারিত হয়নি'}`;
    navigator.clipboard?.writeText(txt).catch(() => { });
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-5 border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-rose-400" />
            <h2 className="text-lg font-black text-white">
              কারাবন্দি, রিমান্ড ও পুনঃগ্রেপ্তার রেজিস্ট্রি (Repeat-Arrest Tracker)
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <Lock className="w-3 h-3" /> AES-256 এনক্রিপ্টেড • এলাকাভিত্তিক গোপনীয়তা
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            কারাগারে থাকা কর্মী, রিমান্ড, জেলগেট থেকে পুনঃগ্রেপ্তার (Shown Arrest), একাধিকবার গ্রেপ্তারের টাইমলাইন ও কোর্ট হাজিরার সম্পূর্ণ সুরক্ষিত রেকর্ড।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              exportBengaliPdfReport({
                titleBn: 'কারাবন্দি, রিমান্ড ও পুনঃগ্রেপ্তার রেজিস্ট্রি রিপোর্ট',
                subtitleBn: 'আদালত, আইনজীবী ও কেন্দ্রীয় লিগ্যাল সেলের জন্য প্রস্তুতকৃত পূর্ণাঙ্গ তালিকা',
                summaryPills: [
                  { label: 'মোট নথিভুক্ত', value: `${summary.total_records} জন` },
                  { label: 'বর্তমানে কারাগারে', value: `${summary.currently_in_jail} জন` },
                  { label: 'বর্তমানে রিমান্ডে', value: `${summary.on_remand} জন` },
                  { label: '২+ বার পুনঃগ্রেপ্তার', value: `${summary.repeat_detainees} জন` },
                  { label: 'মোট আইনি সহায়তা', value: `৳${summary.total_legal_fund_bdt.toLocaleString()}` }
                ],
                headers: ['নাম ও পদবি', 'এলাকা / ইউনিট', 'বর্তমান অবস্থা', 'গ্রেপ্তার সংখ্যা', 'কারাগার / মামলা নং', 'পরবর্তী হাজিরা', 'আইনজীবী'],
                rows: records.map((r) => {
                  const ep = r.episodes[r.episodes.length - 1];
                  return [
                    `${r.full_name} (${r.designation_bn})`,
                    r.unit_name_bn,
                    STATUS_META[r.current_status]?.label || r.current_status,
                    `${r.arrest_count} বার`,
                    `${r.current_jail_bn || '—'} | ${ep?.case_fir_no || '—'}`,
                    r.next_hearing_date || '—',
                    r.assigned_lawyer_bn ? `${r.assigned_lawyer_bn} ${r.lawyer_phone || ''}` : '—'
                  ];
                })
              })
            }
            className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-black text-white flex items-center gap-1.5"
          >
            🖨️ PDF রিপোর্ট
          </button>
          <button
            onClick={loadData}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> রিফ্রেশ
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white flex items-center gap-1.5 shadow-lg shadow-rose-600/20"
          >
            <Plus className="w-4 h-4" /> নতুন গ্রেপ্তার নথিভুক্ত করুন
          </button>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <button
          type="button"
          onClick={() => { setStatusFilter('ALL'); setRepeatOnly(false); setUpcomingOnly(false); }}
          className="text-left glass-card rounded-xl p-3.5 border border-slate-800 hover:border-slate-600 transition cursor-pointer"
        >
          <p className="text-[11px] text-slate-400 font-bold">মোট নথিভুক্ত</p>
          <p className="text-2xl font-black text-white mt-1">{summary.total_records}</p>
        </button>
        <button
          type="button"
          onClick={() => { setStatusFilter('ALL_IN_JAIL'); setRepeatOnly(false); setUpcomingOnly(false); }}
          className="text-left glass-card rounded-xl p-3.5 border border-amber-500/30 hover:border-amber-400 transition cursor-pointer"
        >
          <p className="text-[11px] text-amber-400 font-bold">🏛️ বর্তমানে কারাগারে</p>
          <p className="text-2xl font-black text-amber-300 mt-1">{summary.currently_in_jail}</p>
        </button>
        <button
          type="button"
          onClick={() => { setStatusFilter('ON_REMAND'); setRepeatOnly(false); setUpcomingOnly(false); }}
          className="text-left glass-card rounded-xl p-3.5 border border-rose-500/40 bg-rose-950/20 hover:border-rose-400 transition cursor-pointer"
        >
          <p className="text-[11px] text-rose-400 font-bold">🚨 বর্তমানে রিমান্ডে</p>
          <p className="text-2xl font-black text-rose-300 mt-1">{summary.on_remand}</p>
        </button>
        <button
          type="button"
          onClick={() => { setStatusFilter('ALL'); setRepeatOnly(true); setUpcomingOnly(false); }}
          className="text-left glass-card rounded-xl p-3.5 border border-red-500/40 bg-red-950/20 hover:border-red-400 transition cursor-pointer"
        >
          <p className="text-[11px] text-red-400 font-bold">🔴 ২+ বার পুনঃগ্রেপ্তার</p>
          <p className="text-2xl font-black text-red-300 mt-1">{summary.repeat_detainees}</p>
        </button>
        <button
          type="button"
          onClick={() => { setStatusFilter('ALL'); setRepeatOnly(false); setUpcomingOnly(true); }}
          className="text-left glass-card rounded-xl p-3.5 border border-cyan-500/30 hover:border-cyan-400 transition cursor-pointer"
        >
          <p className="text-[11px] text-cyan-400 font-bold">📅 ৭ দিনে কোর্ট হাজিরা</p>
          <p className="text-2xl font-black text-cyan-300 mt-1">{summary.upcoming_hearings_7d}</p>
        </button>
        <button
          type="button"
          onClick={() => { setStatusFilter('INJURED_MOVEMENT'); setRepeatOnly(false); setUpcomingOnly(false); }}
          className="text-left glass-card rounded-xl p-3.5 border border-rose-500/30 hover:border-rose-400 transition cursor-pointer"
        >
          <p className="text-[11px] text-rose-300 font-bold">🩹 আন্দোলনে আহত</p>
          <p className="text-2xl font-black text-white mt-1">
            {summary.injured_count || 0}
          </p>
        </button>
        <div className="glass-card rounded-xl p-3.5 border border-emerald-500/30">
          <p className="text-[11px] text-emerald-400 font-bold">⚖️ মোট আইনি সহায়তা</p>
          <p className="text-xl font-black text-emerald-300 mt-1">৳{summary.total_legal_fund_bdt.toLocaleString()}</p>
        </div>
      </div>

      {/* Kormi Submission Leaderboard — STRICTLY visible ONLY to Upper Leaders & Admin */}
      {isLeaderOrAdmin && kormiLeaderboard.length > 0 && (
        <div className="glass-card rounded-2xl p-4 border border-amber-500/30 bg-amber-950/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                <span>📊 কর্মী সাবমিশন পরিসংখ্যান (শুধু নেতা ও অ্যাডমিন)</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                কোন কর্মী জেল-বন্দি/আহত/নিহত এবং ফেসবুক/ইনস্টাগ্রাম অপপ্রচারে মোট কতটি তথ্য জমা দিয়েছেন
              </p>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
              মোট {kormiLeaderboard.length} জন সক্রিয় কর্মী
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {kormiLeaderboard.slice(0, 9).map((k, idx) => (
              <div
                key={k.user_id}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-white truncate">
                    #{idx + 1} {k.full_name}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {ROLE_LABELS_BN[k.role] || k.role} • {k.upazila_name_bn || k.district_name_bn}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-black text-amber-300">{k.total_count} টি</span>
                  <p className="text-[10px] text-slate-400">
                    বন্দি/আহত: {k.detention_count} • মিডিয়া: {k.media_dossier_count}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming 14-Day Court Hearing Calendar + 1-Click Auto-Reminder Trigger */}
      <div className="glass-card rounded-2xl p-4 border border-cyan-500/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> আগামী ১৪ দিনের কোর্ট হাজিরা ক্যালেন্ডার ({upcomingHearings.length}টি নির্ধারিত)
            </h3>
            <p className="text-[11px] text-slate-400">
              হাজিরার ৩ দিন ও ১ দিন আগে অটোমেটিক নেতা ও লিগ্যাল সেলের বেল আইকনে রিমাইন্ডার অ্যালার্ট চলে যায়।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleTriggerReminders}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black"
            >
              🔔 এখনই রিমাইন্ডার পাঠান
            </button>
            {upcomingHearings.length > 0 && (
              <button
                onClick={() =>
                  exportBengaliPdfReport({
                    titleBn: 'আগামী ১৪ দিনের কোর্ট হাজিরা ক্যালেন্ডার',
                    subtitleBn: `মোট নির্ধারিত হাজিরা: ${upcomingHearings.length}টি`,
                    headers: ['হাজিরার তারিখ', 'বাকি সময়', 'কর্মীর নাম', 'কারাগার / মামলা নং', 'আইনজীবী ও ফোন'],
                    rows: upcomingHearings.map((h) => [
                      h.next_hearing_date || '—',
                      h.days_left === 0 ? '🔴 আজ!' : h.days_left === 1 ? '🟠 আগামীকাল' : `${h.days_left} দিন বাকি`,
                      `${h.full_name} (${h.unit_name_bn})`,
                      `${h.current_jail_bn || '—'} | ${h.episodes[h.episodes.length - 1]?.case_fir_no || '—'}`,
                      h.assigned_lawyer_bn ? `${h.assigned_lawyer_bn} (${h.lawyer_phone || ''})` : '—'
                    ])
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold"
              >
                🖨️ হাজিরা PDF
              </button>
            )}
          </div>
        </div>
        {reminderMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs font-bold text-emerald-300">
            ✅ {reminderMsg}
          </div>
        )}
        {upcomingHearings.length === 0 ? (
          <p className="text-xs text-slate-400">আগামী ১৪ দিনে কোনো কোর্ট হাজিরার তারিখ পাওয়া যায়নি।</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {upcomingHearings.slice(0, 6).map((h) => (
              <div
                key={h.id}
                className={`p-3 rounded-xl border text-xs space-y-1 ${h.days_left <= 1
                  ? 'bg-rose-950/40 border-rose-500/50'
                  : h.days_left <= 3
                    ? 'bg-amber-950/30 border-amber-500/40'
                    : 'bg-slate-900/80 border-slate-800'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <strong className="text-white truncate">{h.full_name}</strong>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${h.days_left === 0
                      ? 'bg-rose-600 text-white'
                      : h.days_left === 1
                        ? 'bg-orange-600 text-white'
                        : 'bg-cyan-600/25 text-cyan-300'
                      }`}
                  >
                    {h.days_left === 0 ? '🔴 আজ!' : h.days_left === 1 ? '🟠 আগামীকাল' : `${h.days_left} দিন বাকি`}
                  </span>
                </div>
                <p className="text-cyan-300 font-bold">📅 {h.next_hearing_date} • 🏛️ {h.current_jail_bn || h.unit_name_bn}</p>
                {h.assigned_lawyer_bn && (
                  <p className="text-[11px] text-emerald-300">⚖️ {h.assigned_lawyer_bn} {h.lawyer_phone ? `(${h.lawyer_phone})` : ''}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="glass-card rounded-2xl p-3.5 border border-slate-800 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="কর্মীর নাম, এলাকা, কারাগার, থানা বা মামলা নং খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল অবস্থা</option>
          <option value="ALL_IN_JAIL">🏛️ সকল কারাবন্দি ও হেফাজতে</option>
          <option value="INJURED_MOVEMENT">🩹 আন্দোলনে আহত</option>
          <option value="ON_REMAND">🚨 রিমান্ডে</option>
          <option value="RE_ARRESTED_AT_GATE">🔴 জেলগেট পুনঃগ্রেপ্তার</option>
          <option value="IN_JAIL">🏛️ কারাগারে বন্দি</option>
          <option value="IN_CUSTODY_THANA">🚔 থানা হেফাজতে</option>
          <option value="BAIL_GRANTED_RELEASED">✅ জামিনে মুক্ত</option>
        </select>
        <select
          value={districtFilter}
          onChange={(e) => {
            setDistrictFilter(e.target.value);
            setUpazilaFilter('ALL');
          }}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল জেলা</option>
          {Array.from(new Set(records.map((r) => (r.district_name_bn || '').trim()).filter(Boolean))).sort().map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={upazilaFilter}
          onChange={(e) => setUpazilaFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল উপজেলা / থানা</option>
          {Array.from(
            new Set(
              records
                .filter((r) => districtFilter === 'ALL' || (r.district_name_bn || '').trim() === districtFilter)
                .map((r) => (r.upazila_name_bn || '').trim())
                .filter(Boolean)
            )
          ).sort().map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
        <button
          onClick={() => setRepeatOnly(!repeatOnly)}
          className={`px-3 py-2 rounded-xl text-xs font-black border transition ${repeatOnly
            ? 'bg-red-600 text-white border-red-500'
            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
        >
          🔴 ২+ বার পুনঃগ্রেপ্তার ({summary.repeat_detainees})
        </button>
        <button
          onClick={() => setUpcomingOnly(!upcomingOnly)}
          className={`px-3 py-2 rounded-xl text-xs font-black border transition ${upcomingOnly
            ? 'bg-cyan-600 text-white border-cyan-500'
            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
        >
          📅 আসন্ন হাজিরা ({summary.upcoming_hearings_7d})
        </button>
      </div>

      {/* Records List with Multi-Arrest Timelines */}
      {loading ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          সুরক্ষিত কারাবন্দি রেজিস্ট্রি লোড হচ্ছে...
        </div>
      ) : records.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          এই ফিল্টারে কোনো কারাবন্দি রেকর্ড পাওয়া যায়নি।
        </div>
      ) : (
        <div className="space-y-3">
          {pagedRecords.map((rec) => {
            const st = STATUS_META[rec.current_status] || STATUS_META.IN_JAIL;
            const isOpen = expandedId === rec.id;
            const latestEp = rec.episodes[rec.episodes.length - 1];
            return (
              <div
                key={rec.id}
                className={`glass-card rounded-2xl p-4 border transition ${rec.arrest_count >= 2 || rec.current_status === 'ON_REMAND'
                  ? 'border-rose-500/40'
                  : 'border-slate-800'
                  }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[260px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-white">{rec.full_name}</h3>
                      <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${st.cls}`}>
                        {st.label}
                      </span>
                      <span
                        className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${rec.arrest_count >= 2
                          ? 'bg-red-600 text-white border-red-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                      >
                        <Repeat className="w-3 h-3 inline mr-1" />
                        মোট {rec.arrest_count} বার গ্রেপ্তার
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-semibold flex flex-wrap items-center gap-2">
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-bold text-white"
                        style={{ backgroundColor: PARTY_WING_COLORS[rec.wing || 'AWAMI_LEAGUE'] }}
                      >
                        {PARTY_WING_SHORT_BN[rec.wing || 'AWAMI_LEAGUE']}
                      </span>
                      <span>{rec.designation_bn} • 📍 {rec.unit_name_bn}</span>
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400 pt-1">
                      {rec.current_jail_bn && <span>🏛️ {rec.current_jail_bn}</span>}
                      {latestEp?.case_fir_no && <span>📄 মামলা: {latestEp.case_fir_no}</span>}
                      {rec.next_hearing_date && (
                        <span className="text-cyan-300 font-bold flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> পরবর্তী হাজিরা: {rec.next_hearing_date}
                        </span>
                      )}
                      {rec.assigned_lawyer_bn && (
                        <span className="text-emerald-300 font-bold">
                          ⚖️ {rec.assigned_lawyer_bn} {rec.lawyer_phone ? `(${rec.lawyer_phone})` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {rec.current_status !== 'MARTYR_DECEASED' && (
                      <button
                        onClick={() => {
                          setReArrestTarget(rec);
                          setEpJail(rec.current_jail_bn || '');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> + পুনঃগ্রেপ্তার যোগ
                      </button>
                    )}
                    {rec.current_status !== 'BAIL_GRANTED_RELEASED' && rec.current_status !== 'MARTYR_DECEASED' && (
                      <button
                        onClick={() => handleQuickStatus(rec, 'BAIL_GRANTED_RELEASED')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> জামিনে মুক্ত
                      </button>
                    )}
                    <button
                      onClick={() => copyLawyerBrief(rec)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedId === rec.id ? 'কপি হয়েছে ✓' : 'লিগ্যাল ব্রিফ'}
                    </button>
                    <button
                      onClick={() => setExpandedId(isOpen ? null : rec.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-black flex items-center gap-1 whitespace-nowrap"
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      টাইমলাইন ({rec.episodes.length})
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`"${rec.full_name}"-এর রেকর্ডটি মুছে ফেলতে চান?`)) return;
                        const ok = await api.deleteDetention(rec.id);
                        if (ok) setRecords((prev) => prev.filter((x) => x.id !== rec.id));
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-700 text-rose-300 hover:text-white text-xs font-bold whitespace-nowrap transition"
                      title="রেকর্ড মুছুন"
                    >
                      🗑️ মুছুন
                    </button>
                  </div>
                </div>

                {/* Expanded Multi-Arrest Timeline + Family Welfare Box */}
                {isOpen && (
                  <div className="mt-4 pt-4 border-t border-slate-800 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <p className="text-slate-400 font-bold">পরিবারের যোগাযোগ (সুরক্ষিত)</p>
                        <p className="text-white font-black mt-1">
                          {rec.family_contact_name || 'তথ্য যুক্ত হয়নি'}
                        </p>
                        {rec.family_contact_phone && (
                          <p className="text-emerald-300 font-bold mt-0.5 flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {rec.family_contact_phone}
                          </p>
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-slate-400 font-bold">দলীয় আইনি সহায়তা প্রদান</p>
                          <p className="text-emerald-300 font-black text-base mt-1">
                            ৳{(rec.legal_fund_disbursed_bdt || 0).toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={() => handleAddLegalFund(rec)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black"
                        >
                          +৳১০,০০০
                        </button>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-slate-400 font-bold">মাসিক পরিবার ভাতা</p>
                          <p className="text-amber-300 font-black text-base mt-1">
                            ৳{(rec.monthly_family_support_bdt || 0).toLocaleString()} / মাস
                          </p>
                        </div>
                        {isLeaderOrAdmin && (
                          <button
                            onClick={async () => {
                              await api.updateDetention(rec.id, {
                                monthly_family_support_bdt: (rec.monthly_family_support_bdt || 0) + 5000,
                                actor_id: currentUser.id,
                              });
                              loadData();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-black"
                          >
                            +৳৫,০০০
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-black text-rose-300 mb-2 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" /> ক্রমিক গ্রেপ্তার ও পুনঃগ্রেপ্তার টাইমলাইন ({rec.episodes.length}টি ঘটনা)
                      </h4>
                      <div className="space-y-2.5">
                        {rec.episodes.map((ep) => (
                          <div
                            key={ep.episode_no}
                            className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap justify-between gap-2"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-rose-600/20 text-rose-300 border border-rose-500/30 text-[11px] font-black">
                                  #{ep.episode_no}ম বার গ্রেপ্তার
                                </span>
                                <span className="text-xs font-bold text-white">
                                  তারিখ: {ep.arrested_at} {ep.released_at ? `→ মুক্তি: ${ep.released_at}` : '(চলমান)'}
                                </span>
                                {ep.was_jailgate_rearrest && (
                                  <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black">
                                    🔴 জেলগেট পুনঃগ্রেপ্তার / শ্যোন অ্যারেস্ট
                                  </span>
                                )}
                                {ep.remand_days ? (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-600/25 text-amber-300 text-[10px] font-black">
                                    রিমান্ড: {ep.remand_days} দিন
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-xs text-slate-300">
                                🚔 {ep.thana_or_agency_bn} • 📍 {ep.arrest_location_bn}
                              </p>
                              <p className="text-xs text-slate-400">
                                📄 মামলা: <strong className="text-slate-200">{ep.case_fir_no}</strong>
                                {ep.sections_bn ? ` • ধারা: ${ep.sections_bn}` : ''}
                                {ep.jail_name_bn ? ` • 🏛️ ${ep.jail_name_bn}` : ''}
                              </p>
                              {ep.notes_bn && <p className="text-xs text-slate-300 italic">"{ep.notes_bn}"</p>}
                            </div>
                            <div className="text-right text-xs">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-cyan-300 font-bold">
                                {BAIL_LABELS[ep.bail_status] || ep.bail_status}
                              </span>
                              {ep.next_hearing_date && (
                                <p className="text-[11px] text-amber-300 font-bold mt-1.5">
                                  হাজিরা: {ep.next_hearing_date}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* AES-256 Encrypted Document Vault (FIR, Bail Order, Chargesheet) */}
                    <div className="pt-3 border-t border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" /> 📁 এনক্রিপ্টেড ডকুমেন্ট ভল্ট (FIR, জামিননামা, চার্জশিট — {rec.documents?.length || 0}টি ফাইল)
                        </h4>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={vaultDocType}
                          onChange={(e) => setVaultDocType(e.target.value as DetentionDocument['doc_type'])}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-bold"
                        >
                          <option value="FIR">📄 FIR / এজাহার কপি</option>
                          <option value="BAIL_ORDER">✅ জামিন অর্ডার</option>
                          <option value="CHARGESHEET">📋 চার্জশিট</option>
                          <option value="MEDICAL">🏥 মেডিকেল রিপোর্ট</option>
                          <option value="OTHER">📎 অন্যান্য</option>
                        </select>
                        <input
                          value={vaultDocTitle}
                          onChange={(e) => setVaultDocTitle(e.target.value)}
                          placeholder="ফাইলের শিরোনাম (যেমন: সাভার থানা FIR-৪২)"
                          className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                        <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer">
                          {uploadingVaultFor === rec.id ? '⏳ আপলোড হচ্ছে...' : '📤 ছবি / PDF আপলোড'}
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleVaultFileUpload(rec.id, f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {rec.documents && rec.documents.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {rec.documents.map((doc) => (
                            <div
                              key={doc.id}
                              className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-white truncate">
                                  [{doc.doc_type}] {doc.title_bn}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  আপলোড: {doc.uploaded_by_name} • {doc.uploaded_at}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={doc.file_data_url}
                                  download={doc.title_bn}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 rounded-lg bg-cyan-600/20 text-cyan-300 font-bold"
                                >
                                  দেখুন / ডাউনলোড
                                </a>
                                <button
                                  onClick={() => handleDeleteVaultDoc(rec.id, doc.id)}
                                  className="px-2 py-1 rounded-lg bg-rose-600/20 text-rose-300 font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar
              currentPage={page}
              totalItems={records.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[6, 12, 24]}
              itemLabelBn={statusFilter === 'MARTYR_DECEASED' ? 'জন শহীদ / নিহত' : 'জন কারাবন্দি / নথিভুক্ত'}
            />
          </div>
        </div>
      )}

      {/* Create New Detainee Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateRecord}
            className="glass-card rounded-2xl border border-slate-700 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-black text-white">🏛️ নতুন গ্রেপ্তার / কারাবন্দি কর্মী নথিভুক্ত করুন</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white text-sm font-bold">
                ✕ বন্ধ
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="কর্মীর পূর্ণ নাম *" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newDesignation} onChange={(e) => setNewDesignation(e.target.value)} placeholder="পদবি (যেমন: ওয়ার্ড যুবলীগ সম্পাদক)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <select value={newWing} onChange={(e) => setNewWing(e.target.value as PartyWing)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
                  {PARTY_WING_LIST.map((w) => (
                    <option key={w} value={w}>
                      {PARTY_WING_LABELS_BN[w]}
                    </option>
                  ))}
                </select>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as DetentionStatus)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
                  <option value="IN_JAIL">🏛️ কারাগারে বন্দি</option>
                  <option value="ON_REMAND">🚨 রিমান্ডে (জরুরি)</option>
                  <option value="IN_CUSTODY_THANA">🚔 থানা/ডিবি হেফাজতে</option>
                  <option value="RE_ARRESTED_AT_GATE">🔴 জেলগেট পুনঃগ্রেপ্তার</option>
                  <option value="MISSING_UNTRACED">⚠️ নিখোঁজ / সন্ধানহীন</option>
                  <option value="INJURED_MOVEMENT">🩹 আন্দোলনে আহত</option>
                  <option value="MARTYR_DECEASED">🕊️ শহীদ / নিহত</option>
                </select>
              </div>

              <BdAddressSelect value={newGeo} onChange={setNewGeo} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input required value={newThana} onChange={(e) => setNewThana(e.target.value)} placeholder="কোন থানা/সংস্থা গ্রেপ্তার করেছে *" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newFir} onChange={(e) => setNewFir(e.target.value)} placeholder="মামলা / জিআর / এফআইআর নম্বর" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newSections} onChange={(e) => setNewSections(e.target.value)} placeholder="ধারা (যেমন: ১৫(৩), বিস্ফোরক আইন)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newJail} onChange={(e) => setNewJail(e.target.value)} placeholder="বর্তমান কারাগারের নাম (যেমন: কেরানীগঞ্জ)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newCourt} onChange={(e) => setNewCourt(e.target.value)} placeholder="আদালতের নাম" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input type="date" value={newHearing} onChange={(e) => setNewHearing(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newLawyer} onChange={(e) => setNewLawyer(e.target.value)} placeholder="দায়িত্বপ্রাপ্ত আইনজীবীর নাম" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newLawyerPhone} onChange={(e) => setNewLawyerPhone(e.target.value)} placeholder="আইনজীবীর ফোন নম্বর" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newFamilyName} onChange={(e) => setNewFamilyName(e.target.value)} placeholder="পরিবারের সদস্যের নাম" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
                <input value={newFamilyPhone} onChange={(e) => setNewFamilyPhone(e.target.value)} placeholder="পরিবারের গোপন ফোন নম্বর" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              </div>
              <textarea rows={2} value={newNotes} onChange={(e) => setNewNotes(e.target.value)} placeholder="অতিরিক্ত বিবরণ বা শারীরিক/চিকিৎসা নোট..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            </div>
            <div className="shrink-0 flex justify-end gap-2 px-6 py-4 border-t border-slate-800">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300">বাতিল</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white">✅ এনক্রিপ্টেড রেকর্ডে সংরক্ষণ করুন</button>
            </div>
          </form>
        </div>
      )}

      {/* 1-Click Repeat Arrest Episode Modal */}
      {reArrestTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleAddRepeatEpisode}
            className="glass-card rounded-2xl p-6 border border-red-500/40 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3"
          >
            <h3 className="text-base font-black text-rose-300">
              🔴 পুনঃগ্রেপ্তার (#{(reArrestTarget.arrest_count || 1) + 1}ম বার) — {reArrestTarget.full_name}
            </h3>
            <p className="text-xs text-slate-400">
              জামিনের পর বা জেলগেট থেকে আবার গ্রেপ্তার হলে এখানে যুক্ত করুন — স্বয়ংক্রিয়ভাবে কেন্দ্রীয় লিগ্যাল সেলে লাল অ্যালার্ট যাবে।
            </p>
            <input required value={epThana} onChange={(e) => setEpThana(e.target.value)} placeholder="কোন থানা / ডিবি / সংস্থা আবার গ্রেপ্তার করেছে *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input value={epLocation} onChange={(e) => setEpLocation(e.target.value)} placeholder="কোথা থেকে গ্রেপ্তার করেছে (যেমন: কাশিমপুর জেলগেট)" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input value={epFir} onChange={(e) => setEpFir(e.target.value)} placeholder="নতুন মামলা / এফআইআর নং" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              <input value={epRemandDays} onChange={(e) => setEpRemandDays(e.target.value)} type="number" placeholder="রিমান্ড দিন (থাকলে)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={epJail} onChange={(e) => setEpJail(e.target.value)} placeholder="নতুন কারাগার / থানা হেফাজত" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              <input type="date" value={epHearing} onChange={(e) => setEpHearing(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            </div>
            <select value={epStatus} onChange={(e) => setEpStatus(e.target.value as DetentionStatus)} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
              <option value="RE_ARRESTED_AT_GATE">🔴 জেলগেট থেকে পুনঃগ্রেপ্তার (Shown Arrest)</option>
              <option value="ON_REMAND">🚨 রিমান্ডে নেওয়া হয়েছে</option>
              <option value="IN_JAIL">🏛️ পুনরায় কারাগারে প্রেরণ</option>
              <option value="IN_CUSTODY_THANA">🚔 থানা/ডিবি হেফাজতে</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-rose-300 font-bold cursor-pointer">
              <input type="checkbox" checked={epJailGate} onChange={(e) => setEpJailGate(e.target.checked)} />
              জেলগেট থেকে পুনঃগ্রেপ্তার / শ্যোন অ্যারেস্ট হিসেবে চিহ্নিত করুন
            </label>
            <textarea rows={2} value={epNotes} onChange={(e) => setEpNotes(e.target.value)} placeholder="ঘটনার বিবরণ..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReArrestTarget(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300">বাতিল</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-black text-white">🔴 পুনঃগ্রেপ্তার সংরক্ষণ করুন</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
