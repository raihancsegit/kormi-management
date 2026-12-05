'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CadreUser, VoterRecord } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';
import { FileText, Search, Plus, RefreshCw, Phone } from 'lucide-react';

interface VoterSlipDeskProps {
  currentUser: CadreUser;
}

export const VoterSlipDesk: React.FC<VoterSlipDeskProps> = ({ currentUser }) => {
  const [voters, setVoters] = useState<VoterRecord[]>([]);
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [nid, setNid] = useState('');
  const [booth, setBooth] = useState('');
  const [ward, setWard] = useState(currentUser.union_name_bn || '');
  const [phone, setPhone] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
  }, [query]);

  const pagedVoters = useMemo(() => {
    const start = (page - 1) * pageSize;
    return voters.slice(start, start + pageSize);
  }, [voters, page, pageSize]);

  const loadVoters = useCallback(async () => {
    const list = await api.getVoters(query);
    setVoters(list);
  }, [query]);

  useEffect(() => {
    loadVoters();
  }, [loadVoters]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nid.trim() || !booth.trim()) return;
    const created = await api.addVoter({
      name_bn: name.trim(),
      nid: nid.trim(),
      booth_bn: booth.trim(),
      ward_bn: ward.trim() || 'ওয়ার্ড ইউনিট',
      phone: phone.trim(),
      district_name_bn: currentUser.district_name_bn,
      upazila_name_bn: currentUser.upazila_name_bn,
      added_by_id: currentUser.id
    });
    if (created) {
      setShowAdd(false);
      setName('');
      setNid('');
      setBooth('');
      setPhone('');
      loadVoters();
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            ভোটার স্লিপ ও ভোটকেন্দ্র ডেস্ক (১০০% লাইভ ডেটাবেজ)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            মোট নিবন্ধিত ভোটার রেকর্ড: {voters.length} জন (মোবাইল ও ওয়েব থেকে রিয়েল-টাইম সিঙ্ক)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadVoters} className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> রিফ্রেশ
          </button>
          <button onClick={() => setShowAdd(true)} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black flex items-center gap-1">
            <Plus className="w-4 h-4" /> নতুন ভোটার যোগ করুন
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ভোটারের নাম, NID, ভোটার নম্বর বা ভোটকেন্দ্র লিখুন..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {pagedVoters.map((v) => (
          <div key={v.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">{v.name_bn}</h3>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-cyan-600/20 text-cyan-300">
                {v.voter_no}
              </span>
            </div>
            <p className="text-xs text-slate-400">NID: {v.nid} • {v.ward_bn}</p>
            <p className="text-xs text-emerald-300 font-bold">🏫 {v.booth_bn}</p>
            {v.phone && (
              <p className="text-xs text-slate-300 flex items-center gap-1">
                <Phone className="w-3 h-3" /> {v.phone}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <PaginationBar
          currentPage={page}
          totalItems={voters.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 20, 50]}
          itemLabelBn="জন ভোটার"
        />
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleAdd} className="glass-card rounded-2xl p-5 border border-slate-700 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3">
            <h3 className="text-sm font-black text-white">🎫 নতুন ভোটার রেকর্ড যোগ করুন</h3>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="ভোটারের পূর্ণ নাম *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input required value={nid} onChange={(e) => setNid(e.target.value)} placeholder="জাতীয় পরিচয়পত্র (NID) *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input required value={booth} onChange={(e) => setBooth(e.target.value)} placeholder="ভোটকেন্দ্রের নাম ও কক্ষ *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input value={ward} onChange={(e) => setWard(e.target.value)} placeholder="ওয়ার্ড / ইউনিয়ন" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="মোবাইল নম্বর (ঐচ্ছিক)" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300">বাতিল</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-600 text-xs font-black text-white">✅ সংরক্ষণ করুন</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
