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
  Check,
  Activity,
  Radio,
  FileCheck2,
  Upload,
  AlertTriangle,
  Flame,
  Volume2,
  Cpu,
  Sparkles
} from 'lucide-react';

interface DeepfakeAnalysis {
  id: string;
  title: string;
  media_type: 'audio' | 'video';
  target_person: string;
  synthetic_confidence: number;
  engine_signature: string;
  analyzed_at: string;
  status: 'CONFIRMED_DEEPFAKE' | 'AUTHENTIC' | 'SUSPICIOUS';
  forensic_notes: string;
  debunk_statement: string;
}

export const PublicMediaShield: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'press' | 'debunk' | 'deepfake'>('press');

  // Press Release state
  const [pressTitle, setPressTitle] = useState('');
  const [pressContent, setPressContent] = useState('');
  const [publishSuccess, setPublishSuccess] = useState(false);

  // Debunk state
  const [showAddDebunk, setShowAddDebunk] = useState(false);
  const [newRumor, setNewRumor] = useState('');
  const [newFact, setNewFact] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Deepfake Lab state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [selectedAnalysis, setSelectedAnalysis] = useState<DeepfakeAnalysis | null>(null);
  const [copiedCertificate, setCopiedCertificate] = useState(false);

  const [counterAlerts, setCounterAlerts] = useState([
    {
      id: 'c1',
      rumor: 'সামাজিক মাধ্যমে ভুয়া সার্কুলার: "কেন্দ্রীয় কমিটি আগামীকালের ঘোষিত বিক্ষোভ স্থগিত করেছে"',
      fact: 'সম্পূর্ণ অসত্য অপপ্রচার। কেন্দ্রীয় দফতর থেকে কোনো কর্মসূচি স্থগিত করা হয়নি। সর্বস্তরের নেতাকর্মীদের মাঠে উপস্থিত থাকার কঠোর নির্দেশনা বহাল।',
      status: 'SHIELD_ACTIVE',
      published_at: '২০ মিনিট আগে'
    },
    {
      id: 'c2',
      rumor: 'বিপক্ষ দলের সাইবার উইং কর্তৃক ভাইরাল করা অডিও: "উপজেলা চেয়ারম্যান প্রার্থীর পদত্যাগ ফোনালাপ"',
      fact: 'এআই ভয়েস ক্লোনিং (ElevenLabs) প্রযুক্তিতে তৈরি সম্পূর্ণ নকল অডিও ক্লিপ। দলের সাইবার সেল ফরেনসিক টেস্টে ৯৮.৪% ডিপফেক হিসেবে প্রমাণিত।',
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
    },
    {
      id: 'p2',
      title: 'ভোটকেন্দ্র ও বুথ কমিটি নেতাকর্মীদের জন্য জরুরি নির্বাচনী আচরণবিধি ও সুরক্ষা নির্দেশিকা',
      date: 'গতকাল রাত ০৯:৩০',
      reach: '৬৫,০০০+ মাঠ সংগঠক'
    }
  ]);

  const [deepfakeCases, setDeepfakeCases] = useState<DeepfakeAnalysis[]>([
    {
      id: 'df-1',
      title: 'কথিত ফাঁস হওয়া ফোনালাপ: "নির্বাচন বর্জন ও বিরোধী দলের সাথে গোপন সমঝোতা বৈঠক"',
      media_type: 'audio',
      target_person: 'কেন্দ্রীয় মহাসচিব মহোদয়',
      synthetic_confidence: 98.7,
      engine_signature: 'ElevenLabs Voice Engine / Neural VALL-E Artifacts',
      analyzed_at: 'আজ দুপুর ১২:১৫',
      status: 'CONFIRMED_DEEPFAKE',
      forensic_notes: 'মানুষের স্বাভাবিক নিঃশ্বাসের শব্দ অনুপস্থিত; স্পেকট্রাল ফ্রিকোয়েন্সিতে ৮kHz রোবোটিক হারমোনিক আর্টফ্যাক্ট ও ফ্ল্যাট পিচ ভেরিয়েশন শনাক্ত হয়েছে।',
      debunk_statement: 'উক্ত অডিও ক্লিপটি কৃত্রিম বুদ্ধিমত্তা (AI) দিয়ে তৈরি সম্পূর্ণ কৃত্রিম ও ভুয়া। মহাসচিব মহোদয়ের স্বাভাবিক কণ্ঠের বায়োমেট্রিক নমুনার সাথে এর মিল নেই। আইনগত ব্যবস্থা নেওয়া হচ্ছে।'
    },
    {
      id: 'df-2',
      title: 'ভাইরাল ভিডিও ক্লিপ: "প্রেস ব্রিফিংয়ে দলের নীতি নির্ধারকের পদত্যাগের ভুয়া ঘোষণা"',
      media_type: 'video',
      target_person: 'দলের স্থায়ী কমিটির সদস্য',
      synthetic_confidence: 96.4,
      engine_signature: 'FaceSwap-GAN / DeepFaceLive Blend Boundary',
      analyzed_at: 'গতকাল রাত ১১:০০',
      status: 'CONFIRMED_DEEPFAKE',
      forensic_notes: 'চোখের পলক ফেলার হার স্বাভাবিক মানুষের চেয়ে ৬০% কম; মুখমণ্ডলের সীমান্তে ভিডিও পিক্সেল অসামঞ্জস্য ও ব্লার ইফেক্ট শনাক্ত।',
      debunk_statement: 'ভিডিওটি রাজনৈতিক উদ্দেশ্যে ডিপফেক প্রযুক্তি ব্যবহার করে তৈরি করা হয়েছে। দল এই অপপ্রচারের বিরুদ্ধে ডিজিটাল নিরাপত্তা ও সাইবার ট্রাইব্যুনালে অভিযোগ দায়ের করেছে।'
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
    const text = `🚨 ফ্যাক্ট-চেক ও অপপ্রচার সতর্কতা:\n\n🔴 অপপ্রচার: ${item.rumor}\n\n🟢 দলের আনুষ্ঠানিক সত্যতা: ${item.fact}\n\n— প্রচার ও মিডিয়া সেল, কর্মীশক্তি ওএস`;
    try {
      navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 3000);
    } catch (e) {
      // ignore
    }
  };

  const handleRunDeepfakeAnalysis = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);

    setTimeout(() => {
      const simulated: DeepfakeAnalysis = {
        id: `df-${Date.now()}`,
        title: customAudioUrl ? `সংযুক্ত মিডিয়া বিশ্লেষণ: "${customAudioUrl.substring(0, 40)}..."` : 'ফাঁস হওয়া কথিত কল রেকর্ড ক্লিপ-৩',
        media_type: 'audio',
        target_person: 'জেলা সভাপতি ও প্রার্থী',
        synthetic_confidence: 97.8,
        engine_signature: 'Synthetic Neural Vocoder / Resemble-AI Clone Match',
        analyzed_at: 'এইমাত্র',
        status: 'CONFIRMED_DEEPFAKE',
        forensic_notes: 'ভয়েস বর্ণালীতে কৃত্রিম ফ্রিকোয়েন্সি পিক ও নয়েজ ফিল্টারিং গ্যাপ স্পষ্ট। আসল ব্যক্তির পিচ কম্পাঙ্কের সাথে অমিল।',
        debunk_statement: 'ফরেনসিক সাইবার অডিট রিপোর্ট অনুযায়ী এটি ১০০% ডিপফেক ক্লোন অডিও। নির্বাচনকে প্রভাবিত করতে এটি তৈরি করা হয়েছে।'
      };

      setDeepfakeCases([simulated, ...deepfakeCases]);
      setSelectedAnalysis(simulated);
      setIsAnalyzing(false);
      setCustomAudioUrl('');
    }, 2500);
  };

  const handleCopyCertificate = (item: DeepfakeAnalysis) => {
    const certText = `🛡️ কর্মীশক্তি ওএস — সাইবার ফরেনসিক ডিমাস্কিং সার্টিফিকেট
--------------------------------------------------
মামলা আইডি: ${item.id}
পরীক্ষিত বিষয়: ${item.title}
লক্ষ্যবস্তু ব্যক্তিত্ব: ${item.target_person}
ফরেনসিক রেজাল্ট: ${item.status === 'CONFIRMED_DEEPFAKE' ? '🚨 নিশ্চিত এআই ডিপফেক (AI Cloned)' : 'যাচাইকৃত'}
কৃত্রিমতার মাত্রা (Confidence): ${item.synthetic_confidence}%
শনাক্ত ইঞ্জিন সিগনেচার: ${item.engine_signature}
তারিখ ও সময়: ${item.analyzed_at}

ফরেনসিক বিশ্লেষণ নোট:
${item.forensic_notes}

দলের আনুষ্ঠানিক প্রেস খণ্ডন বিবৃতি:
"${item.debunk_statement}"

— প্রধান সাইবার সেল ও লিগ্যাল মিডিয়া ডেস্ক`;

    try {
      navigator.clipboard.writeText(certText);
      setCopiedCertificate(true);
      setTimeout(() => setCopiedCertificate(false), 3000);
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-cyan-950/30 border border-cyan-500/20 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-inner">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-100">
                পাবলিক মিডিয়া ও সাইবার কাউন্টার-শিল্ড কনসোল
              </h1>
              <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-0.5 rounded-full font-bold">
                সাইবার সেল v4.0
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              প্রেস বিজ্ঞপ্তি লাইভ প্রকাশ, অপপ্রচার ফ্যাক্ট-চেক এবং এআই ডিপফেক অডিও ফরেনসিক ল্যাব
            </p>
          </div>
        </div>

        {/* Sub-tab Navigation Buttons */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-obsidian-950 border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setActiveSubTab('press')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeSubTab === 'press'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>প্রেস বিজ্ঞপ্তি প্রকাশ</span>
          </button>
          <button
            onClick={() => setActiveSubTab('debunk')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeSubTab === 'debunk'
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>গুজব ও ফ্যাক্ট-চেক</span>
          </button>
          <button
            onClick={() => setActiveSubTab('deepfake')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeSubTab === 'deepfake'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>এআই ডিপফেক ডিটেক্টর</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Press Release Publisher */}
      {activeSubTab === 'press' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>১-ক্লিকে প্রেস বিজ্ঞপ্তি প্রকাশ (প্রেস নোট)</span>
              </h3>
              <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">
                সরাসরি মোবাইল অ্যাপ ব্রডকাস্ট
              </span>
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
                  rows={6}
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

          {/* Published Archive */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>সম্প্রতি প্রকাশিত প্রেস আর্কাইভ</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">মোট {publishedPressList.length} টি</span>
            </div>

            <div className="space-y-3">
              {publishedPressList.map((p) => (
                <div
                  key={p.id}
                  className="p-4 bg-obsidian-950 rounded-2xl border border-slate-800 text-xs space-y-2 hover:border-slate-700 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 font-mono">{p.date}</span>
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
                      পাবলিক পোর্টালে সক্রিয়
                    </span>
                  </div>
                  <h4 className="font-bold text-white leading-snug">{p.title}</h4>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[11px] text-slate-400">
                    <span>পৌঁছেছে: <strong className="text-emerald-400">{p.reach}</strong></span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${p.title}\n\n— প্রেস উইং, কর্মীশক্তি ওএস`);
                      }}
                      className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>লিংক কপি</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Rumor Debunk & Fact-Check */}
      {activeSubTab === 'debunk' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-obsidian-900 border border-slate-800">
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-rose-400" />
                <span>অপপ্রচার প্রতিরোধ ও ফ্যাক্ট-চেক বুলেটিন</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                প্রতিপক্ষের সাইবার সেলের অপতথ্য খণ্ডন করে সোশ্যাল মিডিয়া ও হোয়াটসঅ্যাপে প্রস্তুত টেক্সট শেয়ার করুন
              </p>
            </div>
            <button
              onClick={() => setShowAddDebunk(!showAddDebunk)}
              className="text-xs text-white font-bold flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 px-3.5 py-2 rounded-xl transition-all shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ফ্যাক্ট-চেক তৈরি</span>
            </button>
          </div>

          {/* Add Debunk Form */}
          {showAddDebunk && (
            <form onSubmit={handleAddDebunk} className="p-5 bg-obsidian-950 rounded-2xl border border-slate-800 space-y-3 animate-fadeIn">
              <h4 className="text-xs font-bold text-white">নতুন অপপ্রচার খণ্ডন এলার্ট তৈরি</h4>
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
              <div className="flex justify-end gap-2 pt-1">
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

          {/* Debunk Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {counterAlerts.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-obsidian-900/80 border border-slate-800 space-y-3 shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full">
                    অপপ্রচার ফ্ল্যাগ
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">{item.published_at}</span>
                </div>

                <div className="text-xs text-rose-200 font-bold leading-relaxed">
                  🔴 {item.rumor}
                </div>

                <div className="text-xs text-emerald-300 bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 leading-relaxed">
                  🟢 <strong>দলের আনুষ্ঠানিক সত্যতা:</strong> {item.fact}
                </div>

                <div className="flex items-center justify-end pt-2 border-t border-slate-800/60">
                  <button
                    onClick={() => handleCopyShare(item)}
                    className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 transition-all"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400">কপি সম্পন্ন! সোশ্যাল মিডিয়ায় শেয়ার করুন</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>শেয়ার টেক্সট কপি করুন</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 3: AI Deepfake & Forensics Lab */}
      {activeSubTab === 'deepfake' && (
        <div className="space-y-6">
          {/* Deepfake Lab Header */}
          <div className="p-5 rounded-2xl bg-obsidian-900/90 border border-cyan-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-cyan-400" />
                  <span>এআই স্পেকট্রাল ভয়েস ও ডিপফেক ফরেনসিক ইঞ্জিন</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  ভাইরাল হওয়া কথিত ফোনালাপ, অডিও ক্লিপ ও ভিডিওর বায়োমেট্রিক স্পেকট্রাম বিশ্লেষণ ও কৃত্রিম স্বর শনাক্তকরণ
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                AI Spectrogram V3.2 Active
              </span>
            </div>

            {/* Test Input Form */}
            <form onSubmit={handleRunDeepfakeAnalysis} className="flex flex-col md:flex-row gap-3 pt-2">
              <input
                type="text"
                value={customAudioUrl}
                onChange={(e) => setCustomAudioUrl(e.target.value)}
                placeholder="সোশ্যাল মিডিয়া ভিডিও/অডিও লিংক অথবা ফাইল পাথ লিখুন (উদাঃ fb.watch/xyz বা কথিত_কল.mp3)..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
              />
              <button
                type="submit"
                disabled={isAnalyzing}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-500 hover:from-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 transition-all"
              >
                {isAnalyzing ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin text-white" />
                    <span>স্পেকট্রাল অ্যানালাইসিস চলছে...</span>
                  </>
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    <span>ফরেনসিক টেস্ট রান করুন</span>
                  </>
                )}
              </button>
            </form>

            {/* Simulated Live Spectrogram Waveform Bars */}
            <div className="p-4 rounded-xl bg-obsidian-950 border border-slate-800/80 space-y-2">
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span>AUDIO FREQUENCY SPECTRUM (0 Hz - 22 kHz)</span>
                <span className="text-cyan-400 animate-pulse">● LIVE FFT ANALYZER</span>
              </div>
              <div className="flex items-end justify-between h-14 gap-1 px-1">
                {[
                  30, 65, 80, 45, 95, 70, 85, 40, 90, 60,
                  75, 100, 50, 85, 65, 40, 70, 90, 55, 35,
                  80, 45, 90, 60, 30, 75, 85, 40, 60, 25
                ].map((val, idx) => (
                  <div
                    key={idx}
                    className={`w-full rounded-t transition-all duration-300 ${
                      val > 75
                        ? 'bg-rose-500 animate-pulse'
                        : val > 50
                        ? 'bg-cyan-400'
                        : 'bg-emerald-500'
                    }`}
                    style={{ height: `${val}%` }}
                  ></div>
                ))}
              </div>
              <div className="flex justify-between text-[9px] text-slate-500 font-mono pt-1">
                <span>0 Hz (Sub-Bass)</span>
                <span>1 kHz (Voice Fundamental)</span>
                <span>8 kHz (AI Synthetic Artifacts)</span>
                <span>20 kHz</span>
              </div>
            </div>
          </div>

          {/* Deepfake Cases List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {deepfakeCases.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-obsidian-900/80 border border-slate-800 hover:border-cyan-500/30 transition-all space-y-3.5 shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                      <Volume2 className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {item.analyzed_at} • {item.media_type.toUpperCase()}
                      </span>
                      <h4 className="font-bold text-white text-xs leading-snug">{item.title}</h4>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                    🚨 {item.synthetic_confidence}% ডিপফেক
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-obsidian-950 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">টার্গেট ব্যক্তিত্ব:</span>
                    <strong className="text-white">{item.target_person}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">শনাক্ত এআই ইঞ্জিন:</span>
                    <strong className="text-cyan-400 font-mono text-[11px]">{item.engine_signature}</strong>
                  </div>
                  <div className="pt-1.5 border-t border-slate-800 text-[11px] text-slate-300">
                    <strong className="text-rose-400 block mb-0.5">ফরেনসিক ফলাফল:</strong>
                    {item.forensic_notes}
                  </div>
                </div>

                {/* Debunk Statement Box */}
                <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-emerald-300">
                  <strong className="text-emerald-400 block mb-1">দলের আনুষ্ঠানিক সত্যতা বিবৃতি:</strong>
                  {item.debunk_statement}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/60">
                  <button
                    onClick={() => handleCopyCertificate(item)}
                    className="px-3.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-400 border border-cyan-500/30 text-xs font-bold flex items-center gap-1.5 transition-all"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>ফরেনসিক সার্টিফিকেট কপি</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
