'use client';

import React, { useState, useMemo } from 'react';
import { PaginationBar } from './PaginationBar';
import {
  Vote,
  Trophy,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  FileCheck,
  Upload,
  Plus,
  Search,
  Filter,
  BarChart3,
  Scale,
  ShieldAlert,
  Download,
  Share2,
  FileText
} from 'lucide-react';
import { CadreUser } from '@kormi/shared-types';

interface CenterResult {
  id: string;
  center_number: number;
  center_name: string;
  constituency: string;
  total_voters: number;
  party_votes: number;
  rival_votes: number;
  other_votes: number;
  invalid_votes: number;
  e10_sheet_url?: string;
  is_verified: boolean;
  has_discrepancy: boolean;
  agent_name: string;
  reported_at: string;
}

interface ElectionNightTallyProps {
  currentUser: CadreUser;
}

export const ElectionNightTally: React.FC<ElectionNightTallyProps> = ({ currentUser }) => {
  const [constituencyFilter, setConstituencyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCenterForSheet, setSelectedCenterForSheet] = useState<CenterResult | null>(null);

  // Initial Sample Polling Centers Results
  const [results, setResults] = useState<CenterResult[]>([
    {
      id: 'res-1',
      center_number: 1,
      center_name: 'মিরপুর আদর্শ উচ্চ বিদ্যালয়',
      constituency: 'ঢাকা-১৫',
      total_voters: 2450,
      party_votes: 1420,
      rival_votes: 680,
      other_votes: 45,
      invalid_votes: 18,
      e10_sheet_url: 'https://images.unsplash.com/photo-1618042164219-62c820f10723?w=600',
      is_verified: true,
      has_discrepancy: false,
      agent_name: 'মো. রফিকুল ইসলাম',
      reported_at: 'রাত ৮:১৫'
    },
    {
      id: 'res-2',
      center_number: 2,
      center_name: 'পাইকপাড়া সরকারি প্রাথমিক বিদ্যালয়',
      constituency: 'ঢাকা-১৫',
      total_voters: 1820,
      party_votes: 1050,
      rival_votes: 540,
      other_votes: 22,
      invalid_votes: 14,
      e10_sheet_url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600',
      is_verified: true,
      has_discrepancy: false,
      agent_name: 'কামরুল হাসান পাটোয়ারী',
      reported_at: 'রাত ৮:২২'
    },
    {
      id: 'res-3',
      center_number: 3,
      center_name: 'কল্যাণপুর গার্লস স্কুল ও কলেজ',
      constituency: 'ঢাকা-১৪',
      total_voters: 3200,
      party_votes: 1890,
      rival_votes: 920,
      other_votes: 60,
      invalid_votes: 35,
      is_verified: true,
      has_discrepancy: false,
      agent_name: 'নাজমুল হুদা জীবন',
      reported_at: 'রাত ৮:৩০'
    },
    {
      id: 'res-4',
      center_number: 4,
      center_name: 'বগুড়া জিলা স্কুল কেন্দ্র',
      constituency: 'বগুড়া-৬',
      total_voters: 3600,
      party_votes: 2450,
      rival_votes: 810,
      other_votes: 85,
      invalid_votes: 28,
      e10_sheet_url: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600',
      is_verified: true,
      has_discrepancy: false,
      agent_name: 'তানভীর হাসান সৈকত',
      reported_at: 'রাত ৮:৩৫'
    },
    {
      id: 'res-5',
      center_number: 5,
      center_name: 'কোতোয়ালি বহুমুখী একাডেমি',
      constituency: 'চট্টগ্রাম-৯',
      total_voters: 2900,
      party_votes: 1310,
      rival_votes: 1420,
      other_votes: 90,
      invalid_votes: 42,
      is_verified: false,
      has_discrepancy: true,
      agent_name: 'সালাহউদ্দিন আহমেদ',
      reported_at: 'রাত ৮:৪০'
    }
  ]);

  // New Result Form State
  const [formCenterName, setFormCenterName] = useState('');
  const [formConstituency, setFormConstituency] = useState('ঢাকা-১৫');
  const [formTotalVoters, setFormTotalVoters] = useState(2500);
  const [formPartyVotes, setFormPartyVotes] = useState('');
  const [formRivalVotes, setFormRivalVotes] = useState('');
  const [formOtherVotes, setFormOtherVotes] = useState('0');
  const [formInvalidVotes, setFormInvalidVotes] = useState('10');
  const [formSheetUrl, setFormSheetUrl] = useState('');
  const [formAgentName, setFormAgentName] = useState(currentUser.full_name);
  const [tallyPage, setTallyPage] = useState(1);
  const [tallyPageSize, setTallyPageSize] = useState(10);
  const [validationAlert, setValidationAlert] = useState<string | null>(null);

  // Overall Statistics Calculation
  const totalReportedCenters = results.length;
  const totalPartyVotes = results.reduce((acc, r) => acc + r.party_votes, 0);
  const totalRivalVotes = results.reduce((acc, r) => acc + r.rival_votes, 0);
  const totalCastVotes = results.reduce(
    (acc, r) => acc + r.party_votes + r.rival_votes + r.other_votes + r.invalid_votes,
    0
  );
  const partyVoteSharePct = totalCastVotes > 0 ? ((totalPartyVotes / totalCastVotes) * 100).toFixed(1) : '0';
  const rivalVoteSharePct = totalCastVotes > 0 ? ((totalRivalVotes / totalCastVotes) * 100).toFixed(1) : '0';
  const leadVoteDifference = totalPartyVotes - totalRivalVotes;
  const discrepancyCount = results.filter((r) => r.has_discrepancy).length;

  const handleCreateResult = (e: React.FormEvent) => {
    e.preventDefault();
    const pVotes = parseInt(formPartyVotes || '0', 10);
    const rVotes = parseInt(formRivalVotes || '0', 10);
    const oVotes = parseInt(formOtherVotes || '0', 10);
    const iVotes = parseInt(formInvalidVotes || '0', 10);
    const sumCast = pVotes + rVotes + oVotes + iVotes;

    if (sumCast > formTotalVoters) {
      setValidationAlert(
        `সতর্কতা: কাস্টকৃত মোট ভোট (${sumCast}) কেন্দ্রের মোট ভোটারের (${formTotalVoters}) চেয়ে বেশি! এটি মারাত্মক অসঙ্গতি।`
      );
      return;
    }

    const newResult: CenterResult = {
      id: `res-${Date.now()}`,
      center_number: results.length + 1,
      center_name: formCenterName.trim(),
      constituency: formConstituency,
      total_voters: formTotalVoters,
      party_votes: pVotes,
      rival_votes: rVotes,
      other_votes: oVotes,
      invalid_votes: iVotes,
      e10_sheet_url: formSheetUrl.trim() || undefined,
      is_verified: Boolean(formSheetUrl.trim()),
      has_discrepancy: false,
      agent_name: formAgentName,
      reported_at: 'এইমাত্র'
    };

    setResults([newResult, ...results]);
    setShowAddModal(false);
    setValidationAlert(null);
    setFormCenterName('');
    setFormPartyVotes('');
    setFormRivalVotes('');
    setFormSheetUrl('');
  };

  const filteredResults = results.filter((r) => {
    if (constituencyFilter !== 'ALL' && r.constituency !== constituencyFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        r.center_name.toLowerCase().includes(q) ||
        r.constituency.toLowerCase().includes(q) ||
        r.agent_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Vote className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-extrabold text-white">
              নির্বাচনী ফলাফল ওয়ার-রুম ও ফর্ম E-10 লাইভ ট্যালি
            </h2>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
              লাইভ ভোট গণনা v3.0
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            প্রতিটি ভোটকেন্দ্রের প্রিসাইডিং অফিসারের স্বাক্ষরিত ফলাফল শিট সরাসরি সংগ্রহ, যাচাই ও লাইভ ভোট টালি
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন কেন্দ্রের ফলাফল এন্ট্রি করুন</span>
        </button>
      </div>

      {/* Live Race Telemetry KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Leading party votes */}
        <div className="glass-card p-5 rounded-2xl border-l-4 border-l-emerald-500 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>আমাদের দলীয় ভোট</span>
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono">
              {partyVoteSharePct}%
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {totalPartyVotes.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>প্রতিদ্বন্দ্বীর চেয়ে +{leadVoteDifference.toLocaleString()} ভোটে এগিয়ে</span>
          </div>
        </div>

        {/* Rival party votes */}
        <div className="glass-card p-5 rounded-2xl border-l-4 border-l-rose-500 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>প্রধান প্রতিদ্বন্দ্বী ভোট</span>
            <span className="text-[10px] font-bold bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full font-mono">
              {rivalVoteSharePct}%
            </span>
          </div>
          <div className="text-2xl font-black text-slate-200 font-mono">
            {totalRivalVotes.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400">
            নিকটতম প্রতিদ্বন্দ্বী প্রার্থীর প্রাপ্ত ভোট
          </div>
        </div>

        {/* Reported Centers Progress */}
        <div className="glass-card p-5 rounded-2xl border-l-4 border-l-cyan-500 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>ফলাফল প্রাপ্ত কেন্দ্র</span>
            <span className="text-[10px] font-bold bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full font-mono">
              ১০০% সংগৃহীত
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {totalReportedCenters}টি কেন্দ্র
          </div>
          <div className="text-[11px] text-cyan-400">
            মোট কাস্টকৃত ভোট: {totalCastVotes.toLocaleString()}
          </div>
        </div>

        {/* Verification & Discrepancies */}
        <div className="glass-card p-5 rounded-2xl border-l-4 border-l-amber-500 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>কারচুপি ও অডিট ফ্ল্যাগ</span>
            <span className="text-[10px] font-bold bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-mono">
              E2EE AUDIT
            </span>
          </div>
          <div className="text-2xl font-black text-amber-300 font-mono">
            {discrepancyCount}টি কেন্দ্রে আপত্তি
          </div>
          <div className="text-[11px] text-slate-400">
            {results.filter((r) => r.is_verified).length}টি কেন্দ্রে স্বাক্ষরিত শিট ভেরিফাইড
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="কেন্দ্রের নাম বা এজেন্টের নাম দিয়ে খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-obsidian-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={constituencyFilter}
            onChange={(e) => setConstituencyFilter(e.target.value)}
            className="bg-obsidian-950 border border-slate-800 text-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 font-medium"
          >
            <option value="ALL">সকল নির্বাচনী এলাকা (National)</option>
            <option value="ঢাকা-১৫">ঢাকা-১৫ আসন</option>
            <option value="ঢাকা-১৪">ঢাকা-১৪ আসন</option>
            <option value="বগুড়া-৬">বগুড়া-৬ আসন</option>
            <option value="চট্টগ্রাম-৯">চট্টগ্রাম-৯ আসন</option>
          </select>
        </div>
      </div>

      {/* Center Results Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-obsidian-950/80 border-b border-slate-800 text-slate-400 font-bold">
                <th className="p-3.5 pl-4">কেন্দ্র নং ও নাম</th>
                <th className="p-3.5">আসন</th>
                <th className="p-3.5 text-right">মোট ভোটার</th>
                <th className="p-3.5 text-right text-emerald-400">আমাদের ভোট</th>
                <th className="p-3.5 text-right text-rose-400">প্রতিদ্বন্দ্বী</th>
                <th className="p-3.5 text-right">ব্যবধান (Lead)</th>
                <th className="p-3.5 text-center">স্বাক্ষরিত ফর্ম E-10</th>
                <th className="p-3.5 text-center">দায়িত্বরত এজেন্ট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredResults
                .slice((tallyPage - 1) * tallyPageSize, tallyPage * tallyPageSize)
                .map((r) => {
                const lead = r.party_votes - r.rival_votes;
                const isLeading = lead >= 0;

                return (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                    onClick={() => r.e10_sheet_url && setSelectedCenterForSheet(r)}
                  >
                    <td className="p-3.5 pl-4">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span>{r.center_name}</span>
                        {r.has_discrepancy && (
                          <span className="text-[9px] bg-rose-500/20 text-rose-400 border border-rose-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                            আপত্তি
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        কেন্দ্র #{r.center_number} • {r.reported_at}
                      </span>
                    </td>

                    <td className="p-3.5 font-bold text-cyan-400">{r.constituency}</td>

                    <td className="p-3.5 text-right font-mono text-slate-300">
                      {r.total_voters.toLocaleString()}
                    </td>

                    <td className="p-3.5 text-right font-mono font-bold text-emerald-400 text-sm">
                      {r.party_votes.toLocaleString()}
                    </td>

                    <td className="p-3.5 text-right font-mono font-bold text-rose-400 text-sm">
                      {r.rival_votes.toLocaleString()}
                    </td>

                    <td className="p-3.5 text-right font-mono font-bold">
                      <span
                        className={`px-2 py-0.5 rounded-lg ${
                          isLeading
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : 'bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {isLeading ? `+${lead.toLocaleString()}` : lead.toLocaleString()}
                      </span>
                    </td>

                    <td className="p-3.5 text-center">
                      {r.e10_sheet_url ? (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full flex items-center justify-center gap-1 w-fit mx-auto">
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>শিট সংযুক্ত</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">মৌখিক প্রাপ্ত</span>
                      )}
                    </td>

                    <td className="p-3.5 text-center text-slate-300 font-medium">
                      {r.agent_name}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={tallyPage}
          totalItems={filteredResults.length}
          pageSize={tallyPageSize}
          onPageChange={setTallyPage}
          onPageSizeChange={setTallyPageSize}
          itemLabelBn="টি ভোটকেন্দ্র"
        />
      </div>

      {/* =================================================================== */}
      {/* MODAL: ADD CENTER RESULT FORM */}
      {/* =================================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-obsidian-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Vote className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">
                  ভোটকেন্দ্রের ফলাফল বিবরণী (ফর্ম E-10) এন্ট্রি
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            {validationAlert && (
              <div className="p-3 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-200 text-xs mb-3 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{validationAlert}</span>
              </div>
            )}

            <form onSubmit={handleCreateResult} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  ভোটকেন্দ্রের পূর্ণ নাম *
                </label>
                <input
                  type="text"
                  value={formCenterName}
                  onChange={(e) => setFormCenterName(e.target.value)}
                  placeholder="যেমন: মিরপুর সিদ্ধান্ত হাই স্কুল"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    নির্বাচনী এলাকা / আসন
                  </label>
                  <select
                    value={formConstituency}
                    onChange={(e) => setFormConstituency(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ঢাকা-১৫">ঢাকা-১৫</option>
                    <option value="ঢাকা-১৪">ঢাকা-১৪</option>
                    <option value="বগুড়া-৬">বগুড়া-৬</option>
                    <option value="চট্টগ্রাম-৯">চট্টগ্রাম-৯</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    মোট ভোটার সংখ্যা
                  </label>
                  <input
                    type="number"
                    value={formTotalVoters}
                    onChange={(e) => setFormTotalVoters(parseInt(e.target.value, 10))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-obsidian-950 rounded-xl border border-slate-800">
                <div>
                  <label className="block text-emerald-400 font-bold mb-1">
                    আমাদের দলীয় প্রার্থীর ভোট *
                  </label>
                  <input
                    type="number"
                    value={formPartyVotes}
                    onChange={(e) => setFormPartyVotes(e.target.value)}
                    placeholder="যেমন: ১৫২০"
                    className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-rose-400 font-bold mb-1">
                    প্রধান প্রতিদ্বন্দ্বী প্রার্থীর ভোট *
                  </label>
                  <input
                    type="number"
                    value={formRivalVotes}
                    onChange={(e) => setFormRivalVotes(e.target.value)}
                    placeholder="যেমন: ৬৮০"
                    className="w-full bg-slate-900 border border-rose-500/40 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none focus:border-rose-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">অন্যান্য প্রার্থীর ভোট</label>
                  <input
                    type="number"
                    value={formOtherVotes}
                    onChange={(e) => setFormOtherVotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">বাতিলকৃত ভোট</label>
                  <input
                    type="number"
                    value={formInvalidVotes}
                    onChange={(e) => setFormInvalidVotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  স্বাক্ষরিত ফর্ম E-10 রেজাল্ট শিটের ছবি লিংক (URL)
                </label>
                <input
                  type="url"
                  value={formSheetUrl}
                  onChange={(e) => setFormSheetUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md transition-all"
                >
                  ফলাফল জমা দিন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: VIEW SIGNED E-10 SHEET */}
      {/* =================================================================== */}
      {selectedCenterForSheet && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-obsidian-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div>
                <h3 className="font-bold text-white text-sm">
                  {selectedCenterForSheet.center_name} — প্রিসাইডিং অফিসারের স্বাক্ষরিত ফর্ম E-10
                </h3>
                <span className="text-[11px] text-emerald-400 font-mono">
                  ভেরিফাইড শিট কপি • এজেন্ট: {selectedCenterForSheet.agent_name}
                </span>
              </div>
              <button
                onClick={() => setSelectedCenterForSheet(null)}
                className="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-black max-h-96 flex items-center justify-center mb-4">
              <img
                src={selectedCenterForSheet.e10_sheet_url}
                alt="Form E-10 Sheet"
                className="max-h-96 object-contain"
              />
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-mono">
                আমাদের ভোট: {selectedCenterForSheet.party_votes} | প্রতিদ্বন্দ্বী: {selectedCenterForSheet.rival_votes}
              </span>
              <button
                onClick={() => setSelectedCenterForSheet(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
