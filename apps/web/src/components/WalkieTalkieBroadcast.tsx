'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  CadreUser,
  DirectivePriority,
  DirectiveScope,
  EmergencySOSAlert,
  PARTY_WING_LABELS_BN,
  PARTY_WING_LIST,
  PARTY_WING_SHORT_BN,
  PartyDirectiveItem,
  PartyWing,
  SafetyCheckInCampaign
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { exportBengaliPdfReport } from '@/lib/pdfExport';
import { PaginationBar } from './PaginationBar';
import {
  Radio,
  AlertTriangle,
  Send,
  RefreshCw,
  MapPin,
  Phone,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle
} from 'lucide-react';

interface WalkieTalkieBroadcastProps {
  currentUser: CadreUser;
  onlineCount: number;
}

type EnrichedCheckIn = SafetyCheckInCampaign & {
  target_cadres_count: number;
  safe_count: number;
  need_help_count: number;
  unresponded_count: number;
  unresponded_cadres: { id: string; full_name: string; designation_bn: string; unit_name_bn: string; phone?: string }[];
};

export const WalkieTalkieBroadcast: React.FC<WalkieTalkieBroadcastProps> = ({
  currentUser,
  onlineCount
}) => {
  const [sosAlerts, setSosAlerts] = useState<EmergencySOSAlert[]>([]);
  const [sosPage, setSosPage] = useState(1);
  const SOS_PAGE_SIZE = 5;

  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [sentOk, setSentOk] = useState(false);

  // Emergency Safety Check-In ("কে নিরাপদ আছে?" Roll-Call) State
  const [checkIns, setCheckIns] = useState<EnrichedCheckIn[]>([]);
  const [chkPage, setChkPage] = useState(1);
  const [chkTitle, setChkTitle] = useState('');
  const [chkMessage, setChkMessage] = useState('জরুরি পরিস্থিতি: আপনি নিরাপদ আছেন কি না এখনই ১ ট্যাপে জানান।');
  const [chkDistrict, setChkDistrict] = useState('');
  const [chkUpazila, setChkUpazila] = useState('');
  const [chkBanner, setChkBanner] = useState<string | null>(null);
  const [expandedChkId, setExpandedChkId] = useState<string | null>(null);

  // Scoped Directives ("স্তরভিত্তিক ও এলাকা-নির্দিষ্ট নির্দেশনা") State
  const [directives, setDirectives] = useState<PartyDirectiveItem[]>([]);
  const [dirPage, setDirPage] = useState(1);
  const [dirScope, setDirScope] = useState<DirectiveScope>(
    currentUser.role === 'HIGH_COMMAND_CENTRAL' || currentUser.role === 'CENTRAL_PRESIDIUM' || currentUser.role === 'PRIME_MINISTER' ? 'GLOBAL' : 'UPAZILA'
  );
  const [dirPriority, setDirPriority] = useState<DirectivePriority>('NORMAL');
  const [dirWing, setDirWing] = useState<PartyWing | 'ALL'>('ALL');
  const [dirDiv, setDirDiv] = useState(currentUser.division_name_bn || 'ঢাকা');
  const [dirDist, setDirDist] = useState(currentUser.district_name_bn || 'ঢাকা');
  const [dirUpz, setDirUpz] = useState(currentUser.upazila_name_bn || '');
  const [dirUni, setDirUni] = useState(currentUser.union_name_bn || '');
  const [dirTitle, setDirTitle] = useState('');
  const [dirBody, setDirBody] = useState('');
  const [dirMsg, setDirMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [sosList, chkList, dirList] = await Promise.all([
      api.getSosAlerts(),
      api.getSafetyCheckIns(currentUser.id),
      api.getDirectives(currentUser.id, 'ALL')
    ]);
    setSosAlerts(sosList);
    setCheckIns(chkList);
    setDirectives(dirList);
  }, [currentUser.id]);

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, 8000);
    return () => clearInterval(t);
  }, [loadAll]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertMessage.trim()) return;
    await api.sendTeamMessage({
      sender_id: currentUser.id,
      sender_name: currentUser.full_name,
      sender_role: currentUser.designation_bn || currentUser.role,
      receiver_id: 'GROUP_ALL',
      receiver_name: 'সকল সক্রিয় কর্মী',
      is_broadcast: true,
      text: `🚨 [জরুরি রেড অ্যালার্ট] ${alertTitle.trim()}: ${alertMessage.trim()}`
    });
    setSentOk(true);
    setAlertTitle('');
    setAlertMessage('');
    setTimeout(() => setSentOk(false), 4000);
  };

  const handleLaunchCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chkTitle.trim()) return;
    setChkBanner(null);
    const res = await api.createSafetyCheckIn({
      title_bn: chkTitle.trim(),
      message_bn: chkMessage.trim(),
      scope_district_bn: chkDistrict.trim() || undefined,
      scope_upazila_bn: chkUpazila.trim() || undefined,
      created_by_id: currentUser.id,
      created_by_name: currentUser.full_name
    });
    if (res.ok) {
      setChkTitle('');
      setChkDistrict('');
      setChkUpazila('');
      setChkBanner(res.message || '✅ সেফটি চেক-ইন চালু হয়েছে!');
      await loadAll();
    } else {
      setChkBanner(`❌ ${res.message || 'ব্যর্থ হয়েছে'}`);
    }
  };

  const handleCloseCheckIn = async (id: string) => {
    await api.closeSafetyCheckIn(id);
    await loadAll();
  };

  const handleSendDirective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirTitle.trim() || !dirBody.trim()) return;
    setDirMsg(null);
    const res = await api.createDirective({
      title_bn: dirTitle.trim(),
      body_bn: dirBody.trim(),
      scope: dirScope,
      priority: dirPriority,
      target_wing: dirWing,
      target_division_bn: dirScope === 'GLOBAL' ? undefined : dirDiv.trim() || undefined,
      target_district_bn:
        dirScope === 'GLOBAL' || dirScope === 'DIVISION' ? undefined : dirDist.trim() || undefined,
      target_upazila_bn:
        dirScope === 'UPAZILA' || dirScope === 'UNION' ? dirUpz.trim() || undefined : undefined,
      target_union_bn: dirScope === 'UNION' ? dirUni.trim() || undefined : undefined,
      sender_id: currentUser.id
    });
    if (res.ok) {
      setDirTitle('');
      setDirBody('');
      setDirMsg(res.message || '✅ নির্দেশনা ও নোটিফিকেশন পাঠানো হয়েছে!');
      await loadAll();
    } else {
      setDirMsg(`❌ ${res.message || 'নির্দেশনা পাঠানো যায়নি'}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 rounded-2xl border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            জরুরি SOS ওয়্যার-রুম, সেফটি চেক-ইন ("কে নিরাপদ আছে?") ও ব্রডকাস্টার
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            বর্তমানে সক্রিয় ও অনুমোদিত কর্মী: {onlineCount} জন • লাইভ SOS: {sosAlerts.length}টি • সেফটি চেক-ইন: {checkIns.length}টি
          </p>
        </div>
        <button onClick={loadAll} className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1">
          <RefreshCw className="w-3.5 h-3.5" /> রিফ্রেশ
        </button>
      </div>

      {/* SECTION 1: EMERGENCY SAFETY CHECK-IN ("কে নিরাপদ আছে?" ROLL-CALL) */}
      <div className="glass-card p-5 rounded-2xl border border-amber-500/40 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> 🛡️ জরুরি "কে নিরাপদ আছে?" রোল-কল (Safety Check-In)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              অভিযান বা অস্থির পরিস্থিতিতে নিজ এলাকায় ১ ক্লিকে রোল-কল পাঠান — সাথে সাথে দেখতে পাবেন কে নিরাপদ, কার সাহায্য লাগবে, আর কে এখনো সাড়া দেননি।
            </p>
          </div>
        </div>

        <form onSubmit={handleLaunchCheckIn} className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <input
            required
            value={chkTitle}
            onChange={(e) => setChkTitle(e.target.value)}
            placeholder="রোল-কলের শিরোনাম * (যেমন: সাভার জরুরি নিরাপত্তা চেক-ইন)"
            className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <input
            value={chkDistrict}
            onChange={(e) => setChkDistrict(e.target.value)}
            placeholder="জেলা (খালি রাখলে সারাদেশ)"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <input
            value={chkUpazila}
            onChange={(e) => setChkUpazila(e.target.value)}
            placeholder="উপজেলা/থানা (ঐচ্ছিক)"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <input
            value={chkMessage}
            onChange={(e) => setChkMessage(e.target.value)}
            placeholder="কর্মীদের জন্য নির্দেশনা..."
            className="md:col-span-3 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
          >
            🛡️ চেক-ইন পাঠান
          </button>
        </form>

        {chkBanner && (
          <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs font-bold text-emerald-300">
            {chkBanner}
          </div>
        )}

        {checkIns.length > 0 && (
          <div className="space-y-3">
            {checkIns.slice((chkPage - 1) * 3, chkPage * 3).map((camp) => {
              const isOpen = expandedChkId === camp.id;
              return (
                <div key={camp.id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-white">{camp.title_bn}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${camp.status === 'ACTIVE'
                            ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-700 text-slate-300'
                            }`}
                        >
                          {camp.status === 'ACTIVE' ? '🟢 সক্রিয়' : 'বন্ধ'}
                        </span>
                        {(camp.scope_district_bn || camp.scope_upazila_bn) && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-600/20 text-cyan-300 font-bold">
                            📍 {[camp.scope_upazila_bn, camp.scope_district_bn].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {camp.message_bn} • চালু করেছেন: {camp.created_by_name} ({camp.created_at})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          exportBengaliPdfReport({
                            titleBn: `সেফটি চেক-ইন রিপোর্ট: ${camp.title_bn}`,
                            subtitleBn: `চালু: ${camp.created_at} • নিরাপদ: ${camp.safe_count} | সাহায্য প্রয়োজন: ${camp.need_help_count} | সাড়া দেননি: ${camp.unresponded_count}`,
                            headers: ['কর্মীর নাম', 'পদবি ও ইউনিট', 'মোবাইল', 'অবস্থা', 'নোট / সময়'],
                            rows: [
                              ...camp.responses.map((r) => [
                                r.cadre_name,
                                `${r.designation_bn} (${r.unit_name_bn})`,
                                r.phone || '—',
                                r.status === 'SAFE' ? '✅ নিরাপদ' : '🆘 সাহায্য প্রয়োজন',
                                `${r.note_bn || ''} (${r.responded_at})`
                              ]),
                              ...camp.unresponded_cadres.map((u) => [
                                u.full_name,
                                `${u.designation_bn} (${u.unit_name_bn})`,
                                u.phone || '—',
                                '⏳ এখনো সাড়া দেননি',
                                'যোগাযোগ প্রয়োজন'
                              ])
                            ]
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white text-[11px] font-bold"
                      >
                        🖨️ PDF
                      </button>
                      <button
                        onClick={() => setExpandedChkId(isOpen ? null : camp.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-bold"
                      >
                        {isOpen ? '▲ বন্ধ করুন' : '👥 বিস্তারিত তালিকা'}
                      </button>
                      {camp.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleCloseCheckIn(camp.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 text-[11px] font-bold flex items-center gap-1"
                        >
                          <XCircle className="w-3 h-3" /> সমাপ্ত করুন
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live 3-Column Telemetry */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
                      <p className="text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> নিরাপদ
                      </p>
                      <p className="text-lg font-black text-emerald-300">{camp.safe_count} জন</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/40">
                      <p className="text-rose-400 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> সাহায্য লাগবে
                      </p>
                      <p className="text-lg font-black text-rose-300">{camp.need_help_count} জন</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30">
                      <p className="text-amber-400 font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> সাড়া দেননি
                      </p>
                      <p className="text-lg font-black text-amber-300">{camp.unresponded_count} জন</p>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
                      <div className="space-y-1.5">
                        <p className="font-black text-emerald-300">✅ সাড়া দিয়েছেন ({camp.responses.length} জন)</p>
                        {camp.responses.length === 0 ? (
                          <p className="text-slate-500">এখনো কেউ সাড়া দেননি</p>
                        ) : (
                          camp.responses.map((r) => (
                            <div
                              key={r.cadre_id}
                              className={`p-2 rounded-lg border ${r.status === 'NEED_HELP'
                                ? 'bg-rose-950/40 border-rose-500/40'
                                : 'bg-slate-950 border-slate-800'
                                }`}
                            >
                              <div className="flex justify-between font-bold">
                                <span className="text-white">
                                  {r.status === 'SAFE' ? '✅' : '🆘'} {r.cadre_name}
                                </span>
                                <span className="text-slate-400">{r.responded_at}</span>
                              </div>
                              <p className="text-[11px] text-slate-400">{r.unit_name_bn} {r.phone ? `• ${r.phone}` : ''}</p>
                              {r.note_bn && <p className="text-[11px] text-amber-300 mt-0.5">{r.note_bn}</p>}
                            </div>
                          ))
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-black text-amber-300">⏳ এখনো সাড়া দেননি ({camp.unresponded_cadres.length} জন)</p>
                        {camp.unresponded_cadres.length === 0 ? (
                          <p className="text-emerald-400 font-bold">🎉 এলাকার সবাই সাড়া দিয়েছেন!</p>
                        ) : (
                          camp.unresponded_cadres.slice(0, 12).map((u) => (
                            <div key={u.id} className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                              <div>
                                <p className="font-bold text-white">{u.full_name}</p>
                                <p className="text-[11px] text-slate-400">{u.unit_name_bn}</p>
                              </div>
                              <span className="text-cyan-300 font-mono text-[11px]">{u.phone || '—'}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div className="rounded-xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={chkPage}
                totalItems={checkIns.length}
                pageSize={3}
                onPageChange={setChkPage}
                itemLabelBn="টি চেক-ইন"
              />
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: LIVE SOS PANIC ALERTS & EMERGENCY BROADCASTER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-rose-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> লাইভ মোবাইল SOS প্যানিক অ্যালার্ট ({sosAlerts.length})
            </h3>
            {sosAlerts.some((s) => s.status === 'RESOLVED') && (
              <button
                type="button"
                onClick={async () => {
                  const resolved = sosAlerts.filter((s) => s.status === 'RESOLVED');
                  for (const item of resolved) {
                    await api.deleteSosAlert(item.id);
                  }
                  setSosAlerts((prev) => prev.filter((s) => s.status !== 'RESOLVED'));
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-700 text-rose-300 hover:text-white text-[11px] font-bold whitespace-nowrap"
              >
                🗑️ সমাধানকৃত মুছুন
              </button>
            )}
          </div>
          {sosAlerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              এই মুহূর্তে কোনো জরুরি SOS অ্যালার্ট নেই। কোনো কর্মী মোবাইল থেকে SOS, ডিকয় পিন বা "সাহায্য লাগবে" চাপলে সাথে সাথে GPS লোকেশনসহ এখানে দেখা যাবে।
            </p>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2.5">
                {sosAlerts.slice((sosPage - 1) * SOS_PAGE_SIZE, sosPage * SOS_PAGE_SIZE).map((s) => (
                  <div key={s.id} className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <strong className="text-white truncate">🆘 {s.cadre_name}</strong>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-black whitespace-nowrap shrink-0 ${s.status === 'RESOLVED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : s.status === 'RESPONDED'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/25 text-rose-300'
                            }`}
                        >
                          {s.status === 'RESOLVED'
                            ? '✅ সমাধান'
                            : s.status === 'RESPONDED'
                              ? '📞 রেসপন্সড'
                              : '🚨 সক্রিয়'}
                        </span>
                      </div>
                      <span className="text-[10px] text-rose-300 font-bold whitespace-nowrap shrink-0">
                        {(() => {
                          const d = new Date(s.created_at);
                          if (Number.isNaN(d.getTime())) return s.created_at;
                          return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
                        })()}
                      </span>
                    </div>
                    <p className="text-slate-300">{s.message_bn}</p>
                    <p className="text-slate-400 flex flex-wrap items-center gap-3">
                      <span>📍 {s.unit_name_bn}</span>
                      <span className="text-cyan-300 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}
                      </span>
                      {s.cadre_phone && (
                        <span className="text-emerald-300 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {s.cadre_phone}
                        </span>
                      )}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {s.status !== 'RESOLVED' && (
                        <>
                          {s.status !== 'RESPONDED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const upd = await api.updateSosStatus(s.id, 'RESPONDED');
                                if (upd) {
                                  setSosAlerts((prev) => prev.map((x) => (x.id === s.id ? upd : x)));
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-bold whitespace-nowrap"
                            >
                              📞 রেসপন্স করুন
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const upd = await api.updateSosStatus(s.id, 'RESOLVED');
                              if (upd) {
                                setSosAlerts((prev) => prev.map((x) => (x.id === s.id ? upd : x)));
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold whitespace-nowrap"
                          >
                            ✅ সমাধান হয়েছে
                          </button>
                        </>
                      )}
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
                  </div>
                ))}
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-800">
                <PaginationBar
                  currentPage={sosPage}
                  totalItems={sosAlerts.length}
                  pageSize={SOS_PAGE_SIZE}
                  onPageChange={setSosPage}
                  itemLabelBn="টি SOS"
                />
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleDispatch} className="glass-card p-5 rounded-2xl border border-emerald-500/30 space-y-3">
          <h3 className="text-sm font-black text-emerald-300 flex items-center gap-2">
            <Send className="w-4 h-4" /> কেন্দ্রীয় জরুরি নির্দেশনা ব্রডকাস্ট করুন
          </h3>
          <input required value={alertTitle} onChange={(e) => setAlertTitle(e.target.value)} placeholder="জরুরি শিরোনাম *" className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
          <textarea required rows={4} value={alertMessage} onChange={(e) => setAlertMessage(e.target.value)} placeholder="সকল সক্রিয় কর্মীদের জন্য জরুরি নির্দেশনা লিখুন..." className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black">
            📢 সকল কর্মীর নোটিফিকেশন বেল ও মেসেঞ্জারে পাঠান
          </button>
          {sentOk && (
            <p className="text-xs font-bold text-emerald-400">✅ জরুরি ব্রডকাস্ট সফলভাবে সকল কর্মীর কাছে পাঠানো হয়েছে!</p>
          )}
        </form>
      </div>

      {/* HIERARCHICAL TARGETED DIRECTIVES (GLOBAL / DIVISION / DISTRICT / UPAZILA / UNION) */}
      <div className="glass-card p-5 rounded-2xl border border-emerald-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <span>📢 স্তরভিত্তিক ও এলাকা-নির্দিষ্ট নির্দেশনা (Directives)</span>
            </h3>
            <p className="text-xs text-slate-400">
              গ্লোবাল, বিভাগ, জেলা, উপজেলা বা নির্দিষ্ট ইউনিয়নের কর্মীদের ফোনে সরাসরি নির্দেশনা ও নোটিফিকেশন পাঠান
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 font-bold">মোট {directives.length}টি নির্দেশনা</span>
        </div>

        <form onSubmit={handleSendDirective} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-xl bg-obsidian-950 border border-slate-800">
          <select value={dirScope} onChange={(e) => setDirScope(e.target.value as DirectiveScope)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
            {currentUser.role === 'HIGH_COMMAND_CENTRAL' && <option value="GLOBAL">🌐 গ্লোবাল (সারাদেশ)</option>}
            {(currentUser.role === 'HIGH_COMMAND_CENTRAL' || currentUser.role === 'LEADER_DIVISION') && <option value="DIVISION">🏛️ বিভাগ</option>}
            {(currentUser.role === 'HIGH_COMMAND_CENTRAL' || currentUser.role === 'LEADER_DIVISION' || currentUser.role === 'LEADER_DISTRICT') && <option value="DISTRICT">🏙️ জেলা</option>}
            <option value="UPAZILA">🏘️ উপজেলা / থানা</option>
            <option value="UNION">📍 ইউনিয়ন / ওয়ার্ড</option>
          </select>

          <select value={dirPriority} onChange={(e) => setDirPriority(e.target.value as DirectivePriority)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
            <option value="NORMAL">📢 সাধারণ নির্দেশনা</option>
            <option value="URGENT">⚡ জরুরি নির্দেশনা</option>
            <option value="CRITICAL">🚨 অতি জরুরি (লাল)</option>
          </select>

          <select value={dirWing} onChange={(e) => setDirWing(e.target.value as PartyWing | 'ALL')} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white md:col-span-2">
            <option value="ALL">সকল সংগঠন / উইং</option>
            {PARTY_WING_LIST.map((w) => (
              <option key={w} value={w}>{PARTY_WING_LABELS_BN[w]}</option>
            ))}
          </select>

          {dirScope !== 'GLOBAL' && (
            <>
              <input value={dirDiv} onChange={(e) => setDirDiv(e.target.value)} placeholder="বিভাগ (যেমন: ঢাকা)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              {dirScope !== 'DIVISION' && (
                <input value={dirDist} onChange={(e) => setDirDist(e.target.value)} placeholder="জেলা (যেমন: ঢাকা)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              )}
              {(dirScope === 'UPAZILA' || dirScope === 'UNION') && (
                <input value={dirUpz} onChange={(e) => setDirUpz(e.target.value)} placeholder="উপজেলা / থানা (যেমন: সাভার)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              )}
              {dirScope === 'UNION' && (
                <input value={dirUni} onChange={(e) => setDirUni(e.target.value)} placeholder="ইউনিয়ন / ওয়ার্ড (যেমন: তেঁতুলঝোড়া)" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              )}
            </>
          )}

          <input required value={dirTitle} onChange={(e) => setDirTitle(e.target.value)} placeholder="নির্দেশনার শিরোনাম *" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white md:col-span-4" />
          <textarea required rows={2} value={dirBody} onChange={(e) => setDirBody(e.target.value)} placeholder="বিস্তারিত নির্দেশনা লিখুন (টার্গেট কর্মীদের ফোনে সাথে সাথে নোটিফিকেশন যাবে)..." className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white md:col-span-2" />
          <button
            type="button"
            onClick={async () => {
              if (!dirTitle.trim() || !dirBody.trim()) return;
              const res = await api.broadcastPushNotification({
                title_bn: dirTitle.trim(),
                body_bn: dirBody.trim(),
                target_division_bn: dirScope === 'GLOBAL' ? 'ALL' : dirDiv,
                target_district_bn: dirScope === 'GLOBAL' || dirScope === 'DIVISION' ? 'ALL' : dirDist,
                target_wing: dirWing
              });
              if (res.ok) {
                setDirMsg(res.message || `📲 ${res.sent_count} জন কর্মীর ফোনে লক-স্ক্রিন পুশ পাঠানো হয়েছে!`);
                setTimeout(() => setDirMsg(null), 5000);
              }
            }}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black"
          >
            📲 সরাসরি পুশ অ্যালার্ট
          </button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black">
            📢 নির্দেশনা পাঠান
          </button>
        </form>

        {dirMsg && <p className="text-xs font-bold text-emerald-300">{dirMsg}</p>}

        <div className="space-y-2.5">
          {directives.slice((dirPage - 1) * 4, dirPage * 4).map((d) => (
            <div key={d.id} className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-black text-white ${d.scope === 'GLOBAL' ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                    {d.scope === 'GLOBAL'
                      ? '🌐 গ্লোবাল'
                      : `📍 ${[d.target_union_bn, d.target_upazila_bn, d.target_district_bn, d.target_division_bn].filter(Boolean).join(', ')}`}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-black text-white ${d.priority === 'CRITICAL' ? 'bg-rose-600' : d.priority === 'URGENT' ? 'bg-amber-600' : 'bg-slate-700'}`}>
                    {d.priority === 'CRITICAL' ? '🚨 অতি জরুরি' : d.priority === 'URGENT' ? '⚡ জরুরি' : 'সাধারণ'}
                  </span>
                  {d.target_wing !== 'ALL' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 font-bold">
                      {PARTY_WING_SHORT_BN[d.target_wing]}
                    </span>
                  )}
                  <strong className="text-white text-sm">{d.title_bn}</strong>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 font-bold">
                  ✓ {(d.acknowledged_by_ids || []).length}/{d.recipient_count} জন কনফার্ম করেছেন
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">{d.body_bn}</p>
              <p className="text-[10px] text-slate-500">
                প্রেরক: {d.sender_name} ({d.sender_designation_bn || d.sender_role}) • 🕒 {d.created_at}
              </p>
            </div>
          ))}
          {directives.length > 4 && (
            <PaginationBar currentPage={dirPage} totalItems={directives.length} pageSize={4} onPageChange={setDirPage} itemLabelBn="টি নির্দেশনা" />
          )}
        </div>
      </div>
    </div>
  );
};
