'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FactCheckItem,
  MonitorSentiment,
  PartyNoticeDocItem,
  SocialMediaMonitorEntry,
  SocialPlatform
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import {
  Megaphone,
  Search,
  RefreshCw,
  Plus,
  ExternalLink,
  Calendar,
  ShieldCheck,
  FileText,
  Radio,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

const PLATFORM_META: Record<SocialPlatform, { label: string; emoji: string; badge: string }> = {
  FACEBOOK: { label: 'Facebook', emoji: '📘', badge: 'bg-blue-600/20 text-blue-300 border-blue-500/40' },
  YOUTUBE: { label: 'YouTube', emoji: '▶️', badge: 'bg-red-600/20 text-red-300 border-red-500/40' },
  INSTAGRAM: { label: 'Instagram', emoji: '📸', badge: 'bg-pink-600/20 text-pink-300 border-pink-500/40' },
  LINKEDIN: { label: 'LinkedIn', emoji: '💼', badge: 'bg-sky-600/20 text-sky-300 border-sky-500/40' },
  X_TWITTER: { label: 'X / Twitter', emoji: '𝕏', badge: 'bg-slate-700 text-slate-200 border-slate-600' },
  TIKTOK: { label: 'TikTok', emoji: '🎵', badge: 'bg-fuchsia-600/20 text-fuchsia-300 border-fuchsia-500/40' },
  NEWS_PORTAL: { label: 'অনলাইন নিউজ', emoji: '📰', badge: 'bg-amber-600/20 text-amber-300 border-amber-500/40' }
};

const SENTIMENT_META: Record<MonitorSentiment, { label: string; cls: string }> = {
  CRITICAL_OPPOSITION: { label: '🔴 বিরোধিতা / সমালোচনা', cls: 'bg-rose-600/25 text-rose-300 border-rose-500/40' },
  DISINFO_RUMOR: { label: '🚨 গুজব / অপপ্রচার', cls: 'bg-red-600 text-white border-red-500' },
  NEUTRAL_NEWS: { label: '📰 নিরপেক্ষ সংবাদ', cls: 'bg-slate-800 text-slate-300 border-slate-700' },
  SUPPORTIVE: { label: '🟢 ইতিবাচক / সমর্থন', cls: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40' }
};

export const PublicMediaShield: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'tracker' | 'press' | 'debunk'>('tracker');

  // 100% REAL LIVE Day-Wise Social Media Monitor State (ZERO static arrays!)
  const [entries, setEntries] = useState<SocialMediaMonitorEntry[]>([]);
  const [daySummary, setDaySummary] = useState<Record<string, { total: number; critical: number; disinfo: number }>>({});
  const [platformSummary, setPlatformSummary] = useState<Record<string, number>>({});
  const [dateFilter, setDateFilter] = useState('ALL');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [sentimentFilter, setSentimentFilter] = useState('ALL');
  const [searchQ, setSearchQ] = useState('');

  // Live Public Scanner State
  const [scanKeyword, setScanKeyword] = useState('আওয়ামী লীগ');
  const [scanPlatform, setScanPlatform] = useState('ALL');
  const [scanning, setScanning] = useState(false);
  const [scanBanner, setScanBanner] = useState<string | null>(null);

  // Manual Public Post Log Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('FACEBOOK');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newSourceName, setNewSourceName] = useState('');
  const [newPostUrl, setNewPostUrl] = useState('');
  const [newExcerpt, setNewExcerpt] = useState('');
  const [newSentiment, setNewSentiment] = useState<MonitorSentiment>('CRITICAL_OPPOSITION');

  // Counter-Response Inline Drawer
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [counterDraft, setCounterDraft] = useState('');

  // Live Press Releases & Fact Checks (100% real API)
  const [notices, setNotices] = useState<PartyNoticeDocItem[]>([]);
  const [factChecks, setFactChecks] = useState<FactCheckItem[]>([]);
  const [pressTitle, setPressTitle] = useState('');
  const [pressContent, setPressContent] = useState('');
  const [newRumor, setNewRumor] = useState('');
  const [newTruth, setNewTruth] = useState('');

  const loadMonitor = useCallback(async () => {
    const res = await api.getMediaMonitor({
      date: dateFilter,
      platform: platformFilter,
      sentiment: sentimentFilter,
      query: searchQ
    });
    setEntries(res.items);
    setDaySummary(res.day_summary);
    setPlatformSummary(res.platform_summary);
  }, [dateFilter, platformFilter, sentimentFilter, searchQ]);

  const loadPressAndFacts = useCallback(async () => {
    const [n, fc] = await Promise.all([api.getNotices(), api.getFactChecks()]);
    setNotices(n);
    setFactChecks(fc);
  }, []);

  useEffect(() => {
    loadMonitor();
    loadPressAndFacts();
  }, [loadMonitor, loadPressAndFacts]);

  const handleRunLiveScan = async () => {
    if (!scanKeyword.trim()) return;
    setScanning(true);
    setScanBanner(null);
    const res = await api.runLiveMediaScan({
      keyword: scanKeyword.trim(),
      platform: scanPlatform
    });
    setScanning(false);
    setScanBanner(res.message || `স্ক্যান সম্পন্ন (${res.added_count}টি নতুন পোস্ট)`);
    await loadMonitor();
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceName.trim() || !newExcerpt.trim()) return;
    const created = await api.addMediaMonitorEntry({
      date_iso: newDate,
      platform: newPlatform,
      source_name: newSourceName.trim(),
      post_url: newPostUrl.trim(),
      title_or_excerpt: newExcerpt.trim(),
      sentiment: newSentiment
    });
    if (created) {
      setShowAddModal(false);
      setNewSourceName('');
      setNewPostUrl('');
      setNewExcerpt('');
      loadMonitor();
    }
  };

  const handleSaveResponse = async (entry: SocialMediaMonitorEntry, publishFactCheck: boolean) => {
    if (!counterDraft.trim()) return;
    await api.updateMediaMonitorEntry(entry.id, {
      response_status: publishFactCheck ? 'FACT_CHECK_PUBLISHED' : 'MONITORING',
      counter_response_bn: counterDraft.trim(),
      publish_fact_check: publishFactCheck
    });
    setRespondingId(null);
    setCounterDraft('');
    await Promise.all([loadMonitor(), loadPressAndFacts()]);
  };

  const handlePublishPress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pressTitle.trim() || !pressContent.trim()) return;
    await api.createNotice({
      title_bn: pressTitle.trim(),
      category: 'PRESS_RELEASE',
      summary_bn: pressContent.trim().slice(0, 120),
      full_body_bn: pressContent.trim(),
      issued_by_bn: 'কেন্দ্রীয় প্রচার ও মিডিয়া সেল'
    });
    setPressTitle('');
    setPressContent('');
    loadPressAndFacts();
  };

  const handlePublishFactCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRumor.trim() || !newTruth.trim()) return;
    await api.createFactCheck({
      rumor_claim_bn: newRumor.trim(),
      verdict: 'FALSE_RUMOR',
      truth_explanation_bn: newTruth.trim(),
      share_reply_bn: `🔍 ফ্যাক্ট-চেক: ${newTruth.trim()} — বাংলাদেশ আওয়ামী লীগ মিডিয়া সেল`,
      source_proof_bn: 'কেন্দ্রীয় সাইবার ও মিডিয়া সেল',
      reported_by_name: 'কেন্দ্রীয় মিডিয়া সেল'
    });
    setNewRumor('');
    setNewTruth('');
    loadPressAndFacts();
  };

  // Group entries day-by-day (YYYY-MM-DD descending)
  const groupedByDay = useMemo(() => {
    const map = new Map<string, SocialMediaMonitorEntry[]>();
    for (const item of entries) {
      const d = item.date_iso || 'অজানা তারিখ';
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(item);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries]);

  const availableDates = useMemo(() => Object.keys(daySummary).sort((a, b) => b.localeCompare(a)), [daySummary]);

  return (
    <div className="space-y-5">
      {/* Header + Sub-tabs */}
      <div className="glass-card rounded-2xl p-5 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">
              সোশ্যাল মিডিয়া ডে-ওয়াইজ ট্র্যাকার ও ফ্যাক্ট-চেক কনসোল
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Facebook, YouTube, Instagram, LinkedIn ও অনলাইন নিউজের তারিখভিত্তিক পাবলিক পোস্ট মনিটরিং ও সত্যতা যাচাই (১০০% লাইভ ডেটা)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-obsidian-950 border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setActiveSubTab('tracker')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeSubTab === 'tracker' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" /> ডে-ওয়াইজ সোশ্যাল ট্র্যাকার ({entries.length})
          </button>
          <button
            onClick={() => setActiveSubTab('debunk')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeSubTab === 'debunk' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> ফ্যাক্ট-চেক ({factChecks.length})
          </button>
          <button
            onClick={() => setActiveSubTab('press')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeSubTab === 'press' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> প্রেস বিজ্ঞপ্তি ({notices.length})
          </button>
        </div>
      </div>

      {/* TAB 1: DAY-WISE PUBLIC SOCIAL MEDIA TRACKER */}
      {activeSubTab === 'tracker' && (
        <div className="space-y-4">
          {/* Live Public RSS/YouTube/News Scanner + Manual Log Bar */}
          <div className="glass-card rounded-2xl p-4 border border-emerald-500/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black text-emerald-300">
                📡 লাইভ পাবলিক কিওয়ার্ড স্ক্যানার (ইন্টারনেট থেকে তারিখ অনুযায়ী রিয়েল পাবলিক পোস্ট/সংবাদ সংগ্রহ)
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> + FB / YT / IG / LinkedIn পোস্ট লগ করুন
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <input
                value={scanKeyword}
                onChange={(e) => setScanKeyword(e.target.value)}
                placeholder="কিওয়ার্ড লিখুন (যেমন: আওয়ামী লীগ, Awami League)..."
                className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <select
                value={scanPlatform}
                onChange={(e) => setScanPlatform(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
              >
                <option value="ALL">🌐 সব প্ল্যাটফর্ম (FB, YT, IG, LI, নিউজ)</option>
                <option value="FACEBOOK">📘 Facebook উল্লেখ</option>
                <option value="YOUTUBE">▶️ YouTube ভিডিও/চ্যানেল</option>
                <option value="INSTAGRAM">📸 Instagram উল্লেখ</option>
                <option value="LINKEDIN">💼 LinkedIn উল্লেখ</option>
                <option value="NEWS_PORTAL">📰 অনলাইন নিউজ পোর্টাল</option>
              </select>
              <button
                disabled={scanning}
                onClick={handleRunLiveScan}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'লাইভ স্ক্যান চলছে...' : '🔍 লাইভ স্ক্যান চালান'}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              ℹ️ নোট: Facebook/Instagram/LinkedIn প্রাইভেট প্রোফাইল স্ক্র্যাপিং অনুমোদন করে না; তাই অটো-স্ক্যানার পাবলিক নিউজ/RSS/YouTube ইন্ডেক্স স্ক্যান করে, আর মিডিয়া সেল টিম যেকোনো পাবলিক FB/IG/LinkedIn/TikTok পোস্ট লিংক "+ পোস্ট লগ করুন" দিয়ে তারিখ অনুযায়ী যুক্ত করতে পারবে।
            </p>
            {scanBanner && (
              <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs font-bold text-emerald-300">
                ✅ {scanBanner}
              </div>
            )}
          </div>

          {/* Platform Counters Strip */}
          <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
            {(Object.keys(PLATFORM_META) as SocialPlatform[]).map((p) => (
              <button
                key={p}
                onClick={() => setPlatformFilter(platformFilter === p ? 'ALL' : p)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  platformFilter === p
                    ? 'bg-cyan-600 text-white border-cyan-400'
                    : 'glass-card border-slate-800 hover:border-slate-600'
                }`}
              >
                <p className="text-[11px] font-bold">
                  {PLATFORM_META[p].emoji} {PLATFORM_META[p].label}
                </p>
                <p className="text-lg font-black mt-0.5">{platformSummary[p] || 0}</p>
              </button>
            ))}
          </div>

          {/* Filter Bar: Date + Sentiment + Search */}
          <div className="glass-card rounded-2xl p-3.5 border border-slate-800 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="পেজ/চ্যানেলের নাম, পোস্টের লেখা বা URL খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
            >
              <option value="ALL">📅 সকল তারিখ ({availableDates.length} দিন)</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {d} ({daySummary[d]?.total || 0}টি পোস্ট)
                </option>
              ))}
            </select>
            <select
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
            >
              <option value="ALL">সকল ধরন</option>
              <option value="CRITICAL_OPPOSITION">🔴 বিরোধিতা / সমালোচনা</option>
              <option value="DISINFO_RUMOR">🚨 গুজব / অপপ্রচার</option>
              <option value="NEUTRAL_NEWS">📰 নিরপেক্ষ সংবাদ</option>
              <option value="SUPPORTIVE">🟢 ইতিবাচক</option>
            </select>
          </div>

          {/* Day-Wise Grouped Posts List */}
          {groupedByDay.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center space-y-2 border border-slate-800">
              <p className="text-sm font-black text-white">এখনও কোনো সোশ্যাল মিডিয়া পোস্ট যুক্ত হয়নি</p>
              <p className="text-xs text-slate-400">
                উপরের <strong>"🔍 লাইভ স্ক্যান চালান"</strong> বাটনে ক্লিক করে রিয়েল পাবলিক পোস্ট আনুন অথবা <strong>"+ FB / YT / IG / LinkedIn পোস্ট লগ করুন"</strong> দিয়ে যুক্ত করুন।
              </p>
            </div>
          ) : (
            groupedByDay.map(([dateKey, dayItems]) => {
              const stats = daySummary[dateKey] || { total: dayItems.length, critical: 0, disinfo: 0 };
              return (
                <div key={dateKey} className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-black text-cyan-300">
                      <Calendar className="w-4 h-4" />
                      <span>তারিখ: {dateKey}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">মোট: {stats.total}টি</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-600/20 text-rose-300">বিরোধিতা: {stats.critical}টি</span>
                      <span className="px-2 py-0.5 rounded-full bg-red-600/20 text-red-300">গুজব: {stats.disinfo}টি</span>
                    </div>
                  </div>

                  {dayItems.map((item) => {
                    const pm = PLATFORM_META[item.platform] || PLATFORM_META.NEWS_PORTAL;
                    const sm = SENTIMENT_META[item.sentiment] || SENTIMENT_META.NEUTRAL_NEWS;
                    return (
                      <div key={item.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 flex-1 min-w-[240px]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-black ${pm.badge}`}>
                                {pm.emoji} {pm.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-black ${sm.cls}`}>
                                {sm.label}
                              </span>
                              <span className="text-xs font-black text-white">{item.source_name}</span>
                              {item.response_status === 'FACT_CHECK_PUBLISHED' && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> ফ্যাক্ট-চেক প্রকাশিত
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-bold text-slate-100 leading-relaxed">{item.title_or_excerpt}</p>
                            {item.counter_response_bn && (
                              <p className="text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-2">
                                ✅ দলের জবাব: {item.counter_response_bn}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {item.post_url && (
                              <a
                                href={item.post_url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> পোস্ট দেখুন
                              </a>
                            )}
                            <button
                              onClick={() => {
                                setRespondingId(respondingId === item.id ? null : item.id);
                                setCounterDraft(item.counter_response_bn || '');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                            >
                              🛡️ জবাব / ফ্যাক্ট-চেক
                            </button>
                          </div>
                        </div>

                        {respondingId === item.id && (
                          <div className="pt-2 border-t border-slate-800 space-y-2">
                            <textarea
                              rows={2}
                              value={counterDraft}
                              onChange={(e) => setCounterDraft(e.target.value)}
                              placeholder="সঠিক তথ্য ও আনুষ্ঠানিক পাল্টা জবাব লিখুন..."
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleSaveResponse(item, false)}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-200"
                              >
                                শুধু নোট সেভ করুন
                              </button>
                              <button
                                onClick={() => handleSaveResponse(item, true)}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-xs font-black text-white"
                              >
                                ✅ সেভ ও সব কর্মীর অ্যাপে ফ্যাক্ট-চেক প্রকাশ করুন
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: LIVE FACT-CHECKS (FROM /api/fact-checks) */}
      {activeSubTab === 'debunk' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handlePublishFactCheck} className="glass-card rounded-2xl p-4 border border-rose-500/30 space-y-3">
            <h3 className="text-sm font-black text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> নতুন ফ্যাক্ট-চেক প্রকাশ করুন
            </h3>
            <textarea required rows={3} value={newRumor} onChange={(e) => setNewRumor(e.target.value)} placeholder="ছড়িয়ে পড়া গুজব বা অসত্য দাবি লিখুন..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <textarea required rows={3} value={newTruth} onChange={(e) => setNewTruth(e.target.value)} placeholder="প্রকৃত সত্য ও তথ্য-প্রমাণ লিখুন..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black">
              ✅ ফ্যাক্ট-চেক প্রকাশ করুন
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {factChecks.map((fc) => (
              <div key={fc.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-1.5">
                <p className="text-xs font-black text-rose-300">🔴 গুজব: {fc.rumor_claim_bn}</p>
                <p className="text-xs font-bold text-emerald-300">🟢 প্রকৃত সত্য: {fc.truth_explanation_bn}</p>
                <p className="text-[11px] text-slate-400">শেয়ার হয়েছে: {fc.share_count} বার • {fc.created_at}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE PRESS RELEASES (FROM /api/notices) */}
      {activeSubTab === 'press' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handlePublishPress} className="glass-card rounded-2xl p-4 border border-emerald-500/30 space-y-3">
            <h3 className="text-sm font-black text-emerald-300">📰 নতুন প্রেস বিজ্ঞপ্তি প্রকাশ</h3>
            <input required value={pressTitle} onChange={(e) => setPressTitle(e.target.value)} placeholder="বিজ্ঞপ্তির শিরোনাম..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <textarea required rows={5} value={pressContent} onChange={(e) => setPressContent(e.target.value)} placeholder="পূর্ণাঙ্গ প্রেস বিজ্ঞপ্তি লিখুন..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black">
              📢 সব কর্মীর অ্যাপে প্রকাশ করুন
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-1">
                <p className="text-sm font-black text-white">{n.title_bn}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{n.full_body_bn}</p>
                <p className="text-[11px] text-emerald-400 font-bold">{n.issued_by_bn} • {n.published_at}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Public Social Media Post Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleAddLog} className="glass-card rounded-2xl p-5 border border-slate-700 w-full max-w-lg space-y-3">
            <h3 className="text-sm font-black text-white">📌 পাবলিক সোশ্যাল মিডিয়া পোস্ট নথিভুক্ত করুন</h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={newPlatform} onChange={(e) => setNewPlatform(e.target.value as SocialPlatform)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold">
                <option value="FACEBOOK">📘 Facebook</option>
                <option value="YOUTUBE">▶️ YouTube</option>
                <option value="INSTAGRAM">📸 Instagram</option>
                <option value="LINKEDIN">💼 LinkedIn</option>
                <option value="X_TWITTER">𝕏 X / Twitter</option>
                <option value="TIKTOK">🎵 TikTok</option>
                <option value="NEWS_PORTAL">📰 অনলাইন নিউজ</option>
              </select>
              <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            </div>
            <input required value={newSourceName} onChange={(e) => setNewSourceName(e.target.value)} placeholder="পাবলিক পেজ / চ্যানেল / পোর্টালের নাম *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <input value={newPostUrl} onChange={(e) => setNewPostUrl(e.target.value)} placeholder="পাবলিক পোস্টের লিংক (https://...)" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <select value={newSentiment} onChange={(e) => setNewSentiment(e.target.value as MonitorSentiment)} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold">
              <option value="CRITICAL_OPPOSITION">🔴 বিরোধিতা / সমালোচনা</option>
              <option value="DISINFO_RUMOR">🚨 গুজব / অপপ্রচার / ডিপফেক</option>
              <option value="NEUTRAL_NEWS">📰 নিরপেক্ষ সংবাদ</option>
              <option value="SUPPORTIVE">🟢 ইতিবাচক পোস্ট</option>
            </select>
            <textarea required rows={3} value={newExcerpt} onChange={(e) => setNewExcerpt(e.target.value)} placeholder="পোস্টের মূল বক্তব্য বা সারসংক্ষেপ *" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300">বাতিল</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-xs font-black text-white">✅ তারিখ অনুযায়ী সংরক্ষণ করুন</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
