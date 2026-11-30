'use client';

import React, { useState, useEffect } from 'react';
import {
  Radio,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  AlertTriangle,
  Send,
  Flame,
  Shield,
  Activity,
  CheckCircle2,
  Users,
  RadioTower,
  Headphones
} from 'lucide-react';
import { CadreUser } from '@kormi/shared-types';

interface WalkieTalkieBroadcastProps {
  currentUser: CadreUser;
  onlineCount: number;
}

export const WalkieTalkieBroadcast: React.FC<WalkieTalkieBroadcastProps> = ({
  currentUser,
  onlineCount
}) => {
  const [selectedChannel, setSelectedChannel] = useState(1);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [radioLogs, setRadioLogs] = useState<string[]>([
    '১০:৪২:০৫ — [সেন্ট্রাল-০১] সকল বিভাগীয় প্রধানদের ফ্রিকোয়েন্সি টেস্ট সম্পন্ন।',
    '১০:৪৫:১২ — [চট্টগ্রাম-০২] কোতোয়ালি বুথ এজেন্টদের ব্রিফিং শুরু হয়েছে।',
    '১০:৪৭:০০ — [বগুড়া-০৩] উত্তরবঙ্গ হাইওয়েতে কর্মী বহর নিরাপদে পৌঁছাল।'
  ]);

  // Emergency Dispatcher state
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertPriority, setAlertPriority] = useState<'CRITICAL_RED' | 'HIGH' | 'NORMAL'>('CRITICAL_RED');
  const [alertTarget, setAlertTarget] = useState('ALL_CADRES');
  const [alertSuccess, setAlertSuccess] = useState(false);

  const channels = [
    { id: 1, name: 'চ্যানেল ১: কেন্দ্রীয় কমান্ড ফ্রিকোয়েন্সি', freq: '142.850 MHz', status: 'সক্রিয় • E2EE' },
    { id: 2, name: 'চ্যানেল ২: ঢাকা বিভাগীয় সিকিউরিটি স্কোয়াড', freq: '145.200 MHz', status: 'সক্রিয়' },
    { id: 3, name: 'চ্যানেল ৩: চট্টগ্রাম বিভাগীয় কমান্ড সেল', freq: '147.100 MHz', status: 'সক্রিয়' },
    { id: 4, name: 'চ্যানেল ৪: সাইবার ডিফেন্স ও ভিজিল্যান্স টিম', freq: '149.750 MHz', status: 'গোপন এনক্রিপ্টেড' }
  ];

  const handleStartTransmitting = () => {
    setIsTransmitting(true);
    const newLog = `${new Date().toLocaleTimeString('bn-BD')} — [${currentUser.full_name}] চ্যানেল ${selectedChannel}-এ সরাসরি ট্রান্সমিট করছেন...`;
    setRadioLogs((prev) => [newLog, ...prev.slice(0, 7)]);
  };

  const handleStopTransmitting = () => {
    setIsTransmitting(false);
    const endLog = `${new Date().toLocaleTimeString('bn-BD')} — [${currentUser.full_name}] ট্রান্সমিশন শেষ (Over and Out)।`;
    setRadioLogs((prev) => [endLog, ...prev.slice(0, 7)]);
  };

  const handleDispatchEmergencyAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle || !alertMessage) return;

    setAlertSuccess(true);
    const broadcastLog = `🚨 ${new Date().toLocaleTimeString('bn-BD')} — [জরুরি রেড এলার্ট প্রেরিত] ${alertTitle}: ${alertMessage}`;
    setRadioLogs((prev) => [broadcastLog, ...prev]);

    setTimeout(() => {
      setAlertTitle('');
      setAlertMessage('');
      setAlertSuccess(false);
    }, 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-extrabold text-white">
              জরুরি ওয়াকি-টকি ভয়েস চ্যানেল ও হাই-কমান্ড ব্রডকাস্টার
            </h2>
            <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-bold">
              PTT AES-256 E2EE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            মাঠের নেতা ও বুথ এজেন্টদের সাথে শূন্য-বিলম্বিত ভয়েস ট্রান্সমিশন এবং দেশব্যাপী জরুরি পুশ এলার্ট কনসোল
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 bg-obsidian-950 border border-slate-800 rounded-xl text-xs font-mono flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-400">অনলাইন রেডিও:</span>
            <span className="text-emerald-400 font-bold">{onlineCount.toLocaleString()} জন</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Tactical Walkie-Talkie Hardware Simulator */}
        <div className="glass-card p-6 rounded-2xl space-y-5 border border-slate-800/80">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Headphones className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-extrabold text-white">
                ট্যাকটিক্যাল পিটিটি (Push-To-Talk) হ্যান্ডসেট
              </h3>
            </div>
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                isMuted
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isMuted ? 'নিঃশব্দ (Muted)' : 'স্পিকার অন'}</span>
            </button>
          </div>

          {/* Channel Selector */}
          <div className="grid grid-cols-2 gap-2">
            {channels.map((ch) => (
              <button
                key={ch.id}
                onClick={() => setSelectedChannel(ch.id)}
                className={`p-3 rounded-xl text-left border transition-all ${
                  selectedChannel === ch.id
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 shadow-md shadow-cyan-500/5'
                    : 'bg-obsidian-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-[11px] font-bold text-white truncate">{ch.name}</div>
                <div className="flex items-center justify-between mt-1 text-[10px] font-mono">
                  <span className="text-cyan-400">{ch.freq}</span>
                  <span className="text-emerald-400">{ch.status}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Tactical PTT Big Button Console */}
          <div className="p-6 bg-obsidian-950 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center space-y-4">
            {/* Audio Waveform Animation Bars */}
            <div className="flex items-center gap-1.5 h-10">
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-150 ${
                    isTransmitting
                      ? 'bg-cyan-400 animate-pulse'
                      : 'bg-slate-800'
                  }`}
                  style={{
                    height: isTransmitting
                      ? `${Math.max(15, Math.sin((i + Date.now() / 200)) * 36 + 4)}px`
                      : '6px'
                  }}
                />
              ))}
            </div>

            {/* PTT Round Tactical Button */}
            <button
              onMouseDown={handleStartTransmitting}
              onMouseUp={handleStopTransmitting}
              onTouchStart={handleStartTransmitting}
              onTouchEnd={handleStopTransmitting}
              className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center font-black transition-all select-none shadow-2xl ${
                isTransmitting
                  ? 'bg-rose-600 border-rose-400 text-white scale-95 shadow-rose-600/50 animate-pulse'
                  : 'bg-gradient-to-tr from-cyan-700 via-teal-600 to-cyan-500 hover:from-cyan-600 hover:to-teal-400 border-cyan-400/50 text-white shadow-cyan-600/30'
              }`}
            >
              <Mic className="w-8 h-8 mb-1" />
              <span className="text-[10px] tracking-wider uppercase font-mono">
                {isTransmitting ? 'TALKING...' : 'HOLD PTT'}
              </span>
            </button>

            <div className="text-xs space-y-0.5">
              <p className="font-bold text-slate-200">
                {isTransmitting
                  ? '🔴 ট্রান্সমিশন লাইভ: মাইক্রোফোনে কথা বলুন'
                  : 'কথা বলতে বাটনে চেপে ধরে রাখুন (Hold to Talk)'}
              </p>
              <p className="text-[10px] text-slate-400 font-mono">
                এনক্রিপশন: 256-Bit Tactical Scrambler • ফ্রিকোয়েন্সি লকড
              </p>
            </div>
          </div>

          {/* Radio Activity Log Stream */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
              ফ্রিকোয়েন্সি অ্যাক্টিভিটি লগ (Live Squelch Log):
            </span>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800/80 font-mono text-[10px] text-slate-300 space-y-1 max-h-36 overflow-y-auto no-scrollbar">
              {radioLogs.map((log, idx) => (
                <div key={idx} className="leading-relaxed">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Emergency Red Alert Dispatcher Console */}
        <div className="glass-card p-6 rounded-2xl space-y-5 border border-slate-800/80">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-rose-400" />
              <h3 className="text-sm font-extrabold text-white">
                হাই-কমান্ড জরুরি রেড এলার্ট ডিসপ্যাচার (SOS Dispatcher)
              </h3>
            </div>
            <span className="text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full font-bold">
              জরুরি পুশ
            </span>
          </div>

          {alertSuccess && (
            <div className="p-3.5 bg-rose-500/20 border border-rose-500/40 text-rose-200 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                জরুরি রেড এলার্ট সফলভাবে দেশব্যাপী সকল কর্মীর ডিভাইসে পুশ নোটিফিকেশন ও সাইরেন অ্যালার্মসহ পাঠানো হয়েছে!
              </span>
            </div>
          )}

          <form onSubmit={handleDispatchEmergencyAlert} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                এলার্টের গুরুত্ব লেভেল:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'CRITICAL_RED', label: '🚨 রেড এলার্ট', color: 'border-rose-500 text-rose-400' },
                  { id: 'HIGH', label: '⚠️ উচ্চ সতর্কতা', color: 'border-amber-500 text-amber-400' },
                  { id: 'NORMAL', label: '📢 সাধারণ বার্তা', color: 'border-cyan-500 text-cyan-400' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAlertPriority(item.id as any)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                      alertPriority === item.id
                        ? `bg-slate-900 ${item.color} shadow-sm`
                        : 'bg-obsidian-950 border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                টার্গেট অডিয়েন্স / রিসিপিয়েন্ট:
              </label>
              <select
                value={alertTarget}
                onChange={(e) => setAlertTarget(e.target.value)}
                className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 font-medium"
              >
                <option value="ALL_CADRES">দেশব্যাপী সকল সক্রিয় কর্মী (34,190 জন)</option>
                <option value="BOOTH_AGENTS">কেবলমাত্র বুথ এজেন্ট ও কেন্দ্র কমিটি</option>
                <option value="DISTRICT_LEADERS">শুধুমাত্র জেলা ও উপজেলা আহ্বায়ক কমিটি</option>
                <option value="SECURITY_SQUAD">ইমার্জেন্সি ভলান্টিয়ার স্কোয়াড</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                জরুরি বার্তার শিরোনাম:
              </label>
              <input
                type="text"
                placeholder="যেমন: [রেড এলার্ট] বগুড়া ও সিরাজগঞ্জ বুথ কেন্দ্র ঘিরে পুলিশি ধরপাকড় রোধে অবস্থান গ্রহণ..."
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                জরুরি নির্দেশনার পূর্ণ বিবরণ:
              </label>
              <textarea
                rows={4}
                placeholder="সকল দায়িত্বপ্রাপ্ত কর্মী অবিলম্বে ভোটকেন্দ্রের সামনে জমায়েত হোন এবং ভিডিও ফুটেজ কেন্দ্রীয় কমান্ডে আপলোড করুন..."
                value={alertMessage}
                onChange={(e) => setAlertMessage(e.target.value)}
                className="w-full bg-obsidian-950 border border-slate-800 rounded-xl p-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 resize-none leading-relaxed"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white rounded-xl text-xs font-black tracking-wide transition-all shadow-xl shadow-rose-600/30 flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4 text-white animate-pulse" />
              <span>তাৎক্ষণিক দেশব্যাপী সাইরেন ও রেড এলার্ট পাঠান</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
