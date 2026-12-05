'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CadreUser, E10TallySubmission } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';
import { Vote, Plus, RefreshCw, Search, Trophy, CheckCircle2 } from 'lucide-react';

interface ElectionNightTallyProps {
  currentUser: CadreUser;
}

export const ElectionNightTally: React.FC<ElectionNightTallyProps> = ({ currentUser }) => {
  const [tallies, setTallies] = useState<E10TallySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    setPage(1);
  }, [searchQ]);

  const [centerName, setCenterName] = useState('');
  const [centerCode, setCenterCode] = useState('');
  const [boatVotes, setBoatVotes] = useState('');
  const [oppVotes, setOppVotes] = useState('');
  const [rejVotes, setRejVotes] = useState('0');

  const loadData = useCallback(async () => {
    setLoading(true);
    const list = await api.getE10Tallies();
    setTallies(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centerName.trim()) return;
    const created = await api.submitE10Tally({
      center_name_bn: centerName.trim(),
      center_code: centerCode.trim(),
      boat_votes: Number(boatVotes) || 0,
      opponent_votes: Number(oppVotes) || 0,
      rejected_votes: Number(rejVotes) || 0,
      cadre_id: currentUser.id,
      cadre_name: currentUser.full_name,
      unit_name_bn: currentUser.unit_name_bn || 'কেন্দ্রীয় ওয়ার-রুম',
      district_name_bn: currentUser.district_name_bn,
      upazila_name_bn: currentUser.upazila_name_bn
    });
    if (created) {
      setShowAdd(false);
      setCenterName('');
      setCenterCode('');
      setBoatVotes('');
      setOppVotes('');
      setRejVotes('0');
      loadData();
    }
  };

  const filtered = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return tallies;
    return tallies.filter(
      (t) =>
        t.center_name_bn.toLowerCase().includes(q) ||
        t.cadre_name.toLowerCase().includes(q) ||
        t.unit_name_bn.toLowerCase().includes(q)
    );
  }, [tallies, searchQ]);

  const totals = useMemo(() => {
    const boat = tallies.reduce((s, t) => s + (t.boat_votes || 0), 0);
    const opp = tallies.reduce((s, t) => s + (t.opponent_votes || 0), 0);
    const rej = tallies.reduce((s, t) => s + (t.rejected_votes || 0), 0);
    return { boat, opp, rej, all: boat + opp + rej, lead: boat - opp };
  }, [tallies]);

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Vote className="w-5 h-5 text-emerald-400" />
            নির্বাচনী ফলাফল ও ফর্ম E-10 লাইভ ট্যালি (১০০% রিয়েল ডেটা)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            মোবাইল অ্যাপ ও অ্যাডমিন প্যানেল থেকে জমা হওয়া প্রতিটি ভোটকেন্দ্রের বাস্তব ফলাফল এখানে লাইভ যোগ হয়।
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadData} className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> রিফ্রেশ
          </button>
          <button onClick={() => setShowAdd(true)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1">
            <Plus className="w-4 h-4" /> কেন্দ্রের ফলাফল যোগ করুন
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="glass-card rounded-xl p-4 border border-slate-800">
          <p className="text-xs text-slate-400 font-bold">মোট জমাকৃত কেন্দ্র</p>
          <p className="text-2xl font-black text-white mt-1">{tallies.length}টি</p>
        </div>
        <div className="glass-card rounded-xl p-4 border border-emerald-500/30">
          <p className="text-xs text-emerald-400 font-bold">⛵ নৌকা মোট ভোট</p>
          <p className="text-2xl font-black text-emerald-300 mt-1">{totals.boat.toLocaleString()}</p>
        </div>
        <div className="glass-card rounded-xl p-4 border border-rose-500/30">
          <p className="text-xs text-rose-400 font-bold">প্রতিদ্বন্দ্বী মোট ভোট</p>
          <p className="text-2xl font-black text-rose-300 mt-1">{totals.opp.toLocaleString()}</p>
        </div>
        <div className="glass-card rounded-xl p-4 border border-cyan-500/30">
          <p className="text-xs text-cyan-400 font-bold flex items-center gap-1"><Trophy className="w-3.5 h-3.5" /> ব্যবধান</p>
          <p className={`text-2xl font-black mt-1 ${totals.lead >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
            {totals.lead >= 0 ? `+${totals.lead.toLocaleString()}` : totals.lead.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          placeholder="কেন্দ্রের নাম, প্রেরক বা ইউনিট খুঁজুন..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
        />
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">লোড হচ্ছে...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
          এখনও কোনো কেন্দ্রের E-10 ফলাফল জমা হয়নি। মোবাইল অ্যাপ অথবা উপরের বাটন থেকে প্রথম কেন্দ্রের ফলাফল যোগ করুন।
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2.5">
            {filtered.slice((page - 1) * pageSize, page * pageSize).map((t) => (
              <div key={t.id} className="glass-card rounded-2xl p-4 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    🏫 {t.center_name_bn}
                    {t.center_code && <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">#{t.center_code}</span>}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    প্রেরক: {t.cadre_name} ({t.unit_name_bn}) • {t.submitted_at}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-black">
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30">
                    ⛵ নৌকা: {t.boat_votes.toLocaleString()}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 border border-rose-500/30">
                    প্রতিদ্বন্দ্বী: {t.opponent_votes.toLocaleString()}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" /> মোট: {t.total_votes.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
            <PaginationBar
              currentPage={page}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[8, 15, 30]}
              itemLabelBn="টি কেন্দ্র"
            />
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-5 border border-slate-700 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3">
            <h3 className="text-sm font-black text-white">🗳️ ফর্ম E-10 কেন্দ্র ফলাফল যুক্ত করুন</h3>
            <input required value={centerName} onChange={(e) => setCenterName(e.target.value)} placeholder="ভোটকেন্দ্রের নাম *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input value={centerCode} onChange={(e) => setCenterCode(e.target.value)} placeholder="কেন্দ্র নম্বর (ঐচ্ছিক)" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <div className="grid grid-cols-3 gap-2">
              <input required type="number" value={boatVotes} onChange={(e) => setBoatVotes(e.target.value)} placeholder="নৌকা ভোট *" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              <input type="number" value={oppVotes} onChange={(e) => setOppVotes(e.target.value)} placeholder="প্রতিদ্বন্দ্বী" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
              <input type="number" value={rejVotes} onChange={(e) => setRejVotes(e.target.value)} placeholder="বাতিল" className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300">বাতিল</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-xs font-black text-white">✅ সংরক্ষণ করুন</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
