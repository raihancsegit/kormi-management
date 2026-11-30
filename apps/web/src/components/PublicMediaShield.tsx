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
  Clock
} from 'lucide-react';

export const PublicMediaShield: React.FC = () => {
  const [pressTitle, setPressTitle] = useState('');
  const [pressContent, setPressContent] = useState('');
  const [publishSuccess, setPublishSuccess] = useState(false);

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

  const handlePublishPress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pressTitle || !pressContent) return;
    setPublishSuccess(true);
    setTimeout(() => {
      setPressTitle('');
      setPressContent('');
      setPublishSuccess(false);
    }, 3000);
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
              সাইবার সেল
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            কেন্দ্রীয় আনুষ্ঠানিক প্রেস বিজ্ঞপ্তি প্রকাশ এবং প্রতিপক্ষের বিভ্রান্তিকর অপপ্রচারের বিরুদ্ধে তাৎক্ষণিক ফ্যাক্ট-চেক শিল্ড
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
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2">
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
        </div>

        {/* Right: Counter-Propaganda & Fake News Shield */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-rose-400" />
              <span>অপপ্রচার প্রতিরোধ ও ফ্যাক্ট-চেক শিল্ড</span>
            </h3>
            <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full font-bold">
              সক্রিয় ডিফেন্স
            </span>
          </div>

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
                  <button className="text-[11px] font-bold text-cyan-400 hover:underline flex items-center gap-1">
                    <Share2 className="w-3 h-3" />
                    <span>কর্মীদের মধ্যে শেয়ার নির্দেশিকা পাঠান</span>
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
