'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DossierSectorCategory,
  FactCheckItem,
  MediaMonitorConfig,
  MonitorSentiment,
  PartyNoticeDocItem,
  SocialMediaMonitorEntry,
  SocialPlatform
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { exportBengaliPdfReport, exportMediaDossierProfilePdf } from '@/lib/pdfExport';
import { PaginationBar } from './PaginationBar';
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
  AlertTriangle,
  Settings,
  Download,
  Copy,
  Sparkles,
  Trash2,
  MessageSquare,
  BarChart3,
  Tag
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

const SECTOR_META: Record<DossierSectorCategory, { label: string; cls: string }> = {
  CIVILIAN_POLITICAL: { label: '🧑 রাজনৈতিক / সাধারণ', cls: 'bg-slate-800 text-slate-300 border-slate-700' },
  POLICE: { label: '👮 পুলিশ (Police)', cls: 'bg-blue-900/40 text-blue-300 border-blue-500/40' },
  BGB: { label: '🛡️ বিজিবি (BGB)', cls: 'bg-emerald-900/40 text-emerald-300 border-emerald-500/40' },
  ARMY: { label: '🪖 সেনাবাহিনী (Army)', cls: 'bg-lime-900/40 text-lime-300 border-lime-500/40' },
  RAB_DB_INTEL: { label: '🕵️ র‍্যাব / ডিবি / গোয়েন্দা', cls: 'bg-purple-900/40 text-purple-300 border-purple-500/40' },
  GOVT_ADMIN: { label: '🏛️ প্রশাসন / সরকারি কর্মকর্তা', cls: 'bg-amber-900/40 text-amber-300 border-amber-500/40' },
  MEDIA_JOURNALIST: { label: '📰 মিডিয়া / সাংবাদিক', cls: 'bg-cyan-900/40 text-cyan-300 border-cyan-500/40' },
  OTHER_OFFICIAL: { label: '📋 অন্যান্য দপ্তর', cls: 'bg-slate-800 text-slate-300 border-slate-700' },
};

const SOURCE_BADGE: Record<string, { label: string; cls: string }> = {
  WATCHLIST_RSS: { label: '📡 ওয়াচলিস্ট ফিড', cls: 'bg-indigo-600/20 text-indigo-300 border-indigo-500/30' },
  YOUTUBE_API_V3: { label: '▶️ YouTube API v3', cls: 'bg-red-600/20 text-red-300 border-red-500/30' },
  META_GRAPH_API: { label: '📘 Meta Graph API', cls: 'bg-blue-600/20 text-blue-300 border-blue-500/30' },
  LIVE_AUTO_SCAN: { label: '🌐 লাইভ ইনডেক্স', cls: 'bg-cyan-600/20 text-cyan-300 border-cyan-500/30' },
  MEDIA_CELL_LOG: { label: '✍️ মিডিয়া সেল লগ', cls: 'bg-amber-600/20 text-amber-300 border-amber-500/30' }
};

export const PublicMediaShield: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'tracker' | 'sources' | 'debunk' | 'press'>('tracker');

  // 100% REAL LIVE Day-Wise Social Media Monitor State (ZERO static arrays!)
  const [entries, setEntries] = useState<SocialMediaMonitorEntry[]>([]);
  const [daySummary, setDaySummary] = useState<
    Record<string, { total: number; critical: number; disinfo: number; neutral?: number; supportive?: number }>
  >({});
  const [platformSummary, setPlatformSummary] = useState<Record<string, number>>({});
  const [districtSectorSummary, setDistrictSectorSummary] = useState<
    Record<string, { total: number; police: number; bgb: number; army: number; govt: number }>
  >({});
  const [topicSummary, setTopicSummary] = useState<Record<string, number>>({});
  const [verifyFilter, setVerifyFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [mergeSelectedIds, setMergeSelectedIds] = useState<string[]>([]);
  const [merging, setMerging] = useState(false);
  const [dailySeries, setDailySeries] = useState<
    { date: string; total: number; critical: number; disinfo: number; neutral: number; supportive: number }[]
  >([]);

  const [dateFilter, setDateFilter] = useState('ALL');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [sentimentFilter, setSentimentFilter] = useState('ALL');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [searchQ, setSearchQ] = useState('');

  // Pagination states across all 4 tabs
  const [trackerPage, setTrackerPage] = useState(1);
  const [trackerPageSize, setTrackerPageSize] = useState(10);
  const [feedPage, setFeedPage] = useState(1);
  const [factPage, setFactPage] = useState(1);
  const [pressPage, setPressPage] = useState(1);

  useEffect(() => {
    setTrackerPage(1);
  }, [dateFilter, platformFilter, sentimentFilter, topicFilter, searchQ]);

  // Live Public Scanner State
  const [scanKeyword, setScanKeyword] = useState('আওয়ামী লীগ');
  const [scanPlatform, setScanPlatform] = useState('ALL');
  const [scanning, setScanning] = useState(false);
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [briefingCopied, setBriefingCopied] = useState(false);

  // Manual Public Post Log Modal + Smart OpenGraph URL Auto-Fetch
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('FACEBOOK');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newSourceName, setNewSourceName] = useState('');
  const [newSpeakerName, setNewSpeakerName] = useState('');
  const [newSectorCategory, setNewSectorCategory] = useState<DossierSectorCategory>('CIVILIAN_POLITICAL');
  const [newPostingUnit, setNewPostingUnit] = useState('');
  const [newDistrictName, setNewDistrictName] = useState('');
  const [newPostUrl, setNewPostUrl] = useState('');
  const [newExcerpt, setNewExcerpt] = useState('');
  const [newThumbUrl, setNewThumbUrl] = useState('');
  const [newScreenshotDataUrl, setNewScreenshotDataUrl] = useState('');
  const [zoomScreenshot, setZoomScreenshot] = useState<string | null>(null);
  const [profileEntry, setProfileEntry] = useState<SocialMediaMonitorEntry | null>(null);
  const [addEvExcerpt, setAddEvExcerpt] = useState('');
  const [addEvUrl, setAddEvUrl] = useState('');
  const [addEvScreenshot, setAddEvScreenshot] = useState('');
  const [savingEv, setSavingEv] = useState(false);
  const [newSentiment, setNewSentiment] = useState<MonitorSentiment>('CRITICAL_OPPOSITION');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [fetchUrlMsg, setFetchUrlMsg] = useState<string | null>(null);

  // Counter-Response & Comments Expandable Drawers
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [counterDraft, setCounterDraft] = useState('');
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);

  // Sources, Watchlist & API Config State
  const [monitorConfig, setMonitorConfig] = useState<
    (MediaMonitorConfig & { has_youtube_key?: boolean; has_meta_token?: boolean }) | null
  >(null);
  const [ytKeyDraft, setYtKeyDraft] = useState('');
  const [metaPageIdDraft, setMetaPageIdDraft] = useState('');
  const [metaTokenDraft, setMetaTokenDraft] = useState('');
  const [keywordsDraft, setKeywordsDraft] = useState('আওয়ামী লীগ, Awami League, শেখ হাসিনা');
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);
  const [autoScanInterval, setAutoScanInterval] = useState(180);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState<string | null>(null);

  const [newFeedLabel, setNewFeedLabel] = useState('');
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [newFeedPlatform, setNewFeedPlatform] = useState<SocialPlatform>('YOUTUBE');
  const [feedMsg, setFeedMsg] = useState<string | null>(null);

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
      sector: sectorFilter,
      topic: topicFilter,
      query: searchQ
    });
    setEntries(res.items);
    setDaySummary(res.day_summary);
    setPlatformSummary(res.platform_summary);
    setDistrictSectorSummary(res.district_sector_summary || {});
    setTopicSummary(res.topic_summary);
    setDailySeries(res.daily_series);
  }, [dateFilter, platformFilter, sentimentFilter, sectorFilter, topicFilter, searchQ]);

  const loadConfig = useCallback(async () => {
    const cfg = await api.getMediaMonitorConfig();
    if (cfg) {
      setMonitorConfig(cfg);
      setMetaPageIdDraft(cfg.meta_page_id || '');
      setKeywordsDraft((cfg.keywords || []).join(', '));
      setAutoScanEnabled(Boolean(cfg.auto_scan_enabled));
      setAutoScanInterval(cfg.auto_scan_interval_min || 180);
    }
  }, []);

  const loadPressAndFacts = useCallback(async () => {
    const [n, fc] = await Promise.all([api.getNotices(), api.getFactChecks()]);
    setNotices(n);
    setFactChecks(fc);
  }, []);

  useEffect(() => {
    loadMonitor();
  }, [loadMonitor]);

  useEffect(() => {
    loadConfig();
    loadPressAndFacts();
  }, [loadConfig, loadPressAndFacts]);

  const handleRunLiveScan = async () => {
    if (!scanKeyword.trim()) return;
    setScanning(true);
    setScanBanner(null);
    const res = await api.runLiveMediaScan({
      keyword: scanKeyword.trim(),
      platform: scanPlatform
    });
    setScanning(false);
    const sourcesNote =
      res.sources_used && res.sources_used.length > 0
        ? ` | সোর্স: ${res.sources_used.slice(0, 5).join(', ')}${res.sources_used.length > 5 ? '...' : ''}`
        : '';
    setScanBanner((res.message || `স্ক্যান সম্পন্ন (${res.added_count}টি নতুন পোস্ট)`) + sourcesNote);
    await Promise.all([loadMonitor(), loadConfig()]);
  };

  const handleAutoFetchUrl = async () => {
    if (!newPostUrl.trim()) return;
    setFetchingUrl(true);
    setFetchUrlMsg(null);
    const res = await api.fetchUrlMetadata(newPostUrl.trim());
    setFetchingUrl(false);
    if (res.ok && res.data) {
      setNewPlatform(res.data.platform);
      setNewSourceName(res.data.source_name);
      setNewExcerpt(res.data.title_or_excerpt);
      setNewThumbUrl(res.data.thumbnail_url || '');
      setNewSentiment(res.data.sentiment);
      setFetchUrlMsg('✅ লিংক থেকে পেজ/চ্যানেলের নাম, শিরোনাম ও সেন্টিমেন্ট অটো-লোড হয়েছে!');
    } else {
      setFetchUrlMsg(`⚠️ ${res.error || 'অটো-ফেচ করা যায়নি, ম্যানুয়ালি বিবরণ লিখুন।'}`);
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceName.trim() || !newExcerpt.trim()) return;
    const created = await api.addMediaMonitorEntry({
      date_iso: newDate,
      platform: newPlatform,
      source_name: newSourceName.trim(),
      speaker_name: newSpeakerName.trim() || undefined,
      sector_category: newSectorCategory,
      posting_unit_bn: newPostingUnit.trim() || undefined,
      district_name_bn: newDistrictName.trim() || undefined,
      post_url: newPostUrl.trim(),
      title_or_excerpt: newExcerpt.trim(),
      thumbnail_url: newThumbUrl.trim() || undefined,
      screenshot_data_url: newScreenshotDataUrl || undefined,
      sentiment: newSentiment
    });
    if (created) {
      setShowAddModal(false);
      setNewSourceName('');
      setNewSpeakerName('');
      setNewSectorCategory('CIVILIAN_POLITICAL');
      setNewPostingUnit('');
      setNewDistrictName('');
      setNewPostUrl('');
      setNewExcerpt('');
      setNewThumbUrl('');
      setNewScreenshotDataUrl('');
      setFetchUrlMsg(null);
      loadMonitor();
    }
  };

  const handleAppendEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileEntry || (!addEvExcerpt.trim() && !addEvScreenshot)) return;
    setSavingEv(true);
    try {
      const updated = await api.addMediaDossierEvidence(profileEntry.id, {
        platform: profileEntry.platform,
        post_url: addEvUrl.trim() || undefined,
        excerpt: addEvExcerpt.trim() || 'অতিরিক্ত স্ক্রিনশট প্রমাণ',
        screenshot_data_url: addEvScreenshot || undefined,
      });
      if (updated) {
        setProfileEntry(updated);
        setAddEvExcerpt('');
        setAddEvUrl('');
        setAddEvScreenshot('');
        loadMonitor();
      }
    } finally {
      setSavingEv(false);
    }
  };

  const handleVerifyEntry = async (entry: SocialMediaMonitorEntry, status: 'VERIFIED' | 'REJECTED') => {
    await api.updateMediaMonitorEntry(entry.id, {
      verification_status: status,
      verified_by_name: 'অ্যাডমিন / মিডিয়া সেল',
    });
    loadMonitor();
  };

  const handleToggleMergeId = (id: string) => {
    setMergeSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleMergeSelected = async () => {
    if (mergeSelectedIds.length < 2) return;
    setMerging(true);
    try {
      const [primaryId, ...dupIds] = mergeSelectedIds;
      const merged = await api.mergeMediaDossiers(primaryId, dupIds);
      if (merged) {
        setMergeSelectedIds([]);
        setProfileEntry(merged);
        loadMonitor();
      }
    } finally {
      setMerging(false);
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

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMsg(null);
    const payload: any = {
      meta_page_id: metaPageIdDraft.trim(),
      auto_scan_enabled: autoScanEnabled,
      auto_scan_interval_min: Number(autoScanInterval) || 180,
      keywords: keywordsDraft
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    };
    if (ytKeyDraft.trim()) payload.youtube_api_key = ytKeyDraft.trim();
    if (metaTokenDraft.trim()) payload.meta_access_token = metaTokenDraft.trim();
    const res = await api.saveMediaMonitorConfig(payload);
    setSavingConfig(false);
    setConfigMsg(res.ok ? `✅ ${res.message || 'সংরক্ষিত হয়েছে।'}` : `❌ ${res.message || 'সংরক্ষণে ব্যর্থ।'}`);
    if (res.ok) {
      setYtKeyDraft('');
      setMetaTokenDraft('');
      await loadConfig();
    }
  };

  const handleAddWatchlistFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeedLabel.trim() || !newFeedUrl.trim()) return;
    setFeedMsg(null);
    const res = await api.addWatchlistFeed({
      label: newFeedLabel.trim(),
      platform: newFeedPlatform,
      feed_url: newFeedUrl.trim()
    });
    if (res.ok) {
      setNewFeedLabel('');
      setNewFeedUrl('');
      setFeedMsg('✅ নতুন চ্যানেল/RSS ফিড ওয়াচলিস্টে যুক্ত হয়েছে! এখন লাইভ স্ক্যান চালাতে পারেন।');
      await loadConfig();
    } else {
      setFeedMsg(`❌ ${res.error || 'যুক্ত করতে ব্যর্থ।'}`);
    }
  };

  const handleRemoveWatchlistFeed = async (id: string) => {
    const ok = await api.removeWatchlistFeed(id);
    if (ok) await loadConfig();
  };

  const handleExportCsv = () => {
    const escapeCell = (v: string | number | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['তারিখ', 'প্ল্যাটফর্ম', 'সোর্স/পেজ', 'ধরন', 'টপিক', 'পোস্টের বিবরণ', 'লিংক', 'দলের জবাব'];
    const rows = entries.map((item) => [
      item.date_iso,
      PLATFORM_META[item.platform]?.label || item.platform,
      item.source_name,
      SENTIMENT_META[item.sentiment]?.label || item.sentiment,
      (item.top_topics || []).join(' | '),
      item.title_or_excerpt,
      item.post_url,
      item.counter_response_bn || ''
    ]);
    const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `social-media-tracker-${dateFilter === 'ALL' ? new Date().toISOString().split('T')[0] : dateFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyDailyBriefing = async () => {
    const targetDate = dateFilter !== 'ALL' ? dateFilter : availableDates[0] || new Date().toISOString().split('T')[0];
    const dayItems = entries.filter((i) => i.date_iso === targetDate);
    const crit = dayItems.filter((i) => i.sentiment === 'CRITICAL_OPPOSITION').length;
    const disinfo = dayItems.filter((i) => i.sentiment === 'DISINFO_RUMOR').length;
    const topTopicsList = Object.entries(topicSummary)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([t, c]) => `${t} (${c})`)
      .join(', ');

    const lines = [
      `📊 দৈনিক সোশ্যাল মিডিয়া ব্রিফিং (${targetDate})`,
      `• মোট পর্যবেক্ষিত পোস্ট: ${dayItems.length}টি | 🔴 বিরোধিতা/সমালোচনা: ${crit}টি | 🚨 গুজব/অপপ্রচার: ${disinfo}টি`,
      topTopicsList ? `• শীর্ষ আলোচ্য ইস্যু: ${topTopicsList}` : '',
      '',
      '🔍 উল্লেখযোগ্য পোস্টসমূহ:',
      ...dayItems.slice(0, 6).map(
        (it, idx) =>
          `${idx + 1}. [${PLATFORM_META[it.platform]?.label || it.platform}] ${it.source_name}: ${it.title_or_excerpt.slice(0, 120)}${it.post_url ? ` (${it.post_url})` : ''}`
      ),
      '',
      '— কেন্দ্রীয় মিডিয়া মনিটরিং সেল, বাংলাদেশ আওয়ামী লীগ'
    ].filter((l) => l !== '');

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setBriefingCopied(true);
      setTimeout(() => setBriefingCopied(false), 2600);
    } catch {}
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

  // Sort entries by date descending, paginate, then group current page day-by-day
  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || '')),
    [entries]
  );

  const pagedEntries = useMemo(() => {
    const start = (trackerPage - 1) * trackerPageSize;
    return sortedEntries.slice(start, start + trackerPageSize);
  }, [sortedEntries, trackerPage, trackerPageSize]);

  const groupedByDay = useMemo(() => {
    const map = new Map<string, SocialMediaMonitorEntry[]>();
    for (const item of pagedEntries) {
      const d = item.date_iso || 'অজানা তারিখ';
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(item);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [pagedEntries]);

  const availableDates = useMemo(() => Object.keys(daySummary).sort((a, b) => b.localeCompare(a)), [daySummary]);

  const rankedTopics = useMemo(
    () => Object.entries(topicSummary).sort((a, b) => b[1] - a[1]),
    [topicSummary]
  );

  const maxDailyTotal = useMemo(
    () => Math.max(1, ...dailySeries.map((d) => d.total)),
    [dailySeries]
  );

  return (
    <div className="space-y-5">
      {/* Header + 4 Sub-tabs */}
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
              YouTube API v3, চ্যানেল ওয়াচলিস্ট Atom/RSS, অফিসিয়াল Meta পেজ, ওপেনগ্রাফ প্রিভিউ ও তারিখভিত্তিক সেন্টিমেন্ট অ্যানালিটিক্স
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-obsidian-950 border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setActiveSubTab('tracker')}
            className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${
              activeSubTab === 'tracker' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" /> ডে-ওয়াইজ ট্র্যাকার ({entries.length})
          </button>
          <button
            onClick={() => setActiveSubTab('sources')}
            className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${
              activeSubTab === 'sources' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> সোর্স, ওয়াচলিস্ট ও API ({monitorConfig?.watchlist_feeds?.length || 0})
          </button>
          <button
            onClick={() => setActiveSubTab('debunk')}
            className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${
              activeSubTab === 'debunk' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> ফ্যাক্ট-চেক ({factChecks.length})
          </button>
          <button
            onClick={() => setActiveSubTab('press')}
            className={`px-3 py-2 rounded-lg flex items-center gap-1.5 ${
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
          {/* Live Multi-Source Scanner + Export / Briefing Bar */}
          <div className="glass-card rounded-2xl p-4 border border-emerald-500/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black text-emerald-300">
                  📡 মাল্টি-সোর্স লাইভ স্ক্যানার (YouTube Atom + Bangla News RSS + Google News
                  {monitorConfig?.has_youtube_key ? ' + YouTube API v3 ✅' : ''}
                  {monitorConfig?.has_meta_token ? ' + Meta Page ✅' : ''})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyDailyBriefing}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {briefingCopied ? '✅ ব্রিফিং কপি হয়েছে!' : 'ডেইলি ব্রিফিং কপি'}
                </button>
                <button
                  onClick={handleExportCsv}
                  disabled={entries.length === 0}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-emerald-300 text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> 📥 CSV
                </button>
                <button
                  disabled={sortedEntries.length === 0}
                  onClick={() =>
                    exportBengaliPdfReport({
                      titleBn: 'সোশ্যাল মিডিয়া ডে-ওয়াইজ মনিটরিং রিপোর্ট',
                      subtitleBn: `ফিল্টার তারিখ: ${dateFilter === 'ALL' ? 'সকল তারিখ' : dateFilter} | মোট পোস্ট: ${sortedEntries.length}টি`,
                      summaryPills: [
                        { label: 'মোট পোস্ট', value: sortedEntries.length },
                        { label: 'বিরোধিতা/সমালোচনা', value: sortedEntries.filter((x) => x.sentiment === 'CRITICAL_OPPOSITION').length },
                        { label: 'গুজব/অপপ্রচার', value: sortedEntries.filter((x) => x.sentiment === 'DISINFO_RUMOR').length },
                        { label: 'ইতিবাচক', value: sortedEntries.filter((x) => x.sentiment === 'SUPPORTIVE').length }
                      ],
                      headers: ['তারিখ', 'প্ল্যাটফর্ম', 'সোর্স/পেজ', 'ধরন', 'টপিক', 'পোস্টের সারাংশ', 'দলের জবাব'],
                      rows: sortedEntries.map((item) => [
                        item.date_iso,
                        PLATFORM_META[item.platform]?.label || item.platform,
                        item.source_name,
                        SENTIMENT_META[item.sentiment]?.label || item.sentiment,
                        (item.top_topics || []).join(', '),
                        item.title_or_excerpt,
                        item.counter_response_bn || 'অপেক্ষমাণ'
                      ])
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
                >
                  🖨️ PDF রিপোর্ট
                </button>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> পাবলিক পোস্ট লগ করুন
                </button>
              </div>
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
                <option value="ALL">🌐 সব সোর্স ও প্ল্যাটফর্ম</option>
                <option value="YOUTUBE">▶️ YouTube চ্যানেল ও ভিডিও</option>
                <option value="FACEBOOK">📘 Facebook (পাবলিক ও অফিসিয়াল পেজ)</option>
                <option value="INSTAGRAM">📸 Instagram উল্লেখ</option>
                <option value="LINKEDIN">💼 LinkedIn উল্লেখ</option>
                <option value="NEWS_PORTAL">📰 বাংলা ও ইংরেজি নিউজ RSS</option>
              </select>
              <button
                disabled={scanning}
                onClick={handleRunLiveScan}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'লাইভ স্ক্যান চলছে...' : 'লাইভ স্ক্যান চালান'}
              </button>
            </div>

            {scanBanner && (
              <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs font-bold text-emerald-300">
                ✅ {scanBanner}
              </div>
            )}

            {/* Sector Filter Pills (Police, BGB, Army, Govt Admin, Civilian) */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setSectorFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  sectorFilter === 'ALL' ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                🌐 সব সেক্টর
              </button>
              {(Object.keys(SECTOR_META) as DossierSectorCategory[]).map((secKey) => (
                <button
                  key={secKey}
                  type="button"
                  onClick={() => setSectorFilter(secKey)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    sectorFilter === secKey ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {SECTOR_META[secKey].label}
                </button>
              ))}
            </div>

            {/* Verification Filter + Merge Selected Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as const).map((vf) => (
                  <button
                    key={vf}
                    type="button"
                    onClick={() => setVerifyFilter(vf)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      verifyFilter === vf
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    {vf === 'ALL' ? 'সব স্ট্যাটাস' : vf === 'PENDING' ? '⏳ পেন্ডিং' : vf === 'VERIFIED' ? '✅ ভেরিফাইড' : '❌ বাতিল'}
                  </button>
                ))}
              </div>
              {mergeSelectedIds.length >= 2 && (
                <button
                  type="button"
                  disabled={merging}
                  onClick={handleMergeSelected}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black"
                >
                  {merging ? 'মার্জ হচ্ছে...' : `🔗 নির্বাচিত ${mergeSelectedIds.length}টি প্রোফাইল মার্জ করুন`}
                </button>
              )}
            </div>
          </div>

          {/* District & Sector Analytics Strip */}
          {Object.keys(districtSectorSummary).length > 0 && (
            <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2.5">
              <p className="text-xs font-black text-amber-300">
                📍 জেলা ও সেক্টর-ভিত্তিক ডসিয়ার পরিসংখ্যান (Police / BGB / Army / Govt)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {Object.entries(districtSectorSummary)
                  .sort((a, b) => b[1].total - a[1].total)
                  .slice(0, 6)
                  .map(([dist, st]) => (
                    <div key={dist} className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px]">
                      <div className="flex justify-between font-black text-white">
                        <span className="truncate">{dist}</span>
                        <span className="text-amber-300">{st.total}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        পুলিশ:{st.police} • বিজিবি:{st.bgb} • সেনা:{st.army} • সর:{st.govt}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Day-Wise Visual Trend Bar Chart (Last 14 Days) + Top Narrative Topics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black text-white flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-cyan-400" /> ডে-ওয়াইজ ট্রেন্ড চার্ট (সর্বশেষ ১৪ দিন — ক্লিক করে তারিখ ফিল্টার করুন)
                </p>
                <div className="flex items-center gap-2 text-[10px] font-bold">
                  <span className="text-rose-400">■ বিরোধিতা</span>
                  <span className="text-red-500">■ গুজব</span>
                  <span className="text-slate-400">■ নিরপেক্ষ</span>
                  <span className="text-emerald-400">■ ইতিবাচক</span>
                </div>
              </div>

              {dailySeries.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  চার্ট দেখার জন্য উপরে <strong>"🔍 লাইভ স্ক্যান চালান"</strong> ক্লিক করুন।
                </p>
              ) : (
                <div className="flex items-end gap-2 h-36 pt-3 overflow-x-auto pb-1">
                  {dailySeries.map((day) => {
                    const totalH = Math.max(12, Math.round((day.total / maxDailyTotal) * 100));
                    const critPct = day.total ? (day.critical / day.total) * 100 : 0;
                    const disPct = day.total ? (day.disinfo / day.total) * 100 : 0;
                    const supPct = day.total ? (day.supportive / day.total) * 100 : 0;
                    const isSelected = dateFilter === day.date;
                    return (
                      <button
                        key={day.date}
                        onClick={() => setDateFilter(isSelected ? 'ALL' : day.date)}
                        title={`${day.date}: মোট ${day.total}টি (বিরোধিতা ${day.critical}, গুজব ${day.disinfo}, ইতিবাচক ${day.supportive})`}
                        className={`flex-1 min-w-[38px] flex flex-col items-center gap-1 group ${
                          isSelected ? 'scale-105' : ''
                        }`}
                      >
                        <span className="text-[10px] font-black text-slate-300">{day.total}</span>
                        <div
                          className={`w-full max-w-[28px] rounded-t-md overflow-hidden flex flex-col justify-end border ${
                            isSelected ? 'border-cyan-400 ring-2 ring-cyan-500/40' : 'border-slate-700'
                          }`}
                          style={{ height: `${totalH}px` }}
                        >
                          {disPct > 0 && <div style={{ height: `${disPct}%` }} className="bg-red-600 w-full" />}
                          {critPct > 0 && <div style={{ height: `${critPct}%` }} className="bg-rose-500 w-full" />}
                          {supPct > 0 && <div style={{ height: `${supPct}%` }} className="bg-emerald-500 w-full" />}
                          <div className="bg-slate-600 flex-1 w-full" />
                        </div>
                        <span
                          className={`text-[10px] font-bold ${
                            isSelected ? 'text-cyan-300' : 'text-slate-400 group-hover:text-white'
                          }`}
                        >
                          {day.date.slice(5)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Narrative Issues / Topics Breakdown */}
            <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black text-white flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-amber-400" /> শীর্ষ আলোচ্য ইস্যু / টপিক
                </p>
                {topicFilter !== 'ALL' && (
                  <button
                    onClick={() => setTopicFilter('ALL')}
                    className="text-[11px] font-bold text-cyan-400 hover:underline"
                  >
                    সব দেখুন
                  </button>
                )}
              </div>
              {rankedTopics.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">কোনো টপিক ডেটা নেই।</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {rankedTopics.map(([topic, count]) => (
                    <button
                      key={topic}
                      onClick={() => setTopicFilter(topicFilter === topic ? 'ALL' : topic)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                        topicFilter === topic
                          ? 'bg-amber-600 text-white border-amber-400'
                          : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:border-amber-500/50'
                      }`}
                    >
                      #{topic} <span className="ml-1 opacity-80">({count})</span>
                    </button>
                  ))}
                </div>
              )}
              {monitorConfig?.last_auto_scan_at && (
                <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                  ⏱️ সর্বশেষ স্ক্যান:{' '}
                  {monitorConfig.last_auto_scan_at && !Number.isNaN(Date.parse(monitorConfig.last_auto_scan_at))
                    ? new Date(monitorConfig.last_auto_scan_at).toLocaleString('bn-BD')
                    : 'এখনো স্ক্যান হয়নি'}
                </p>
              )}
            </div>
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
              <p className="text-sm font-black text-white">এই ফিল্টারে কোনো সোশ্যাল মিডিয়া পোস্ট পাওয়া যায়নি</p>
              <p className="text-xs text-slate-400">
                উপরের <strong>"🔍 লাইভ স্ক্যান চালান"</strong> বাটনে ক্লিক করে রিয়েল পাবলিক পোস্ট আনুন অথবা <strong>"+ পাবলিক পোস্ট লগ করুন"</strong> দিয়ে যুক্ত করুন।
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

                  {dayItems
                    .filter((item) => verifyFilter === 'ALL' || (item.verification_status || 'PENDING') === verifyFilter)
                    .map((item) => {
                    const pm = PLATFORM_META[item.platform] || PLATFORM_META.NEWS_PORTAL;
                    const sm = SENTIMENT_META[item.sentiment] || SENTIMENT_META.NEUTRAL_NEWS;
                    const srcBadge = SOURCE_BADGE[item.source_type] || SOURCE_BADGE.LIVE_AUTO_SCAN;
                    const hasComments = Array.isArray(item.public_comments_preview) && item.public_comments_preview.length > 0;
                    const vStatus = item.verification_status || 'PENDING';
                    return (
                      <div key={item.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <label className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 cursor-pointer pt-1">
                            <input
                              type="checkbox"
                              checked={mergeSelectedIds.includes(item.id)}
                              onChange={() => handleToggleMergeId(item.id)}
                              className="w-3.5 h-3.5 accent-amber-400"
                            />
                            মার্জ
                          </label>
                          {(item.screenshot_data_url || item.thumbnail_url) && (
                            <button
                              type="button"
                              onClick={() => setZoomScreenshot(item.screenshot_data_url || item.thumbnail_url || null)}
                              className="relative group shrink-0"
                              title="স্ক্রিনশট বড় করে দেখুন"
                            >
                              <img
                                src={item.screenshot_data_url || item.thumbnail_url}
                                alt={item.source_name}
                                className="w-24 h-16 object-cover rounded-xl border border-slate-700 group-hover:border-amber-400 transition-colors"
                              />
                              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-amber-300">
                                🔍 জুম
                              </span>
                            </button>
                          )}
                          <div className="space-y-1.5 flex-1 min-w-[240px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-black ${pm.badge}`}>
                                {pm.emoji} {pm.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-black ${sm.cls}`}>
                                {sm.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${srcBadge.cls}`}>
                                {srcBadge.label}
                              </span>
                              <span className="text-xs font-black text-white">{item.source_name}</span>
                              {item.speaker_name && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-200 text-[10px] font-bold">
                                  👤 বক্তা: {item.speaker_name}
                                </span>
                              )}
                              {item.sector_category && SECTOR_META[item.sector_category] && (
                                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${SECTOR_META[item.sector_category].cls}`}>
                                  {SECTOR_META[item.sector_category].label}
                                  {item.posting_unit_bn ? ` • ${item.posting_unit_bn}` : ''}
                                </span>
                              )}
                              {item.district_name_bn && (
                                <span className="text-[10px] text-slate-400 font-semibold">
                                  📍 {item.upazila_name_bn ? `${item.upazila_name_bn}, ` : ''}{item.district_name_bn}
                                </span>
                              )}
                              {item.response_status === 'FACT_CHECK_PUBLISHED' && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> ফ্যাক্ট-চেক প্রকাশিত
                                </span>
                              )}
                            </div>

                            <p className="text-sm font-bold text-slate-100 leading-relaxed">{item.title_or_excerpt}</p>

                            {item.top_topics && item.top_topics.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {item.top_topics.map((t) => (
                                  <span
                                    key={t}
                                    className="px-2 py-0.5 rounded-full bg-slate-800/80 border border-slate-700 text-[10px] font-bold text-amber-300"
                                  >
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}

                            {item.counter_response_bn && (
                              <p className="text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-2">
                                ✅ দলের জবাব: {item.counter_response_bn}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {hasComments && (
                              <button
                                onClick={() =>
                                  setExpandedCommentsId(expandedCommentsId === item.id ? null : item.id)
                                }
                                className="px-3 py-1.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 text-xs font-bold flex items-center gap-1"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                কমেন্ট ({item.comment_sample_count || item.public_comments_preview?.length}
                                {item.critical_comments_count ? ` | 🔴 ${item.critical_comments_count}` : ''})
                              </button>
                            )}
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
                              type="button"
                              onClick={() => setProfileEntry(item)}
                              className="px-3 py-1.5 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/40 text-rose-200 text-xs font-black flex items-center gap-1"
                            >
                              👤 প্রোফাইল ও PDF ({item.evidences?.length || 1})
                            </button>
                            {vStatus !== 'VERIFIED' && (
                              <button
                                type="button"
                                onClick={() => handleVerifyEntry(item, 'VERIFIED')}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                              >
                                ✅ ভেরিফাই
                              </button>
                            )}
                            {vStatus === 'VERIFIED' && (
                              <span className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[10px] font-black">
                                ✅ ভেরিফাইড
                              </span>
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

                        {/* Expandable Public Comments Sentiment Preview */}
                        {expandedCommentsId === item.id && hasComments && (
                          <div className="pt-2.5 border-t border-slate-800 space-y-2">
                            <p className="text-[11px] font-black text-indigo-300">
                              💬 পাবলিক কমেন্ট সেন্টিমেন্ট স্যাম্পল (পরিচয় গোপন — শুধুমাত্র বক্তব্য বিশ্লেষণ):
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {item.public_comments_preview!.map((c, idx) => {
                                const cMeta = SENTIMENT_META[c.sentiment] || SENTIMENT_META.NEUTRAL_NEWS;
                                return (
                                  <div
                                    key={idx}
                                    className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${cMeta.cls}`}>
                                        {cMeta.label}
                                      </span>
                                      <span className="text-[10px] text-slate-400">
                                        {c.published_at} {c.like_count ? `• 👍 ${c.like_count}` : ''}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-200 leading-relaxed">{c.text}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Counter-Response Inline Drawer */}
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

          {sortedEntries.length > 0 && (
            <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={trackerPage}
                totalItems={sortedEntries.length}
                pageSize={trackerPageSize}
                onPageChange={setTrackerPage}
                onPageSizeChange={setTrackerPageSize}
                pageSizeOptions={[10, 20, 50]}
                itemLabelBn="টি পোস্ট"
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SOURCES, WATCHLIST & OFFICIAL API CONNECTORS */}
      {activeSubTab === 'sources' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Official API Keys & Scheduled Auto-Scan Settings */}
          <form onSubmit={handleSaveConfig} className="glass-card rounded-2xl p-5 border border-indigo-500/30 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-indigo-400 shrink-0" /> API কানেক্টর ও অটো-স্ক্যান
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600/20 text-emerald-300 text-[10px] font-black whitespace-nowrap shrink-0">
                🔒 AES-256
              </span>
            </div>

            {/* YouTube Data API v3 */}
            <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black text-red-300">▶️ YouTube API v3 (ভিডিও + কমেন্ট)</label>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shrink-0 ${
                    monitorConfig?.has_youtube_key
                      ? 'bg-emerald-600/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {monitorConfig?.has_youtube_key ? '✅ সংযুক্ত' : '⚪ সেট নেই'}
                </span>
              </div>
              <input
                type="password"
                value={ytKeyDraft}
                onChange={(e) => setYtKeyDraft(e.target.value)}
                placeholder={
                  monitorConfig?.has_youtube_key
                    ? `বর্তমান কী সংরক্ষিত (${monitorConfig.youtube_api_key}) — বদলাতে নতুন কী দিন`
                    : 'AIzaSy... (ফ্রি Google Cloud YouTube Data API v3 Key)'
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <p className="text-[11px] text-slate-400">
                কিওয়ার্ড দিয়ে নতুন YouTube ভিডিও ও তার পাবলিক কমেন্টগুলোর সেন্টিমেন্ট অটো-বিশ্লেষণ করে।
              </p>
            </div>

            {/* Official Meta Graph API */}
            <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black text-blue-300">📘 Meta Graph API (Facebook পেজ)</label>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shrink-0 ${
                    monitorConfig?.has_meta_token && monitorConfig?.meta_page_id
                      ? 'bg-emerald-600/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {monitorConfig?.has_meta_token && monitorConfig?.meta_page_id ? '✅ সংযুক্ত' : '⚪ সেট নেই'}
                </span>
              </div>
              <input
                value={metaPageIdDraft}
                onChange={(e) => setMetaPageIdDraft(e.target.value)}
                placeholder="Official Facebook Page ID (যেমন: 1000123456789)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="password"
                value={metaTokenDraft}
                onChange={(e) => setMetaTokenDraft(e.target.value)}
                placeholder={
                  monitorConfig?.has_meta_token
                    ? `টোকেন সংরক্ষিত (${monitorConfig.meta_access_token}) — বদলাতে নতুন টোকেন দিন`
                    : 'Page Access Token (pages_read_engagement)'
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            {/* Monitored Keywords + Scheduled Auto-Scan */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-200">🎯 মনিটরিং কিওয়ার্ডসমূহ (কমা দিয়ে আলাদা করুন)</label>
              <input
                value={keywordsDraft}
                onChange={(e) => setKeywordsDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoScanEnabled}
                  onChange={(e) => setAutoScanEnabled(e.target.checked)}
                  className="rounded"
                />
                ⏰ ব্যাকগ্রাউন্ড অটো-স্ক্যান চালু রাখুন
              </label>
              <select
                value={autoScanInterval}
                onChange={(e) => setAutoScanInterval(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-bold"
              >
                <option value={60}>প্রতি ১ ঘণ্টা পর পর</option>
                <option value={180}>প্রতি ৩ ঘণ্টা পর পর</option>
                <option value={360}>প্রতি ৬ ঘণ্টা পর পর</option>
                <option value={720}>প্রতি ১২ ঘণ্টা পর পর</option>
              </select>
            </div>

            {configMsg && <p className="text-xs font-bold text-emerald-300">{configMsg}</p>}

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black"
            >
              {savingConfig ? 'সংরক্ষণ হচ্ছে...' : '💾 কনফিগারেশন নিরাপদে সংরক্ষণ করুন'}
            </button>
          </form>

          {/* Public YouTube Channel Atom & News RSS Watchlist Manager (Zero API Key!) */}
          <div className="glass-card rounded-2xl p-5 border border-cyan-500/30 space-y-4">
            <div>
              <h3 className="text-sm font-black text-white">
                📺 পাবলিক YouTube চ্যানেল ও নিউজ RSS ওয়াচলিস্ট (কোনো API Key ছাড়াই!)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                যেকোনো YouTube চ্যানেলের লিংক (<code className="text-cyan-300">youtube.com/channel/UC...</code>) অথবা বাংলা নিউজ RSS লিংক দিলে অটোমেটিক ফিডে রূপান্তর হয়ে স্ক্যান হবে।
              </p>
            </div>

            <form onSubmit={handleAddWatchlistFeed} className="space-y-2.5 p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={newFeedLabel}
                  onChange={(e) => setNewFeedLabel(e.target.value)}
                  placeholder="চ্যানেল বা পোর্টালের নাম *"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <select
                  value={newFeedPlatform}
                  onChange={(e) => setNewFeedPlatform(e.target.value as SocialPlatform)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-bold"
                >
                  <option value="YOUTUBE">▶️ YouTube চ্যানেল</option>
                  <option value="NEWS_PORTAL">📰 নিউজ RSS ফিড</option>
                </select>
              </div>
              <input
                required
                value={newFeedUrl}
                onChange={(e) => setNewFeedUrl(e.target.value)}
                placeholder="https://www.youtube.com/channel/UC... অথবা https://.../rss"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              {feedMsg && <p className="text-xs font-bold text-cyan-300">{feedMsg}</p>}
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black"
              >
                + ওয়াচলিস্টে চ্যানেল / RSS যোগ করুন
              </button>
            </form>

            <div className="space-y-2">
              {(monitorConfig?.watchlist_feeds || [])
                .slice((feedPage - 1) * 6, feedPage * 6)
                .map((feed) => (
                <div
                  key={feed.id}
                  className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white truncate">
                      {PLATFORM_META[feed.platform]?.emoji || '📡'} {feed.label}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{feed.feed_url}</p>
                  </div>
                  <button
                    onClick={() => handleRemoveWatchlistFeed(feed.id)}
                    title="মুছে ফেলুন"
                    className="p-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {(monitorConfig?.watchlist_feeds || []).length > 0 && (
              <div className="rounded-xl overflow-hidden border border-slate-800">
                <PaginationBar
                  currentPage={feedPage}
                  totalItems={(monitorConfig?.watchlist_feeds || []).length}
                  pageSize={6}
                  onPageChange={setFeedPage}
                  itemLabelBn="টি ফিড"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE FACT-CHECKS (FROM /api/fact-checks) */}
      {activeSubTab === 'debunk' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handlePublishFactCheck} className="glass-card rounded-2xl p-4 border border-rose-500/30 space-y-3">
            <h3 className="text-sm font-black text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> নতুন ফ্যাক্ট-চেক প্রকাশ করুন
            </h3>
            <textarea
              required
              rows={3}
              value={newRumor}
              onChange={(e) => setNewRumor(e.target.value)}
              placeholder="ছড়িয়ে পড়া গুজব বা অসত্য দাবি লিখুন..."
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <textarea
              required
              rows={3}
              value={newTruth}
              onChange={(e) => setNewTruth(e.target.value)}
              placeholder="প্রকৃত সত্য ও তথ্য-প্রমাণ লিখুন..."
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black">
              ✅ ফ্যাক্ট-চেক প্রকাশ করুন
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {factChecks.slice((factPage - 1) * 6, factPage * 6).map((fc) => (
              <div key={fc.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-1.5">
                <p className="text-xs font-black text-rose-300">🔴 গুজব: {fc.rumor_claim_bn}</p>
                <p className="text-xs font-bold text-emerald-300">🟢 প্রকৃত সত্য: {fc.truth_explanation_bn}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-slate-400">
                    শেয়ার হয়েছে: {fc.share_count} বার • {fc.created_at}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(fc.share_reply_bn || `🔴 গুজব: ${fc.rumor_claim_bn}\n🟢 প্রকৃত সত্য: ${fc.truth_explanation_bn}`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold"
                  >
                    📋 শেয়ার প্যাক কপি
                  </button>
                </div>
              </div>
            ))}
            <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={factPage}
                totalItems={factChecks.length}
                pageSize={6}
                onPageChange={setFactPage}
                itemLabelBn="টি ফ্যাক্ট-চেক"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE PRESS RELEASES (FROM /api/notices) */}
      {activeSubTab === 'press' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handlePublishPress} className="glass-card rounded-2xl p-4 border border-emerald-500/30 space-y-3">
            <h3 className="text-sm font-black text-emerald-300">📰 নতুন প্রেস বিজ্ঞপ্তি প্রকাশ</h3>
            <input
              required
              value={pressTitle}
              onChange={(e) => setPressTitle(e.target.value)}
              placeholder="বিজ্ঞপ্তির শিরোনাম..."
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <textarea
              required
              rows={5}
              value={pressContent}
              onChange={(e) => setPressContent(e.target.value)}
              placeholder="পূর্ণাঙ্গ প্রেস বিজ্ঞপ্তি লিখুন..."
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black">
              📢 সব কর্মীর অ্যাপে প্রকাশ করুন
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {notices.slice((pressPage - 1) * 6, pressPage * 6).map((n) => (
              <div key={n.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-1">
                <p className="text-sm font-black text-white">{n.title_bn}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{n.full_body_bn}</p>
                <p className="text-[11px] text-emerald-400 font-bold">
                  {n.issued_by_bn} • {n.published_at}
                </p>
              </div>
            ))}
            <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={pressPage}
                totalItems={notices.length}
                pageSize={6}
                onPageChange={setPressPage}
                itemLabelBn="টি প্রেস বিজ্ঞপ্তি"
              />
            </div>
          </div>
        </div>
      )}

      {/* Add Public Social Media Post Modal with Smart OpenGraph URL Auto-Fetch */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleAddLog} className="glass-card rounded-2xl p-5 border border-slate-700 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3">
            <h3 className="text-sm font-black text-white">📌 পাবলিক সোশ্যাল মিডিয়া পোস্ট নথিভুক্ত করুন</h3>

            {/* Paste URL + Auto-Fetch Button */}
            <div className="flex gap-2">
              <input
                value={newPostUrl}
                onChange={(e) => setNewPostUrl(e.target.value)}
                placeholder="পাবলিক পোস্টের লিংক পেস্ট করুন (FB / YT / IG / LinkedIn / News)"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                disabled={fetchingUrl || !newPostUrl.trim()}
                onClick={handleAutoFetchUrl}
                className="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {fetchingUrl ? 'লোড হচ্ছে...' : 'অটো-ফেচ'}
              </button>
            </div>
            {fetchUrlMsg && <p className="text-[11px] font-bold text-cyan-300">{fetchUrlMsg}</p>}

            <div className="grid grid-cols-2 gap-2">
              <select
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value as SocialPlatform)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
              >
                <option value="FACEBOOK">📘 Facebook</option>
                <option value="YOUTUBE">▶️ YouTube</option>
                <option value="INSTAGRAM">📸 Instagram</option>
                <option value="LINKEDIN">💼 LinkedIn</option>
                <option value="X_TWITTER">𝕏 X / Twitter</option>
                <option value="TIKTOK">🎵 TikTok</option>
                <option value="NEWS_PORTAL">📰 অনলাইন নিউজ</option>
              </select>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <input
              required
              value={newSourceName}
              onChange={(e) => setNewSourceName(e.target.value)}
              placeholder="পাবলিক পেজ / প্রোফাইল / চ্যানেলের নাম *"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newSectorCategory}
                onChange={(e) => setNewSectorCategory(e.target.value as DossierSectorCategory)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
              >
                {(Object.keys(SECTOR_META) as DossierSectorCategory[]).map((secKey) => (
                  <option key={secKey} value={secKey}>
                    {SECTOR_META[secKey].label}
                  </option>
                ))}
              </select>
              <input
                value={newPostingUnit}
                onChange={(e) => setNewPostingUnit(e.target.value)}
                placeholder="থানা / ব্যাটালিয়ন / কর্মস্থল (ঐচ্ছিক)"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newSpeakerName}
                onChange={(e) => setNewSpeakerName(e.target.value)}
                placeholder="যিনি বিপক্ষে বলেছেন তার নাম"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <input
                value={newDistrictName}
                onChange={(e) => setNewDistrictName(e.target.value)}
                placeholder="জেলা / এলাকা"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-dashed border-slate-700 space-y-1.5">
              <label className="block text-[11px] font-bold text-amber-300">
                📸 স্ক্রিনশট আপলোড করুন (Facebook / Instagram প্রমাণ)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 3 * 1024 * 1024) {
                    alert('স্ক্রিনশট সর্বোচ্চ ৩ MB হতে হবে');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => setNewScreenshotDataUrl(String(reader.result || ''));
                  reader.readAsDataURL(file);
                }}
                className="w-full text-[11px] text-slate-300"
              />
              {newScreenshotDataUrl && (
                <img src={newScreenshotDataUrl} alt="Screenshot preview" className="w-28 h-20 object-cover rounded-lg border border-slate-700" />
              )}
            </div>
            <select
              value={newSentiment}
              onChange={(e) => setNewSentiment(e.target.value as MonitorSentiment)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
            >
              <option value="CRITICAL_OPPOSITION">🔴 বিরোধিতা / সমালোচনা</option>
              <option value="DISINFO_RUMOR">🚨 গুজব / অপপ্রচার / ডিপফেক</option>
              <option value="NEUTRAL_NEWS">📰 নিরপেক্ষ সংবাদ</option>
              <option value="SUPPORTIVE">🟢 ইতিবাচক পোস্ট</option>
            </select>
            <textarea
              required
              rows={3}
              value={newExcerpt}
              onChange={(e) => setNewExcerpt(e.target.value)}
              placeholder="পোস্টের মূল বক্তব্য বা সারসংক্ষেপ *"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />

            {newThumbUrl && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-900/70 border border-slate-800">
                <img src={newThumbUrl} alt="preview" className="w-16 h-11 object-cover rounded-lg" />
                <span className="text-[11px] text-slate-300 truncate flex-1">থাম্বনেইল অটো-যুক্ত হয়েছে</span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setFetchUrlMsg(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                বাতিল
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-xs font-black text-white">
                ✅ তারিখ অনুযায়ী সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Person Profile Dossier + Multi-Evidence + Photo PDF Modal */}
      {profileEntry && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-card rounded-2xl p-6 border border-slate-700 w-full max-w-3xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-rose-600/20 text-rose-300 border border-rose-500/30">
                  দলীয় শৃঙ্খলা ও অপপ্রচার প্রোফাইল ডসিয়ার
                </span>
                <h3 className="text-lg font-black text-white mt-1">
                  {profileEntry.speaker_name || profileEntry.source_name}
                </h3>
                <p className="text-xs text-slate-400">
                  {profileEntry.speaker_identity_bn ? `${profileEntry.speaker_identity_bn} • ` : ''}
                  {profileEntry.source_name} ({profileEntry.platform}) • 📍{' '}
                  {[
                    profileEntry.village_name_bn,
                    profileEntry.union_name_bn,
                    profileEntry.upazila_name_bn,
                    profileEntry.district_name_bn,
                    profileEntry.division_name_bn,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'অনির্ধারিত এলাকা'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportMediaDossierProfilePdf(profileEntry)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5"
                >
                  🖨️ ছবি ও প্রমাণসহ PDF
                </button>
                <button
                  type="button"
                  onClick={() => setProfileEntry(null)}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>

            {/* All Evidences List */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-amber-300 uppercase">
                সংরক্ষিত প্রমাণসমূহ ({profileEntry.evidences?.length || 1}টি)
              </h4>
              {(profileEntry.evidences && profileEntry.evidences.length > 0
                ? profileEntry.evidences
                : [
                    {
                      id: 'init',
                      date_iso: profileEntry.date_iso,
                      platform: profileEntry.platform,
                      post_url: profileEntry.post_url,
                      excerpt: profileEntry.title_or_excerpt,
                      screenshot_data_url: profileEntry.screenshot_data_url || profileEntry.thumbnail_url,
                      added_by_name: profileEntry.logged_by_name,
                      added_at: profileEntry.created_at,
                    },
                  ]
              ).map((ev, i) => (
                <div key={ev.id} className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                  <div className="flex justify-between text-[11px] text-slate-400 font-bold">
                    <span>প্রমাণ #{i + 1} • {ev.platform}</span>
                    <span>{ev.date_iso} {ev.added_by_name ? `• ${ev.added_by_name}` : ''}</span>
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">{ev.excerpt}</p>
                  {ev.post_url && (
                    <a href={ev.post_url} target="_blank" rel="noreferrer" className="text-[11px] text-cyan-300 underline block truncate">
                      {ev.post_url}
                    </a>
                  )}
                  {ev.screenshot_data_url && (
                    <img
                      src={ev.screenshot_data_url}
                      alt={`Evidence ${i + 1}`}
                      onClick={() => setZoomScreenshot(ev.screenshot_data_url || null)}
                      className="max-h-56 rounded-xl border border-slate-700 cursor-pointer"
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Append More Evidence Form */}
            <form onSubmit={handleAppendEvidence} className="p-4 rounded-xl bg-slate-900/70 border border-amber-500/30 space-y-2.5">
              <h4 className="text-xs font-black text-amber-300">+ এই ব্যক্তির বিরুদ্ধে আরও প্রমাণ / স্ক্রিনশট যোগ করুন</h4>
              <textarea
                rows={2}
                value={addEvExcerpt}
                onChange={(e) => setAddEvExcerpt(e.target.value)}
                placeholder="নতুন কী বলেছেন বা করেছেন তার বিবরণ লিখুন..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={addEvUrl}
                  onChange={(e) => setAddEvUrl(e.target.value)}
                  placeholder="পোস্ট লিংক (ঐচ্ছিক)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => setAddEvScreenshot(String(reader.result || ''));
                    reader.readAsDataURL(f);
                  }}
                  className="text-[11px] text-slate-300"
                />
              </div>
              <button
                type="submit"
                disabled={savingEv}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black"
              >
                {savingEv ? 'যোগ হচ্ছে...' : '✅ অতিরিক্ত প্রমাণ সংযুক্ত করুন'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Screenshot Preview Modal */}
      {zoomScreenshot && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomScreenshot(null)}
        >
          <div className="max-w-3xl w-full space-y-3 text-center">
            <img
              src={zoomScreenshot}
              alt="Evidence Screenshot"
              className="max-h-[82vh] mx-auto rounded-2xl border border-slate-700 shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setZoomScreenshot(null)}
              className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
