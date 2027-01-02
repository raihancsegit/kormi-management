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
  MessageSquare,
  Radio,
  Vote,
  FileText,
  Scale,
  PhoneCall,
  Sliders,
  Sparkles,
  HeartHandshake
} from 'lucide-react';
import { CadreUser, PARTY_WING_SHORT_BN } from '@kormi/shared-types';

export type WebTabType =
  | 'overview'
  | 'command_ops'
  | 'cadres'
  | 'dossiers'
  | 'teamcomms'
  | 'feed'
  | 'gismap'
  | 'radio'
  | 'media'
  | 'tally'
  | 'voters'
  | 'legal'
  | 'detention'
  | 'martyrs'
  | 'security_audit'
  | 'partyops'
  | 'alhub'
  | 'public_services'
  | 'permissions'
  | 'settings';

interface SidebarProps {
  activeTab: WebTabType;
  onTabChange: (tab: WebTabType) => void;
  pendingDossierCount: number;
  pendingApprovalCount?: number;
  currentUser: CadreUser;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  pendingDossierCount,
  pendingApprovalCount = 0,
  currentUser
}) => {
  const navItems: {
    id: WebTabType;
    label: string;
    icon: React.ComponentType<any>;
    badge?: number | string;
    color?: string;
  }[] = [
    { id: 'overview', label: '১. সারসংক্ষেপ ককপিট', icon: LayoutDashboard },
    {
      id: 'command_ops',
      label: '১ক. কমান্ড অপস ও SOS',
      icon: ShieldAlert,
      badge: 'SOS',
      color: 'text-rose-400'
    },
    {
      id: 'cadres',
      label: '২. কর্মী ও স্মার্ট আইডি',
      icon: Users,
      badge: pendingApprovalCount > 0 ? `${pendingApprovalCount} পেন্ডিং` : undefined,
      color: pendingApprovalCount > 0 ? 'text-amber-400' : undefined
    },
    {
      id: 'dossiers',
      label: '৩. অভিযোগ ও মামলা',
      icon: ShieldAlert,
      badge: pendingDossierCount,
      color: 'text-rose-400'
    },
    {
      id: 'teamcomms',
      label: '৪. টিম চ্যাট ও কল',
      icon: PhoneCall,
      badge: 'কল',
      color: 'text-emerald-400'
    },
    { id: 'feed', label: '৫. মাঠ সোশ্যাল ফিড', icon: MessageSquare, color: 'text-emerald-400' },
    { id: 'gismap', label: '৬. জিআইএস ওয়ার-রুম', icon: MapPin, color: 'text-cyan-400' },
    { id: 'radio', label: '৭. ওয়াকি-টকি রেডিও', icon: Radio, color: 'text-amber-400' },
    { id: 'media', label: '৮. সোশ্যাল মিডিয়া ট্র্যাকার', icon: Megaphone, badge: 'লাইভ', color: 'text-cyan-400' },
    {
      id: 'tally',
      label: '৯. ফলাফল ও ট্যালি',
      icon: Vote,
      color: 'text-emerald-400',
      badge: 'লাইভ'
    },
    { id: 'voters', label: '১০. ভোটার স্লিপ', icon: FileText, color: 'text-cyan-400' },
    {
      id: 'detention',
      label: '১১. কারাবন্দি ও পুনঃগ্রেপ্তার',
      icon: ShieldAlert,
      badge: 'জরুরি',
      color: 'text-rose-400'
    },
    {
      id: 'martyrs',
      label: '১১ক. শহীদ ও নিহত তালিকা',
      icon: HeartHandshake,
      badge: 'শহীদ',
      color: 'text-rose-400'
    },
    {
      id: 'legal',
      label: '১২. আইন ও লিগ্যাল সেল',
      icon: Scale,
      color: 'text-rose-400'
    },
    {
      id: 'security_audit',
      label: '১৩. সিকিউরিটি ও অডিট',
      icon: Lock,
      badge: 'E2EE',
      color: 'text-emerald-400'
    },
    {
      id: 'partyops',
      label: '১৪. ফান্ড, রক্ত ও QR',
      icon: Sparkles,
      badge: 'অপস',
      color: 'text-teal-400'
    },
    {
      id: 'alhub',
      label: '১৫. মিশন, গুজব ও উইং',
      icon: Megaphone,
      badge: 'হাব',
      color: 'text-amber-400'
    },
    {
      id: 'public_services',
      label: '১৬. পোল, ত্রাণ ও সেবা',
      icon: Sparkles,
      badge: 'v1.0',
      color: 'text-emerald-400'
    },
    {
      id: 'permissions',
      label: '১৭. রোল ও পারমিশন',
      icon: Sliders,
      badge: 'অ্যাপ',
      color: 'text-purple-400'
    },
    { id: 'settings', label: '১৮. সেটিংস ও ক্লাউড', icon: Settings }
  ];

  const getClearanceLevel = () => {
    switch (currentUser.role) {
      case 'PRIME_MINISTER':
        return { label: 'SUPREME / L11', color: 'text-emerald-300', title: 'মাননীয় প্রধানমন্ত্রী / দলীয় প্রধান' };
      case 'CENTRAL_PRESIDIUM':
        return { label: 'PRESIDIUM / L10', color: 'text-emerald-300', title: 'প্রেসিডিয়াম / মন্ত্রী-প্রতিমন্ত্রী' };
      case 'HIGH_COMMAND_CENTRAL':
        return { label: 'TOP SECRET / L9', color: 'text-emerald-400', title: 'কেন্দ্রীয় হাই-কমান্ড' };
      case 'LEADER_DIVISION':
        return { label: 'SECRET / L8', color: 'text-cyan-400', title: 'বিভাগীয় নেতৃত্ব' };
      case 'LEADER_METROPOLITAN':
        return { label: 'METRO / L7', color: 'text-amber-300', title: 'মহানগর / সিটি কর্পোরেশন' };
      case 'LEADER_DISTRICT':
        return { label: 'CONFIDENTIAL / L7', color: 'text-amber-400', title: 'জেলা নেতৃত্ব' };
      case 'MP_CONSTITUENCY':
        return { label: 'CONSTITUENCY / L6', color: 'text-indigo-400', title: 'সংসদ সদস্য (MP)' };
      case 'LEADER_UPAZILA':
      case 'LEADER_THANA':
      case 'LEADER_POURASHAVA':
        return { label: 'OPERATIONAL / L5', color: 'text-blue-400', title: 'উপজেলা / থানা / পৌরসভা নেতা' };
      case 'LEADER_UNION':
        return { label: 'UNION OPS / L4', color: 'text-teal-400', title: 'ইউনিয়ন নেতা' };
      case 'LEADER_WARD':
        return { label: 'WARD OPS / L3', color: 'text-sky-400', title: 'ওয়ার্ড নেতা' };
      case 'PAGE_PRAMUKH':
      case 'POLLING_AGENT':
        return { label: 'BOOTH OPS / L2', color: 'text-purple-400', title: 'পেইজ প্রমুখ / পোলিং এজেন্ট' };
      default:
        return { label: 'FIELD OPS / L1', color: 'text-purple-400', title: 'গ্রাম / মহল্লা / সিটি কর্মী' };
    }
  };

  const clearance = getClearanceLevel();

  return (
    <aside className="w-72 bg-obsidian-900/90 border-r border-slate-800/80 flex flex-col justify-between p-4 shrink-0 backdrop-blur-md">
      <div className="space-y-4">
        {/* Tier Identity Badge */}
        <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-emerald-900/60 shadow-inner relative overflow-hidden">
          <div className="absolute left-0 right-0 top-0 h-1 al-flag-stripe" />
          <div className="flex items-center gap-2.5 mt-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/al-logo.png"
              alt="আওয়ামী লীগ"
              className="w-8 h-8 rounded-full bg-white p-0.5 ring-1 ring-rose-500/70 object-contain shrink-0"
            />
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                অ্যাডমিন কমান্ড লেভেল
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
                <span className="text-xs font-bold text-slate-100 truncate">
                  {currentUser.unit_name_bn || clearance.title}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
            <span>{PARTY_WING_SHORT_BN[currentUser.wing || 'AWAMI_LEAGUE']}</span>
            <span className={`font-mono font-bold ${clearance.color}`}>{clearance.label}</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="space-y-1 overflow-y-auto max-h-[calc(100vh-220px)] pr-1 no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-[13.5px] font-bold transition-all text-left ${isActive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-md shadow-emerald-500/5'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                  }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : item.color || 'text-slate-400'
                      }`}
                  />
                  <span className="whitespace-nowrap truncate">{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-bold whitespace-nowrap shrink-0 ${item.id === 'tally' || item.id === 'teamcomms' || item.id === 'permissions' || item.id === 'partyops' || item.id === 'alhub'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Security Footer */}
      <div className="p-3 bg-obsidian-950/70 rounded-2xl border border-slate-800/80 flex items-center justify-between mt-3">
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
