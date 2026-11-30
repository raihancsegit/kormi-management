'use client';

import React, { useState } from 'react';
import {
  Megaphone,
  ShieldCheck,
  Send,
  AlertOctagon,
  FileText,
  CheckCircle,
  Share2,
  Clock,
  Plus,
  Copy,
  Check
} from 'lucide-react';

export const PublicMediaShield: React.FC = () => {
  const [pressTitle, setPressTitle] = useState('');
  const [pressContent, setPressContent] = useState('');
  const [publishSuccess, setPublishSuccess] = useState(false);

  // New Debunk state
  const [showAddDebunk, setShowAddDebunk] = useState(false);
  const [newRumor, setNewRumor] = useState('');
  const [newFact, setNewFact] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [counterAlerts, setCounterAlerts] = useState([
    {
      id: 'c1',
      rumor: 'সামাজিক মাধ্যমে ভুয়া সার্কুলার: "কেন্দ্রীয় কমিটি আগামীকালের হরতাল স্থগিত করেছে"',
      fact: 'মিথ্যা অপপ্রচার। কেন্দ্রীয় দফতর থেকে কোনো হরতাল স্থগিত করা হয়নি। সর্বস্তরের কর্মীকে মাঠে থাকার কড়া নির্দেশ।',
      status: 'SHIELD_ACTIVE',
      published_at: '২০ মিনিট আগে'
    },
    {
      id: 'c2',
      rumor: 'বিপক্ষ দলের সাইবার সেলের মাধ্যমে জেলা সভাপতির বিরুদ্ধে ভুয়া অডিও ক্লিপ রিলিজ',
      fact: 'এআই ভয়েস ক্লোন প্রযুক্তিতে তৈরি ডিপফেক অডিও। ফরেনসিক ল্যাব টেস্টে ভুয়া প্রমাণিত।',
      status: 'DEBUNKED',
      published_at: '২ ঘণ্টা আগে'
    }
  ]);

  const [publishedPressList, setPublishedPressList] = useState([
    {
      id: 'p1',
      title: 'বগুড়ায় নেতাকর্মীদের ওপর হামলার তীব্র প্রতিবাদ ও দেশব্যাপী কেন্দ্রীয় বিক্ষোভ কর্মসূচি',
      date: 'আজ সকাল ১০:০০',
      reach: '৪৫,০০০+ তৃণমূল কর্মী'
    }
  ]);

  const handlePublishPress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pressTitle || !pressContent) return;

    const newPress = {
      id: `p-${Date.now()}`,
      title: pressTitle.trim(),
      date: 'এইমাত্র',
      reach: 'সকল সক্রিয় কর্মী ও পাবলিক পোর্টাল'
    };

    setPublishedPressList([newPress, ...publishedPressList]);
    setPublishSuccess(true);
    setPressTitle('');
    setPressContent('');

    setTimeout(() => {
      setPublishSuccess(false);
    }, 4000);
  };

  const handleAddDebunk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRumor || !newFact) return;

    const newAlert = {
      id: `c-${Date.now()}`,
      rumor: newRumor.trim(),
      fact: newFact.trim(),
      status: 'SHIELD_ACTIVE',
      published_at: 'এইমাত্র'
    };

    setCounterAlerts([newAlert, ...counterAlerts]);
    setNewRumor('');
    setNewFact('');
    setShowAddDebunk(false);
  };

  const handleCopyShare = (item: typeof counterAlerts[0]) => {
    const text = `🚨 ফ্যাক্ট-চেক সতর্কবার্তা:\n\n🔴 অপপ্রচার: ${item.rumor}\n\n🟢 দলের আনুষ্ঠানিক সত্যতা: ${item.fact}\n\n— প্রচার সেল, কর্মীশক্তি ওএস`;
    try {
      navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 3000);
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-extrabold text-white">
              পাবলিক মিডিয়া ও সাইবার কাউন্টার-শিল্ড কনসোল
            </h2>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
              সাইবার সেল v3.0
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            কেন্দ্রীয় প্রেস বিজ্ঞপ্তি প্রকাশ এবং প্রতিপক্ষের বিভ্রান্তিকর অপপ্রচারের বিরুদ্ধে তাত্ক্ষণিক ফ্যাক্ট-চেক শিল্ড
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Press Release Publisher */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>১-ক্লিকে প্রেস বিজ্ঞপ্তি প্রকাশ (প্রেস নোট)</span>
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">লাইভ পুশ</span>
          </div>

          {publishSuccess && (
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>প্রেস বিজ্ঞপ্তি সফলভাবে দেশব্যাপী তৃণমূল অ্যাপ ও পাবলিক পোর্টালে প্রকাশিত হয়েছে!</span>
            </div>
          )}

          <form onSubmit={handlePublishPress} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                বিজ্ঞপ্তির শিরোনাম:
              </label>
              <input
                type="text"
                placeholder="যেমন: বগুড়ায় নেতাকর্মীদের ওপর হামলার তীব্র প্রতিবাদ ও কেন্দ্রীয় কর্মসূচি..."
                value={pressTitle}
                onChange={(e) => setPressTitle(e.target.value)}
                className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                বিজ্ঞপ্তির বিস্তারিত বক্তব্য (রিচ-টেক্সট):
              </label>
              <textarea
                rows={5}
                placeholder="কেন্দ্রীয় সহ-দফতর সম্পাদকের স্বাক্ষরে পূর্ণাঙ্গ প্রেস রিলিজের বিবরণ লিখুন..."
                value={pressContent}
                onChange={(e) => setPressContent(e.target.value)}
                className="w-full bg-obsidian-950 border border-slate-800 rounded-xl p-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none leading-relaxed"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>দেশব্যাপী সকল কর্মীর ফোনে লাইভ ব্রডকাস্ট করুন</span>
            </button>
          </form>

          {/* Published Archive Stream */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
              সম্প্রতি প্রকাশিত প্রেস বিজ্ঞপ্তি:
            </span>
            <div className="space-y-2">
              {publishedPressList.map((p) => (
                <div
                  key={p.id}
                  className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 text-xs flex items-center justify-between"
                >
                  <div className="space-y-0.5 pr-2">
                    <p className="font-bold text-white leading-snug">{p.title}</p>
                    <span className="text-[10px] text-slate-500 font-mono">{p.date} • {p.reach}</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full shrink-0 font-bold">
                    সক্রিয়
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Counter-Propaganda & Fake News Shield */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-rose-400" />
              <span>অপপ্রচার প্রতিরোধ ও ফ্যাক্ট-চেক শিল্ড</span>
            </h3>
            <button
              onClick={() => setShowAddDebunk(!showAddDebunk)}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-xl transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন ফ্যাক্ট-চেক</span>
            </button>
          </div>

          {/* Add New Debunk Card */}
          {showAddDebunk && (
            <form onSubmit={handleAddDebunk} className="p-4 bg-obsidian-950 rounded-xl border border-slate-800 space-y-3 animate-fadeIn">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>নতুন গুজব খণ্ডন এলার্ট তৈরি</span>
              </h4>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">গুজব বা অপপ্রচার:</label>
                <input
                  type="text"
                  value={newRumor}
                  onChange={(e) => setNewRumor(e.target.value)}
                  placeholder="যেমন: সামাজিক মাধ্যমে ভুয়া অডিও ক্লিপ ছড়ানো হচ্ছে..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                  required
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">দলের আনুষ্ঠানিক সত্যতা (Fact):</label>
                <textarea
                  rows={2}
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                  placeholder="যেমন: এটি এআই দিয়ে তৈরি ভুয়া ক্লিপ, ফরেনসিকে প্রমাণিত..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500 resize-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDebunk(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-xl"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-md"
                >
                  প্রকাশ করুন
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3.5">
            {counterAlerts.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-obsidian-950 border border-slate-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full">
                    অপপ্রচার ফ্ল্যাগ
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">{item.published_at}</span>
                </div>

                <div className="text-xs text-rose-200 font-semibold">
                  🔴 {item.rumor}
                </div>

                <div className="text-xs text-emerald-300 bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 leading-relaxed">
                  🟢 <strong>দলের আনুষ্ঠানিক সত্যতা:</strong> {item.fact}
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    onClick={() => handleCopyShare(item)}
                    className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 transition-all"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">কপি সম্পন্ন! সোশ্যাল মিডিয়ায় শেয়ার করুন</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>শেয়ার টেক্সট কপি করুন</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
