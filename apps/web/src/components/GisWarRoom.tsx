'use client';

import React, { useState } from 'react';
import {
  MapPin,
  Layers,
  Vote,
  AlertCircle,
  TrendingUp,
  ShieldAlert,
  Radio,
  CheckCircle,
  Eye
} from 'lucide-react';
import { GeoUnit } from '@kormi/shared-types';

interface GisWarRoomProps {
  districts: GeoUnit[];
  divisions: GeoUnit[];
}

export const GisWarRoom: React.FC<GisWarRoomProps> = ({ districts, divisions }) => {
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>('div-dhaka');
  const [selectedDistrict, setSelectedDistrict] = useState<GeoUnit>(districts[0] || {
    id: 'dist-dhaka',
    name: 'Dhaka',
    bn_name: 'ঢাকা',
    level: 'DISTRICT',
    cadre_count: 34500,
    activity_level: 'high'
  });

  const divisionDistricts = districts.filter(d => !d.parent_id || d.parent_id === selectedDivisionId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-extrabold text-white">
              জিআইএস ওয়ার-রুম ও দেশব্যাপী নির্বাচনী বুথ কন্ট্রোল
            </h2>
            <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-bold">
              ৩০০ সংসদীয় আসন
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            ৬৪ জেলা ও ৪২,০০০ ভোটকেন্দ্রের পাতা প্রমুখ, বুথ কমান্ডার ও লাইভ ভোটার উপস্থিতি টেলিমেট্রি
          </p>
        </div>

        {/* Division Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium">বিভাগ নির্বাচন:</span>
          <select
            value={selectedDivisionId}
            onChange={(e) => setSelectedDivisionId(e.target.value)}
            className="bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
          >
            {divisions.map((div) => (
              <option key={div.id} value={div.id}>
                {div.bn_name} বিভাগ ({div.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Interactive District Heatmap Matrix & Booth Inspector Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* District Matrix (Left 2 cols) */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>জেলার সাংগঠনিক দুর্গ ও ভোটকেন্দ্রের নিরাপত্তা হিটম্যাপ</span>
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span> শক্ত ঘাঁটি (৯৮%+)
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span> হাড্ডাহাড্ডি
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span> ঝুঁকিপূর্ণ
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
            {divisionDistricts.map((dist) => {
              const isSelected = selectedDistrict.id === dist.id;
              const isHigh = dist.activity_level === 'high';
              const isMedium = dist.activity_level === 'medium';
              return (
                <div
                  key={dist.id}
                  onClick={() => setSelectedDistrict(dist)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400 shadow-md shadow-cyan-500/10'
                      : 'bg-obsidian-950/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white truncate">{dist.bn_name}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isHigh ? 'bg-emerald-400' : isMedium ? 'bg-amber-400' : 'bg-rose-400 animate-pulse'
                      }`}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {(dist.cadre_count || 3500).toLocaleString()} কর্মী
                  </div>
                  <div className="text-[10px] text-cyan-400 font-semibold flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span>বুথ প্রস্তুতি:</span>
                    <span>{isHigh ? '৯৮%' : isMedium ? '৮২%' : '৬৪%'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected District & Polling Booth Inspector (Right 1 col) */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                সিলেক্টেড জেলা কমান্ড
              </span>
              <h3 className="text-base font-black text-white">{selectedDistrict.bn_name} জেলা</h3>
            </div>
            <span className="text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full">
              CODE: {selectedDistrict.code || '88'}
            </span>
          </div>

          {/* Quick Metrics */}
          <div className="space-y-3">
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">মোট ভোটার সংখ্যা:</span>
              <span className="text-xs font-mono font-bold text-white">১২,৪০,৫০০ জন</span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">নির্ধারিত ভোটকেন্দ্র:</span>
              <span className="text-xs font-mono font-bold text-cyan-400">৫২০টি কেন্দ্র</span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">বুথ কমান্ডার নিয়োজিত:</span>
              <span className="text-xs font-mono font-bold text-emerald-400">৫১০টি (৯৮%)</span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">পাতা প্রমুখ রেজিস্টার্ড:</span>
              <span className="text-xs font-mono font-bold text-amber-400">৮,৪৫০ জন</span>
            </div>
          </div>

          {/* Emergency Alert Dispatch */}
          <div className="pt-2">
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
                <span>লাইভ জরুরি এলার্ট ব্রডকাস্ট</span>
              </div>
              <p className="text-[11px] text-rose-200/80">
                এই জেলার সকল বুথ কমান্ডার ও পাতা প্রমুখদের মোবাইলে ১-ক্লিকে নির্বাচনী পুশ নোটিফিকেশন প্রেরণ করুন।
              </p>
              <button className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all shadow-md">
                জেলাজুড়ে নির্দেশ জারি করুন
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
