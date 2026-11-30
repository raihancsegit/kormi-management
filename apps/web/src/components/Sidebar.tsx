'use client';

import React from 'react';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  MapPin,
  Megaphone,
  Settings,
  Lock,
  ChevronRight,
} from 'lucide-react';

export type WebTabType = 'overview' | 'cadres' | 'dossiers' | 'gismap' | 'media' | 'settings';

interface SidebarProps {
  activeTab: WebTabType;
  onTabChange: (tab: WebTabType) => void;
  pendingDossierCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  pendingDossierCount,
}) => {
  const navItems: { id: WebTabType; label: string; icon: React.ComponentType<any>; badge?: number; color?: string }[] = [
    { id: 'overview', label: '১. সারসংক্ষেপ ককপিট', icon: LayoutDashboard },
    { id: 'cadres', label: '২. কর্মী ও স্মার্ট আইডি', icon: Users },
    { id: 'dossiers', label: '৩. অন্তর্ঘাত ডসিয়ার কানবান', icon: ShieldAlert, badge: pendingDossierCount, color: 'text-rose-400' },
    { id: 'gismap', label: '৪. জিআইএস ওয়ার-রুম ও বুথ', icon: MapPin, color: 'text-cyan-400' },
    { id: 'media', label: '৫. পাবলিক মিডিয়া শিল্ড', icon: Megaphone },
    { id: 'settings', label: '৬. সিকিউরিটি পলিসি ও অডিট', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-obsidian-900/90 border-r border-slate-800/80 flex flex-col justify-between p-4 shrink-0 backdrop-blur-md">
      <div className="space-y-6">
        {/* Tier Identity Badge */}
        <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-slate-800/80 shadow-inner">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            অ্যাডমিন কমান্ড লেভেল
          </span>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-bold text-slate-100">
              কেন্দ্রীয় হাই-কমান্ড • ঢাকা
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
            <span>ক্লিয়ারেন্স লেভেল:</span>
            <span className="text-emerald-400 font-mono font-bold">TOP SECRET / L6</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-md shadow-emerald-500/5'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : item.color || 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Security Footer */}
      <div className="p-3 bg-obsidian-950/70 rounded-2xl border border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-xs text-emerald-400">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-200">অ্যান্টি-লিক এনক্রিপশন</div>
            <div className="text-[10px] text-emerald-400 font-mono">ওয়াটারমার্ক সক্রিয়</div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-500" />
      </div>
    </aside>
  );
};
