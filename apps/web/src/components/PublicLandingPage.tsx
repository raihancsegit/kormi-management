'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { PARTY_WING_SHORT_BN, PartyWing } from '@kormi/shared-types';
import {
  LogIn,
  Search,
  MapPin,
  Calendar,
  ExternalLink,
  ShieldAlert,
  Users,
  Smartphone,
  HeartHandshake,
  Scale,
  Radio,
  Sun,
  Moon,
  ChevronRight,
  Download
} from 'lucide-react';

interface PublicRecordItem {
  id: string;
  full_name: string;
  designation_bn: string;
  wing: PartyWing;
  district_name_bn: string;
  upazila_name_bn?: string;
  unit_name_bn?: string;
  current_status: string;
  current_jail_bn?: string;
  photo_url?: string;
  news_url?: string;
  father_name_bn?: string;
  age_label?: string;
  date?: string;
  location?: string;
  notes?: string;
}

interface PublicLandingPageProps {
  onOpenLogin: () => void;
  isAuthenticated?: boolean;
  onBackToDashboard?: () => void;
}

const APK_DOWNLOAD_URL =
  'https://github.com/raihancsegit/kormi-management/releases/download/v1.0.0-latest/AwamiLeague-Kormi-App-v1.0.0.apk';

export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({
  onOpenLogin,
  isAuthenticated = false,
  onBackToDashboard
}) => {
  const [stats, setStats] = useState({ total_martyrs: 0, total_detained: 0, districts_count: 0 });
  const [martyrs, setMartyrs] = useState<PublicRecordItem[]>([]);
  const [detained, setDetained] = useState<PublicRecordItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [martyrDistrict, setMartyrDistrict] = useState<string>('ALL');
  const [martyrQuery, setMartyrQuery] = useState('');
  const [showAllMartyrs, setShowAllMartyrs] = useState(false);

  const [prisonerDistrict, setPrisonerDistrict] = useState<string>('ALL');
  const [prisonerQuery, setPrisonerQuery] = useState('');
  const [showAllPrisoners, setShowAllPrisoners] = useState(false);

  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    setIsLight(document.documentElement.classList.contains('light-theme'));
    api.getPublicMemorialSummary().then((data) => {
      setStats(data.stats);
      setMartyrs(data.martyrs || []);
      setDetained(data.detained || []);
      setLoading(false);
    });
  }, []);

  const toggleTheme = () => {
    const html = document.documentElement;
    if (html.classList.contains('light-theme')) {
      html.classList.remove('light-theme');
      localStorage.setItem('kormi_theme', 'dark');
      setIsLight(false);
    } else {
      html.classList.add('light-theme');
      localStorage.setItem('kormi_theme', 'light');
      setIsLight(true);
    }
  };

  const martyrDistricts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of martyrs) {
      const d = (m.district_name_bn || 'অন্যান্য').trim();
      map.set(d, (map.get(d) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count);
  }, [martyrs]);

  const filteredMartyrs = useMemo(() => {
    const q = martyrQuery.trim().toLowerCase();
    return martyrs.filter((m) => {
      if (martyrDistrict !== 'ALL' && (m.district_name_bn || '').trim() !== martyrDistrict) return false;
      if (q) {
        const hay = `${m.full_name} ${m.designation_bn} ${m.district_name_bn} ${m.upazila_name_bn || ''} ${m.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [martyrs, martyrDistrict, martyrQuery]);

  const prisonerDistricts = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of detained) {
      const dist = (d.district_name_bn || 'অন্যান্য').trim();
      map.set(dist, (map.get(dist) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count);
  }, [detained]);

  const filteredPrisoners = useMemo(() => {
    const q = prisonerQuery.trim().toLowerCase();
    return detained.filter((d) => {
      if (prisonerDistrict !== 'ALL' && (d.district_name_bn || '').trim() !== prisonerDistrict) return false;
      if (q) {
        const hay = `${d.full_name} ${d.designation_bn} ${d.district_name_bn} ${d.current_jail_bn || ''} ${d.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [detained, prisonerDistrict, prisonerQuery]);

  const visibleMartyrs = showAllMartyrs ? filteredMartyrs : filteredMartyrs.slice(0, 9);
  const visiblePrisoners = showAllPrisoners ? filteredPrisoners : filteredPrisoners.slice(0, 8);

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-emerald-500/20 bg-obsidian-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#006a4e] to-[#be123c] border border-emerald-400/40 flex items-center justify-center font-black text-white shadow-lg shrink-0">
              🕊️
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black text-white truncate">
                বাংলাদেশ আওয়ামী লীগ
              </div>
              <div className="text-[11px] text-emerald-400 font-bold truncate">
                শহীদ স্মৃতি, কারাবন্দি ও কর্মী সমন্বয় পোর্টাল
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-bold text-slate-300">
            <a href="#martyrs" className="hover:text-rose-400 transition-colors whitespace-nowrap">
              🕊️ শহীদ তালিকা
            </a>
            <a href="#prisoners" className="hover:text-amber-400 transition-colors whitespace-nowrap">
              🏛️ কারাবন্দি তালিকা
            </a>
            <a href="#features" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
              🛡️ গুরুত্বপূর্ণ তথ্য
            </a>
            <a href="#mobile-app" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
              📱 মোবাইল অ্যাপ
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-amber-300 transition"
              title="থিম পরিবর্তন করুন"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={isAuthenticated && onBackToDashboard ? onBackToDashboard : onOpenLogin}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#006a4e] to-[#e11d48] hover:opacity-95 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-rose-600/20 transition whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              {isAuthenticated ? 'ড্যাশবোর্ডে ফিরে যান' : 'লগইন / ড্যাশবোর্ড'}
            </button>
          </div>
        </div>
      </header>

      {/* Animated Hero Section */}
      <section className="relative overflow-hidden border-b border-emerald-500/20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,106,78,0.28),transparent_55%),radial-gradient(circle_at_bottom_right,rgba(225,29,72,0.22),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-black">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              বিনম্র শ্রদ্ধাঞ্জলি • যাচাইকৃত ডিজিটাল আর্কাইভ
            </div>

            <h1 className="text-3xl sm:text-5xl font-black leading-tight text-white">
              গণতন্ত্র ও সংগঠনের পথে{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-400">
                শহীদ ও কারাবন্দিদের
              </span>{' '}
              পূর্ণাঙ্গ দলিল
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              সারাদেশে আন্দোলন, সংঘর্ষ ও কারা-হেফাজতে নিহত নেতা-কর্মীদের জেলা-উপজেলা ভিত্তিক স্মৃতি তালিকা,
              কারাবন্দিদের আইনি তথ্য এবং তৃণমূল কর্মীদের সুরক্ষিত সমন্বয় প্ল্যাটফর্ম।
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#martyrs"
                className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg shadow-rose-600/25 transition"
              >
                <HeartHandshake className="w-4 h-4" />
                শহীদ তালিকা দেখুন ({stats.total_martyrs})
              </a>
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition"
              >
                <LogIn className="w-4 h-4" />
                অ্যাডমিন / কর্মী লগইন
              </button>
              <a
                href={APK_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs sm:text-sm font-bold flex items-center gap-2 transition"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                Android APK
              </a>
            </div>
          </div>

          {/* Floating Animated Stats Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 animate-fade-in-up" style={{ animationDelay: '0.12s' }}>
            <a
              href="#martyrs"
              className="glass-card p-5 rounded-2xl border border-rose-500/40 bg-rose-950/20 hover:-translate-y-1 transition-transform animate-float-slow"
            >
              <p className="text-xs font-bold text-rose-300">🕊️ মোট শহীদ / নিহত</p>
              <p className="text-3xl sm:text-4xl font-black text-white mt-2">{stats.total_martyrs}</p>
              <p className="text-[11px] text-slate-400 mt-1">সংবাদপত্র ও সূত্রে যাচাইকৃত</p>
            </a>

            <a
              href="#prisoners"
              className="glass-card p-5 rounded-2xl border border-amber-500/40 bg-amber-950/20 hover:-translate-y-1 transition-transform animate-float-slow"
              style={{ animationDelay: '0.6s' }}
            >
              <p className="text-xs font-bold text-amber-300">🏛️ কারাবন্দি তালিকা</p>
              <p className="text-3xl sm:text-4xl font-black text-white mt-2">{stats.total_detained}</p>
              <p className="text-[11px] text-slate-400 mt-1">কেন্দ্রীয় ও জেলা পর্যায়ের</p>
            </a>

            <a
              href="#martyrs"
              className="glass-card p-5 rounded-2xl border border-emerald-500/35 hover:-translate-y-1 transition-transform"
            >
              <p className="text-xs font-bold text-emerald-300">📍 জেলা-বিস্তৃতি</p>
              <p className="text-3xl sm:text-4xl font-black text-white mt-2">{stats.districts_count}</p>
              <p className="text-[11px] text-slate-400 mt-1">টি জেলায় রেকর্ড নথিভুক্ত</p>
            </a>

            <button
              type="button"
              onClick={onOpenLogin}
              className="text-left glass-card p-5 rounded-2xl border border-cyan-500/35 hover:-translate-y-1 transition-transform cursor-pointer"
            >
              <p className="text-xs font-bold text-cyan-300">🔐 ড্যাশবোর্ড অ্যাক্সেস</p>
              <p className="text-lg font-black text-white mt-2 flex items-center gap-1">
                প্রবেশ করুন <ChevronRight className="w-5 h-5 text-cyan-400" />
              </p>
              <p className="text-[11px] text-slate-400 mt-1">কর্মী ও কেন্দ্রীয় প্যানেল</p>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 1: MARTYRS / DECEASED ARCHIVE */}
      <section id="martyrs" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-black text-rose-400 uppercase tracking-wider">
              বিনম্র শ্রদ্ধা ও স্মরণ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
              🕊️ শহীদ ও নিহত নেতা-কর্মীদের তালিকা ({filteredMartyrs.length} জন)
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              জেলা অনুযায়ী ফিল্টার করে বা নাম লিখে খুঁজুন। প্রতিটি তথ্যে সংবাদ সূত্র ও ঘটনাস্থল সংযুক্ত রয়েছে।
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={martyrQuery}
              onChange={(e) => {
                setMartyrQuery(e.target.value);
                setShowAllMartyrs(false);
              }}
              placeholder="নাম, জেলা, উপজেলা বা সূত্র খুঁজুন..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        {/* District Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMartyrDistrict('ALL');
              setShowAllMartyrs(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black border transition ${
              martyrDistrict === 'ALL'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-rose-500/50'
            }`}
          >
            সকল জেলা ({martyrs.length})
          </button>
          {martyrDistricts.map((d) => (
            <button
              key={d.district}
              type="button"
              onClick={() => {
                setMartyrDistrict(martyrDistrict === d.district ? 'ALL' : d.district);
                setShowAllMartyrs(false);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                martyrDistrict === d.district
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-rose-500/50'
              }`}
            >
              {d.district} ({d.count})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
            তথ্য লোড হচ্ছে...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleMartyrs.map((m, idx) => (
                <div
                  key={m.id}
                  className="glass-card rounded-2xl p-4 border border-rose-500/25 hover:border-rose-500/60 hover:-translate-y-1 transition-all space-y-3 animate-fade-in-up"
                  style={{ animationDelay: `${Math.min(idx * 0.04, 0.35)}s` }}
                >
                  <div className="flex items-start gap-3">
                    {m.photo_url ? (
                      <img
                        src={m.photo_url}
                        alt={m.full_name}
                        className="w-14 h-14 rounded-xl object-cover border border-rose-500/40 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-900 to-rose-900 border border-rose-500/40 flex items-center justify-center text-2xl shrink-0">
                        🕊️
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm sm:text-base font-black text-white truncate">{m.full_name}</h3>
                      <p className="text-xs text-rose-300 font-bold line-clamp-2 mt-0.5">
                        {m.designation_bn || 'দলীয় কর্মী'}
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-900/50 text-blue-300 border border-blue-500/30">
                        {PARTY_WING_SHORT_BN[m.wing || 'AWAMI_LEAGUE'] || 'আওয়ামী লীগ'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-400">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">
                        {m.unit_name_bn || [m.upazila_name_bn, m.district_name_bn].filter(Boolean).join(' • ')}
                      </span>
                    </p>
                    {m.date && (
                      <p className="flex items-center gap-1.5 text-amber-300 font-bold">
                        <Calendar className="w-3.5 h-3.5 shrink-0" /> তারিখ: {m.date}
                      </p>
                    )}
                    {(m.current_jail_bn || m.location) && (
                      <p className="text-cyan-300 truncate">
                        📍 {m.current_jail_bn || m.location}
                      </p>
                    )}
                  </div>

                  {m.notes && (
                    <p className="text-[11px] text-slate-300 bg-slate-900/60 border border-slate-800 rounded-xl p-2.5 line-clamp-3">
                      {m.notes}
                    </p>
                  )}

                  {m.news_url && (
                    <a
                      href={m.news_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" /> সংবাদ সূত্র দেখুন
                    </a>
                  )}
                </div>
              ))}
            </div>

            {filteredMartyrs.length > 9 && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllMartyrs(!showAllMartyrs)}
                  className="px-6 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-black transition"
                >
                  {showAllMartyrs
                    ? 'সংক্ষিপ্ত তালিকা দেখুন ▲'
                    : `সকল ${filteredMartyrs.length} জন শহীদ ও নিহতকে দেখুন ▼`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* SECTION 2: PRISONERS & DETAINED ARCHIVE */}
      <section id="prisoners" className="border-t border-slate-800/80 bg-obsidian-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-black text-amber-400 uppercase tracking-wider">
                কারাবন্দি ও আইনি সহায়তা
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
                🏛️ কারাবন্দি নেতা-কর্মীদের তালিকা ({filteredPrisoners.length} জন)
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                বিভিন্ন মামলায় গ্রেপ্তার ও কারাগারে থাকা কেন্দ্রীয় ও জেলা পর্যায়ের নেতা-কর্মীদের বিবরণ।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={prisonerDistrict}
                onChange={(e) => {
                  setPrisonerDistrict(e.target.value);
                  setShowAllPrisoners(false);
                }}
                className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
              >
                <option value="ALL">সকল জেলা ({detained.length})</option>
                {prisonerDistricts.map((d) => (
                  <option key={d.district} value={d.district}>
                    {d.district} ({d.count})
                  </option>
                ))}
              </select>
              <div className="relative w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={prisonerQuery}
                  onChange={(e) => {
                    setPrisonerQuery(e.target.value);
                    setShowAllPrisoners(false);
                  }}
                  placeholder="নাম বা কারাগার খুঁজুন..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {visiblePrisoners.map((d) => (
              <div
                key={d.id}
                className="glass-card rounded-2xl p-4 border border-amber-500/25 hover:border-amber-400/60 transition space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-black text-white">{d.full_name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 whitespace-nowrap shrink-0">
                    🏛️ কারাবন্দি
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 font-bold line-clamp-2">{d.designation_bn}</p>
                <p className="text-[11px] text-slate-400">
                  📍 {d.district_name_bn} {d.upazila_name_bn ? `• ${d.upazila_name_bn}` : ''}
                </p>
                {d.current_jail_bn && (
                  <p className="text-[11px] text-cyan-300 font-semibold truncate">
                    🏛️ {d.current_jail_bn}
                  </p>
                )}
                {d.notes && (
                  <p className="text-[10px] text-slate-400 line-clamp-2">{d.notes}</p>
                )}
              </div>
            ))}
          </div>

          {filteredPrisoners.length > 8 && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllPrisoners(!showAllPrisoners)}
                className="px-6 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-xs font-black transition"
              >
                {showAllPrisoners
                  ? 'সংক্ষিপ্ত তালিকা দেখুন ▲'
                  : `সকল ${filteredPrisoners.length} জন কারাবন্দিকে দেখুন ▼`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: IMPORTANT PLATFORM FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-black text-emerald-400 uppercase tracking-wider">
            সমন্বিত ডিজিটাল প্ল্যাটফর্ম
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            গুরুত্বপূর্ণ সেকশন ও সুবিধাসমূহ
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            অ্যাডমিন ও অনুমোদিত কর্মীরা লগইন করে নিচের সব মডিউল রিয়েল-টাইমে পরিচালনা করতে পারবেন।
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 rounded-2xl border border-rose-500/30 space-y-2">
            <HeartHandshake className="w-7 h-7 text-rose-400" />
            <h3 className="text-sm font-black text-white">শহীদ প্রোফাইল কার্ড ও PDF</h3>
            <p className="text-xs text-slate-400">
              প্রতিটি শহীদের ছবি, ঠিকানা ও সংবাদ সূত্রসহ প্রিন্ট-রেডি স্মৃতি কার্ড PNG/PDF আকারে তৈরি করা যায়।
            </p>
          </div>
          <div className="glass-card p-5 rounded-2xl border border-amber-500/30 space-y-2">
            <Scale className="w-7 h-7 text-amber-400" />
            <h3 className="text-sm font-black text-white">কারাবন্দি ও লিগ্যাল ডিফেন্স</h3>
            <p className="text-xs text-slate-400">
              মামলার তারিখ, রিমান্ড, জেলগেট পুনঃগ্রেপ্তার ও আইনজীবীদের সাথে সমন্বয় ট্র্যাকিং।
            </p>
          </div>
          <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 space-y-2">
            <Users className="w-7 h-7 text-emerald-400" />
            <h3 className="text-sm font-black text-white">কর্মী স্মার্ট আইডি ও অনুমোদন</h3>
            <p className="text-xs text-slate-400">
              QR কোডযুক্ত স্মার্ট আইডি কার্ড, জেলা-উপজেলা ভিত্তিক কর্মী যাচাই ও র‍্যাংক নিয়ন্ত্রণ।
            </p>
          </div>
          <div className="glass-card p-5 rounded-2xl border border-cyan-500/30 space-y-2">
            <Radio className="w-7 h-7 text-cyan-400" />
            <h3 className="text-sm font-black text-white">জরুরি SOS ও ওয়াকি-টকি</h3>
            <p className="text-xs text-slate-400">
              বিপদের মুহূর্তে GPS লোকেশনসহ তাৎক্ষণিক SOS অ্যালার্ট, অডিও বার্তা ও সেফ লক সুরক্ষা।
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 4: MOBILE APP & LOGIN CTA */}
      <section id="mobile-app" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/35 bg-gradient-to-r from-emerald-950/60 via-obsidian-900 to-rose-950/40 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-300">
              <Smartphone className="w-4 h-4" /> অ্যান্ড্রয়েড মোবাইল অ্যাপ (অফলাইন সাপোর্টসহ)
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              ফোনে কর্মী অ্যাপ ইনস্টল করুন অথবা ওয়েব ড্যাশবোর্ডে লগইন করুন
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              শহীদ তালিকা, কারাবন্দি তথ্য, অফলাইন ক্যাশ এবং মাঠ পর্যায়ের রিপোর্টিংয়ের জন্য সর্বশেষ APK ডাউনলোড করুন।
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <a
              href={APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 shadow-lg"
            >
              <Download className="w-4 h-4" />
              APK ডাউনলোড (v1.0.0)
            </a>
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-2 shadow-lg"
            >
              <LogIn className="w-4 h-4" />
              ড্যাশবোর্ডে লগইন করুন
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        © ২০২৬–২০২৭ বাংলাদেশ আওয়ামী লীগ • শহীদ স্মৃতি ও কর্মী সমন্বয় পোর্টাল
      </footer>
    </div>
  );
};
