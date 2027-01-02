'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { CadreUser, DetentionRecord, WelfareCaseItem } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';
import { Scale, Phone, RefreshCw, Calendar } from 'lucide-react';

interface LegalDefenseCellProps {
  currentUser: CadreUser;
}

export const LegalDefenseCell: React.FC<LegalDefenseCellProps> = ({ currentUser }) => {
  const [detentions, setDetentions] = useState<DetentionRecord[]>([]);
  const [welfare, setWelfare] = useState<WelfareCaseItem[]>([]);
  const [detPage, setDetPage] = useState(1);
  const [welPage, setWelPage] = useState(1);
  const PAGE_SIZE = 5;

  const loadAll = useCallback(async () => {
    const [detRes, welList] = await Promise.all([
      api.getDetentions({ requesterId: currentUser.id }),
      api.getWelfareCases()
    ]);
    setDetentions(detRes.items);
    setWelfare(welList);
  }, [currentUser.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5 border border-rose-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-rose-400" />
            ২৪/৭ আইন সহায়তা ও লিগ্যাল ডিফেন্স সেল (১০০% লাইভ রেকর্ড)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            সক্রিয় কারাবন্দি মামলা: {detentions.length}টি • পরিবার কল্যাণ কেস: {welfare.length}টি
          </p>
        </div>
        <button onClick={loadAll} className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1">
          <RefreshCw className="w-3.5 h-3.5" /> রিফ্রেশ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
          <h3 className="text-sm font-black text-rose-300">⚖️ চলমান কারাবন্দি ও কোর্ট হাজিরা ({detentions.length})</h3>
          {detentions.slice((detPage - 1) * PAGE_SIZE, detPage * PAGE_SIZE).map((d) => (
            <div key={d.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-white">{d.full_name}</strong>
                <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                  {d.arrest_count} বার গ্রেপ্তার
                </span>
              </div>
              <p className="text-slate-400">{d.unit_name_bn} • 🏛️ {d.current_jail_bn || 'অপেক্ষমাণ'}</p>
              {d.next_hearing_date && (
                <p className="text-cyan-300 font-bold flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> পরবর্তী হাজিরা: {d.next_hearing_date}
                </p>
              )}
              {d.assigned_lawyer_bn && (
                <p className="text-emerald-300 font-bold flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {d.assigned_lawyer_bn} {d.lawyer_phone ? `(${d.lawyer_phone})` : ''}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-[10px] font-bold">
                  স্ট্যাটাস: {d.current_status}
                </span>
                {d.current_status !== 'BAIL_GRANTED_RELEASED' && (
                  <>
                    <button
                      onClick={async () => {
                        const updated = await api.updateDetentionBailStatus(d.id, 'IN_JAIL');
                        if (updated) setDetentions((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
                      }}
                      className="px-2 py-0.5 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 text-[10px] font-bold"
                    >
                      ⚖️ কারাগার / জামিন আবেদন
                    </button>
                    <button
                      onClick={async () => {
                        const updated = await api.updateDetentionBailStatus(d.id, 'BAIL_GRANTED_RELEASED');
                        if (updated) setDetentions((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
                      }}
                      className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 text-[10px] font-bold"
                    >
                      ✅ জামিন মঞ্জুর / মুক্তি
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {detentions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">কোনো সক্রিয় কারাবন্দি মামলা পাওয়া যায়নি।</p>
          ) : (
            <div className="rounded-xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={detPage}
                totalItems={detentions.length}
                pageSize={PAGE_SIZE}
                onPageChange={setDetPage}
                itemLabelBn="টি মামলা"
                compact
              />
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
          <h3 className="text-sm font-black text-emerald-300">🤝 কারাবন্দি ও আহত পরিবার কল্যাণ সেল ({welfare.length})</h3>
          {welfare.slice((welPage - 1) * PAGE_SIZE, welPage * PAGE_SIZE).map((w) => (
            <div key={w.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-white">{w.cadre_name}</strong>
                <span className="text-amber-300 font-black">৳{w.monthly_stipend_bdt.toLocaleString()}/মাস</span>
              </div>
              <p className="text-slate-400">{w.unit_name_bn} • মামলা: {w.fir_case_no || '—'}</p>
              {w.notes_bn && <p className="text-slate-300">{w.notes_bn}</p>}
            </div>
          ))}
          {welfare.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">এখনো কোনো পরিবার কল্যাণ কেস যুক্ত করা হয়নি।</p>
          ) : (
            <div className="rounded-xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={welPage}
                totalItems={welfare.length}
                pageSize={PAGE_SIZE}
                onPageChange={setWelPage}
                itemLabelBn="টি পরিবার"
                compact
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
