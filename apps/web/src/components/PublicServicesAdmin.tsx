'use client';

import React, { useState, useEffect } from 'react';
import {
  CadreUser,
  CalendarEventItem,
  HumanitarianAidRequest,
  PartyNoticeDocItem,
  PartyPollItem,
  YouthOpportunityItem
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';

interface PublicServicesAdminProps {
  currentUser: CadreUser;
}

type AdminSubTab = 'polls' | 'notices' | 'aid' | 'calendar' | 'jobs_lb';

export const PublicServicesAdmin: React.FC<PublicServicesAdminProps> = ({ currentUser }) => {
  const [subTab, setSubTab] = useState<AdminSubTab>('polls');
  const [polls, setPolls] = useState<PartyPollItem[]>([]);
  const [notices, setNotices] = useState<PartyNoticeDocItem[]>([]);
  const [aidList, setAidList] = useState<HumanitarianAidRequest[]>([]);
  const [calendar, setCalendar] = useState<CalendarEventItem[]>([]);
  const [jobs, setJobs] = useState<YouthOpportunityItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [jobsPage, setJobsPage] = useState(1);

  // Forms
  const [pollQ, setPollQ] = useState('');
  const [pollOpts, setPollOpts] = useState('সকাল ৯টা, বিকাল ৩টা, সন্ধ্যা ৬টা');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [calTitle, setCalTitle] = useState('');
  const [calDate, setCalDate] = useState('');
  const [calLoc, setCalLoc] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobOrg, setJobOrg] = useState('');
  const [jobLink, setJobLink] = useState('');
  const [toast, setToast] = useState('');

  const loadAll = async () => {
    const [p, n, a, c, j, lb] = await Promise.all([
      api.getPolls(),
      api.getNotices(),
      api.getAidRequests(),
      api.getCalendarEvents(),
      api.getYouthOpportunities(),
      api.getLeaderboard()
    ]);
    setPolls(p);
    setNotices(n);
    setAidList(a);
    setCalendar(c);
    setJobs(j);
    setLeaderboard(lb);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleCreatePoll = async () => {
    const opts = pollOpts
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!pollQ.trim() || opts.length < 2) return;
    const created = await api.createPoll({
      question_bn: pollQ.trim(),
      scope_bn: 'সারাদেশ • সকল কর্মী',
      options_bn: opts,
      created_by_name: currentUser.full_name
    });
    setPolls((prev) => [created, ...prev]);
    setPollQ('');
    flash('✅ নতুন দলীয় পোল প্রকাশিত হয়েছে এবং সবার বেল আইকনে নোটিফিকেশন গেছে!');
  };

  const handleCreateNotice = async () => {
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    const created = await api.createNotice({
      title_bn: noticeTitle.trim(),
      category: 'PRESS_RELEASE',
      summary_bn: noticeBody.trim().slice(0, 100),
      full_body_bn: noticeBody.trim(),
      issued_by_bn: `${currentUser.full_name} • ${currentUser.designation_bn || 'কেন্দ্রীয় দপ্তর'}`
    });
    setNotices((prev) => [created, ...prev]);
    setNoticeTitle('');
    setNoticeBody('');
    flash('✅ অফিসিয়াল বিজ্ঞপ্তি প্রকাশিত ও সবার কাছে নোটিফিকেশন পাঠানো হয়েছে!');
  };

  const handleAidDecision = async (id: string, status: HumanitarianAidRequest['status']) => {
    const updated = await api.updateAidStatus(id, status);
    if (updated) {
      setAidList((prev) => prev.map((x) => (x.id === id ? updated : x)));
      flash(`✅ মানবিক সহায়তা আবেদন '${status}' করা হয়েছে এবং আবেদনকারীকে জানানো হয়েছে!`);
    }
  };

  const handleCreateCalendar = async () => {
    if (!calTitle.trim() || !calDate.trim()) return;
    const created = await api.createCalendarEvent({
      title_bn: calTitle.trim(),
      date_bn: calDate.trim(),
      time_bn: 'সকাল ১০:০০',
      location_bn: calLoc.trim() || 'সকল ওয়ার্ড ও ইউনিয়ন কার্যালয়',
      event_kind: 'PARTY_MEETING',
      description_bn: calTitle.trim()
    });
    setCalendar((prev) => [created, ...prev]);
    setCalTitle('');
    setCalDate('');
    setCalLoc('');
    flash('✅ নতুন ইভেন্ট ক্যালেন্ডারে যুক্ত ও সবার কাছে নোটিফিকেশন পাঠানো হয়েছে!');
  };

  const handleCreateJob = async () => {
    if (!jobTitle.trim()) return;
    const created = await api.createYouthOpportunity({
      title_bn: jobTitle.trim(),
      category: 'IT_SKILL_TRAINING',
      organization_bn: jobOrg.trim() || 'যুব ও ছাত্রলীগ হেল্প ডেস্ক',
      deadline_bn: 'চলমান',
      details_bn: jobTitle.trim(),
      contact_or_link: jobLink.trim() || '01711000001'
    });
    setJobs((prev) => [created, ...prev]);
    setJobTitle('');
    setJobOrg('');
    setJobLink('');
    flash('✅ নতুন কর্মসংস্থান/স্কিল তথ্য প্রকাশিত হয়েছে!');
  };

  const PAGE_SIZE = 6;
  const activeItemsCount =
    subTab === 'polls'
      ? polls.length
      : subTab === 'notices'
      ? notices.length
      : subTab === 'aid'
      ? aidList.length
      : subTab === 'calendar'
      ? calendar.length
      : leaderboard.length;
  const totalPages = Math.max(1, Math.ceil(activeItemsCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-obsidian-900 border border-slate-800 rounded-2xl p-4">
        <div>
          <h2 className="text-base font-black text-white whitespace-nowrap">
            🏛️ পোল, অফিসিয়াল নোটিশ, মানবিক ত্রাণ, ক্যালেন্ডার ও সেরা কর্মী (v1.0)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            গ্রাম থেকে কেন্দ্র — সকল কর্মী ও সাধারণ মানুষের প্রতিদিনের নাগরিক ও সাংগঠনিক সেবা নিয়ন্ত্রণ কেন্দ্র
          </p>
        </div>
        {toast && (
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>

      {/* Single-Line Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'polls', label: `🗳️ দলীয় পোল (${polls.length})` },
            { id: 'notices', label: `📚 নোটিশ ও লাইব্রেরি (${notices.length})` },
            { id: 'aid', label: `🤝 মানবিক ত্রাণ (${aidList.length})` },
            { id: 'calendar', label: `📅 ক্যালেন্ডার (${calendar.length})` },
            { id: 'jobs_lb', label: `🏆 লিডারবোর্ড ও চাকরি` }
          ] as { id: AdminSubTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setSubTab(t.id);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 border transition-all ${
              subTab === t.id
                ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                : 'bg-obsidian-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. LIVE POLLS */}
      {subTab === 'polls' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">নতুন দলীয় পোল তৈরি করুন</h3>
            <textarea
              value={pollQ}
              onChange={(e) => setPollQ(e.target.value)}
              placeholder="পোলের প্রশ্ন লিখুন..."
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white min-h-[75px]"
            />
            <input
              value={pollOpts}
              onChange={(e) => setPollOpts(e.target.value)}
              placeholder="অপশনগুলো কমা (,) দিয়ে লিখুন"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              onClick={handleCreatePoll}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
            >
              পোল প্রকাশ ও বেল অ্যালার্ট পাঠান
            </button>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {polls.slice(startIdx, startIdx + PAGE_SIZE).map((p) => {
              const total = p.votes_by_option.reduce((a, b) => a + b, 0) || 1;
              return (
                <div key={p.id} className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white">{p.question_bn}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 whitespace-nowrap shrink-0">
                      মোট ভোট: {p.votes_by_option.reduce((a, b) => a + b, 0)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {p.options_bn.map((opt, idx) => {
                      const v = p.votes_by_option[idx] || 0;
                      const pct = Math.round((v / total) * 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-300 font-semibold">
                            <span>{opt}</span>
                            <span className="font-mono text-emerald-400">
                              {v} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. OFFICIAL NOTICES & LIBRARY */}
      {subTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">নতুন প্রেস বিজ্ঞপ্তি / নোটিশ</h3>
            <input
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="বিজ্ঞপ্তির শিরোনাম"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <textarea
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="বিস্তারিত বিবরণ লিখুন..."
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white min-h-[110px]"
            />
            <button
              onClick={handleCreateNotice}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
            >
              বিজ্ঞপ্তি প্রকাশ করুন
            </button>
          </div>
          <div className="lg:col-span-2 space-y-3">
            {notices.slice(startIdx, startIdx + PAGE_SIZE).map((doc) => (
              <div key={doc.id} className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white">{doc.title_bn}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 whitespace-nowrap shrink-0">
                    {doc.published_at}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1.5 whitespace-pre-line">{doc.full_body_bn}</p>
                <div className="text-[10px] text-emerald-400 font-bold mt-2">{doc.issued_by_bn}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. HUMANITARIAN AID REQUESTS */}
      {subTab === 'aid' && (
        <div className="space-y-3">
          {aidList.slice(startIdx, startIdx + PAGE_SIZE).map((aid) => (
            <div
              key={aid.id}
              className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1 flex-1 min-w-[240px]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-white">{aid.applicant_name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 whitespace-nowrap">
                    ৳{aid.amount_needed_bdt.toLocaleString()}
                  </span>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap ${
                      aid.status === 'DELIVERED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : aid.status === 'APPROVED'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {aid.status}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{aid.description_bn}</p>
                <div className="text-[11px] text-slate-400">
                  📍 {aid.unit_name_bn} • 📱 {aid.applicant_phone} • {aid.created_at}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {aid.status !== 'APPROVED' && aid.status !== 'DELIVERED' && (
                  <button
                    onClick={() => handleAidDecision(aid.id, 'APPROVED')}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap"
                  >
                    ✓ অনুমোদন
                  </button>
                )}
                {aid.status !== 'DELIVERED' && (
                  <button
                    onClick={() => handleAidDecision(aid.id, 'DELIVERED')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap"
                  >
                    💰 হস্তান্তর সম্পন্ন
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. PARTY CALENDAR */}
      {subTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">নতুন কর্মসূচি / দিবস যোগ করুন</h3>
            <input
              value={calTitle}
              onChange={(e) => setCalTitle(e.target.value)}
              placeholder="কর্মসূচির নাম"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              value={calDate}
              onChange={(e) => setCalDate(e.target.value)}
              placeholder="তারিখ (যেমন: আগামী সোমবার)"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              value={calLoc}
              onChange={(e) => setCalLoc(e.target.value)}
              placeholder="স্থান"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              onClick={handleCreateCalendar}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
            >
              ক্যালেন্ডারে যুক্ত করুন
            </button>
          </div>
          <div className="lg:col-span-2 space-y-3">
            {calendar.slice(startIdx, startIdx + PAGE_SIZE).map((ev) => (
              <div
                key={ev.id}
                className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-black text-white">{ev.title_bn}</div>
                  <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
                    📅 {ev.date_bn} • 🕒 {ev.time_bn} • 📍 {ev.location_bn}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{ev.description_bn}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black whitespace-nowrap shrink-0">
                  ✅ {ev.rsvp_user_ids.length} জন যাবেন
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. LEADERBOARD & YOUTH JOBS */}
      {subTab === 'jobs_lb' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">🏆 মাসিক শীর্ষ সক্রিয় কর্মী লিডারবোর্ড</h3>
            <div className="space-y-2">
              {leaderboard.slice(startIdx, startIdx + PAGE_SIZE).map((row) => (
                <div
                  key={row.id}
                  className="bg-obsidian-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-300 font-black text-xs flex items-center justify-center shrink-0">
                      #{row.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">{row.full_name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {row.unit_name_bn} • রেফারেল: {row.referrals_count}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-300 whitespace-nowrap shrink-0">
                    🏅 {row.loyalty_points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-obsidian-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">💼 তরুণ চাকরি, স্কিল ও প্রবাসী হেল্প পোস্ট করুন</h3>
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="বিজ্ঞপ্তি বা ট্রেনিংয়ের শিরোনাম"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={jobOrg}
                onChange={(e) => setJobOrg(e.target.value)}
                placeholder="প্রতিষ্ঠান / সেল"
                className="bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                value={jobLink}
                onChange={(e) => setJobLink(e.target.value)}
                placeholder="ফোন নম্বর বা লিংক"
                className="bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              onClick={handleCreateJob}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
            >
              তথ্য প্রকাশ করুন
            </button>
            <div className="space-y-2 pt-2">
              {jobs.slice((jobsPage - 1) * 5, jobsPage * 5).map((j) => (
                <div key={j.id} className="bg-obsidian-950 border border-slate-800 rounded-xl p-2.5">
                  <div className="text-xs font-bold text-white">{j.title_bn}</div>
                  <div className="text-[10px] text-emerald-400 mt-0.5">
                    {j.organization_bn} • শেষ তারিখ: {j.deadline_bn} • {j.contact_or_link}
                  </div>
                </div>
              ))}
            </div>
            {jobs.length > 0 && (
              <div className="rounded-xl overflow-hidden border border-slate-800">
                <PaginationBar
                  currentPage={jobsPage}
                  totalItems={jobs.length}
                  pageSize={5}
                  onPageChange={setJobsPage}
                  itemLabelBn="টি বিজ্ঞপ্তি"
                />
              </div>
            )}
          </div>
        </div>
      )}

      <PaginationBar
        currentPage={safePage}
        totalItems={activeItemsCount}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
};
