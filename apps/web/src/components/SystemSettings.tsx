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
  Server
} from 'lucide-react';

export const SystemSettings: React.FC = () => {
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);
  const [e2eeStrict, setE2eeStrict] = useState(true);
  const [smsGatewayActive, setSmsGatewayActive] = useState(true);
  const [keyRotationStatus, setKeyRotationStatus] = useState<string | null>(null);

  const handleRotateKeys = () => {
    setKeyRotationStatus('রোটেশন সম্পন্ন: নতুন Ed25519 সিক্রেট কি কার্যকর হয়েছে।');
    setTimeout(() => setKeyRotationStatus(null), 4000);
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
    </div>
  );
};
