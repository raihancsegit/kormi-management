'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Shield,
  Radio,
  UserCheck,
  Flame,
  RefreshCw,
  LogOut,
  Database,
  Bell,
  MessageCircle,
  CheckCheck,
  Search,
  Megaphone,
  Sun,
  Moon
} from 'lucide-react';
import { AppNotificationItem, CadreUser, MessageConversationSummary, PARTY_WING_SHORT_BN } from '@kormi/shared-types';

interface HeaderProps {
  currentUser: CadreUser;
  cadres?: CadreUser[];
  onlineCount: number;
  criticalAlerts: number;
  onRefresh?: () => void;
  onLogout?: () => void;
  isSupabaseSynced?: boolean;
  // Facebook-style Bell & Messenger Props
  notifications?: AppNotificationItem[];
  unreadNotificationCount?: number;
  onNotificationClick?: (noti: AppNotificationItem) => void;
  onMarkAllNotificationsRead?: () => void;
  messageConversations?: MessageConversationSummary[];
  unreadMessageCount?: number;
  onOpenChat?: (peerId: string) => void;
  onOpenFullMessenger?: () => void;
  themeMode?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onOpenLandingPage?: () => void;
}

function getCategoryMeta(cat: AppNotificationItem['category']): { emoji: string; badgeClass: string } {
  switch (cat) {
    case 'MESSAGE':
      return { emoji: '💬', badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
    case 'APPROVAL':
      return { emoji: '✅', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
    case 'MISSION':
      return { emoji: '🎯', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    case 'FACT_CHECK':
      return { emoji: '🔍', badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
    case 'EMERGENCY':
      return { emoji: '🚨', badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
    case 'POINTS':
      return { emoji: '🏅', badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' };
    case 'POST_REACTION':
      return { emoji: '❤️', badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40' };
    case 'WELFARE':
      return { emoji: '⚖️', badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40' };
    default:
      return { emoji: '🔔', badgeClass: 'bg-slate-700/60 text-slate-300 border-slate-600' };
  }
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  cadres = [],
  onlineCount,
  criticalAlerts,
  onRefresh,
  onLogout,
  isSupabaseSynced = false,
  notifications = [],
  unreadNotificationCount = 0,
  onNotificationClick,
  onMarkAllNotificationsRead,
  messageConversations = [],
  unreadMessageCount = 0,
  onOpenChat,
  onOpenFullMessenger,
  themeMode = 'dark',
  onToggleTheme,
  onOpenLandingPage
}) => {
  const [openMenu, setOpenMenu] = useState<'NONE' | 'NOTIFICATIONS' | 'MESSAGES'>('NONE');
  const [notiFilter, setNotiFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [chatSearch, setChatSearch] = useState('');
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu('NONE');
      }
    }
    if (openMenu !== 'NONE') {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const displayedNotis =
    notiFilter === 'UNREAD' ? notifications.filter((n) => !n.is_read) : notifications;

  const q = chatSearch.trim().toLowerCase();
  const filteredConvs = messageConversations.filter((c) => {
    if (!q) return true;
    return (
      c.peer_name.toLowerCase().includes(q) ||
      (c.peer_role || '').toLowerCase().includes(q) ||
      c.last_message_text.toLowerCase().includes(q)
    );
  });

  const existingPeerIds = new Set(messageConversations.map((c) => c.peer_id));
  const suggestedPeople = cadres
    .filter((u) => {
      if (u.id === currentUser.id) return false;
      if ((u.approval_status || 'APPROVED') !== 'APPROVED') return false;
      if (existingPeerIds.has(u.id)) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        (u.designation_bn || '').toLowerCase().includes(q) ||
        u.phone.includes(q)
      );
    })
    .slice(0, 6);

  return (
    <header className="sticky top-0 z-40 bg-obsidian-900/95 border-b border-emerald-900/60 px-4 py-2.5 flex items-center justify-between gap-3 backdrop-blur-xl overflow-visible">
      <div className="absolute left-0 right-0 bottom-0 h-[2px] al-flag-stripe opacity-80 pointer-events-none" />
      {/* Brand & Command Identity — Official Awami League Emblem */}
      <div className="flex items-center gap-2.5 shrink-0 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/al-logo.png"
          alt="বাংলাদেশ আওয়ামী লীগ লোগো"
          className="w-10 h-10 rounded-full bg-white p-0.5 ring-2 ring-emerald-600/70 shadow-lg shadow-emerald-900/40 shrink-0 object-contain"
        />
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
          <p className="text-[10px] text-slate-400 whitespace-nowrap truncate max-w-[260px]">
            কেন্দ্রীয় অ্যাডমিন • {PARTY_WING_SHORT_BN[currentUser.wing || 'AWAMI_LEAGUE']}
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

      {/* Right Controls — Facebook-Style Messenger + Bell + Profile (Strictly Single-Line!) */}
      <div ref={menuContainerRef} className="flex items-center gap-2 shrink-0 relative">
        {criticalAlerts > 0 && (
          <button
            onClick={() => setOpenMenu(openMenu === 'NOTIFICATIONS' ? 'NONE' : 'NOTIFICATIONS')}
            className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-xl text-[11px] font-bold animate-pulse hover:bg-rose-500/25 transition-all whitespace-nowrap shrink-0"
          >
            <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>{criticalAlerts} এলার্ট</span>
          </button>
        )}

        {/* Facebook-Style Messenger Circle Icon with Red Unread Badge */}
        <button
          onClick={() => setOpenMenu(openMenu === 'MESSAGES' ? 'NONE' : 'MESSAGES')}
          className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all shrink-0 ${
            openMenu === 'MESSAGES'
              ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
              : 'bg-slate-900 border-slate-700/80 text-slate-200 hover:bg-slate-800 hover:text-white'
          }`}
          title="মেসেঞ্জার (ইনবক্স)"
        >
          <MessageCircle className="w-4 h-4" />
          {unreadMessageCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center border-2 border-obsidian-900 shadow-md">
              {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
            </span>
          )}
        </button>

        {/* Facebook-Style Notification Bell Circle Icon with Red Unread Badge */}
        <button
          onClick={() => setOpenMenu(openMenu === 'NOTIFICATIONS' ? 'NONE' : 'NOTIFICATIONS')}
          className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all shrink-0 ${
            openMenu === 'NOTIFICATIONS'
              ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
              : 'bg-slate-900 border-slate-700/80 text-slate-200 hover:bg-slate-800 hover:text-white'
          }`}
          title="নোটিফিকেশন বেল"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center border-2 border-obsidian-900 shadow-md animate-bounce">
              {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
            </span>
          )}
        </button>

        {onOpenLandingPage && (
          <button
            type="button"
            onClick={onOpenLandingPage}
            className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0 transition-all"
            title="পাবলিক ল্যান্ডিং পেজ দেখুন"
          >
            🏠 মূল পেজ
          </button>
        )}

        {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            className="w-9 h-9 rounded-full bg-slate-900 border border-slate-700/80 text-amber-400 hover:bg-slate-800 flex items-center justify-center transition-all shrink-0"
            title={themeMode === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
          >
            {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            className="w-9 h-9 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-all shrink-0"
            title="ডাটা রিফ্রেশ"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}

        {/* User Card */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-800 shrink-0">
          <div className="text-right hidden sm:block max-w-[135px]">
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
            className="w-8 h-8 rounded-full object-cover border-2 border-emerald-500/50 shadow-sm shrink-0"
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

        {/* ================================================================ */}
        {/* FACEBOOK-STYLE MESSENGER DROPDOWN POPOVER                        */}
        {/* ================================================================ */}
        {openMenu === 'MESSAGES' && (
          <div className="absolute right-0 top-12 w-[360px] max-w-[92vw] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden z-50">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white whitespace-nowrap">💬 মেসেঞ্জার চ্যাট</h3>
                {unreadMessageCount > 0 && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 whitespace-nowrap">
                    {unreadMessageCount} অপঠিত
                  </span>
                )}
              </div>
              {onOpenFullMessenger && (
                <button
                  onClick={() => {
                    setOpenMenu('NONE');
                    onOpenFullMessenger();
                  }}
                  className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
                >
                  পূর্ণ ইনবক্স →
                </button>
              )}
            </div>

            {/* Search Chats */}
            <div className="px-3 py-2 border-b border-slate-800/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="কর্মী বা মেসেজ খুঁজুন..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-full pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-800/60">
              {filteredConvs.length === 0 && suggestedPeople.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  কোনো চ্যাট পাওয়া যায়নি।
                </div>
              ) : (
                <>
                  {filteredConvs.map((conv) => {
                    const unread = conv.unread_count > 0;
                    return (
                      <button
                        key={conv.thread_id}
                        onClick={() => {
                          setOpenMenu('NONE');
                          onOpenChat?.(conv.peer_id);
                        }}
                        className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors hover:bg-slate-800/80 ${
                          unread ? 'bg-emerald-950/35' : ''
                        }`}
                      >
                        <div className="relative shrink-0">
                          {conv.is_broadcast ? (
                            <div className="w-11 h-11 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                              <Megaphone className="w-5 h-5" />
                            </div>
                          ) : (
                            <img
                              src={
                                conv.peer_avatar ||
                                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                              }
                              alt={conv.peer_name}
                              className="w-11 h-11 rounded-full object-cover border border-slate-700"
                            />
                          )}
                          <span className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-900 absolute bottom-0 right-0" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs truncate ${
                                unread ? 'font-black text-white' : 'font-bold text-slate-200'
                              }`}
                            >
                              {conv.peer_name}
                            </span>
                            <span className="text-[10px] text-slate-500 shrink-0 whitespace-nowrap">
                              {(() => {
                                const d = new Date(conv.last_message_at || '');
                                if (Number.isNaN(d.getTime())) return conv.last_message_at;
                                return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
                              })()}
                            </span>
                          </div>
                          <p
                            className={`text-[11px] truncate mt-0.5 ${
                              unread ? 'text-emerald-300 font-bold' : 'text-slate-400'
                            }`}
                          >
                            {conv.last_sender_id === currentUser.id ? 'আপনি: ' : ''}
                            {conv.last_message_text}
                          </p>
                        </div>
                        {unread && (
                          <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-sky-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                            {conv.unread_count}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {suggestedPeople.length > 0 && (
                    <div className="p-2.5 bg-slate-950/60">
                      <div className="text-[10px] font-extrabold text-slate-400 px-1.5 pb-1.5">
                        নতুন চ্যাট শুরু করুন
                      </div>
                      <div className="space-y-1">
                        {suggestedPeople.map((person) => (
                          <button
                            key={person.id}
                            onClick={() => {
                              setOpenMenu('NONE');
                              onOpenChat?.(person.id);
                            }}
                            className="w-full px-2 py-1.5 rounded-xl hover:bg-slate-800 flex items-center gap-2.5 text-left transition-colors"
                          >
                            <img
                              src={
                                person.avatar_url ||
                                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                              }
                              alt={person.full_name}
                              className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-slate-200 truncate">
                                {person.full_name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {person.designation_bn || person.unit_name_bn}
                              </div>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-400 whitespace-nowrap shrink-0">
                              মেসেজ
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {onOpenFullMessenger && (
              <div className="px-3 py-2 border-t border-slate-800 bg-slate-950/80 text-center">
                <button
                  onClick={() => {
                    setOpenMenu('NONE');
                    onOpenFullMessenger();
                  }}
                  className="text-xs font-extrabold text-emerald-400 hover:text-emerald-300"
                >
                  মেসেঞ্জারে সব কথোপকথন দেখুন
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* FACEBOOK-STYLE NOTIFICATION BELL DROPDOWN POPOVER                */}
        {/* ================================================================ */}
        {openMenu === 'NOTIFICATIONS' && (
          <div className="absolute right-0 top-12 w-[390px] max-w-[94vw] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden z-50">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white whitespace-nowrap">🔔 নোটিফিকেশন</h3>
                {unreadNotificationCount > 0 && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 whitespace-nowrap">
                    {unreadNotificationCount} নতুন
                  </span>
                )}
              </div>
              {onMarkAllNotificationsRead && unreadNotificationCount > 0 && (
                <button
                  onClick={() => onMarkAllNotificationsRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>সব পঠিত করুন</span>
                </button>
              )}
            </div>

            {/* Facebook-style All / Unread Filter Pills */}
            <div className="px-3.5 py-2 border-b border-slate-800/70 flex items-center gap-2">
              <button
                onClick={() => setNotiFilter('ALL')}
                className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${
                  notiFilter === 'ALL'
                    ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                সব ({notifications.length})
              </button>
              <button
                onClick={() => setNotiFilter('UNREAD')}
                className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${
                  notiFilter === 'UNREAD'
                    ? 'bg-sky-600/25 text-sky-300 border border-sky-500/40'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                অপঠিত ({unreadNotificationCount})
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-800/60">
              {displayedNotis.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="text-2xl mb-1.5">🔕</div>
                  <p className="text-xs font-bold text-slate-300">
                    {notiFilter === 'UNREAD'
                      ? 'সব নোটিফিকেশন পড়া হয়ে গেছে ✓'
                      : 'কোনো নোটিফিকেশন নেই'}
                  </p>
                </div>
              ) : (
                displayedNotis.slice(0, 30).map((noti) => {
                  const meta = getCategoryMeta(noti.category);
                  return (
                    <button
                      key={noti.id}
                      onClick={() => {
                        setOpenMenu('NONE');
                        onNotificationClick?.(noti);
                      }}
                      className={`w-full px-3.5 py-3 flex items-start gap-3 text-left transition-colors hover:bg-slate-800/80 ${
                        !noti.is_read ? 'bg-emerald-950/35' : ''
                      }`}
                    >
                      <div className="relative shrink-0">
                        {noti.sender_avatar ? (
                          <img
                            src={noti.sender_avatar}
                            alt={noti.sender_name || ''}
                            className="w-11 h-11 rounded-full object-cover border border-slate-700"
                          />
                        ) : (
                          <div
                            className={`w-11 h-11 rounded-full border flex items-center justify-center text-lg ${meta.badgeClass}`}
                          >
                            {meta.emoji}
                          </div>
                        )}
                        <span className="w-5 h-5 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center text-[10px] absolute -bottom-0.5 -right-0.5">
                          {meta.emoji}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-xs leading-snug ${
                            !noti.is_read ? 'font-black text-white' : 'font-semibold text-slate-300'
                          }`}
                        >
                          {noti.title_bn}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                          {noti.body_bn}
                        </p>
                        <div className="text-[10px] font-bold text-emerald-400/90 mt-1">
                          {noti.created_at}
                        </div>
                      </div>

                      {!noti.is_read && (
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-400 mt-2 shrink-0 shadow-sm shadow-sky-400/60" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
