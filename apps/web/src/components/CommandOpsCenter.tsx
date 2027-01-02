'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { CadreUser } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { WebTabType } from './Sidebar';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  MapPin,
  Megaphone,
  PhoneCall,
  Printer,
  RefreshCw,
  ShieldAlert,
  Users,
  Wallet
} from 'lucide-react';

interface CommandOpsCenterProps {
  currentUser: CadreUser;
  onNavigateTab?: (tab: WebTabType) => void;
}

const SECTOR_LABELS: Record<string, string> = {
  POLICE: 'পুলিশ',
  BGB: 'বিজিবি',
  ARMY: 'সেনাবাহিনী',
  RAB: 'র‍্যাব',
  ADMIN: 'প্রশাসন',
  MEDIA: 'মিডিয়া',
  POLITICAL: 'রাজনৈতিক',
  OTHER: 'অন্যান্য'
};

export const CommandOpsCenter: React.FC<CommandOpsCenterProps> = ({ currentUser, onNavigateTab }) => {
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof api.getCommandSummary>>>(null);
  const [sosAlerts, setSosAlerts] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);
  const [aidList, setAidList] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [detentionsList, setDetentionsList] = useState<any[]>([]);
  const [orgTree, setOrgTree] = useState<any[]>([]);
  const [draftExcerpt, setDraftExcerpt] = useState('');
  const [draftSector, setDraftSector] = useState('POLITICAL');
  const [generatedDraft, setGeneratedDraft] = useState<string | null>(null);
  const [shareTargetId, setShareTargetId] = useState('');
  const [sharePassword, setSharePassword] = useState('kormi2026');
  const [shareResult, setShareResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [sendingNotice, setSendingNotice] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sum, sos, nots, aids, fts, trfs, dets, tree] = await Promise.all([
        api.getCommandSummary(),
        api.getSosAlerts(),
        api.getNoticesList(),
        api.getAidList(),
        api.getFieldTasks(),
        api.getTransferRequests(),
        api.getDetentions({ requesterId: currentUser.id }),
        api.getOrgTree()
      ]);
      setSummary(sum);
      setSosAlerts(sos);
      setNotices(nots);
      setAidList(aids);
      setTasks(fts);
      setTransfers(trfs);
      setDetentionsList(dets.items || []);
      setOrgTree(tree || []);
      if (!shareTargetId && dets.items?.[0]?.id) setShareTargetId(dets.items[0].id);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleExportCsv = async (kind: 'detentions' | 'media') => {
    let rows: string[][] = [];
    let filename = '';
    if (kind === 'detentions') {
      const res = await api.getDetentions({ requesterId: currentUser.id });
      filename = `kormi-detentions-${new Date().toISOString().slice(0, 10)}.csv`;
      rows = [
        ['ID', 'নাম', 'ধরন', 'স্ট্যাটাস', 'জেলা', 'ইউনিট', 'গ্রেপ্তার সংখ্যা', 'পরবর্তী হাজিরা', 'আইনজীবী'],
        ...res.items.map((d) => [
          d.id,
          d.full_name,
          (d as any).incident_type || d.current_status || 'DETENTION',
          d.current_status || '',
          d.district_name_bn || '',
          d.unit_name_bn || '',
          String(d.arrest_count || 1),
          d.next_hearing_date || '',
          d.assigned_lawyer_bn || ''
        ])
      ];
    } else {
      const res = await api.getMediaMonitor({ requesterId: currentUser.id });
      filename = `kormi-media-dossiers-${new Date().toISOString().slice(0, 10)}.csv`;
      rows = [
        ['ID', 'তারিখ', 'প্ল্যাটফর্ম', 'বক্তা/টার্গেট', 'সেক্টর', 'পেজ/চ্যানেল', 'বিবরণ', 'জমাদানকারী'],
        ...res.items.map((m) => [
          m.id,
          m.date_iso,
          m.platform,
          m.speaker_name || '',
          m.sector_category || 'OTHER',
          m.source_name,
          (m.title_or_excerpt || '').replace(/\r?\n/g, ' '),
          m.logged_by_name || ''
        ])
      ];
    }
    const csv =
      '\uFEFF' +
      rows.map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    setSendingNotice(true);
    try {
      const created = await api.createNoticeItem({
        title_bn: noticeTitle.trim(),
        full_body_bn: noticeBody.trim(),
        category: 'URGENT_DIRECTIVE',
        issued_by_bn: `${currentUser.full_name} (${currentUser.designation_bn || currentUser.role})`
      });
      if (created) {
        setNotices((prev) => [created, ...prev]);
        setNoticeTitle('');
        setNoticeBody('');
      }
    } finally {
      setSendingNotice(false);
    }
  };

  const totals = summary?.totals;
  const maxIncidents = Math.max(1, ...(summary?.district_heatmap || []).map((d) => d.total_incidents));

  return (
    <div className="space-y-6 relative">
      {/* Anti-Leak Viewer Watermark Strip */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-900/70 border border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
        <span>🛡️ ANTI-LEAK WATERMARK: {currentUser.full_name} ({currentUser.id}) • {currentUser.role}</span>
        <span>SESSION PROTECTED • {new Date().toLocaleDateString('bn-BD')}</span>
      </div>
      {/* Top Bar */}
      <div className="glass-card rounded-2xl p-5 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            কেন্দ্রীয় কমান্ড অপস: SOS, জেলা হিটম্যাপ, ফান্ড ও বাল্ক রিপোর্ট
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            লাইভ বিপদ সংকেত, সেক্টর বিশ্লেষণ, ডুপ্লিকেট সতর্কতা, নোটিশ কনফার্মেশন এবং Excel/PDF এক্সপোর্ট
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleExportCsv('detentions')}
            className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> কারাবন্দি Excel (CSV)
          </button>
          <button
            onClick={() => handleExportCsv('media')}
            className="px-3 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-xs font-bold text-cyan-300 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> মিডিয়া ডসিয়ার Excel (CSV)
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-bold text-indigo-300 flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> প্রিন্ট / PDF রিপোর্ট
          </button>
          <button
            onClick={loadAll}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> রিফ্রেশ
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <button type="button" onClick={() => onNavigateTab?.('radio')} className="text-left glass-card p-3.5 rounded-xl border border-rose-500/40 bg-rose-950/20 hover:border-rose-400 transition cursor-pointer">
            <div className="text-[11px] text-rose-300 font-bold">সক্রিয় SOS</div>
            <div className="text-2xl font-black text-white mt-0.5">{totals.active_sos}</div>
          </button>
          <button type="button" onClick={() => onNavigateTab?.('detention')} className="text-left glass-card p-3.5 rounded-xl border border-amber-500/30 hover:border-amber-400 transition cursor-pointer">
            <div className="text-[11px] text-amber-300 font-bold">কারাবন্দি / মামলা</div>
            <div className="text-2xl font-black text-white mt-0.5">{totals.total_detentions}</div>
          </button>
          <button type="button" onClick={() => onNavigateTab?.('martyrs')} className="text-left glass-card p-3.5 rounded-xl border border-rose-500/30 hover:border-rose-400 transition cursor-pointer">
            <div className="text-[11px] text-rose-300 font-bold">শহীদ পরিবার</div>
            <div className="text-2xl font-black text-white mt-0.5">{totals.total_martyrs}</div>
          </button>
          <button type="button" onClick={() => onNavigateTab?.('detention')} className="text-left glass-card p-3.5 rounded-xl border border-orange-500/30 hover:border-orange-400 transition cursor-pointer">
            <div className="text-[11px] text-orange-300 font-bold">আহত কর্মী</div>
            <div className="text-2xl font-black text-white mt-0.5">{totals.total_injured}</div>
          </button>
          <button type="button" onClick={() => onNavigateTab?.('legal')} className="text-left glass-card p-3.5 rounded-xl border border-cyan-500/30 hover:border-cyan-400 transition cursor-pointer">
            <div className="text-[11px] text-cyan-300 font-bold">৩ দিনে হাজিরা</div>
            <div className="text-2xl font-black text-white mt-0.5">{totals.upcoming_hearings_3d}</div>
          </button>
          <button type="button" onClick={() => onNavigateTab?.('partyops')} className="text-left glass-card p-3.5 rounded-xl border border-emerald-500/30 hover:border-emerald-400 transition cursor-pointer">
            <div className="text-[11px] text-emerald-300 font-bold">পেন্ডিং সহায়তা</div>
            <div className="text-lg font-black text-white mt-1">৳{totals.pending_aid_bdt.toLocaleString()}</div>
          </button>
          <button type="button" onClick={() => onNavigateTab?.('media')} className="text-left glass-card p-3.5 rounded-xl border border-indigo-500/30 hover:border-indigo-400 transition cursor-pointer">
            <div className="text-[11px] text-indigo-300 font-bold">মিডিয়া ডসিয়ার</div>
            <div className="text-2xl font-black text-white mt-0.5">{totals.total_media_dossiers}</div>
          </button>
        </div>
      )}

      {/* 1. Live SOS Alerts + 2. Smart Duplicate Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-4 border border-rose-500/40 space-y-3">
          <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> লাইভ জরুরি SOS বিপদ সংকেত ({sosAlerts.length})
          </h3>
          {sosAlerts.length === 0 ? (
            <p className="text-xs text-slate-400">বর্তমানে কোনো জরুরি SOS অ্যালার্ট নেই।</p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {sosAlerts.slice(0, 12).map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-white truncate">{s.cadre_name}</strong>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shrink-0 ${
                        s.status === 'ACTIVE'
                          ? 'bg-rose-600 text-white animate-pulse'
                          : s.status === 'RESPONDED'
                          ? 'bg-amber-600 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {s.status === 'RESOLVED' ? '✅ সমাধান' : s.status === 'RESPONDED' ? '📞 রেসপন্সড' : '🚨 সক্রিয়'}
                    </span>
                  </div>
                  <p className="text-slate-300">{s.message_bn}</p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>📍 {s.unit_name_bn}</span>
                    {s.cadre_phone && (
                      <span className="text-emerald-300 font-mono flex items-center gap-1">
                        <PhoneCall className="w-3 h-3" /> {s.cadre_phone}
                      </span>
                    )}
                    <a
                      href={`https://maps.google.com/?q=${s.latitude},${s.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-400 underline flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" /> ম্যাপে দেখুন
                    </a>
                  </div>
                  {s.status !== 'RESOLVED' && (
                    <div className="flex gap-2 pt-1">
                      {s.status === 'ACTIVE' && (
                        <button
                          onClick={async () => {
                            const updated = await api.updateSosStatus(s.id, 'RESPONDED');
                            if (updated) setSosAlerts((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold"
                        >
                          📞 রেসপন্সড
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          const updated = await api.updateSosStatus(s.id, 'RESOLVED');
                          if (updated) setSosAlerts((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        ✅ সমাধান হয়েছে
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm('এই SOS অ্যালার্টটি মুছে ফেলতে চান?')) return;
                          const ok = await api.deleteSosAlert(s.id);
                          if (ok) setSosAlerts((prev) => prev.filter((x) => x.id !== s.id));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-700 text-rose-300 hover:text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        🗑️ মুছুন
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Smart Duplicate Alerts + Sector Breakdown */}
        <div className="glass-card rounded-2xl p-4 border border-amber-500/30 space-y-4">
          <div>
            <h3 className="text-sm font-black text-amber-300 mb-2">
              🛡️ স্মার্ট ডুপ্লিকেট সতর্কতা ({summary?.duplicate_alerts.length || 0})
            </h3>
            {!summary?.duplicate_alerts.length ? (
              <p className="text-xs text-slate-400">কোনো ডুপ্লিকেট নাম শনাক্ত হয়নি।</p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {summary.duplicate_alerts.map((dup, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-xs"
                  >
                    <div>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold mr-2">
                        {dup.type === 'DETENTION' ? 'কারাবন্দি' : 'মিডিয়া'}
                      </span>
                      <strong className="text-white">{dup.label}</strong>
                      <span className="text-slate-400 ml-2">({dup.count} বার পাওয়া গেছে)</span>
                    </div>
                    {onNavigateTab && (
                      <button
                        onClick={() => onNavigateTab(dup.type === 'DETENTION' ? 'detention' : 'media')}
                        className="text-[11px] text-cyan-400 hover:underline font-bold"
                      >
                        রিভিউ করুন →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800">
            <h4 className="text-xs font-black text-cyan-300 mb-2">🏛️ সেক্টর অনুযায়ী ডসিয়ার পরিসংখ্যান</h4>
            <div className="flex flex-wrap gap-2">
              {(summary?.sector_breakdown || []).map((sb) => (
                <div
                  key={sb.sector}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs flex items-center gap-2"
                >
                  <span className="text-slate-300 font-bold">{SECTOR_LABELS[sb.sector] || sb.sector}</span>
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono font-bold">
                    {sb.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. District/Thana Heatmap */}
      <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
        <h3 className="text-sm font-black text-cyan-300">🗺️ জেলা ও ইউনিট ভিত্তিক হিটম্যাপ (সর্বোচ্চ আক্রান্ত ও সক্রিয় এলাকা)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(summary?.district_heatmap || []).slice(0, 10).map((d) => {
            const pct = Math.min(100, Math.round((d.total_incidents / maxIncidents) * 100));
            return (
              <div key={d.district_bn} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-white">{d.district_bn}</strong>
                  <span className="text-slate-400 font-mono">মোট: {d.total_incidents}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-cyan-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
                  <span>কারাবন্দি: <strong className="text-amber-300">{d.detentions}</strong></span>
                  <span>শহীদ: <strong className="text-rose-400">{d.martyrs}</strong></span>
                  <span>আহত: <strong className="text-orange-300">{d.injured}</strong></span>
                  <span>মিডিয়া: <strong className="text-cyan-300">{d.media_dossiers}</strong></span>
                  {d.active_sos > 0 && <span>SOS: <strong className="text-rose-500">{d.active_sos}</strong></span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Urgent Notices + Read Receipts & 5. Aid Fund Tracker + Field Task Check-ins */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
          <h3 className="text-sm font-black text-emerald-300 flex items-center gap-2">
            <Megaphone className="w-4 h-4" /> জরুরি নোটিশ ও কর্মী কনফার্মেশন (Read-Receipt)
          </h3>
          <form onSubmit={handleSendNotice} className="space-y-2">
            <input
              type="text"
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="নোটিশের শিরোনাম..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <textarea
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="বিস্তারিত নির্দেশনা লিখুন..."
              rows={2}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={sendingNotice}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
            >
              {sendingNotice ? 'পাঠানো হচ্ছে...' : '📢 জরুরি নোটিশ পাঠান'}
            </button>
          </form>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {notices.slice(0, 8).map((n) => (
              <div key={n.id} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-white">{n.title_bn}</strong>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    ✓ পড়েছেন: {Array.isArray(n.read_by) ? n.read_by.length : 0} জন
                  </span>
                </div>
                <p className="text-slate-400 line-clamp-2">{n.summary_bn || n.full_body_bn}</p>
                <button
                  onClick={async () => {
                    const updated = await api.ackNoticeItem(n.id, currentUser.id, currentUser.full_name);
                    if (updated) setNotices((prev) => prev.map((x) => (x.id === n.id ? updated : x)));
                  }}
                  className="text-[11px] text-cyan-400 hover:underline font-bold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3" /> পড়েছি হিসেবে নিশ্চিত করুন
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
          <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
            <Wallet className="w-4 h-4" /> শহীদ / আহত / বন্দি পরিবার সহায়তা ফান্ড ({aidList.length})
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {aidList.slice(0, 8).map((a) => (
              <div key={a.id} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <strong className="text-white block truncate">{a.applicant_name} — ৳{Number(a.amount_needed_bdt || 0).toLocaleString()}</strong>
                  <span className="text-slate-400 text-[11px] block truncate">{a.description_bn}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-cyan-300">{a.status}</span>
                  {a.status === 'PENDING' && (
                    <button
                      onClick={async () => {
                        const updated = await api.updateAidItemStatus(a.id, 'APPROVED');
                        if (updated) setAidList((prev) => prev.map((x) => (x.id === a.id ? updated : x)));
                      }}
                      className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold"
                    >
                      অনুমোদন
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <h4 className="text-xs font-black text-indigo-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> মাঠ টাস্ক ও GPS উপস্থিতি ({tasks.length})
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {tasks.slice(0, 5).map((t) => (
                <div key={t.id} className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="text-white block truncate">{t.cadre_name} • {t.unit_name_bn}</strong>
                    <span className="text-slate-400 text-[11px] block truncate">{t.notes}</span>
                  </div>
                  <button
                    onClick={async () => {
                      const updated = await api.checkinFieldTaskItem(t.id, {
                        cadre_id: currentUser.id,
                        cadre_name: currentUser.full_name
                      });
                      if (updated) setTasks((prev) => prev.map((x) => (x.id === t.id ? updated : x)));
                    }}
                    className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold shrink-0"
                  >
                    📍 Check-in ({Array.isArray(t.checkins) ? t.checkins.length : t.attendees_count || 0})
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Secure Expiring Share Link + Unit Transfers + 1-Click Protest Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-4 border border-indigo-500/30 space-y-3">
          <h3 className="text-sm font-black text-indigo-300">
            🔗 পাসওয়ার্ড-সুরক্ষিত ২৪ ঘণ্টার ডসিয়ার শেয়ার লিংক (আইনজীবী / মানবাধিকার সেল)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={shareTargetId}
              onChange={(e) => setShareTargetId(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              {detentionsList.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name} ({d.unit_name_bn})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={sharePassword}
              onChange={(e) => setSharePassword(e.target.value)}
              placeholder="শেয়ার পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)"
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            onClick={async () => {
              if (!shareTargetId || sharePassword.trim().length < 4) return;
              const res = await api.createDossierShareLink({
                kind: 'DETENTION',
                target_id: shareTargetId,
                password: sharePassword.trim(),
                ttl_hours: 24
              });
              if (res) {
                setShareResult(`${res.share_path}?password=${encodeURIComponent(sharePassword.trim())}`);
              }
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
          >
            🔐 ২৪ ঘণ্টার শেয়ার লিংক তৈরি করুন
          </button>
          {shareResult && (
            <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/40 text-[11px] font-mono text-emerald-300 break-all">
              লিংক: http://localhost:4000{shareResult}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-4 border border-cyan-500/30 space-y-3">
          <h3 className="text-sm font-black text-cyan-300">
            🪪 কর্মী ইউনিট ট্রান্সফার অনুমোদন ({transfers.length})
          </h3>
          {transfers.length === 0 ? (
            <p className="text-xs text-slate-400">বর্তমানে কোনো পেন্ডিং ইউনিট ট্রান্সফার আবেদন নেই।</p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {transfers.map((tr) => (
                <div key={tr.id} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="text-white block truncate">{tr.cadre_name}</strong>
                    <span className="text-slate-400 text-[11px] block truncate">
                      {tr.from_unit_name_bn} → {tr.to_unit_name_bn}
                    </span>
                  </div>
                  {tr.status === 'PENDING' ? (
                    <button
                      onClick={async () => {
                        const updated = await api.approveTransferRequest(tr.id);
                        if (updated) setTransfers((prev) => prev.map((x) => (x.id === tr.id ? updated : x)));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold shrink-0"
                    >
                      অনুমোদন
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold shrink-0">
                      {tr.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 6. Interactive Org-Chart Tree & Smart Counter-Narrative Draft */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-4 border border-emerald-500/30 space-y-3">
          <h3 className="text-sm font-black text-emerald-300">
            🌳 সাংগঠনিক অর্গ-চার্ট ট্রি (বিভাগ → জেলা → নেতা ও প্রাক্তন নেতা)
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {orgTree.map((div) => (
              <div key={div.division_bn} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-white">{div.division_bn} বিভাগ</strong>
                  <span className="text-[10px] font-mono text-emerald-300">
                    মোট: {div.total} • নেতা: {div.leaders} • প্রাক্তন: {div.former_leaders}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(div.districts || []).slice(0, 5).map((dist: any) => (
                    <span
                      key={dist.district_bn}
                      className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300"
                    >
                      {dist.district_bn}: {dist.total} ({dist.leaders} নেতা)
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-purple-500/30 space-y-3">
          <h3 className="text-sm font-black text-purple-300">
            🤖 স্মার্ট গুজব ফ্যাক্ট-চেক ও কাউন্টার-ন্যারেটিভ ড্রাফট
          </h3>
          <div className="flex gap-2">
            <select
              value={draftSector}
              onChange={(e) => setDraftSector(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="POLITICAL">রাজনৈতিক</option>
              <option value="MEDIA">মিডিয়া</option>
              <option value="POLICE">পুলিশ</option>
              <option value="ADMIN">প্রশাসন</option>
            </select>
            <input
              type="text"
              value={draftExcerpt}
              onChange={(e) => setDraftExcerpt(e.target.value)}
              placeholder="বিরোধী পোস্ট বা গুজবের মূল কথা লিখুন..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            onClick={async () => {
              if (draftExcerpt.trim().length < 5) return;
              const res = await api.generateCounterDraft({ excerpt: draftExcerpt.trim(), sector: draftSector });
              if (res) setGeneratedDraft(res);
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
          >
            ⚡ পাল্টা জবাব তৈরি করুন
          </button>
          {generatedDraft && (
            <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-200 whitespace-pre-wrap font-sans">
              {generatedDraft}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
