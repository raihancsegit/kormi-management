'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Activity,
  ShieldAlert,
  Vote,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  MapPin,
  CheckCircle2,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { DashboardKPIs, GeoUnit, AdverseDossier, FieldTaskReport, CadreUser } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';
import type { WebTabType } from './Sidebar';

interface OverviewCockpitProps {
  kpis: DashboardKPIs;
  divisions: GeoUnit[];
  recentDossiers: AdverseDossier[];
  fieldTasks: FieldTaskReport[];
  pendingApprovalCount?: number;
  currentUser?: CadreUser;
  onNavigateToDossier: (dossierId: string) => void;
  onNavigateToCadres: () => void;
  onNavigateTab?: (tab: WebTabType) => void;
}

export const OverviewCockpit: React.FC<OverviewCockpitProps> = ({
  kpis,
  divisions,
  recentDossiers,
  fieldTasks,
  pendingApprovalCount = 0,
  currentUser,
  onNavigateToDossier,
  onNavigateToCadres,
  onNavigateTab,
}) => {
  const [dossierPage, setDossierPage] = useState(1);
  const [taskPage, setTaskPage] = useState(1);
  const [briefing, setBriefing] = useState<Awaited<ReturnType<typeof api.getDailyBriefing>>>(null);

  useEffect(() => {
    api.getDailyBriefing(currentUser?.id || 'user-001').then((res) => {
      if (res) setBriefing(res);
    });
  }, [currentUser?.id, pendingApprovalCount]);
  const DOSSIER_PAGE_SIZE = 4;
  const TASK_PAGE_SIZE = 4;

  const openCriticalDossiers = recentDossiers.filter(
    (d) =>
      (d.severity === 'CRITICAL_EMERGENCY' || d.severity === 'HIGH') &&
      d.status !== 'ACTION_TAKEN' &&
      d.status !== 'DISMISSED'
  );
  const topCritical = openCriticalDossiers[0] || recentDossiers[0];
  const dynamicMaxDivCadres = Math.max(1, ...divisions.map((d) => d.cadre_count || 0));

  return (
    <div className="space-y-6">
      {/* Daily Morning Briefing Card */}
      {briefing && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-950/70 via-obsidian-900 to-amber-950/30 border border-emerald-500/35 shadow-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-black text-white">
                ☀️ আজকের দৈনিক সারসংক্ষেপ (Daily Briefing)
              </h2>
              <p className="text-xs text-emerald-300 font-semibold">
                📍 এখতিয়ারভুক্ত এলাকা: {briefing.area_label_bn}
              </p>
            </div>
            {briefing.top_performer && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200 font-bold">
                🏆 শীর্ষ কর্মী: {briefing.top_performer.full_name} ({briefing.top_performer.loyalty_points} পয়েন্ট)
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigateTab?.('cadres')}
              className="text-left rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-emerald-500/50 p-3 transition cursor-pointer"
            >
              <div className="text-[10px] text-slate-400 font-bold">🟢 এখন অনলাইনে</div>
              <div className="text-lg font-black text-emerald-400 mt-0.5">{briefing.online_now} জন</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab?.('cadres')}
              className="text-left rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-cyan-500/50 p-3 transition cursor-pointer"
            >
              <div className="text-[10px] text-slate-400 font-bold">🆕 ২৪ ঘণ্টায় নতুন কর্মী</div>
              <div className="text-lg font-black text-cyan-300 mt-0.5">+{briefing.new_cadres_24h} জন</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab?.('cadres')}
              className="text-left rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-amber-500/50 p-3 transition cursor-pointer"
            >
              <div className="text-[10px] text-slate-400 font-bold">⏳ অনুমোদন বাকি</div>
              <div className="text-lg font-black text-amber-300 mt-0.5">{briefing.pending_approvals} জন</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab?.('dossiers')}
              className="text-left rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-rose-500/50 p-3 transition cursor-pointer"
            >
              <div className="text-[10px] text-slate-400 font-bold">🚨 ২৪ ঘণ্টায় নতুন রিপোর্ট</div>
              <div className="text-lg font-black text-rose-400 mt-0.5">{briefing.new_dossiers_24h}টি</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab?.('gismap')}
              className="text-left rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-orange-500/50 p-3 col-span-2 sm:col-span-1 transition cursor-pointer"
            >
              <div className="text-[10px] text-slate-400 font-bold">⚠️ সর্বাধিক রিপোর্টেড এলাকা</div>
              <div className="text-xs font-black text-orange-300 mt-1 truncate">{briefing.top_alert_area}</div>
            </button>
          </div>
        </div>
      )}

      {/* Live Pending Cadre Signup Requests Banner */}
      {pendingApprovalCount > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/80 via-slate-900 to-slate-900 border border-amber-500/50 flex flex-wrap items-center justify-between gap-3 shadow-xl shadow-amber-950/20">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Users className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white flex items-center gap-2">
                <span>⏳ নতুন কর্মী সাইনআপ আবেদন: {pendingApprovalCount} জন অনুমোদনের অপেক্ষায়!</span>
                <span className="text-[10px] bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full font-black">
                  নতুন রিকোয়েস্ট
                </span>
              </div>
              <p className="text-xs text-amber-200/80 mt-0.5">
                মোবাইল অ্যাপ বা ওয়েব থেকে নতুন কর্মী নিবন্ধন রিকোয়েস্ট এসেছে — যাচাই করে অ্যাপ্রুভ বা বাতিল করুন।
              </p>
            </div>
          </div>
          <button
            onClick={onNavigateToCadres}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all shadow-md shrink-0"
          >
            এখনই অ্যাপ্রুভ করুন →
          </button>
        </div>
      )}

      {/* Red Alert Banner if real live critical cases exist */}
      {kpis.critical_red_alerts > 0 && topCritical && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/80 via-slate-900 to-slate-900 border border-rose-500/40 flex items-center justify-between shadow-xl shadow-rose-950/20">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white flex items-center gap-2">
                <span>জরুরি ভিজিলেন্স সতর্কতা: {kpis.critical_red_alerts}টি লাইভ জরুরি রিপোর্ট/অ্যালার্ট অপেক্ষমাণ!</span>
                <span className="text-[10px] bg-rose-500 text-white px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                  Action Required
                </span>
              </div>
              <p className="text-xs text-rose-200/80 mt-0.5">
                সর্বশেষ কেস #{topCritical.case_number}: {topCritical.accused_person_name} — {topCritical.incident_location} ({topCritical.incident_type})
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateToDossier(topCritical.id)}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/30 shrink-0"
          >
            কেস ফাইল ইনস্পেক্ট করুন
          </button>
        </div>
      )}

      {/* 4 Global LIVE Computed KPI Cards (ZERO STATIC NUMBERS!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Cadres */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('cadres')}
          className="text-left glass-card glass-card-hover p-5 rounded-2xl transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">মোট নিবন্ধিত কর্মী</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">
              {kpis.total_cadres.toLocaleString()} জন
            </span>
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-0.5 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3 h-3" />
              {kpis.cadre_growth_pct}% অনুমোদিত
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            লাইভ ডেটাবেজে সক্রিয় ও অনুমোদিত: {kpis.online_cadres_count.toLocaleString()} জন →
          </p>
        </button>

        {/* Card 2: Live Field Programs */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('feed')}
          className="text-left glass-card glass-card-hover p-5 rounded-2xl transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">লাইভ ফিল্ড রিপোর্ট ও ইভেন্ট</span>
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">
              {kpis.active_today_programs.toLocaleString()}টি
            </span>
            <span className="text-xs font-bold text-cyan-400 flex items-center gap-0.5 bg-cyan-500/10 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              রিয়েল-টাইম ডেটা
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            মোট জমা হওয়া GPS রিপোর্ট ও QR ইভেন্ট সংখ্যা →
          </p>
        </button>

        {/* Card 3: Pending Dossiers */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('dossiers')}
          className="text-left glass-card glass-card-hover p-5 rounded-2xl transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">অভিযোগ ও অন্তর্ঘাত ডসিয়ার</span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">
              {kpis.pending_dossiers}টি পেন্ডিং
            </span>
            <span className="text-xs font-bold text-rose-400 flex items-center gap-0.5 bg-rose-500/10 px-2 py-0.5 rounded-full">
              {kpis.critical_red_alerts}টি রেড অ্যালার্ট
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            অমীমাংসিত অভিযোগ ও সক্রিয় SOS অ্যালার্ট →
          </p>
        </button>

        {/* Card 4: Live Booth & E-10 Tracking */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('tally')}
          className="text-left glass-card glass-card-hover p-5 rounded-2xl transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">বুথ টার্নআউট ও E-10 ট্যালি</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Vote className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">
              {kpis.booth_readiness_pct}%
            </span>
            <span className="text-xs font-bold text-amber-400 flex items-center gap-0.5 bg-amber-500/10 px-2 py-0.5 rounded-full">
              {kpis.total_booths.toLocaleString()} এন্ট্রি
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            জমা দেওয়া লাইভ বুথ পরিবার ও কেন্দ্র ফলাফল →
          </p>
        </button>
      </div>

      {/* Quick Navigation Strip for Core Modules */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab?.('detention')}
          className="glass-card glass-card-hover p-3.5 rounded-2xl border border-amber-500/30 text-left cursor-pointer transition-all"
        >
          <p className="text-[11px] text-amber-300 font-bold">🏛️ কারাবন্দি ও পুনঃগ্রেপ্তার</p>
          <p className="text-xs text-slate-300 mt-1">তালিকা, রিমান্ড ও জেলা ফিল্টার →</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.('martyrs')}
          className="glass-card glass-card-hover p-3.5 rounded-2xl border border-rose-500/30 text-left cursor-pointer transition-all"
        >
          <p className="text-[11px] text-rose-300 font-bold">🕊️ শহীদ ও নিহত তালিকা</p>
          <p className="text-xs text-slate-300 mt-1">জেলা-ভিত্তিক ও প্রোফাইল কার্ড →</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.('media')}
          className="glass-card glass-card-hover p-3.5 rounded-2xl border border-cyan-500/30 text-left cursor-pointer transition-all"
        >
          <p className="text-[11px] text-cyan-300 font-bold">📢 সোশ্যাল মিডিয়া ট্র্যাকার</p>
          <p className="text-xs text-slate-300 mt-1">লাইভ স্ক্যান ও ব্রিফিং →</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.('partyops')}
          className="glass-card glass-card-hover p-3.5 rounded-2xl border border-emerald-500/30 text-left cursor-pointer transition-all"
        >
          <p className="text-[11px] text-emerald-300 font-bold">✨ ফান্ড, রক্ত ও QR অপস</p>
          <p className="text-xs text-slate-300 mt-1">তহবিল, ব্লাড SOS ও জরিপ →</p>
        </button>
      </div>

      {/* Main Grid: Division Performance Matrix & Recent Dossiers Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: 8 Divisions Live Performance */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <span>বিভাগভিত্তিক নিবন্ধিত কর্মী সংখ্যা (লাইভ)</span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">৮টি বিভাগ</span>
              </h2>
              <p className="text-xs text-slate-400">
                সর্বমোট {kpis.total_cadres} জন নিবন্ধিত কর্মীর বিভাগভিত্তিক বাস্তব হিসাব
              </p>
            </div>
            <button
              onClick={onNavigateToCadres}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
            >
              <span>বিস্তারিত ডিরেক্টরি</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
            {divisions.map((div) => {
              const maxCadres = dynamicMaxDivCadres;
              const pct = Math.min(100, Math.round(((div.cadre_count || 0) / maxCadres) * 100));
              const isHigh = div.activity_level === 'high';
              const isMedium = div.activity_level === 'medium';
              return (
                <div
                  key={div.id}
                  className="p-3.5 rounded-xl bg-obsidian-950/90 border border-slate-800/80 hover:border-slate-700 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isHigh ? 'bg-emerald-400' : isMedium ? 'bg-amber-400' : 'bg-rose-400'
                        }`}
                      />
                      <span className="text-xs font-bold text-white">
                        {div.bn_name} বিভাগ ({div.name})
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-300">
                      {(div.cadre_count || 0).toLocaleString()} জন
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isHigh ? 'bg-emerald-500' : isMedium ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      স্ট্যাটাস: <strong className={isHigh ? 'text-emerald-400' : isMedium ? 'text-amber-400' : 'text-rose-400'}>
                        {isHigh ? '🟢 অত্যন্ত সক্রিয়' : isMedium ? '🟡 সন্তোষজনক' : '🔴 অতিরিক্ত নজর প্রয়োজন'}
                      </strong>
                    </span>
                    <span className="font-mono text-slate-500">{pct}% স্কোর</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 1 Col: Recent Whistleblower Dossiers */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>সাম্প্রতিক ডসিয়ার ফিড</span>
            </h2>
            <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full font-bold">
              গোপন সেল
            </span>
          </div>

          <div className="space-y-3">
            {recentDossiers
              .slice((dossierPage - 1) * DOSSIER_PAGE_SIZE, dossierPage * DOSSIER_PAGE_SIZE)
              .map((dos) => {
              const isCrit = dos.severity === 'CRITICAL_EMERGENCY';
              return (
                <div
                  key={dos.id}
                  onClick={() => onNavigateToDossier(dos.id)}
                  className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800 hover:border-rose-500/40 cursor-pointer transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-rose-400 group-hover:text-rose-300">
                      {dos.case_number}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        isCrit ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {isCrit ? 'রেড অ্যালার্ট' : 'তদন্তাধীন'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-100 line-clamp-1">
                      {dos.accused_person_name}
                    </h3>
                    <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                      {dos.incident_type}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {dos.unit_name_bn}
                    </span>
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold group-hover:underline">
                      ইনস্পেক্ট <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {recentDossiers.length > DOSSIER_PAGE_SIZE && (
            <div className="rounded-xl overflow-hidden border border-slate-800">
              <PaginationBar
                currentPage={dossierPage}
                totalItems={recentDossiers.length}
                pageSize={DOSSIER_PAGE_SIZE}
                onPageChange={setDossierPage}
                itemLabelBn="টি ডসিয়ার"
                compact
              />
            </div>
          )}
        </div>
      </div>

      {/* Field Activity Live Stream Preview */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>মাঠের লাইভ কর্মসূচি ও জিপিএস ক্যামেরা স্ট্রিম</span>
            </h2>
            <p className="text-xs text-slate-400">
              তৃণমূল কর্মীদের পাঠানো লাইভ উঠান বৈঠক, গণসংযোগ ও ফটো প্রুফ
            </p>
          </div>
          <span className="text-xs font-bold text-cyan-400 font-mono">
            রিয়েল-টাইম সিঙ্ক
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fieldTasks
            .slice((taskPage - 1) * TASK_PAGE_SIZE, taskPage * TASK_PAGE_SIZE)
            .map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-4 p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800/80"
            >
              {task.photo_url ? (
                <img
                  src={task.photo_url}
                  alt={task.notes}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-700"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl shrink-0 border border-slate-700 bg-slate-900/70 flex items-center justify-center text-cyan-400 text-xs font-bold">
                  🎙️
                </div>
              )}
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full">
                    {task.task_type === 'MEETING_UTTHAN' ? 'উঠান বৈঠক' : 'ডোর-টু-ডোর'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {task.timestamp}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-200 truncate">
                  {task.notes}
                </h4>
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="truncate">কর্মী: <strong className="text-slate-300">{task.cadre_name}</strong></span>
                  <span>উপস্থিতি: <strong className="text-emerald-400">{task.attendees_count} জন</strong></span>
                </div>
                {task.voice_note_data_url && (
                  <div className="pt-1.5">
                    <p className="text-[10px] font-bold text-cyan-400 mb-1">
                      🎙️ মাঠ কর্মীর ভয়েস রিপোর্ট {task.voice_note_duration_sec ? `(${task.voice_note_duration_sec}s)` : ''}
                    </p>
                    <audio controls src={task.voice_note_data_url} className="w-full h-8" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        {fieldTasks.length > 0 && (
          <div className="rounded-xl overflow-hidden border border-slate-800">
            <PaginationBar
              currentPage={taskPage}
              totalItems={fieldTasks.length}
              pageSize={TASK_PAGE_SIZE}
              onPageChange={setTaskPage}
              itemLabelBn="টি কর্মসূচি"
            />
          </div>
        )}
      </div>
    </div>
  );
};
