'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CadreUser,
  DetentionRecord,
  PartyWing,
  PARTY_WING_SHORT_BN
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { exportBengaliPdfReport } from '@/lib/pdfExport';
import { PaginationBar } from './PaginationBar';
import { BdAddressSelect } from './BdAddressSelect';
import {
  HeartHandshake,
  Plus,
  Search,
  RefreshCw,
  Printer,
  Copy,
  MapPin,
  Calendar,
  X,
  Building2,
  RotateCcw,
  IdCard,
  Download,
  ImagePlus,
  Pencil,
  Trash2,
  ExternalLink
} from 'lucide-react';

interface MartyrRegistryProps {
  currentUser: CadreUser;
}

export const MartyrRegistry: React.FC<MartyrRegistryProps> = ({ currentUser }) => {
  const [records, setRecords] = useState<DetentionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [upazilaFilter, setUpazilaFilter] = useState<string>('ALL');
  const [wingFilter, setWingFilter] = useState<string>('ALL');
  const [timeFilter, setTimeFilter] = useState<'ALL' | '7D' | '30D'>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTarget, setEditTarget] = useState<DetentionRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [profileCardTarget, setProfileCardTarget] = useState<DetentionRecord | null>(null);
  const [profileCardPhoto, setProfileCardPhoto] = useState<string>('');

  // Form states (shared for Create & Edit)
  const [newName, setNewName] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newFatherName, setNewFatherName] = useState('');
  const [newAgeLabel, setNewAgeLabel] = useState('');
  const [newWing, setNewWing] = useState<PartyWing>('AWAMI_LEAGUE');
  const [newDivision, setNewDivision] = useState('ঢাকা');
  const [newDistrict, setNewDistrict] = useState('গোপালগঞ্জ');
  const [newUpazila, setNewUpazila] = useState('');
  const [newUnion, setNewUnion] = useState('');
  const [newVillage, setNewVillage] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newLocation, setNewLocation] = useState('');
  const [newFacility, setNewFacility] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newNewsUrl, setNewNewsUrl] = useState('');
  const [newFamilyName, setNewFamilyName] = useState('');
  const [newFamilyPhone, setNewFamilyPhone] = useState('');
  const [newMonthlySupport, setNewMonthlySupport] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getDetentions({
        requesterId: currentUser.id,
        status: 'MARTYR_DECEASED'
      });
      setRecords(res.items || []);
    } finally {
      setLoading(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQ, districtFilter, upazilaFilter, wingFilter, timeFilter]);

  const districtStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of records) {
      const d = (r.district_name_bn || 'অন্যান্য').trim();
      map.set(d, (map.get(d) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count);
  }, [records]);

  const availableUpazilas = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (districtFilter !== 'ALL' && (r.district_name_bn || '').trim() !== districtFilter) continue;
      if (r.upazila_name_bn && r.upazila_name_bn.trim()) {
        set.add(r.upazila_name_bn.trim());
      }
    }
    return Array.from(set).sort();
  }, [records, districtFilter]);

  const filteredRecords = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    const nowMs = Date.now();
    const cutoff =
      timeFilter === '7D'
        ? nowMs - 7 * 86400 * 1000
        : timeFilter === '30D'
        ? nowMs - 30 * 86400 * 1000
        : 0;
    return records.filter((r) => {
      if (districtFilter !== 'ALL' && (r.district_name_bn || '').trim() !== districtFilter) return false;
      if (upazilaFilter !== 'ALL' && (r.upazila_name_bn || '').trim() !== upazilaFilter) return false;
      if (wingFilter !== 'ALL' && (r.wing || 'AWAMI_LEAGUE') !== wingFilter) return false;
      if (cutoff > 0) {
        const dt = r.episodes?.[0]?.arrested_at || r.created_at;
        const ms = Date.parse(dt || '');
        if (Number.isNaN(ms) || ms < cutoff) return false;
      }
      if (q) {
        const hay = [
          r.full_name,
          r.designation_bn,
          r.father_name_bn,
          r.district_name_bn,
          r.upazila_name_bn,
          r.unit_name_bn,
          r.current_jail_bn,
          ...(r.episodes || []).map((e) => `${e.arrest_location_bn} ${e.thana_or_agency_bn} ${e.notes_bn || ''}`)
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, districtFilter, upazilaFilter, wingFilter, timeFilter, searchQ]);

  const custodialDeathsCount = useMemo(
    () =>
      records.filter((r) =>
        `${r.current_jail_bn || ''} ${(r.episodes || []).map((e) => `${e.thana_or_agency_bn} ${e.notes_bn || ''}`).join(' ')}`.match(
          /কারা|হেফাজত|ডিবি/
        )
      ).length,
    [records]
  );

  const recent30dCount = useMemo(() => {
    const cutoff = Date.now() - 30 * 86400 * 1000;
    return records.filter((r) => {
      const dt = r.episodes?.[0]?.arrested_at || r.created_at;
      const ms = Date.parse(dt || '');
      return !Number.isNaN(ms) && ms >= cutoff;
    }).length;
  }, [records]);

  const pagedRecords = useMemo(
    () => filteredRecords.slice((page - 1) * pageSize, page * pageSize),
    [filteredRecords, page, pageSize]
  );

  const handleExportPdf = () => {
    const scopeLabel =
      districtFilter !== 'ALL'
        ? `${districtFilter}${upazilaFilter !== 'ALL' ? ` • ${upazilaFilter}` : ''}`
        : 'সারাদেশ';
    exportBengaliPdfReport({
      titleBn: 'শহীদ ও নিহত নেতা-কর্মী তালিকা',
      subtitleBn: `এলাকা: ${scopeLabel} • মোট: ${filteredRecords.length} জন • প্রিন্টকারী: ${currentUser.full_name}`,
      headers: ['নাম', 'পদবি ও উইং', 'জেলা / উপজেলা / এলাকা', 'তারিখ', 'ঘটনার বিবরণ ও সূত্র'],
      rows: filteredRecords.map((r) => {
        const ep = r.episodes?.[0];
        return [
          r.full_name,
          `${r.designation_bn || 'দলীয় কর্মী'} (${PARTY_WING_SHORT_BN[r.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ'})`,
          r.unit_name_bn || [r.upazila_name_bn, r.district_name_bn].filter(Boolean).join(', '),
          ep?.arrested_at || '—',
          ep?.notes_bn || r.current_jail_bn || ep?.arrest_location_bn || '—'
        ];
      })
    });
  };

  const handleCopyBrief = (rec: DetentionRecord) => {
    const ep = rec.episodes?.[0];
    const text = [
      `🕊️ শহীদ / নিহত নেতা-কর্মীর তথ্য`,
      `নাম: ${rec.full_name}`,
      `পদবি: ${rec.designation_bn || 'দলীয় কর্মী'} (${PARTY_WING_SHORT_BN[rec.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ'})`,
      `এলাকা: ${rec.unit_name_bn || rec.district_name_bn}`,
      `তারিখ: ${ep?.arrested_at || '—'}`,
      `স্থান/হাসপাতাল: ${rec.current_jail_bn || ep?.arrest_location_bn || '—'}`,
      `বিবরণ ও সূত্র: ${ep?.notes_bn || '—'}`
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePrintProfileCard = (rec: DetentionRecord) => {
    const ep = rec.episodes?.[0];
    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const area = rec.unit_name_bn || [rec.village_name_bn, rec.union_name_bn, rec.upazila_name_bn, rec.district_name_bn].filter(Boolean).join(' • ');
    const win = window.open('', '_blank', 'width=760,height=900');
    if (!win) return;
    const avatarHtml = profileCardPhoto
      ? `<img src="${profileCardPhoto}" style="width:128px;height:128px;border-radius:18px;object-fit:cover;border:3px solid #f43f5e;" />`
      : `<div style="width:128px;height:128px;border-radius:18px;background:linear-gradient(135deg,#064e3b,#881337);display:flex;align-items:center;justify-content:center;font-size:48px;border:3px solid #f43f5e;color:#fff;">🕊️</div>`;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>শহীদ প্রোফাইল কার্ড — ${esc(rec.full_name)}</title>
      <style>
        body{margin:0;padding:32px;font-family:system-ui,-apple-system,sans-serif;background:#f1f5f9;display:flex;justify-content:center;}
        .card{width:620px;background:#021b14;color:#f8fafc;border-radius:24px;overflow:hidden;border:3px solid #e11d48;box-shadow:0 20px 50px rgba(0,0,0,0.35);}
        .hdr{background:linear-gradient(135deg,#006a4e,#881337);padding:20px 26px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid rgba(255,255,255,0.15);}
        .body{padding:26px;}
        @media print{body{background:#fff;padding:0;} .card{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
      </style></head><body>
      <div class="card">
        <div class="hdr">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:1px;color:#fda4af;">বিনম্র শ্রদ্ধাঞ্জলি • বাংলাদেশ আওয়ামী লীগ</div>
            <div style="font-size:20px;font-weight:900;margin-top:4px;">শহীদ ও নিহত কর্মী স্মৃতি প্রোফাইল কার্ড</div>
          </div>
          <div style="background:#be123c;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:900;">🕊️ শহীদ / নিহত</div>
        </div>
        <div class="body">
          <div style="display:flex;gap:20px;align-items:center;">
            ${avatarHtml}
            <div style="flex:1;">
              <div style="font-size:24px;font-weight:900;color:#fff;">${esc(rec.full_name)}</div>
              <div style="font-size:14px;font-weight:700;color:#fda4af;margin-top:4px;">${esc(rec.designation_bn || 'দলীয় কর্মী')}</div>
              <div style="display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:#064e3b;border:1px solid #10b981;font-size:12px;font-weight:800;color:#6ee7b7;">${esc(PARTY_WING_SHORT_BN[rec.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ')}</div>
            </div>
          </div>
          <div style="margin-top:22px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:16px;display:grid;gap:10px;font-size:13px;">
            <div><strong style="color:#94a3b8;">📍 ঠিকানা / ইউনিট:</strong> <span style="color:#f8fafc;font-weight:700;">${esc(area)}</span></div>
            <div><strong style="color:#94a3b8;">📅 তারিখ:</strong> <span style="color:#fbbf24;font-weight:800;">${esc(ep?.arrested_at || '—')}</span></div>
            <div><strong style="color:#94a3b8;">🏥 স্থান / হাসপাতাল:</strong> <span style="color:#38bdf8;font-weight:700;">${esc(rec.current_jail_bn || ep?.arrest_location_bn || '—')}</span></div>
            <div><strong style="color:#94a3b8;">📰 বিবরণ ও সূত্র:</strong> <span style="color:#e2e8f0;">${esc(ep?.notes_bn || '—')}</span></div>
          </div>
          <div style="margin-top:18px;display:flex;justify-content:space-between;font-size:11px;color:#94a3b8;border-top:1px solid rgba(255,255,255,0.1);padding-top:12px;">
            <span>যাচাইকৃত: কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন সেল</span>
            <span>প্রিন্ট: ${esc(new Date().toLocaleDateString('bn-BD'))}</span>
          </div>
        </div>
      </div>
      <script>window.onload=function(){window.print();}</script>
      </body></html>`);
    win.document.close();
  };

  const handleDownloadProfilePng = async (rec: DetentionRecord) => {
    const ep = rec.episodes?.[0];
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 620;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#021b14';
    ctx.fillRect(0, 0, 1000, 620);

    // Header gradient
    const grad = ctx.createLinearGradient(0, 0, 1000, 120);
    grad.addColorStop(0, '#006a4e');
    grad.addColorStop(1, '#881337');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1000, 120);

    // Border
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 992, 612);

    ctx.fillStyle = '#fda4af';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('বিনম্র শ্রদ্ধাঞ্জলি • বাংলাদেশ আওয়ামী লীগ', 40, 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('শহীদ ও নিহত কর্মী স্মৃতি প্রোফাইল কার্ড', 40, 90);

    // Avatar box
    const drawTextContent = () => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(rec.full_name, 250, 200);

      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(rec.designation_bn || 'দলীয় কর্মী', 250, 240);

      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`সংগঠন: ${PARTY_WING_SHORT_BN[rec.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ'}`, 250, 278);

      const area = rec.unit_name_bn || [rec.upazila_name_bn, rec.district_name_bn].filter(Boolean).join(', ');
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '20px sans-serif';
      ctx.fillText(`📍 এলাকা: ${area}`, 40, 380);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`📅 তারিখ: ${ep?.arrested_at || '—'}`, 40, 420);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`🏥 স্থান/হাসপাতাল: ${rec.current_jail_bn || ep?.arrest_location_bn || '—'}`, 40, 460);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '18px sans-serif';
      const note = (ep?.notes_bn || '').slice(0, 95);
      ctx.fillText(`📰 ${note}`, 40, 510);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px sans-serif';
      ctx.fillText('যাচাইকৃত: কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন • বাংলাদেশ আওয়ামী লীগ', 40, 580);

      const link = document.createElement('a');
      link.download = `martyr-card-${rec.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    if (profileCardPhoto) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 40, 155, 175, 175);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 4;
        ctx.strokeRect(40, 155, 175, 175);
        drawTextContent();
      };
      img.onerror = () => drawTextContent();
      img.src = profileCardPhoto;
    } else {
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(40, 155, 175, 175);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.strokeRect(40, 155, 175, 175);
      ctx.fillStyle = '#ffffff';
      ctx.font = '64px sans-serif';
      ctx.fillText('🕊️', 92, 262);
      drawTextContent();
    }
  };

  const resetForm = () => {
    setEditTarget(null);
    setNewName('');
    setNewDesignation('');
    setNewFatherName('');
    setNewAgeLabel('');
    setNewWing('AWAMI_LEAGUE');
    setNewDivision('ঢাকা');
    setNewDistrict('গোপালগঞ্জ');
    setNewUpazila('');
    setNewUnion('');
    setNewVillage('');
    setNewDate(new Date().toISOString().split('T')[0]);
    setNewLocation('');
    setNewFacility('');
    setNewPhotoUrl('');
    setNewNewsUrl('');
    setNewFamilyName('');
    setNewFamilyPhone('');
    setNewMonthlySupport('');
    setNewNotes('');
  };

  const openEditModal = (rec: DetentionRecord) => {
    const ep = rec.episodes?.[0];
    setEditTarget(rec);
    setNewName(rec.full_name || '');
    setNewDesignation(rec.designation_bn || '');
    setNewFatherName(rec.father_name_bn || '');
    setNewAgeLabel(rec.age_label || '');
    setNewWing(rec.wing || 'AWAMI_LEAGUE');
    setNewDivision(rec.division_name_bn || 'ঢাকা');
    setNewDistrict(rec.district_name_bn || 'গোপালগঞ্জ');
    setNewUpazila(rec.upazila_name_bn || '');
    setNewUnion(rec.union_name_bn || '');
    setNewVillage(rec.village_name_bn || '');
    setNewDate(ep?.arrested_at || new Date().toISOString().split('T')[0]);
    setNewLocation(ep?.arrest_location_bn || '');
    setNewFacility(rec.current_jail_bn || '');
    setNewPhotoUrl(rec.photo_url || '');
    setNewNewsUrl(rec.news_url || '');
    setNewFamilyName(rec.family_contact_name || '');
    setNewFamilyPhone(rec.family_contact_phone || '');
    setNewMonthlySupport(rec.monthly_family_support_bdt ? String(rec.monthly_family_support_bdt) : '');
    setNewNotes(ep?.notes_bn || '');
    setShowCreateModal(true);
  };

  const handleDelete = async (rec: DetentionRecord) => {
    if (!window.confirm(`"${rec.full_name}"-এর রেকর্ডটি স্থায়ীভাবে মুছে ফেলতে চান?`)) return;
    const ok = await api.deleteDetention(rec.id);
    if (ok) {
      setRecords((prev) => prev.filter((x) => x.id !== rec.id));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDistrict.trim()) return;
    setSubmitting(true);
    try {
      const unitComposed = [newUnion, newUpazila, newDistrict].filter(Boolean).join(' • ');
      if (editTarget) {
        const updated = await api.updateDetention(editTarget.id, {
          full_name: newName.trim(),
          designation_bn: newDesignation.trim() || 'দলীয় কর্মী',
          father_name_bn: newFatherName.trim() || undefined,
          age_label: newAgeLabel.trim() || undefined,
          wing: newWing,
          division_name_bn: newDivision,
          district_name_bn: newDistrict,
          upazila_name_bn: newUpazila,
          union_name_bn: newUnion,
          village_name_bn: newVillage,
          unit_name_bn: unitComposed || newDistrict,
          current_jail_bn: newFacility.trim(),
          photo_url: newPhotoUrl.trim() || undefined,
          news_url: newNewsUrl.trim() || undefined,
          family_contact_name: newFamilyName.trim() || undefined,
          family_contact_phone: newFamilyPhone.trim() || undefined,
          monthly_family_support_bdt: Number(newMonthlySupport) || 0,
          latest_arrested_at: newDate,
          latest_location_bn: newLocation.trim() || newDistrict,
          latest_notes_bn: newNotes.trim()
        });
        if (updated) {
          setShowCreateModal(false);
          resetForm();
          await loadData();
        }
      } else {
        const created = await api.createDetention({
          full_name: newName.trim(),
          designation_bn: newDesignation.trim() || 'দলীয় কর্মী',
          father_name_bn: newFatherName.trim() || undefined,
          age_label: newAgeLabel.trim() || undefined,
          wing: newWing,
          division_name_bn: newDivision,
          district_name_bn: newDistrict,
          upazila_name_bn: newUpazila,
          union_name_bn: newUnion,
          village_name_bn: newVillage,
          current_status: 'MARTYR_DECEASED',
          thana_or_agency_bn: newLocation.trim() || `${newDistrict} এলাকা`,
          arrest_location_bn: newLocation.trim() || newDistrict,
          arrested_at: newDate,
          jail_name_bn: newFacility.trim(),
          photo_url: newPhotoUrl.trim() || undefined,
          news_url: newNewsUrl.trim() || undefined,
          family_contact_name: newFamilyName.trim() || undefined,
          family_contact_phone: newFamilyPhone.trim() || undefined,
          monthly_family_support_bdt: Number(newMonthlySupport) || 0,
          notes_bn: newNotes.trim(),
          reported_by_id: currentUser.id,
          reported_by_name: currentUser.full_name
        });
        if (created) {
          setShowCreateModal(false);
          resetForm();
          await loadData();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="glass-card rounded-2xl p-5 border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-rose-400" />
            শহীদ ও নিহত নেতা-কর্মী তালিকা (Martyr & Deceased Registry)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            সারাদেশে আন্দোলন, সংঘর্ষ ও কারা-হেফাজতে নিহত/শহীদ নেতা-কর্মীদের জেলা-উপজেলা ভিত্তিক যাচাইকৃত রেকর্ড ও PDF রিপোর্ট।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportPdf}
            disabled={filteredRecords.length === 0}
            className="px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:opacity-50 text-xs font-black text-white flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> PDF রিপোর্ট ({filteredRecords.length})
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
            <Plus className="w-4 h-4" /> নতুন শহীদ/নিহত নথিভুক্ত করুন
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-card rounded-xl p-4 border border-rose-500/30 bg-rose-950/20">
          <p className="text-[11px] text-rose-300 font-bold">মোট শহীদ / নিহত</p>
          <p className="text-2xl font-black text-white mt-1">{records.length} জন</p>
        </div>
        <div className="glass-card rounded-xl p-4 border border-amber-500/30 bg-amber-950/15">
          <p className="text-[11px] text-amber-300 font-bold">জেলা-বিস্তৃতি</p>
          <p className="text-2xl font-black text-amber-300 mt-1">{districtStats.length} টি জেলা</p>
        </div>
        <div className="glass-card rounded-xl p-4 border border-cyan-500/30">
          <p className="text-[11px] text-cyan-300 font-bold">কারা / হেফাজতে মৃত্যু</p>
          <p className="text-2xl font-black text-cyan-300 mt-1">{custodialDeathsCount} জন</p>
        </div>
        <div className="glass-card rounded-xl p-4 border border-emerald-500/30">
          <p className="text-[11px] text-emerald-300 font-bold">সর্বশেষ ৩০ দিনে নিহত</p>
          <p className="text-2xl font-black text-emerald-300 mt-1">{recent30dCount} জন</p>
        </div>
      </div>

      {/* District-wise Summary Cards */}
      {districtStats.length > 0 && (
        <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-black text-rose-300 flex items-center gap-1.5">
              <Building2 className="w-4 h-4" /> জেলা-ভিত্তিক শহীদ ও নিহতের সংখ্যা (ক্লিক করে ফিল্টার করুন)
            </h2>
            {districtFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setDistrictFilter('ALL');
                  setUpazilaFilter('ALL');
                }}
                className="text-[11px] font-bold text-cyan-300 hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> সব জেলা দেখুন
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {districtStats.map((d) => {
              const active = districtFilter === d.district;
              return (
                <button
                  key={d.district}
                  type="button"
                  onClick={() => {
                    setDistrictFilter(active ? 'ALL' : d.district);
                    setUpazilaFilter('ALL');
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/20'
                      : 'bg-slate-900/80 border-slate-800 hover:border-rose-500/40'
                  }`}
                >
                  <p className={`text-xs font-black truncate ${active ? 'text-white' : 'text-slate-200'}`}>
                    {d.district}
                  </p>
                  <p className={`text-lg font-black mt-0.5 ${active ? 'text-white' : 'text-rose-400'}`}>
                    {d.count} জন
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="glass-card rounded-2xl p-3.5 border border-slate-800 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="নাম, পদবি, গ্রাম, ইউনিয়ন বা সূত্র খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
          />
        </div>

        <select
          value={districtFilter}
          onChange={(e) => {
            setDistrictFilter(e.target.value);
            setUpazilaFilter('ALL');
          }}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল জেলা ({records.length})</option>
          {districtStats.map((d) => (
            <option key={d.district} value={d.district}>
              {d.district} ({d.count})
            </option>
          ))}
        </select>

        <select
          value={upazilaFilter}
          onChange={(e) => setUpazilaFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল উপজেলা / থানা</option>
          {availableUpazilas.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>

        <select
          value={wingFilter}
          onChange={(e) => setWingFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল সংগঠন / উইং</option>
          {Object.entries(PARTY_WING_SHORT_BN).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value as 'ALL' | '7D' | '30D')}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
        >
          <option value="ALL">সকল সময়</option>
          <option value="7D">গত ৭ দিন</option>
          <option value="30D">গত ৩০ দিন</option>
        </select>

        {(districtFilter !== 'ALL' || upazilaFilter !== 'ALL' || wingFilter !== 'ALL' || timeFilter !== 'ALL' || searchQ.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setDistrictFilter('ALL');
              setUpazilaFilter('ALL');
              setWingFilter('ALL');
              setTimeFilter('ALL');
              setSearchQ('');
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> রিসেট
          </button>
        )}
      </div>

      {/* Records List */}
      {loading ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
          তথ্য লোড হচ্ছে...
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
          নির্বাচিত ফিল্টারে কোনো শহীদ বা নিহত নেতা-কর্মীর রেকর্ড পাওয়া যায়নি।
        </div>
      ) : (
        <div className="space-y-3">
          {pagedRecords.map((rec) => {
            const ep = rec.episodes?.[0];
            return (
              <div
                key={rec.id}
                className="glass-card rounded-2xl p-4 border border-rose-500/25 hover:border-rose-500/50 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {rec.photo_url ? (
                    <img
                      src={rec.photo_url}
                      alt={rec.full_name}
                      className="w-14 h-14 rounded-xl object-cover border border-rose-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-rose-950/50 border border-rose-500/30 flex items-center justify-center text-xl shrink-0">
                      🕊️
                    </div>
                  )}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-white">{rec.full_name}</h3>
                      {rec.age_label && (
                        <span className="text-[11px] font-bold text-slate-300">({rec.age_label})</span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black border bg-slate-900 text-rose-300 border-rose-500/50">
                        🕊️ শহীদ / নিহত
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-900/50 text-blue-300 border border-blue-500/30">
                        {PARTY_WING_SHORT_BN[rec.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-bold">
                      {rec.designation_bn || 'দলীয় কর্মী'}
                      {rec.father_name_bn ? ` • পিতা: ${rec.father_name_bn}` : ''}
                    </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-400" />
                      {rec.unit_name_bn || [rec.village_name_bn, rec.union_name_bn, rec.upazila_name_bn, rec.district_name_bn].filter(Boolean).join(' • ')}
                    </span>
                    {ep?.arrested_at && (
                      <span className="flex items-center gap-1 text-amber-300 font-bold">
                        <Calendar className="w-3.5 h-3.5" /> তারিখ: {ep.arrested_at}
                      </span>
                    )}
                    {(rec.current_jail_bn || ep?.arrest_location_bn) && (
                      <span className="text-cyan-300">
                        স্থান/হাসপাতাল: {rec.current_jail_bn || ep?.arrest_location_bn}
                      </span>
                    )}
                  </div>
                  {ep?.notes_bn && (
                    <p className="text-xs text-slate-300 bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2 mt-1">
                      {ep.notes_bn}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    {rec.news_url && (
                      <a
                        href={rec.news_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-300 hover:underline font-bold flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> সংবাদ সূত্র দেখুন
                      </a>
                    )}
                    {rec.monthly_family_support_bdt > 0 && (
                      <span className="text-emerald-300 font-bold">
                        🤝 পরিবার সহায়তা: ৳{rec.monthly_family_support_bdt.toLocaleString()}/মাস
                      </span>
                    )}
                  </div>
                </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileCardPhoto(rec.photo_url || '');
                      setProfileCardTarget(rec);
                    }}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white flex items-center gap-1.5"
                  >
                    <IdCard className="w-3.5 h-3.5" />
                    প্রোফাইল কার্ড
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(rec)}
                    className="px-3 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    এডিট
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyBrief(rec)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedId === rec.id ? 'কপি হয়েছে ✓' : 'তথ্য কপি'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rec)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-700 text-rose-300 hover:text-white transition"
                    title="রেকর্ড মুছুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar
              currentPage={page}
              totalItems={filteredRecords.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[8, 16, 32]}
              itemLabelBn="জন শহীদ / নিহত"
            />
          </div>
        </div>
      )}

      {/* Profile Card Builder Modal */}
      {profileCardTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-2xl p-5 border border-rose-500/40 w-full max-w-2xl max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <IdCard className="w-5 h-5 text-rose-400" />
                শহীদ ও নিহত কর্মী স্মৃতি প্রোফাইল কার্ড তৈরি
              </h3>
              <button
                type="button"
                onClick={() => setProfileCardTarget(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Optional Photo Upload */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
              <span className="text-slate-300 font-bold">
                ছবি যুক্ত করুন (ঐচ্ছিক — না দিলে স্মৃতি প্রতীক থাকবে):
              </span>
              <label className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white font-bold cursor-pointer flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5" />
                ছবি নির্বাচন করুন
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setProfileCardPhoto(String(reader.result || ''));
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>

            {/* Live Card Preview */}
            <div className="rounded-2xl overflow-hidden border-2 border-rose-500 bg-[#021b14] text-white shadow-2xl">
              <div className="bg-gradient-to-r from-[#006a4e] to-[#881337] px-5 py-4 flex items-center justify-between border-b border-white/15">
                <div>
                  <p className="text-[11px] font-extrabold tracking-wide text-rose-200">
                    বিনম্র শ্রদ্ধাঞ্জলি • বাংলাদেশ আওয়ামী লীগ
                  </p>
                  <h4 className="text-lg font-black text-white mt-0.5">
                    শহীদ ও নিহত কর্মী স্মৃতি প্রোফাইল কার্ড
                  </h4>
                </div>
                <span className="px-3 py-1 rounded-full bg-rose-700 text-white text-xs font-black">
                  🕊️ শহীদ / নিহত
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {profileCardPhoto ? (
                    <img
                      src={profileCardPhoto}
                      alt={profileCardTarget.full_name}
                      className="w-28 h-28 rounded-2xl object-cover border-2 border-rose-500 shrink-0"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-emerald-900 to-rose-900 border-2 border-rose-500 flex items-center justify-center text-4xl shrink-0">
                      🕊️
                    </div>
                  )}
                  <div className="text-center sm:text-left space-y-1">
                    <h5 className="text-2xl font-black text-white">{profileCardTarget.full_name}</h5>
                    <p className="text-sm font-bold text-rose-300">
                      {profileCardTarget.designation_bn || 'দলীয় কর্মী'}
                    </p>
                    <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-900/70 border border-emerald-500/40 text-xs font-bold text-emerald-300">
                      {PARTY_WING_SHORT_BN[profileCardTarget.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ'}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2 text-xs">
                  <p>
                    <strong className="text-slate-400">📍 ঠিকানা / ইউনিট:</strong>{' '}
                    <span className="text-white font-bold">
                      {profileCardTarget.unit_name_bn ||
                        [profileCardTarget.upazila_name_bn, profileCardTarget.district_name_bn]
                          .filter(Boolean)
                          .join(' • ')}
                    </span>
                  </p>
                  <p>
                    <strong className="text-slate-400">📅 তারিখ:</strong>{' '}
                    <span className="text-amber-300 font-bold">
                      {profileCardTarget.episodes?.[0]?.arrested_at || '—'}
                    </span>
                  </p>
                  <p>
                    <strong className="text-slate-400">🏥 স্থান / হাসপাতাল:</strong>{' '}
                    <span className="text-cyan-300 font-bold">
                      {profileCardTarget.current_jail_bn ||
                        profileCardTarget.episodes?.[0]?.arrest_location_bn ||
                        '—'}
                    </span>
                  </p>
                  {profileCardTarget.episodes?.[0]?.notes_bn && (
                    <p>
                      <strong className="text-slate-400">📰 বিবরণ ও সূত্র:</strong>{' '}
                      <span className="text-slate-200">{profileCardTarget.episodes[0].notes_bn}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handleDownloadProfilePng(profileCardTarget)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> ছবি (PNG) ডাউনলোড
              </button>
              <button
                type="button"
                onClick={() => handlePrintProfileCard(profileCardTarget)}
                className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-xs font-black text-white flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> কার্ড প্রিন্ট / PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Martyr Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="glass-card rounded-2xl p-5 border border-rose-500/40 w-full max-w-xl max-h-[90vh] overflow-y-auto space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">
                {editTarget ? '✏️ শহীদ / নিহত কর্মীর তথ্য সম্পাদনা' : '🕊️ নতুন শহীদ / নিহত নেতা-কর্মী নথিভুক্ত করুন'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">নাম *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="শহীদ/নিহত কর্মীর নাম"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">পদবি</label>
                <input
                  value={newDesignation}
                  onChange={(e) => setNewDesignation(e.target.value)}
                  placeholder="যেমন: ওয়ার্ড কর্মী / ইউনিয়ন নেতা"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">সংগঠন / উইং</label>
                <select
                  value={newWing}
                  onChange={(e) => setNewWing(e.target.value as PartyWing)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                >
                  {Object.entries(PARTY_WING_SHORT_BN).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">ঘটনার তারিখ</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <BdAddressSelect
              value={{
                division: newDivision,
                district: newDistrict,
                upazila: newUpazila,
                union: newUnion,
                village: newVillage
              }}
              onChange={(v) => {
                setNewDivision(v.division);
                setNewDistrict(v.district);
                setNewUpazila(v.upazila);
                setNewUnion(v.union);
                setNewVillage(v.village);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">পিতার নাম (ঐচ্ছিক)</label>
                <input
                  value={newFatherName}
                  onChange={(e) => setNewFatherName(e.target.value)}
                  placeholder="যেমন: আইয়ুব আলী শেখ"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">বয়স (ঐচ্ছিক)</label>
                <input
                  value={newAgeLabel}
                  onChange={(e) => setNewAgeLabel(e.target.value)}
                  placeholder="যেমন: ২৬ বছর"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">ঘটনাস্থল</label>
                <input
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="যেমন: পাটগাতী, টুঙ্গিপাড়া"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">হাসপাতাল / কারাগার</label>
                <input
                  value={newFacility}
                  onChange={(e) => setNewFacility(e.target.value)}
                  placeholder="যেমন: গোপালগঞ্জ মেডিকেল কলেজ হাসপাতাল"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">সংবাদপত্রের লিংক (URL)</label>
                <input
                  value={newNewsUrl}
                  onChange={(e) => setNewNewsUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">মাসিক পরিবার সহায়তা (৳)</label>
                <input
                  type="number"
                  value={newMonthlySupport}
                  onChange={(e) => setNewMonthlySupport(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
              <span className="text-slate-300 font-bold">স্থায়ী ছবি যুক্ত করুন (ঐচ্ছিক):</span>
              <div className="flex items-center gap-2">
                {newPhotoUrl && (
                  <img src={newPhotoUrl} alt="preview" className="w-8 h-8 rounded object-cover border border-rose-500" />
                )}
                <label className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white font-bold cursor-pointer flex items-center gap-1">
                  <ImagePlus className="w-3.5 h-3.5" /> ছবি আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => setNewPhotoUrl(String(reader.result || ''));
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-slate-300 font-bold mb-1">বিস্তারিত বিবরণ ও সংবাদ সূত্র</label>
              <textarea
                rows={3}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="সংবাদপত্র বা সূত্রের নাম ও সংক্ষিপ্ত বিবরণ..."
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white"
              >
                {submitting ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
