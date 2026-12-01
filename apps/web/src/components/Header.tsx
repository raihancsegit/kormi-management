'use client';

import React from 'react';
import { Shield, Radio, UserCheck, Flame, RefreshCw, LogOut, Database } from 'lucide-react';
import { CadreUser } from '@kormi/shared-types';

interface HeaderProps {
  currentUser: CadreUser;
  onlineCount: number;
  criticalAlerts: number;
  onRefresh?: () => void;
  onLogout?: () => void;
  isSupabaseSynced?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onlineCount,
  criticalAlerts,
  onRefresh,
  onLogout,
  isSupabaseSynced = false
}) => {
  return (
    <header className="sticky top-0 z-40 bg-obsidian-900/95 border-b border-slate-800/80 px-4 py-2.5 flex items-center justify-between gap-3 backdrop-blur-xl overflow-hidden">
      {/* Brand & Command Identity — Single-Line Crisp Awami League Header */}
      <div className="flex items-center gap-2.5 shrink-0 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#006A4E] via-emerald-600 to-[#DC143C] border border-rose-500/40 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-emerald-600/30 shrink-0">
          ⛵
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-extrabold text-white tracking-tight whitespace-nowrap">
              বাংলাদেশ আওয়ামী লীগ
            </h1>
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
              জয় বাংলা
            </span>
          </div>
          <p className="text-[10px] text-slate-400 whitespace-nowrap truncate max-w-[240px]">
            কেন্দ্রীয় অ্যাডমিন ও কর্মী কমান্ড
          </p>
        </div>
      </div>

      {/* Center Telemetry Status — Strictly Single-Line on XL+ */}
      <div className="hidden xl:flex items-center gap-3 bg-obsidian-950/80 px-3.5 py-1.5 rounded-2xl border border-slate-800 text-[11px] shrink-0 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
          <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse shrink-0" />
          <span className="text-slate-400">মাঠে:</span>
          <span className="font-bold text-white font-mono">{onlineCount.toLocaleString()}</span>
        </div>
        <div className="h-3 w-px bg-slate-800 shrink-0" />
        <div className="flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
          <Database className={`w-3.5 h-3.5 shrink-0 ${isSupabaseSynced ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span className={`font-semibold font-mono ${isSupabaseSynced ? 'text-emerald-400' : 'text-amber-300'}`}>
            {isSupabaseSynced ? 'Cloud Sync' : 'Hybrid'}
          </span>
        </div>
        <div className="h-3 w-px bg-slate-800 shrink-0" />
        <div className="flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
          <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-emerald-400 font-semibold font-mono">E2EE</span>
        </div>
      </div>

      {/* Right Controls & User Profile — Strictly Single-Line, Never Clipped */}
      <div className="flex items-center gap-2 shrink-0">
        {criticalAlerts > 0 && (
          <button className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-xl text-[11px] font-bold animate-pulse hover:bg-rose-500/25 transition-all whitespace-nowrap shrink-0">
            <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>{criticalAlerts} এলার্ট</span>
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all shrink-0"
            title="ডাটা রিফ্রেশ"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        {/* User Card */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-800 shrink-0">
          <div className="text-right hidden sm:block max-w-[140px]">
            <div className="text-xs font-bold text-white flex items-center justify-end gap-1 whitespace-nowrap">
              <span className="truncate">{currentUser.full_name}</span>
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            </div>
            <div className="text-[10px] text-emerald-400 font-medium truncate whitespace-nowrap">
              {currentUser.designation_bn || 'কর্মী'}
            </div>
          </div>
          <img
            src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
            alt={currentUser.full_name}
            className="w-8 h-8 rounded-xl object-cover border border-emerald-500/40 shadow-sm shrink-0"
          />

          {/* Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="px-2.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:text-rose-300 transition-all inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap shrink-0"
              title="সিস্টেম থেকে লগআউট করুন"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">লগআউট</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
