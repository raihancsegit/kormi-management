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
    <header className="sticky top-0 z-40 bg-obsidian-900/95 border-b border-slate-800/80 px-4 sm:px-6 py-3 flex items-center justify-between backdrop-blur-xl">
      {/* Brand & Command Identity — Bangladesh Awami League */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#006A4E] via-emerald-600 to-[#DC143C] border border-rose-500/40 flex items-center justify-center font-black text-white text-xl shadow-lg shadow-emerald-600/30">
          ⛵
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-extrabold text-white tracking-tight">
              বাংলাদেশ আওয়ামী লীগ • কর্মী কমান্ড
            </h1>
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
              জয় বাংলা • লাইভ
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন, সাংগঠনিক মনিটরিং ও তৃণমূল কর্মী ব্যবস্থাপনা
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
          <Database className={`w-3.5 h-3.5 ${isSupabaseSynced ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span className="text-slate-400 font-medium">ডাটাবেজ:</span>
          <span className={`font-semibold font-mono ${isSupabaseSynced ? 'text-emerald-400' : 'text-amber-300'}`}>
            {isSupabaseSynced ? 'Supabase Cloud' : 'Local Hybrid'}
          </span>
        </div>
        <div className="h-3 w-px bg-slate-800" />
        <div className="flex items-center gap-2 text-slate-300">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400 font-medium">সিকিউরিটি:</span>
          <span className="text-emerald-400 font-semibold font-mono">E2EE-256</span>
        </div>
      </div>

      {/* Right Controls & User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {criticalAlerts > 0 && (
          <button className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-bold animate-pulse hover:bg-rose-500/25 transition-all">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>{criticalAlerts}টি রেড এলার্ট</span>
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            title="ডাটা রিফ্রেশ"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        {/* User Card */}
        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-white flex items-center justify-end gap-1">
              <span>{currentUser.full_name}</span>
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-[10px] text-emerald-400 font-medium truncate max-w-[150px]">
              {currentUser.designation_bn || 'কর্মী'}
            </div>
          </div>
          <img
            src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
            alt={currentUser.full_name}
            className="w-9 h-9 rounded-xl object-cover border border-emerald-500/40 shadow-sm shrink-0"
          />

          {/* Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="p-2 ml-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:text-rose-300 transition-all flex items-center gap-1.5 text-xs font-bold"
              title="সিস্টেম থেকে লগআউট করুন"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">লগআউট</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
