'use client';

import React from 'react';
import { Shield, Bell, Radio, UserCheck, Flame, RefreshCw } from 'lucide-react';
import { CadreUser } from '@kormi/shared-types';

interface HeaderProps {
  currentUser: CadreUser;
  onlineCount: number;
  criticalAlerts: number;
  onRefresh?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onlineCount,
  criticalAlerts,
  onRefresh,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-obsidian-900/95 border-b border-slate-800/80 px-6 py-3 flex items-center justify-between backdrop-blur-xl">
      {/* Brand & Command Identity */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-emerald-400 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-emerald-600/30">
          ক
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-extrabold text-white tracking-tight">
              কর্মী শক্তি ওএস
            </h1>
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              লাইভ কমান্ড v3.0
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            জাতীয় হাই-কমান্ড ও সাংগঠনিক ইন্টেলিজেন্স প্ল্যাটফর্ম
          </p>
        </div>
      </div>

      {/* Center Telemetry Status */}
      <div className="hidden lg:flex items-center gap-4 bg-obsidian-950/80 px-4 py-1.5 rounded-2xl border border-slate-800 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="text-slate-400 font-medium">মাঠে লাইভ:</span>
          <span className="font-bold text-white font-mono">{onlineCount.toLocaleString()} জন</span>
        </div>
        <div className="h-3 w-px bg-slate-800" />
        <div className="flex items-center gap-2 text-slate-300">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400 font-medium">সিকিউরিটি শিল্ড:</span>
          <span className="text-emerald-400 font-semibold font-mono">AES-256 E2EE</span>
        </div>
      </div>

      {/* Right Controls & User Profile */}
      <div className="flex items-center gap-3">
        {criticalAlerts > 0 && (
          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-bold animate-pulse hover:bg-rose-500/25 transition-all">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>{criticalAlerts}টি রেড এলার্ট</span>
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            title="রিফ্রেশ"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-white flex items-center justify-end gap-1">
              <span>{currentUser.full_name}</span>
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-[10px] text-emerald-400 font-medium">
              {currentUser.designation_bn || 'কেন্দ্রীয় হাই-কমান্ড'}
            </div>
          </div>
          <img
            src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
            alt={currentUser.full_name}
            className="w-9 h-9 rounded-xl object-cover border border-emerald-500/40 shadow-sm"
          />
        </div>
      </div>
    </header>
  );
};
