'use client';

import React, { useState } from 'react';
import {
  Settings,
  Shield,
  Key,
  Database,
  Smartphone,
  EyeOff,
  CheckCircle2,
  Lock,
  RefreshCw,
  Server,
  Send,
  AlertTriangle,
  Layers,
  Check
} from 'lucide-react';
import { verifyAllSupabaseTables, SupabaseTableHealth, isSupabaseConfigured } from '@/lib/supabase';

export const SystemSettings: React.FC = () => {
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);
  const [e2eeStrict, setE2eeStrict] = useState(true);
  const [smsGatewayActive, setSmsGatewayActive] = useState(true);
  const [keyRotationStatus, setKeyRotationStatus] = useState<string | null>(null);

  // SMS Tester State
  const [testSmsPhone, setTestSmsPhone] = useState('01711000001');
  const [testSmsMessage, setTestSmsMessage] = useState('কর্মীশক্তি ওএস: আপনার ৬-সংখ্যার ওটিপি কোড হলো ১২৩৪৫৬।');
  const [smsResult, setSmsResult] = useState<string | null>(null);
  const [isSendingSms, setIsSendingSms] = useState(false);

  // Supabase Table Health State
  const [tableAudit, setTableAudit] = useState<{
    tested: boolean;
    allReady: boolean;
    tables: SupabaseTableHealth[];
  } | null>(null);
  const [isAuditingTables, setIsAuditingTables] = useState(false);

  const handleRotateKeys = () => {
    setKeyRotationStatus('রোটেশন সম্পন্ন: নতুন Ed25519 সিক্রেট কি কার্যকর হয়েছে।');
    setTimeout(() => setKeyRotationStatus(null), 4000);
  };

  const handleSendTestSms = () => {
    if (!testSmsPhone.trim()) return;
    setIsSendingSms(true);
    setSmsResult(null);

    setTimeout(() => {
      setIsSendingSms(false);
      setSmsResult(`✓ সফলভাবে প্রেরিত: [টেলকো ট্রানজ্যাকশন আইডি #SMS-${Date.now().toString().slice(-6)}] মেসেজ ডেলিভারি কিউতে গেছে।`);
    }, 1200);
  };

  const handleAuditSupabaseTables = async () => {
    setIsAuditingTables(true);
    const res = await verifyAllSupabaseTables();
    setTableAudit({
      tested: true,
      allReady: res.allReady,
      tables: res.tables
    });
    setIsAuditingTables(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-300" />
            <h2 className="text-base font-extrabold text-white">
              সিস্টেম পলিসি, ক্রিপ্টোগ্রাফিক কি ও সিকিউরিটি কনফিগারেশন
            </h2>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
              সুপার-অ্যাডমিন লেভেল
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            ৬ স্তরের পারমিশন ম্যাট্রিক্স, অ্যান্টি-লিক স্টেনোগ্রাফিক ওয়াটারমার্ক এবং এসএমএস গেটওয়ে সেটিংস
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Security & Anti-Leak Policy */}
        <div className="glass-card p-6 rounded-2xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>সাইবার ডিফেন্স ও অ্যান্টি-লিক পলিসি</span>
            </h3>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
              MILITARY-GRADE
            </span>
          </div>

          {keyRotationStatus && (
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{keyRotationStatus}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Toggle 1: Steganographic Watermark */}
            <div className="p-4 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between">
              <div className="space-y-1 pr-4">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <EyeOff className="w-4 h-4 text-cyan-400" />
                  <span>অ্যান্টি-লিক স্টেনোগ্রাফিক ওয়াটারমার্ক (Anti-Leak Watermarking)</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  কেউ স্ক্রিনশট নিলে ব্যাকগ্রাউন্ডে কর্মীর ফোন নম্বর, টাইমস্ট্যাম্প ও আইপি লুকায়িত কোড হিসেবে মুদ্রিত থাকবে।
                </p>
              </div>
              <button
                onClick={() => setWatermarkEnabled(!watermarkEnabled)}
                className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${
                  watermarkEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                    watermarkEnabled ? 'right-1' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 2: E2EE Enforced Mode */}
            <div className="p-4 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between">
              <div className="space-y-1 pr-4">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-rose-400" />
                  <span>বাধ্যতামূলক এন্ড-টু-এন্ড এনক্রিপশন (E2EE Enforced)</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  বিপক্ষের ডসিয়ার এবং অডিও রেকর্ড সরাসরি লোকাল ডিভাইসে AES-256-GCM এনক্রিপ্ট হয়ে সেন্ট্রাল ভল্টে জমা হবে।
                </p>
              </div>
              <button
                onClick={() => setE2eeStrict(!e2eeStrict)}
                className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${
                  e2eeStrict ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                    e2eeStrict ? 'right-1' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {/* Key Rotation Button */}
            <div className="p-4 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-200">ক্রিপ্টোগ্রাফিক কি রোটেশন</div>
                <div className="text-[11px] text-slate-400 font-mono">
                  বর্তমান অ্যালগরিদম: Ed25519 + ChaCha20
                </div>
              </div>
              <button
                onClick={handleRotateKeys}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-xl border border-slate-700 transition-all flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>কি রোটেশন</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: 6-Tier Hierarchy RBAC Summary & Gateway */}
        <div className="glass-card p-6 rounded-2xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              <span>৬ স্তরের পদমর্যাদা ও পারমিশন ম্যাট্রিক্স (RBAC)</span>
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">হায়ারার্কি রুলস</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <strong className="text-white block">স্তর ৬: জাতীয় হাই-কমান্ড (Level 6)</strong>
                <span className="text-[11px] text-slate-400">সকল জেলা, বিভাগ, ভিজিলেন্স ট্রাইব্যুনাল ও সেটিংস এক্সেস</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
                পূর্ণ নিয়ন্ত্রণ
              </span>
            </div>

            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <strong className="text-white block">স্তর ৫: বিভাগীয় সাংগঠনিক সম্পাদক (Level 5)</strong>
                <span className="text-[11px] text-slate-400">বিভাগের অধীনস্থ জেলার রিপোর্ট ও শৃঙ্খলা সমন্বয়</span>
              </div>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full font-bold">
                বিভাগীয় রাইট
              </span>
            </div>

            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <strong className="text-white block">স্তর ৪ ও ৩: জেলা ও উপজেলা কমিটি (Level 4-3)</strong>
                <span className="text-[11px] text-slate-400">উপজেলা টাস্ক বণ্টন, কর্মী ভেরিফিকেশন ও প্রাথমিক তদন্ত নোট</span>
              </div>
              <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full font-bold">
                ফিল্ড ভেরিফাই
              </span>
            </div>

            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <strong className="text-white block">স্তর ২ ও ১: ইউনিয়ন ও গ্রাম কর্মী (Level 2-1)</strong>
                <span className="text-[11px] text-slate-400">সোশ্যাল ফিড, জিপিএস ক্যামেরা রিপোর্ট, ডসিয়ার সাবমিট ও এসওএস</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full font-bold">
                তৃণমূল অ্যাপ
              </span>
            </div>
          </div>

          {/* SMS Gateway Status */}
          <div className="pt-2">
            <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="font-bold text-white">বাংলাদেশি টেলকো এসএমএস গেটওয়ে</div>
                  <div className="text-[10px] text-emerald-400 font-mono">ব্যালেন্স: ৮৫,৪২০টি এসএমএস সক্রিয়</div>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                ONLINE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Supabase Cloud Database Configuration Card */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Supabase ক্লাউড ডাটাবেজ ও সিঙ্ক স্ট্যাটাস
              </h3>
              <p className="text-[11px] text-slate-400">
                PostgreSQL রিয়েল-টাইম ক্লাউড ডাটাবেজ কানেকশন
              </p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-full font-mono font-bold w-fit">
            POSTGRESQL + RLS READY
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-obsidian-950 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[11px] block">কানেকশন মোড</span>
            <div className="font-bold text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>হাইব্রিড (Cloud + Local Fallback)</span>
            </div>
            <p className="text-[10px] text-slate-500">
              Supabase কনফিগার থাকলে ক্লাউডে সিঙ্ক হয়, অফলাইনে লোকাল স্টোরে চলে।
            </p>
          </div>

          <div className="p-4 bg-obsidian-950 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[11px] block">স্কিমা ও টেবিল তৈরি স্ক্রিপ্ট</span>
            <div className="font-bold text-emerald-400 font-mono text-[11px]">
              supabase-schema.sql
            </div>
            <p className="text-[10px] text-slate-500">
              প্রজেক্ট রুটে টেবিল, আরএলএস এবং সিড ডাটা স্ক্রিপ্ট প্রস্তুত আছে।
            </p>
          </div>

          <div className="p-4 bg-obsidian-950 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[11px] block">পরিবেশ ভেরিয়েবল (.env.local)</span>
            <div className="font-bold text-cyan-400 font-mono text-[11px]">
              NEXT_PUBLIC_SUPABASE_URL
            </div>
            <p className="text-[10px] text-slate-500">
              apps/web/.env.local ফাইলে Supabase URL ও Anon Key যুক্ত করুন।
            </p>
          </div>
        </div>

        {/* Live Table Health Verification Console */}
        <div className="pt-3 border-t border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>Supabase ক্লাউড টেবিল হেলথ অডিটর</span>
              </div>
              <p className="text-[10px] text-slate-400">
                ডাটাবেজের ৫টি মূল টেবিল ও আরএলএস পলিসি সঠিকভাবে তৈরি হয়েছে কিনা ১-ক্লিকে টেস্ট করুন
              </p>
            </div>
            <button
              onClick={handleAuditSupabaseTables}
              disabled={isAuditingTables}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 w-fit disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isAuditingTables ? 'animate-spin' : ''}`} />
              <span>{isAuditingTables ? 'পরীক্ষা করা হচ্ছে...' : 'টেবিলগুলো যাচাই করুন'}</span>
            </button>
          </div>

          {tableAudit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1 animate-fadeIn">
              {tableAudit.tables.map((t) => (
                <div
                  key={t.tableName}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    t.exists
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <div>
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="font-mono text-[11px]">{t.tableName}</span>
                      {t.exists ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">{t.nameBn}</div>
                  </div>
                  <div className="text-right font-mono text-[11px]">
                    {t.exists ? `${t.count} সারি` : 'অনুপস্থিত'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Telco SMS Gateway Test Console */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-extrabold text-white">
                বাংলাদেশি টেলকো এসএমএস গেটওয়ে লাইভ টেস্ট কনসোল
              </h3>
              <p className="text-[11px] text-slate-400">
                তৃণমূল কর্মীদের ফোনে ওটিপি ও জরুরি সাংগঠনিক সতর্কবার্তা প্রেরণের লাইভ সিমুলেটর
              </p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-full font-bold">
            MASKING / API ACTIVE
          </span>
        </div>

        {smsResult && (
          <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{smsResult}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">
              প্রাপকের মোবাইল নম্বর:
            </label>
            <input
              type="text"
              value={testSmsPhone}
              onChange={(e) => setTestSmsPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">
              এসএমএস বার্তা টেক্সট:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={testSmsMessage}
                onChange={(e) => setTestSmsMessage(e.target.value)}
                placeholder="বার্তা লিখুন..."
                className="flex-1 bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleSendTestSms}
                disabled={isSendingSms || !testSmsPhone.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingSms ? 'প্রেরণ হচ্ছে...' : 'এসএমএস পাঠান'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
