'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Target,
  ShieldCheck,
  HeartHandshake,
  Vote,
  Users,
  Plus,
  Phone,
  Calendar,
  Share2,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  BoothVoterFamily,
  CadreUser,
  DailyMissionItem,
  FactCheckItem,
  LearningModuleItem,
  PARTY_WING_COLORS,
  PARTY_WING_LABELS_BN,
  PartyWing,
  WelfareCaseItem
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';

interface AwamiLeagueHubProps {
  currentUser: CadreUser;
  cadres: CadreUser[];
}

export const AwamiLeagueHub: React.FC<AwamiLeagueHubProps> = ({ currentUser, cadres }) => {
  const [subTab, setSubTab] = useState<'missions' | 'factcheck' | 'welfare' | 'booth' | 'wings' | 'learning'>('missions');

  const [missions, setMissions] = useState<DailyMissionItem[]>([]);
  const [factChecks, setFactChecks] = useState<FactCheckItem[]>([]);
  const [welfareCases, setWelfareCases] = useState<WelfareCaseItem[]>([]);
  const [boothFamilies, setBoothFamilies] = useState<BoothVoterFamily[]>([]);
  const [learningModules, setLearningModules] = useState<LearningModuleItem[]>([]);
  const [lTitle, setLTitle] = useState('');
  const [lSummary, setLSummary] = useState('');
  const [lQuestion, setLQuestion] = useState('');
  const [lOpt1, setLOpt1] = useState('');
  const [lOpt2, setLOpt2] = useState('');
  const [lCorrectIdx, setLCorrectIdx] = useState(0);

  // Pagination states
  const [mPage, setMPage] = useState(1);
  const [fcPage, setFcPage] = useState(1);
  const [wPage, setWPage] = useState(1);
  const [bPage, setBPage] = useState(1);

  // Mission form
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mWing, setMWing] = useState<PartyWing | 'ALL'>('ALL');
  const [mPts, setMPts] = useState('35');

  // Fact-Check form
  const [fcClaim, setFcClaim] = useState('');
  const [fcVerdict, setFcVerdict] = useState<FactCheckItem['verdict']>('FALSE_RUMOR');
  const [fcTruth, setFcTruth] = useState('');
  const [fcReply, setFcReply] = useState('');

  // Welfare form
  const [wName, setWName] = useState('');
  const [wWing, setWWing] = useState<PartyWing>('AWAMI_LEAGUE');
  const [wUnit, setWUnit] = useState('');
  const [wCaseNo, setWCaseNo] = useState('');
  const [wCourtDate, setWCourtDate] = useState('');
  const [wStipend, setWStipend] = useState('12000');
  const [wPhone, setWPhone] = useState('');

  useEffect(() => {
    Promise.all([
      api.getMissions(),
      api.getFactChecks(),
      api.getWelfareCases(),
      api.getBoothFamilies()
    ]).then(([m, fc, w, b]) => {
      setMissions(m);
      setFactChecks(fc);
      setWelfareCases(w);
      setBoothFamilies(b);
    });
  }, []);

  // Single-pass O(N) Wing stats aggregation (Zero N+1!)
  const wingStats = useMemo(() => {
    const map: Record<string, { count: number; totalPts: number; verified: number }> = {};
    for (const k of Object.keys(PARTY_WING_LABELS_BN)) {
      map[k] = { count: 0, totalPts: 0, verified: 0 };
    }
    for (const c of cadres) {
      const w = c.wing || 'AWAMI_LEAGUE';
      if (!map[w]) map[w] = { count: 0, totalPts: 0, verified: 0 };
      map[w].count += 1;
      map[w].totalPts += c.loyalty_points || 0;
      if (c.is_verified) map[w].verified += 1;
    }
    return Object.entries(PARTY_WING_LABELS_BN).map(([key, label]) => ({
      key: key as PartyWing,
      label,
      ...(map[key] || { count: 0, totalPts: 0, verified: 0 })
    }));
  }, [cadres]);

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const created = await api.createMission({
      title_bn: mTitle.trim(),
      description_bn: mDesc.trim() || mTitle.trim(),
      target_wing: mWing,
      points_reward: Number(mPts) || 35,
      deadline_bn: 'আজ রাত ১০:০০',
      created_by_name: currentUser.full_name
    });
    setMissions((prev) => [created, ...prev]);
    setMTitle('');
    setMDesc('');
  };

  const handleCreateFactCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fcClaim.trim() || !fcTruth.trim()) return;
    const created = await api.createFactCheck({
      rumor_claim_bn: fcClaim.trim(),
      verdict: fcVerdict,
      truth_explanation_bn: fcTruth.trim(),
      share_reply_bn:
        fcReply.trim() || `⚠️ গুজব সতর্কতা: "${fcClaim.trim()}" সম্পূর্ণ ভুয়া। আসল সত্য: ${fcTruth.trim()} — জয় বাংলা!`,
      source_proof_bn: `যাচাইকৃত: ${currentUser.full_name} (কেন্দ্রীয় মিডিয়া সেল)`
    });
    setFactChecks((prev) => [created, ...prev]);
    setFcClaim('');
    setFcTruth('');
    setFcReply('');
  };

  const handleCreateWelfare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim()) return;
    const created = await api.createWelfareCase({
      cadre_name: wName.trim(),
      wing: wWing,
      unit_name_bn: wUnit.trim() || 'মাঠ ইউনিট',
      case_type: 'JAILED_POLITICAL',
      fir_case_no: wCaseNo.trim() || undefined,
      next_court_date: wCourtDate.trim() || 'আগামী সপ্তাহে',
      assigned_lawyer_bn: 'কেন্দ্রীয় আইন সহায়তা প্যানেল',
      monthly_stipend_bdt: Number(wStipend) || 10000,
      family_contact_phone: wPhone.trim() || '01711000001',
      status: 'URGENT_COURT'
    });
    setWelfareCases((prev) => [created, ...prev]);
    setWName('');
    setWCaseNo('');
    setWCourtDate('');
    setWPhone('');
  };

  const totalBoothVoters = boothFamilies.reduce((s, f) => s + f.voter_count, 0);
  const votedVoters = boothFamilies
    .filter((f) => f.voted_status === 'VOTED')
    .reduce((s, f) => s + f.voter_count, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-[#052e16] via-obsidian-900 to-[#4c0519]/40 border border-emerald-500/30 shadow-xl">
        <h1 className="text-lg font-black text-white flex items-center gap-2">
          <span>⛵ বাংলাদেশ আওয়ামী লীগ — দৈনিক মিশন, গুজব প্রতিরোধ, কল্যাণ ও সহযোগী সংগঠন হাব</span>
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          সকল সহযোগী সংগঠন (যুবলীগ, ছাত্রলীগ, স্বেচ্ছাসেবক লীগ, মহিলা লীগ, প্রবাসী উইং)-এর কর্মীদের দৈনিক কাজ, ফ্যাক্ট-চেক, কারাবন্দি পরিবার কল্যাণ ও ভোটকেন্দ্র টার্নআউট এখান থেকে নিয়ন্ত্রণ করুন
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-obsidian-900 border border-slate-800 text-xs font-bold">
        {[
          { id: 'missions' as const, label: `দৈনিক মিশন (${missions.length})`, icon: Target },
          { id: 'factcheck' as const, label: `গুজব যাচাই / Fact-Check (${factChecks.length})`, icon: ShieldCheck },
          { id: 'welfare' as const, label: `কারাবন্দি ও পরিবার কল্যাণ (${welfareCases.length})`, icon: HeartHandshake },
          { id: 'booth' as const, label: `পরিবার ও বুথ টার্নআউট (${boothFamilies.length})`, icon: Vote },
          { id: 'learning' as const, label: `📚 প্রশিক্ষণ ও কুইজ (${learningModules.length})`, icon: Calendar },
          { id: 'wings' as const, label: '১১টি সহযোগী ও প্রবাসী উইং', icon: Users }
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. DAILY MISSIONS */}
      {subTab === 'missions' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateMission}
            className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
          >
            <div className="md:col-span-4">
              <label className="block text-slate-400 font-bold mb-1">দৈনিক কাজের শিরোনাম *</label>
              <input
                type="text"
                required
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                placeholder="যেমন: নিজ ওয়ার্ডে ১০ জন নতুন ভোটারের সাথে গণসংযোগ"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-slate-400 font-bold mb-1">কোন সংগঠনের জন্য?</label>
              <select
                value={mWing}
                onChange={(e) => setMWing(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              >
                <option value="ALL">সকল সংগঠন (আওয়ামী লীগ ও সহযোগী)</option>
                {Object.entries(PARTY_WING_LABELS_BN).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">পয়েন্ট পুরস্কার</label>
              <input
                type="number"
                value={mPts}
                onChange={(e) => setMPts(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-amber-300 font-mono font-bold"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>মিশন ও পুশ অ্যালার্ট পাঠান</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {missions.slice((mPage - 1) * 6, mPage * 6).map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-black text-white text-sm">{m.title_bn}</h3>
                  <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-black">
                    +{m.points_reward} pts
                  </span>
                </div>
                <p className="text-slate-400">{m.description_bn}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px]">
                  <span className="text-cyan-400 font-bold">
                    {m.target_wing === 'ALL' ? 'সকল সংগঠন' : PARTY_WING_LABELS_BN[m.target_wing]}
                  </span>
                  <span className="text-emerald-400 font-bold">
                    ✓ সম্পন্ন করেছে: {m.completed_by_ids.length} জন • সময়সীমা: {m.deadline_bn}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar currentPage={mPage} totalItems={missions.length} pageSize={6} onPageChange={setMPage} itemLabelBn="টি মিশন" />
          </div>
        </div>
      )}

      {/* 2. RAPID FACT-CHECK & RUMOR BUSTER */}
      {subTab === 'factcheck' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateFactCheck}
            className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs"
          >
            <div className="md:col-span-4">
              <label className="block text-slate-400 font-bold mb-1">ভাইরাল গুজব / ভুয়া দাবি *</label>
              <input
                type="text"
                required
                value={fcClaim}
                onChange={(e) => setFcClaim(e.target.value)}
                placeholder="ফেসবুকে ছড়ানো গুজবটি লিখুন..."
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">সিদ্ধান্ত</label>
              <select
                value={fcVerdict}
                onChange={(e) => setFcVerdict(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              >
                <option value="FALSE_RUMOR">❌ সম্পূর্ণ গুজব</option>
                <option value="DEEPFAKE_AI">🤖 AI ডিপফেক</option>
                <option value="MISLEADING">⚠️ বিভ্রান্তিকর</option>
              </select>
            </div>
            <div className="md:col-span-4">
              <label className="block text-slate-400 font-bold mb-1">আসল সত্য ও প্রমাণ *</label>
              <input
                type="text"
                required
                value={fcTruth}
                onChange={(e) => setFcTruth(e.target.value)}
                placeholder="প্রকৃত ঘটনা ও প্রমাণ লিখুন..."
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2 flex items-end">
              <button type="submit" className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black">
                + গুজব জবাব পুশ
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {factChecks.slice((fcPage - 1) * 6, fcPage * 6).map((fc) => (
              <div key={fc.id} className="p-4 rounded-2xl bg-obsidian-900 border border-rose-500/30 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-black text-[10px]">
                    {fc.verdict === 'DEEPFAKE_AI' ? '🤖 AI ডিপফেক' : '❌ ভুয়া গুজব'}
                  </span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5" /> {fc.share_count} শেয়ার
                  </span>
                </div>
                <div className="font-black text-rose-200">গুজব: {fc.rumor_claim_bn}</div>
                <div className="text-emerald-300 bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/20">
                  <strong>✓ আসল সত্য:</strong> {fc.truth_explanation_bn}
                </div>
                <div className="text-[10px] text-slate-400">সূত্র: {fc.source_proof_bn} • {fc.created_at}</div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar currentPage={fcPage} totalItems={factChecks.length} pageSize={6} onPageChange={setFcPage} itemLabelBn="টি ফ্যাক্ট-চেক" />
          </div>
        </div>
      )}

      {/* 3. DETAINED / INJURED CADRE FAMILY WELFARE & COURT DATES */}
      {subTab === 'welfare' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateWelfare}
            className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs items-end"
          >
            <div className="md:col-span-3">
              <label className="block text-slate-400 font-bold mb-1">বন্দি / আহত কর্মীর নাম *</label>
              <input
                type="text"
                required
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder="কর্মীর নাম"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">সংগঠন</label>
              <select
                value={wWing}
                onChange={(e) => setWWing(e.target.value as PartyWing)}
                className="w-full px-2.5 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              >
                {Object.entries(PARTY_WING_LABELS_BN).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">পরবর্তী শুনানির তারিখ</label>
              <input
                type="text"
                value={wCourtDate}
                onChange={(e) => setWCourtDate(e.target.value)}
                placeholder="যেমন: ১০ ডিসেম্বর ২০২৬"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">মাসিক পরিবার ভাতা (৳)</label>
              <input
                type="number"
                value={wStipend}
                onChange={(e) => setWStipend(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-emerald-300 font-mono"
              />
            </div>
            <div className="md:col-span-3">
              <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black">
                + কল্যাণ ও মামলার তারিখ যুক্ত
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {welfareCases.slice((wPage - 1) * 6, wPage * 6).map((w) => (
              <div key={w.id} className="p-4 rounded-2xl bg-obsidian-900 border border-amber-500/30 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-black text-white text-sm">{w.cadre_name}</h3>
                    <div className="text-[11px] text-cyan-400">
                      {PARTY_WING_LABELS_BN[w.wing]} • {w.unit_name_bn}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      w.status === 'URGENT_COURT'
                        ? 'bg-rose-500/20 text-rose-300'
                        : w.status === 'RESOLVED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {w.status === 'URGENT_COURT' ? '⚖️ শুনানি আসন্ন' : w.status === 'RESOLVED' ? '✓ জামিন/সমাধান' : 'সক্রিয় সহায়তা'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                  <span className="flex items-center gap-1 text-amber-300 font-bold">
                    <Calendar className="w-3.5 h-3.5" /> তারিখ: {w.next_court_date || 'নির্ধারিত নয়'}
                  </span>
                  <span className="text-emerald-400 font-mono font-bold">
                    পরিবার ভাতা: ৳{w.monthly_stipend_bdt.toLocaleString()}/মাস
                  </span>
                </div>
                {w.notes_bn && <p className="text-slate-400 text-[11px]">{w.notes_bn}</p>}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <a href={`tel:${w.family_contact_phone}`} className="text-cyan-400 font-bold flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> পরিবার: {w.family_contact_phone}
                  </a>
                  {w.status !== 'RESOLVED' && (
                    <button
                      onClick={async () => {
                        const up = await api.updateWelfareStatus(w.id, 'RESOLVED');
                        if (up) setWelfareCases((prev) => prev.map((x) => (x.id === w.id ? up : x)));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" /> জামিন / সম্পন্ন
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar currentPage={wPage} totalItems={welfareCases.length} pageSize={6} onPageChange={setWPage} itemLabelBn="টি কল্যাণ কেস" />
          </div>
        </div>
      )}

      {/* 4. ELECTION DAY FAMILY & BOOTH TURNOUT */}
      {subTab === 'booth' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800">
              <div className="text-slate-400 font-bold">মোট ট্র্যাককৃত পরিবার ভোটার</div>
              <div className="text-2xl font-black text-white font-mono mt-1">{totalBoothVoters} জন</div>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-950/25 border border-emerald-500/35">
              <div className="text-emerald-300 font-bold">✓ ইতিমধ্যে ভোট দিয়েছেন</div>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                {votedVoters} জন ({totalBoothVoters ? Math.round((votedVoters / totalBoothVoters) * 100) : 0}%)
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-amber-950/25 border border-amber-500/35">
              <div className="text-amber-300 font-bold">⏳ ভোট বাকি / গাড়ি প্রয়োজন</div>
              <div className="text-2xl font-black text-amber-400 font-mono mt-1">
                {totalBoothVoters - votedVoters} জন
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-obsidian-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-obsidian-950 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-3.5">পরিবারের প্রধান ও ফোন</th>
                  <th className="p-3.5">গ্রাম ও ভোটকেন্দ্র</th>
                  <th className="p-3.5">ভোটার সংখ্যা</th>
                  <th className="p-3.5 text-right">ভোটের অবস্থা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {boothFamilies.slice((bPage - 1) * 8, bPage * 8).map((f) => (
                  <tr key={f.id} className="hover:bg-slate-800/30">
                    <td className="p-3.5">
                      <div className="font-bold text-white">{f.head_name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{f.phone}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="text-slate-200">{f.booth_name_bn}</div>
                      <div className="text-[10px] text-slate-400">{f.ward_village_bn}</div>
                    </td>
                    <td className="p-3.5 font-mono font-bold text-cyan-400">{f.voter_count} জন</td>
                    <td className="p-3.5 text-right">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                          f.voted_status === 'VOTED'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : f.voted_status === 'NEEDS_TRANSPORT'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {f.voted_status === 'VOTED'
                          ? '✓ ভোট সম্পন্ন'
                          : f.voted_status === 'NEEDS_TRANSPORT'
                          ? '🚗 গাড়ি/সহায়তা দরকার'
                          : '⏳ এখনো বাকি'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar currentPage={bPage} totalItems={boothFamilies.length} pageSize={8} onPageChange={setBPage} itemLabelBn="টি পরিবার" />
          </div>
        </div>
      )}

      {/* 5. ALL 13 AWAMI LEAGUE & ASSOCIATE WINGS ANALYTICS */}
      {subTab === 'wings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {wingStats.map((w) => (
            <div
              key={w.key}
              className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-2 text-xs relative overflow-hidden"
            >
              <div
                className="absolute left-0 top-0 bottom-0 w-1.5"
                style={{ backgroundColor: PARTY_WING_COLORS[w.key] || '#006A4E' }}
              />
              <div className="font-black text-white text-sm flex items-center justify-between pl-2">
                <span className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/al-logo.png"
                    alt=""
                    className="w-5 h-5 rounded-full bg-white p-0.5 object-contain shrink-0"
                  />
                  <span>{w.label}</span>
                </span>
                {w.key === 'PROBASHI_LEAGUE' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300">প্রবাসী</span>
                )}
              </div>
              <div className="flex items-center justify-between text-slate-400 pt-1 pl-2">
                <span>নিবন্ধিত কর্মী: <strong className="text-emerald-400">{w.count} জন</strong></span>
                <span>মোট পয়েন্ট: <strong className="text-amber-400 font-mono">{w.totalPts}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 6. LEARNING & QUIZ MANAGEMENT */}
      {subTab === 'learning' && (
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white">📚 কর্মী প্রশিক্ষণ ও কুইজ মডিউল</h3>
            <button
              type="button"
              onClick={async () => setLearningModules(await api.getLearningModules())}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-emerald-300 font-bold"
            >
              🔄 লোড করুন
            </button>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const created = await api.createLearningModule({
                title_bn: lTitle,
                summary_bn: lSummary,
                quiz_question_bn: lQuestion,
                quiz_options_bn: [lOpt1, lOpt2].filter((x) => x.trim()),
                correct_option_idx: lCorrectIdx,
                points_reward: 30
              });
              if (created) {
                setLearningModules((prev) => [created, ...prev]);
                setLTitle('');
                setLSummary('');
                setLQuestion('');
                setLOpt1('');
                setLOpt2('');
              }
            }}
            className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-3"
          >
            <h4 className="font-black text-emerald-300">+ নতুন প্রশিক্ষণ ও কুইজ যোগ করুন</h4>
            <input
              required
              value={lTitle}
              onChange={(e) => setLTitle(e.target.value)}
              placeholder="প্রশিক্ষণের শিরোনাম *"
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
            />
            <textarea
              required
              rows={2}
              value={lSummary}
              onChange={(e) => setLSummary(e.target.value)}
              placeholder="মূল পাঠ ও সারসংক্ষেপ *"
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
            />
            <input
              required
              value={lQuestion}
              onChange={(e) => setLQuestion(e.target.value)}
              placeholder="কুইজ প্রশ্ন *"
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                required
                value={lOpt1}
                onChange={(e) => setLOpt1(e.target.value)}
                placeholder="অপশন ১ *"
                className="px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
              <input
                required
                value={lOpt2}
                onChange={(e) => setLOpt2(e.target.value)}
                placeholder="অপশন ২ *"
                className="px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
              <select
                value={lCorrectIdx}
                onChange={(e) => setLCorrectIdx(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              >
                <option value={0}>সঠিক উত্তর: অপশন ১</option>
                <option value={1}>সঠিক উত্তর: অপশন ২</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black"
            >
              ✅ প্রশিক্ষণ প্রকাশ করুন
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {learningModules.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-black text-white">{m.title_bn}</div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await api.deleteLearningModule(m.id)) {
                        setLearningModules((prev) => prev.filter((x) => x.id !== m.id));
                      }
                    }}
                    className="text-rose-400 hover:text-rose-300 text-[11px] font-bold shrink-0"
                  >
                    ✕ মুছুন
                  </button>
                </div>
                <p className="text-slate-300">{m.summary_bn}</p>
                <div className="text-[11px] text-emerald-400">
                  ❓ {m.quiz_question_bn} • 🏆 +{m.points_reward} পয়েন্ট • সম্পন্ন: {m.completed_by_ids?.length || 0} জন
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
