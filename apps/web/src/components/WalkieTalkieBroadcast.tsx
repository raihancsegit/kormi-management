'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { CadreUser, EmergencySOSAlert } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';
import { Radio, AlertTriangle, Send, RefreshCw, MapPin, Phone } from 'lucide-react';

interface WalkieTalkieBroadcastProps {
  currentUser: CadreUser;
  onlineCount: number;
}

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

  const loadSos = useCallback(async () => {
    const list = await api.getSosAlerts();
    setSosAlerts(list);
  }, []);

  useEffect(() => {
    loadSos();
    const t = setInterval(loadSos, 8000);
    return () => clearInterval(t);
  }, [loadSos]);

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

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 rounded-2xl border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            জরুরি SOS ওয়্যার-রুম ও হাই-কমান্ড ব্রডকাস্টার (১০০% লাইভ)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            বর্তমানে সক্রিয় ও অনুমোদিত কর্মী: {onlineCount} জন • লাইভ SOS অ্যালার্ট: {sosAlerts.length}টি
          </p>
        </div>
        <button onClick={loadSos} className="px-3 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1">
          <RefreshCw className="w-3.5 h-3.5" /> রিফ্রেশ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Live Incoming SOS Alerts from Mobile App */}
        <div className="glass-card p-5 rounded-2xl border border-rose-500/30 space-y-3">
          <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> লাইভ মোবাইল SOS প্যানিক অ্যালার্ট ({sosAlerts.length})
          </h3>
          {sosAlerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              এই মুহূর্তে কোনো জরুরি SOS অ্যালার্ট নেই। কোনো কর্মী মোবাইল থেকে SOS বা ডিকয় পিন চাপলে সাথে সাথে GPS লোকেশনসহ এখানে দেখা যাবে।
            </p>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2.5">
                {sosAlerts.slice((sosPage - 1) * SOS_PAGE_SIZE, sosPage * SOS_PAGE_SIZE).map((s) => (
                  <div key={s.id} className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <strong className="text-white">🆘 {s.cadre_name}</strong>
                      <span className="text-[10px] text-rose-300 font-bold">{s.created_at}</span>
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

        {/* Real Emergency Broadcast Form (sends real Bell Notification + Expo Push to all cadres!) */}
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
    </div>
  );
};
