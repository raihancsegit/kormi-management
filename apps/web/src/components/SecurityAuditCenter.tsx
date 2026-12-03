'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CadreUser, SecurityAuditEntry } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';
import {
  ShieldCheck,
  Smartphone,
  Trash2,
  RefreshCw,
  Lock,
  EyeOff,
  FileWarning,
  AlertOctagon
} from 'lucide-react';

interface SecurityAuditCenterProps {
  currentUser: CadreUser;
  cadres: CadreUser[];
}

export const SecurityAuditCenter: React.FC<SecurityAuditCenterProps> = ({
  currentUser,
  cadres
}) => {
  const [auditLogs, setAuditLogs] = useState<SecurityAuditEntry[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [wipeReason, setWipeReason] = useState('কর্মী গ্রেপ্তার / ফোন জব্দ হওয়ার আশঙ্কা — জরুরি রিমোট লক');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const pagedLogs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return auditLogs.slice(start, start + pageSize);
  }, [auditLogs, page, pageSize]);

  const loadLogs = useCallback(async () => {
    const logs = await api.getSecurityAuditLogs(currentUser.id);
    setAuditLogs(logs);
  }, [currentUser.id]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleRemoteWipe = async () => {
    if (!selectedUserId) return;
    setBusy(true);
    setStatusMsg(null);
    const res = await api.revokeCadreDevice({
      target_user_id: selectedUserId,
      actor_id: currentUser.id,
      reason_bn: wipeReason.trim() || 'জরুরি নিরাপত্তা লক'
    });
    setBusy(false);
    setStatusMsg(res.message || (res.ok ? 'রিমোট ওয়াইপ সম্পন্ন!' : 'ব্যর্থ হয়েছে'));
    if (res.ok) {
      setSelectedUserId('');
      loadLogs();
    }
  };

  return (
    <div className="space-y-5">
      {/* Zero-Trust Architecture Status Grid */}
      <div className="glass-card rounded-2xl p-5 border border-emerald-500/30">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              জিরো-ট্রাস্ট সিকিউরিটি, রিমোট ওয়াইপ ও অডিট সেন্টার
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              সবার সব তথ্য সবাই দেখতে পারবে না — এলাকাভিত্তিক ডেটা আইসোলেশন, ফোন জব্দ হলে ১-ক্লিকে রিমোট ওয়াইপ, এবং অপরিবর্তনীয় অডিট লগ।
            </p>
          </div>
          <button
            onClick={loadLogs}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> অডিট রিফ্রেশ
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
            <p className="text-emerald-400 font-black flex items-center gap-1.5">
              <Lock className="w-4 h-4" /> AES-256-GCM এনক্রিপশন
            </p>
            <p className="text-slate-300 mt-1">কারাবন্দি তালিকা, অভিযোগ ও অডিট লগ ডিস্কে সম্পূর্ণ এনক্রিপ্টেড অবস্থায় সংরক্ষিত।</p>
          </div>
          <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30">
            <p className="text-cyan-400 font-black flex items-center gap-1.5">
              <EyeOff className="w-4 h-4" /> এলাকাভিত্তিক আইসোলেশন
            </p>
            <p className="text-slate-300 mt-1">মেসেজ, কল লগ, অভিযোগ ও কারাবন্দি ডেটা শুধুমাত্র অনুমোদিত ইউনিয়ন/উপজেলা/জেলাতেই সীমাবদ্ধ।</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30">
            <p className="text-amber-400 font-black flex items-center gap-1.5">
              <Smartphone className="w-4 h-4" /> FLAG_SECURE + ডিকয় পিন
            </p>
            <p className="text-slate-300 mt-1">মোবাইল অ্যাপে স্ক্রিনশট/রেকর্ডিং ব্লক এবং জোরপূর্বক খুললে ডিকয় পিনে অটো-ওয়াইপ + গোপন SOS।</p>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <p className="text-rose-400 font-black flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4" /> ১-ক্লিক রিমোট কিল-সুইচ
            </p>
            <p className="text-slate-300 mt-1">গ্রেপ্তার বা ফোন হারালে তাৎক্ষণিক সেশন বাতিল ও মোবাইলের লোকাল ডেটা রিমোটলি মুছে ফেলা।</p>
          </div>
        </div>
      </div>

      {/* 1-Click Remote Device Wipe / Kill-Switch */}
      <div className="glass-card rounded-2xl p-5 border border-rose-500/40 space-y-3">
        <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
          <Trash2 className="w-4 h-4" /> 🔴 জরুরি রিমোট ডিভাইস ওয়াইপ ও সেশন বাতিল (Kill-Switch)
        </h3>
        <p className="text-xs text-slate-400">
          কোনো কর্মী গ্রেপ্তার হলে বা ফোন হাতছাড়া হলে নিচে কর্মী সিলেক্ট করে রিমোট ওয়াইপ দিন — ফোনটি নেটে আসামাত্রই লগআউট হয়ে সব লোকাল চ্যাট/সেশন মুছে যাবে।
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
          >
            <option value="">-- কর্মী নির্বাচন করুন --</option>
            {cadres
              .filter((c) => c.id !== currentUser.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.unit_name_bn || c.district_name_bn})
                </option>
              ))}
          </select>
          <input
            value={wipeReason}
            onChange={(e) => setWipeReason(e.target.value)}
            placeholder="কারণ লিখুন..."
            className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <button
            disabled={!selectedUserId || busy}
            onClick={handleRemoteWipe}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-black"
          >
            {busy ? '⏳ কমান্ড পাঠানো হচ্ছে...' : '🔴 রিমোট লক ও ফোন ওয়াইপ করুন'}
          </button>
        </div>
        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs font-bold text-emerald-300">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Live Immutable Security Audit Log */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-3">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <FileWarning className="w-4 h-4 text-amber-400" />
          সিকিউরিটি অডিট লগ ({auditLogs.length}টি রেকর্ড)
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            এখনও কোনো ক্রিটিক্যাল সিকিউরিটি ইভেন্ট রেকর্ড হয়নি। রিমোট ওয়াইপ, ডিকয় পিন বা কারাবন্দি রেকর্ড আপডেট করলে এখানে লাইভ দেখা যাবে।
          </p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              {pagedLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                    log.severity === 'CRITICAL'
                      ? 'bg-rose-950/30 border-rose-500/40'
                      : log.severity === 'WARNING'
                      ? 'bg-amber-950/30 border-amber-500/30'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black mr-2 ${
                        log.severity === 'CRITICAL'
                          ? 'bg-rose-600 text-white'
                          : log.severity === 'WARNING'
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {log.action}
                    </span>
                    <strong className="text-white">{log.actor_name}</strong>
                    <span className="text-slate-300 ml-2">{log.target_label_bn}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">{log.created_at}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={page}
                totalItems={auditLogs.length}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[10, 20, 50]}
                itemLabelBn="টি অডিট লগ"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
