'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  HeartPulse,
  QrCode,
  Image as ImageIcon,
  BarChart3,
  CheckCircle2,
  XCircle,
  Plus,
  Phone,
  Trophy,
  Download,
  Sparkles,
  MapPin
} from 'lucide-react';
import {
  BloodSosRequest,
  CadreUser,
  PartyEventItem,
  PartyFundTransaction,
  PosterTemplate,
  VoterSurveyEntry
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';

interface PartyOperationsControlProps {
  currentUser: CadreUser;
  cadres: CadreUser[];
}

export const PartyOperationsControl: React.FC<PartyOperationsControlProps> = ({
  currentUser,
  cadres,
}) => {
  const [subTab, setSubTab] = useState<'funds' | 'blood' | 'events' | 'posters' | 'surveys' | 'daily'>('funds');
  const [dailyBriefing, setDailyBriefing] = useState<any | null>(null);
  const [dailyPolls, setDailyPolls] = useState<any[]>([]);
  const [briefTitle, setBriefTitle] = useState('');
  const [briefSummary, setBriefSummary] = useState('');
  const [briefSlogan, setBriefSlogan] = useState('');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpt1, setPollOpt1] = useState('✅ হ্যাঁ, প্রস্তুত');
  const [pollOpt2, setPollOpt2] = useState('🤝 সহায়তা প্রয়োজন');
  const [pollOpt3, setPollOpt3] = useState('📅 পরে করব');
  const [dailyFeedback, setDailyFeedback] = useState<string | null>(null);

  const [funds, setFunds] = useState<PartyFundTransaction[]>([]);
  const [bloodList, setBloodList] = useState<BloodSosRequest[]>([]);
  const [events, setEvents] = useState<PartyEventItem[]>([]);
  const [posters, setPosters] = useState<PosterTemplate[]>([]);
  const [surveys, setSurveys] = useState<VoterSurveyEntry[]>([]);

  // Pagination across ALL tables & lists
  const [fundPage, setFundPage] = useState(1);
  const [fundPageSize, setFundPageSize] = useState(8);
  const [bloodPage, setBloodPage] = useState(1);
  const [eventPage, setEventPage] = useState(1);
  const [leaderPage, setLeaderPage] = useState(1);
  const [surveyPage, setSurveyPage] = useState(1);

  // Admin creation forms
  const [payoutRecipient, setPayoutRecipient] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('15000');
  const [payoutPurpose, setPayoutPurpose] = useState('আহত/কারাবন্দি কর্মীর পরিবারকে আর্থিক সহায়তা');

  const [newEvtTitle, setNewEvtTitle] = useState('');
  const [newEvtUnit, setNewEvtUnit] = useState('কেন্দ্রীয় / জেলা ইউনিট');
  const [newEvtRadius, setNewEvtRadius] = useState('500');
  const [newEvtLat, setNewEvtLat] = useState('23.8103');
  const [newEvtLng, setNewEvtLng] = useState('90.4125');

  const [newTplTitle, setNewTplTitle] = useState('');
  const [newTplSlogan, setNewTplSlogan] = useState('');
  const [newTplColor, setNewTplColor] = useState('#10b981');

  useEffect(() => {
    Promise.all([
      api.getFunds(),
      api.getBloodRequests(),
      api.getPartyEvents(),
      api.getPosterTemplates(),
      api.getVoterSurveys(),
    ]).then(([f, b, e, p, s]) => {
      setFunds(f);
      setBloodList(b);
      setEvents(e);
      setPosters(p);
      setSurveys(s);
    });
  }, []);

  // Fund Metrics
  const totalCollected = funds
    .filter((f) => f.status === 'VERIFIED' && f.tx_type !== 'WELFARE_PAYOUT')
    .reduce((sum, f) => sum + f.amount_bdt, 0);
  const totalWelfarePaid = funds
    .filter((f) => f.status === 'VERIFIED' && f.tx_type === 'WELFARE_PAYOUT')
    .reduce((sum, f) => sum + f.amount_bdt, 0);
  const pendingFundCount = funds.filter((f) => f.status === 'PENDING').length;

  const handleFundVerify = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    const updated = await api.updateFundStatus(id, status);
    if (updated) {
      setFunds((prev) => prev.map((f) => (f.id === id ? updated : f)));
    }
  };

  const handleAddWelfarePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutRecipient.trim()) return;
    const created = await api.createFund({
      cadre_id: currentUser.id,
      cadre_name: payoutRecipient.trim(),
      unit_name_bn: currentUser.unit_name_bn || 'কেন্দ্রীয় কল্যাণ সেল',
      tx_type: 'WELFARE_PAYOUT',
      payment_method: 'BKASH',
      trx_id: `AID-${Date.now().toString().slice(-6)}`,
      amount_bdt: Number(payoutAmount) || 10000,
      purpose_bn: payoutPurpose.trim(),
      status: 'VERIFIED',
    });
    setFunds((prev) => [created, ...prev]);
    setPayoutRecipient('');
  };

  const handleExportFundsCsv = () => {
    const headers = ['রশিদ নং', 'নাম', 'ইউনিট', 'ধরন', 'মাধ্যম', 'TrxID', 'টাকা', 'উদ্দেশ্য', 'স্ট্যাটাস'];
    const rows = funds.map((f) => [
      `"${f.receipt_no}"`,
      `"${f.cadre_name}"`,
      `"${f.unit_name_bn}"`,
      `"${f.tx_type}"`,
      `"${f.payment_method}"`,
      `"${f.trx_id}"`,
      f.amount_bdt,
      `"${f.purpose_bn}"`,
      `"${f.status}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kormishakti-fund-ledger-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvtTitle.trim()) return;
    const rad = Number(newEvtRadius) || 0;
    const created = await api.createPartyEvent({
      title_bn: newEvtTitle.trim(),
      event_type: 'MEETING',
      unit_name_bn: newEvtUnit.trim(),
      organizer_name: currentUser.full_name,
      scheduled_at: 'আজকের কর্মসূচি',
      latitude: rad > 0 ? Number(newEvtLat) || 23.8103 : undefined,
      longitude: rad > 0 ? Number(newEvtLng) || 90.4125 : undefined,
      geofence_radius_m: rad > 0 ? rad : undefined,
      points_reward: 50,
    });
    setEvents((prev) => [created, ...prev]);
    setNewEvtTitle('');
  };

  const handleCreatePoster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplTitle.trim() || !newTplSlogan.trim()) return;
    const created = await api.createPosterTemplate({
      title_bn: newTplTitle.trim(),
      category: 'ELECTION',
      slogan_bn: newTplSlogan.trim(),
      leader_line_bn: 'কেন্দ্রীয় অ্যাডমিন অনুমোদিত প্রচার সেল',
      accent_color: newTplColor,
      bg_color: newTplColor === '#f43f5e' ? '#4c0519' : newTplColor === '#06b6d4' ? '#083344' : '#064e3b',
      is_active: true,
    });
    setPosters((prev) => [created, ...prev]);
    setNewTplTitle('');
    setNewTplSlogan('');
  };

  const handleTogglePoster = async (id: string) => {
    const updated = await api.togglePosterTemplate(id);
    if (updated) setPosters((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  // Survey analytics calculations
  const totalSurveys = surveys.length || 1;
  const supporterPct = Math.round(
    (surveys.filter((s) => s.sentiment === 'STRONG_SUPPORTER').length / totalSurveys) * 100
  );
  const swingPct = Math.round(
    (surveys.filter((s) => s.sentiment === 'SWING_UNDECIDED').length / totalSurveys) * 100
  );
  const opponentPct = Math.max(0, 100 - supporterPct - swingPct);

  const meritLeaderboard = useMemo(
    () => [...cadres].sort((a, b) => b.loyalty_points - a.loyalty_points),
    [cadres]
  );

  const pagedFunds = useMemo(
    () => funds.slice((fundPage - 1) * fundPageSize, fundPage * fundPageSize),
    [funds, fundPage, fundPageSize]
  );
  const pagedBlood = useMemo(
    () => bloodList.slice((bloodPage - 1) * 6, bloodPage * 6),
    [bloodList, bloodPage]
  );
  const pagedEvents = useMemo(
    () => events.slice((eventPage - 1) * 5, eventPage * 5),
    [events, eventPage]
  );
  const pagedLeaderboard = useMemo(
    () => meritLeaderboard.slice((leaderPage - 1) * 8, leaderPage * 8),
    [meritLeaderboard, leaderPage]
  );
  const pagedSurveys = useMemo(
    () => surveys.slice((surveyPage - 1) * 6, surveyPage * 6),
    [surveys, surveyPage]
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-teal-950/35 border border-teal-500/25 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">
              কেন্দ্রীয় অপারেশন কন্ট্রোল: তহবিল, রক্তদান, QR হাজিরা, পোস্টার ও জনমত জরিপ
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              মোবাইল অ্যাপ থেকে সারাদেশের কর্মীদের পাঠানো চাঁদা, ব্লাড SOS, মিটিং হাজিরা ও ডোর-টু-ডোর জরিপ এখান থেকে নিয়ন্ত্রণ ও অডিট করুন
            </p>
          </div>
        </div>
      </div>

      {/* 5 Sub-Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-obsidian-900 border border-slate-800 text-xs font-bold">
        {[
          { id: 'funds' as const, label: `তহবিল ও চাঁদা (${pendingFundCount} পেন্ডিং)`, icon: Wallet },
          { id: 'blood' as const, label: `ব্লাড SOS ও মেডিকেল (${bloodList.filter((b) => b.status === 'ACTIVE').length})`, icon: HeartPulse },
          { id: 'events' as const, label: 'QR হাজিরা ও লিডারবোর্ড', icon: QrCode },
          { id: 'posters' as const, label: 'পোস্টার টেমপ্লেট কন্ট্রোল', icon: ImageIcon },
          { id: 'daily' as const, label: '📰 দৈনিক ব্রিফিং ও পোল', icon: Sparkles },
          { id: 'surveys' as const, label: `জনমত জরিপ (${surveys.length})`, icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. PARTY FUND & WELFARE LEDGER */}
      {subTab === 'funds' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800">
              <div className="text-xs text-slate-400 font-bold">মোট অনুমোদিত আয় (চাঁদা/অনুদান)</div>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                ৳ {totalCollected.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800">
              <div className="text-xs text-slate-400 font-bold">আহত/বন্দি কর্মী সহায়তা ব্যয়</div>
              <div className="text-2xl font-black text-rose-400 font-mono mt-1">
                ৳ {totalWelfarePaid.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800">
              <div className="text-xs text-slate-400 font-bold">নিট তহবিল ব্যালেন্স</div>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                ৳ {(totalCollected - totalWelfarePaid).toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 flex flex-col justify-between">
              <div className="text-xs text-amber-400 font-bold">যাচাই অপেক্ষমাণ: {pendingFundCount}টি</div>
              <button
                onClick={handleExportFundsCsv}
                className="mt-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>অডিট লেজার CSV</span>
              </button>
            </div>
          </div>

          {/* Add Welfare Payout Form */}
          <form
            onSubmit={handleAddWelfarePayout}
            className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
          >
            <div className="md:col-span-3">
              <label className="block text-slate-400 font-bold mb-1">আহত/বন্দি কর্মী বা পরিবারের নাম</label>
              <input
                type="text"
                required
                value={payoutRecipient}
                onChange={(e) => setPayoutRecipient(e.target.value)}
                placeholder="যেমন: আহত কর্মী আরিফের পরিবার"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">সহায়তা টাকা (৳)</label>
              <input
                type="number"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white font-mono"
              />
            </div>
            <div className="md:col-span-5">
              <label className="block text-slate-400 font-bold mb-1">সহায়তার বিবরণ</label>
              <input
                type="text"
                value={payoutPurpose}
                onChange={(e) => setPayoutPurpose(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>সহায়তা এন্ট্রি</span>
              </button>
            </div>
          </form>

          {/* Fund Ledger Table */}
          <div className="rounded-2xl bg-obsidian-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-obsidian-950 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-3.5">রশিদ ও তারিখ</th>
                  <th className="p-3.5">কর্মী / প্রাপক</th>
                  <th className="p-3.5">উদ্দেশ্য ও মাধ্যম</th>
                  <th className="p-3.5">পরিমাণ</th>
                  <th className="p-3.5 text-right">অ্যাডমিন অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {pagedFunds.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-800/30">
                    <td className="p-3.5">
                      <div className="font-mono font-bold text-cyan-400">{f.receipt_no}</div>
                      <div className="text-[10px] text-slate-500">{f.created_at}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-white">{f.cadre_name}</div>
                      <div className="text-[10px] text-slate-400">{f.unit_name_bn}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="text-slate-200">{f.purpose_bn}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {f.payment_method} • TrxID: {f.trx_id}
                      </div>
                    </td>
                    <td className="p-3.5 font-mono font-black">
                      <span className={f.tx_type === 'WELFARE_PAYOUT' ? 'text-rose-400' : 'text-emerald-400'}>
                        {f.tx_type === 'WELFARE_PAYOUT' ? '-' : '+'} ৳{f.amount_bdt.toLocaleString()}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {f.status === 'PENDING' ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => handleFundVerify(f.id, 'VERIFIED')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> অনুমোদন
                          </button>
                          <button
                            onClick={() => handleFundVerify(f.id, 'REJECTED')}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/20 text-rose-400 border border-rose-500/30 font-bold"
                          >
                            বাতিল
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            f.status === 'VERIFIED'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {f.status === 'VERIFIED' ? 'ভেরিফাইড ✓' : 'বাতিল'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar
              currentPage={fundPage}
              totalItems={funds.length}
              pageSize={fundPageSize}
              onPageChange={setFundPage}
              onPageSizeChange={setFundPageSize}
              itemLabelBn="টি তহবিল লেনদেন"
            />
          </div>
        </div>
      )}

      {/* 2. EMERGENCY BLOOD SOS & INJURED MEDICAL CELL */}
      {subTab === 'blood' && (
        <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pagedBlood.map((b) => (
            <div
              key={b.id}
              className={`p-5 rounded-2xl border space-y-3 ${
                b.status === 'ACTIVE'
                  ? 'bg-rose-950/15 border-rose-500/35'
                  : 'bg-obsidian-900 border-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-xl bg-rose-600 text-white font-black text-sm font-mono">
                  {b.blood_group} ({b.bags_needed} ব্যাগ)
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    b.status === 'ACTIVE'
                      ? 'bg-rose-500/20 text-rose-300 animate-pulse'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {b.status === 'ACTIVE' ? '🚨 জরুরি রক্ত প্রয়োজন' : '✓ রক্তদান সম্পন্ন'}
                </span>
              </div>
              <div>
                <h3 className="text-sm font-black text-white">{b.patient_name}</h3>
                <p className="text-xs text-cyan-400 mt-0.5">🏥 {b.hospital_name} • {b.district_bn}</p>
                {b.injury_note && <p className="text-xs text-rose-300 mt-1">⚠️ {b.injury_note}</p>}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                <a
                  href={`tel:${b.contact_phone}`}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-emerald-400 font-bold flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" /> {b.contact_phone}
                </a>
                {b.status === 'ACTIVE' && (
                  <button
                    onClick={async () => {
                      const up = await api.updateBloodStatus(b.id, 'FULFILLED');
                      if (up) setBloodList((prev) => prev.map((x) => (x.id === b.id ? up : x)));
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  >
                    সম্পন্ন মার্ক করুন ✓
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl overflow-hidden border border-slate-800">
          <PaginationBar
            currentPage={bloodPage}
            totalItems={bloodList.length}
            pageSize={6}
            onPageChange={setBloodPage}
            itemLabelBn="টি ব্লাড SOS রিকোয়েস্ট"
          />
        </div>
        </div>
      )}

      {/* 3. QR EVENT ATTENDANCE & MERIT LEADERBOARD */}
      {subTab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <form
              onSubmit={handleCreateEvent}
              className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-2.5 text-xs"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  required
                  value={newEvtTitle}
                  onChange={(e) => setNewEvtTitle(e.target.value)}
                  placeholder="নতুন কেন্দ্রীয়/জেলা মিটিং বা মিছিলের নাম..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
                />
                <input
                  type="text"
                  value={newEvtUnit}
                  onChange={(e) => setNewEvtUnit(e.target.value)}
                  className="sm:w-44 px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={newEvtRadius}
                  onChange={(e) => setNewEvtRadius(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
                >
                  <option value="0">📍 জিওফেন্সিং: যেকোনো স্থান</option>
                  <option value="200">📍 জিওফেন্সিং: ২০০ মিটার</option>
                  <option value="500">📍 জিওফেন্সিং: ৫০০ মিটার</option>
                  <option value="1000">📍 জিওফেন্সিং: ১ কি.মি.</option>
                </select>
                {Number(newEvtRadius) > 0 && (
                  <>
                    <input
                      type="text"
                      value={newEvtLat}
                      onChange={(e) => setNewEvtLat(e.target.value)}
                      placeholder="Lat"
                      className="w-24 px-2.5 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white font-mono"
                    />
                    <input
                      type="text"
                      value={newEvtLng}
                      onChange={(e) => setNewEvtLng(e.target.value)}
                      placeholder="Lng"
                      className="w-24 px-2.5 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.geolocation) {
                          navigator.geolocation.getCurrentPosition((pos) => {
                            setNewEvtLat(pos.coords.latitude.toFixed(5));
                            setNewEvtLng(pos.coords.longitude.toFixed(5));
                          });
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold"
                    >
                      📡 আমার GPS
                    </button>
                  </>
                )}
                <button
                  type="submit"
                  className="ml-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0"
                >
                  + QR ইভেন্ট তৈরি
                </button>
              </div>
            </form>

            {pagedEvents.map((ev) => (
              <div key={ev.id} className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-black text-white">{ev.title_bn}</h3>
                      {ev.geofence_radius_m && ev.geofence_radius_m > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                          📍 জিওফেন্সিং: {ev.geofence_radius_m} মিটার
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      {ev.unit_name_bn} • আয়োজক: {ev.organizer_name} • {ev.scheduled_at}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono font-black text-xs shrink-0">
                    কোড: {ev.event_code}
                  </span>
                </div>
                <div className="text-xs text-emerald-400 font-bold">
                  GPS ভেরিফাইড উপস্থিতি: {ev.attendees.length} জন (+{ev.points_reward} পয়েন্ট)
                </div>
              </div>
            ))}
            <div className="rounded-2xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={eventPage}
                totalItems={events.length}
                pageSize={5}
                onPageChange={setEventPage}
                itemLabelBn="টি QR ইভেন্ট"
              />
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>প্রকৃত সক্রিয় কর্মী মূল্যায়ন লিডারবোর্ড</span>
            </h3>
            <div className="space-y-2">
              {pagedLeaderboard.map((c, idx) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-black text-amber-400 w-6">
                      #{(leaderPage - 1) * 8 + idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-white">{c.full_name}</div>
                      <div className="text-[10px] text-slate-400">{c.designation_bn} • {c.unit_name_bn}</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-mono font-black">
                    {c.loyalty_points} pts
                  </span>
                </div>
              ))}
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={leaderPage}
                totalItems={meritLeaderboard.length}
                pageSize={8}
                onPageChange={setLeaderPage}
                itemLabelBn="জন কর্মী"
              />
            </div>
          </div>
        </div>
      )}

      {/* 4. CENTRAL CAMPAIGN POSTER TEMPLATE CONTROL */}
      {subTab === 'posters' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreatePoster}
            className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
          >
            <div className="md:col-span-3">
              <label className="block text-slate-400 font-bold mb-1">পোস্টার টেমপ্লেটের নাম</label>
              <input
                type="text"
                required
                value={newTplTitle}
                onChange={(e) => setNewTplTitle(e.target.value)}
                placeholder="যেমন: গণমিছিল প্রচারণা ফ্রেম"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-5">
              <label className="block text-slate-400 font-bold mb-1">কেন্দ্রীয় স্লোগান / বার্তা</label>
              <input
                type="text"
                required
                value={newTplSlogan}
                onChange={(e) => setNewTplSlogan(e.target.value)}
                placeholder="যেমন: ভোটাধিকার ও ন্যায়বিচারের পক্ষে ঐক্যবদ্ধ হোন!"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-400 font-bold mb-1">থিম কালার</label>
              <select
                value={newTplColor}
                onChange={(e) => setNewTplColor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              >
                <option value="#10b981">সবুজ (নির্বাচন)</option>
                <option value="#f43f5e">লাল (প্রতিবাদ)</option>
                <option value="#06b6d4">সায়ান (শুভেচ্ছা)</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                + মোবাইল অ্যাপে যুক্ত
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {posters.map((tpl) => (
              <div
                key={tpl.id}
                className="p-5 rounded-2xl border-2 space-y-3"
                style={{ backgroundColor: tpl.bg_color, borderColor: tpl.accent_color }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-white/80">{tpl.title_bn}</span>
                  <button
                    onClick={() => handleTogglePoster(tpl.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      tpl.is_active ? 'bg-emerald-500 text-obsidian-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tpl.is_active ? 'অ্যাপে চালু ✓' : 'বন্ধ'}
                  </button>
                </div>
                <p className="text-sm font-black text-white leading-relaxed">{tpl.slogan_bn}</p>
                <div className="text-[11px] text-white/75">{tpl.leader_line_bn}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. DOOR-TO-DOOR VOTER OPINION & SWING ANALYTICS */}
      {subTab === 'surveys' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-emerald-950/25 border border-emerald-500/35">
              <div className="text-xs font-bold text-emerald-300">🟢 দৃঢ় সমর্থক ভোটার</div>
              <div className="text-3xl font-black text-emerald-400 font-mono mt-1">{supporterPct}%</div>
              <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                <div className="bg-emerald-400 h-full" style={{ width: `${supporterPct}%` }} />
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-amber-950/25 border border-amber-500/35">
              <div className="text-xs font-bold text-amber-300">🟡 সুইং / দোদুল্যমান ভোটার (লক্ষ্যবস্তু)</div>
              <div className="text-3xl font-black text-amber-400 font-mono mt-1">{swingPct}%</div>
              <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                <div className="bg-amber-400 h-full" style={{ width: `${swingPct}%` }} />
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-rose-950/25 border border-rose-500/35">
              <div className="text-xs font-bold text-rose-300">🔴 প্রতিপক্ষ সমর্থক</div>
              <div className="text-3xl font-black text-rose-400 font-mono mt-1">{opponentPct}%</div>
              <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                <div className="bg-rose-400 h-full" style={{ width: `${opponentPct}%` }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pagedSurveys.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {s.village_bn}, {s.union_bn} ({s.district_bn})
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      s.sentiment === 'STRONG_SUPPORTER'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : s.sentiment === 'SWING_UNDECIDED'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {s.sentiment === 'STRONG_SUPPORTER'
                      ? 'সমর্থক'
                      : s.sentiment === 'SWING_UNDECIDED'
                      ? 'সুইং ভোটার'
                      : 'প্রতিপক্ষ'}
                  </span>
                </div>
                <div className="text-white font-bold">মূল দাবি: {s.top_issue_bn}</div>
                {s.notes && <p className="text-slate-400">{s.notes}</p>}
                <div className="text-[10px] text-slate-500 flex justify-between pt-1 border-t border-slate-800">
                  <span>জরিপকারী: {s.surveyor_name} • বয়স: {s.voter_age_group}</span>
                  <span>{s.created_at}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar
              currentPage={surveyPage}
              totalItems={surveys.length}
              pageSize={6}
              onPageChange={setSurveyPage}
              itemLabelBn="টি জনমত জরিপ"
            />
          </div>
        </div>
      )}

      {/* 6. DAILY BRIEFING & 1-TAP POLL PUBLISHER */}
      {subTab === 'daily' && (
        <div className="space-y-5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white">📰 আজকের কেন্দ্রীয় ব্রিফিং ও ১-ট্যাপ পোল প্রকাশ</h3>
            <button
              type="button"
              onClick={async () => {
                const hub = await api.getDailyHub();
                setDailyBriefing(hub.briefing);
                setDailyPolls(hub.polls || []);
                if (hub.briefing) {
                  setBriefTitle(hub.briefing.title_bn || '');
                  setBriefSummary(hub.briefing.summary_bn || '');
                  setBriefSlogan(hub.briefing.banner_slogan_bn || '');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-emerald-300 font-bold"
            >
              🔄 বর্তমান তথ্য লোড করুন
            </button>
          </div>

          {dailyFeedback && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold">
              {dailyFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const saved = await api.publishDailyBriefing({
                  title_bn: briefTitle,
                  summary_bn: briefSummary,
                  banner_slogan_bn: briefSlogan
                });
                if (saved) {
                  setDailyBriefing(saved);
                  setDailyFeedback('✅ আজকের কেন্দ্রীয় ব্রিফিং ও ব্যানার স্লোগান সব কর্মীর ফোনে প্রকাশ হয়েছে!');
                }
              }}
              className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-3"
            >
              <h4 className="font-black text-emerald-300">📰 আজকের ব্রিফিং ও ব্যানার স্লোগান প্রকাশ</h4>
              <input
                required
                value={briefTitle}
                onChange={(e) => setBriefTitle(e.target.value)}
                placeholder="ব্রিফিং শিরোনাম *"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
              <textarea
                required
                rows={3}
                value={briefSummary}
                onChange={(e) => setBriefSummary(e.target.value)}
                placeholder="কর্মীদের জন্য মূল বার্তা *"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
              <input
                value={briefSlogan}
                onChange={(e) => setBriefSlogan(e.target.value)}
                placeholder="ব্যানার মেকারের ডিফল্ট স্লোগান"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black"
              >
                📢 ব্রিফিং প্রকাশ করুন
              </button>
              {dailyBriefing && (
                <div className="p-3 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-300">
                  <div className="text-[11px] text-emerald-400 font-bold">চলমান ব্রিফিং ({dailyBriefing.published_at}):</div>
                  <div className="font-bold text-white mt-0.5">{dailyBriefing.title_bn}</div>
                </div>
              )}
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const created = await api.createDailyPoll({
                  question_bn: pollQuestion,
                  options: [pollOpt1, pollOpt2, pollOpt3].filter((x) => x.trim())
                });
                if (created) {
                  setDailyPolls((prev) => [created, ...prev]);
                  setPollQuestion('');
                  setDailyFeedback('✅ নতুন ১-ট্যাপ পোল সব কর্মীর হোম স্ক্রিনে লাইভ হয়েছে!');
                }
              }}
              className="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 space-y-3"
            >
              <h4 className="font-black text-amber-300">🗳️ নতুন ১-ট্যাপ জনমত পোল তৈরি</h4>
              <input
                required
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="প্রশ্ন লিখুন (যেমন: শুক্রবার উঠান বৈঠকে প্রস্তুত?) *"
                className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
              />
              <div className="grid grid-cols-1 gap-2">
                <input
                  required
                  value={pollOpt1}
                  onChange={(e) => setPollOpt1(e.target.value)}
                  placeholder="অপশন ১ *"
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
                />
                <input
                  required
                  value={pollOpt2}
                  onChange={(e) => setPollOpt2(e.target.value)}
                  placeholder="অপশন ২ *"
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
                />
                <input
                  value={pollOpt3}
                  onChange={(e) => setPollOpt3(e.target.value)}
                  placeholder="অপশন ৩ (ঐচ্ছিক)"
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black"
              >
                🗳️ পোল চালু করুন
              </button>
              {dailyPolls.length > 0 && (
                <div className="space-y-2 pt-2">
                  {dailyPolls.slice(0, 2).map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-obsidian-950 border border-slate-800">
                      <div className="font-bold text-white">{p.question_bn}</div>
                      <div className="text-[11px] text-slate-400 mt-1 space-y-0.5">
                        {(p.options || []).map((o: any) => (
                          <div key={o.id} className="flex justify-between">
                            <span>{o.label_bn}</span>
                            <span className="text-emerald-400 font-bold">{o.votes} ভোট</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
