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
  Eye,
  Send,
  Sparkles,
  Users,
  Compass,
  X,
  FileText,
  Phone,
  UserCheck,
  Plus,
  Shield
} from 'lucide-react';
import { GeoUnit } from '@kormi/shared-types';
import { PaginationBar } from './PaginationBar';

interface GisWarRoomProps {
  districts: GeoUnit[];
  divisions: GeoUnit[];
}

interface DivisionSvgCoord {
  id: string;
  name: string;
  bn_name: string;
  cx: number;
  cy: number;
  path: string;
  color: string;
  readiness: number;
  status: 'fortified' | 'competitive' | 'risk';
}

const BANGLADESH_DIVISIONS: DivisionSvgCoord[] = [
  {
    id: 'div-rangpur',
    name: 'Rangpur',
    bn_name: 'রংপুর',
    cx: 140,
    cy: 80,
    path: 'M 110,30 L 160,25 L 180,60 L 170,120 L 120,130 L 95,90 Z',
    color: '#10b981',
    readiness: 94,
    status: 'fortified'
  },
  {
    id: 'div-rajshahi',
    name: 'Rajshahi',
    bn_name: 'রাজশাহী',
    cx: 130,
    cy: 180,
    path: 'M 95,120 L 170,130 L 190,190 L 160,230 L 100,210 L 80,160 Z',
    color: '#10b981',
    readiness: 96,
    status: 'fortified'
  },
  {
    id: 'div-mymensingh',
    name: 'Mymensingh',
    bn_name: 'ময়মনসিংহ',
    cx: 230,
    cy: 130,
    path: 'M 180,100 L 260,95 L 280,140 L 240,170 L 190,160 Z',
    color: '#f59e0b',
    readiness: 88,
    status: 'competitive'
  },
  {
    id: 'div-sylhet',
    name: 'Sylhet',
    bn_name: 'সিলেট',
    cx: 320,
    cy: 140,
    path: 'M 270,105 L 350,110 L 375,160 L 320,195 L 270,170 Z',
    color: '#10b981',
    readiness: 97,
    status: 'fortified'
  },
  {
    id: 'div-dhaka',
    name: 'Dhaka',
    bn_name: 'ঢাকা',
    cx: 215,
    cy: 220,
    path: 'M 180,170 L 250,175 L 265,230 L 240,280 L 175,260 L 170,205 Z',
    color: '#10b981',
    readiness: 98,
    status: 'fortified'
  },
  {
    id: 'div-khulna',
    name: 'Khulna',
    bn_name: 'খুলনা',
    cx: 145,
    cy: 290,
    path: 'M 120,225 L 175,240 L 195,300 L 180,370 L 120,360 L 105,280 Z',
    color: '#f59e0b',
    readiness: 86,
    status: 'competitive'
  },
  {
    id: 'div-barishal',
    name: 'Barishal',
    bn_name: 'বরিশাল',
    cx: 225,
    cy: 330,
    path: 'M 195,285 L 250,290 L 260,350 L 220,380 L 190,340 Z',
    color: '#f43f5e',
    readiness: 74,
    status: 'risk'
  },
  {
    id: 'div-chattogram',
    name: 'Chattogram',
    bn_name: 'চট্টগ্রাম',
    cx: 320,
    cy: 290,
    path: 'M 265,220 L 330,200 L 370,250 L 380,360 L 340,430 L 290,350 L 260,270 Z',
    color: '#10b981',
    readiness: 95,
    status: 'fortified'
  }
];

export const GisWarRoom: React.FC<GisWarRoomProps> = ({ districts, divisions }) => {
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>('div-dhaka');
  const [selectedDistrict, setSelectedDistrict] = useState<GeoUnit>(
    districts.find((d) => d.id === 'dist-dhaka') || districts[0]
  );
  const [hoveredDivision, setHoveredDivision] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<'svg' | 'grid'>('svg');
  const [broadcastSent, setBroadcastSent] = useState(false);
  const [showBoothModal, setShowBoothModal] = useState(false);
  const [centersList, setCentersList] = useState([
    {
      id: 'c-1',
      name: 'মিরপুর আদর্শ উচ্চ বিদ্যালয় কেন্দ্র (০১)',
      location: 'মিরপুর-১০, ঢাকা',
      boothsCount: 8,
      totalVoters: 2450,
      votedCount: 1580,
      agentName: 'মো. রফিকুল ইসলাম',
      agentPhone: '01711223344',
      status: 'SAFE_ACTIVE'
    },
    {
      id: 'c-2',
      name: 'পাইকপাড়া সরকারি প্রাথমিক বিদ্যালয় (০২)',
      location: 'পাইকপাড়া, মিরপুর',
      boothsCount: 6,
      totalVoters: 1820,
      votedCount: 1110,
      agentName: 'কামরুল হাসান পাটোয়ারী',
      agentPhone: '01811556677',
      status: 'SAFE_ACTIVE'
    },
    {
      id: 'c-3',
      name: 'কল্যাণপুর গার্লস স্কুল ও কলেজ (০৩)',
      location: 'কল্যাণপুর বাসস্ট্যান্ড সংলগ্ন',
      boothsCount: 10,
      totalVoters: 3200,
      votedCount: 2150,
      agentName: 'নাজমুল হুদা জীবন',
      agentPhone: '01911889900',
      status: 'HIGH_RISK'
    },
    {
      id: 'c-4',
      name: 'সেনপাড়া পর্বতা মডেল একাডেমি (০৪)',
      location: 'সেনপাড়া, মিরপুর',
      boothsCount: 12,
      totalVoters: 3800,
      votedCount: 2640,
      agentName: 'আরিফুর রহমান চৌধুরী',
      agentPhone: '01611334455',
      status: 'SAFE_ACTIVE'
    }
  ]);
  const [centersPage, setCentersPage] = useState(1);
  const CENTERS_PAGE_SIZE = 5;

  const divisionDistricts = districts.filter(
    (d) => !d.parent_id || d.parent_id === selectedDivisionId
  );

  const currentDivData = BANGLADESH_DIVISIONS.find((d) => d.id === selectedDivisionId) || BANGLADESH_DIVISIONS[4];

  const handleSendBroadcast = () => {
    setBroadcastSent(true);
    setTimeout(() => setBroadcastSent(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-extrabold text-white">
              জিআইএস ওয়ার-রুম ও দেশব্যাপী নির্বাচনী বুথ কন্ট্রোল
            </h2>
            <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-bold">
              ৩০০ আসন • ৪২,০০০ ভোটকেন্দ্র
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            ইন্টারেক্টিভ ভৌগোলিক মানচিত্র, বুথ কমান্ডার অবস্থান ও লাইভ ভোটার উপস্থিতি টেলিমেট্রি
          </p>
        </div>

        {/* View Mode Toggle & Division Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-obsidian-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setMapMode('svg')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                mapMode === 'svg' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              🗺️ ভেক্টর মানচিত্র
            </button>
            <button
              onClick={() => setMapMode('grid')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                mapMode === 'grid' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              📊 গ্রিড মেট্রিক্স
            </button>
          </div>

          <select
            value={selectedDivisionId}
            onChange={(e) => {
              setSelectedDivisionId(e.target.value);
              const firstDist = districts.find((d) => d.parent_id === e.target.value);
              if (firstDist) setSelectedDistrict(firstDist);
            }}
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

      {/* Main Grid: Interactive Map or Grid + Detailed Booth Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Interactive Vector Map or Grid */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>বাংলাদেশের ৮টি বিভাগ ও ৬৪ জেলার লাইভ ডিফেন্স ম্যাপ</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                যেকোনো বিভাগে ক্লিক করে বিস্তারিত বুথ তথ্য ও জেলা কমান্ড দেখুন
              </p>
            </div>

            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span> শক্ত ঘাঁটি (৯৫%+)
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span> হাড্ডাহাড্ডি
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span> ঝুঁকিপূর্ণ
              </span>
            </div>
          </div>

          {mapMode === 'svg' ? (
            /* Interactive SVG Map of Bangladesh */
            <div className="relative w-full h-[450px] bg-obsidian-950/90 rounded-2xl border border-slate-800/80 flex items-center justify-center overflow-hidden p-2">
              {/* Background Grid Lines */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b08_1px,transparent_1px),linear-gradient(to_bottom,#1e293b08_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

              <svg
                viewBox="50 10 360 440"
                className="w-full h-full max-h-[430px]"
                style={{ filter: 'drop-shadow(0 0 20px rgba(6,182,212,0.1))' }}
              >
                {/* Render Divisions Polygons */}
                {BANGLADESH_DIVISIONS.map((div) => {
                  const isSelected = selectedDivisionId === div.id;
                  const isHovered = hoveredDivision === div.id;
                  return (
                    <g key={div.id}>
                      <path
                        d={div.path}
                        fill={
                          isSelected
                            ? 'rgba(6, 182, 212, 0.4)'
                            : isHovered
                            ? 'rgba(16, 185, 129, 0.3)'
                            : 'rgba(15, 23, 42, 0.85)'
                        }
                        stroke={isSelected ? '#06b6d4' : isHovered ? '#10b981' : '#334155'}
                        strokeWidth={isSelected ? '2.5' : '1.5'}
                        className="cursor-pointer transition-all duration-300"
                        onMouseEnter={() => setHoveredDivision(div.id)}
                        onMouseLeave={() => setHoveredDivision(null)}
                        onClick={() => {
                          setSelectedDivisionId(div.id);
                          const firstDist = districts.find((d) => d.parent_id === div.id);
                          if (firstDist) setSelectedDistrict(firstDist);
                        }}
                      />
                      {/* Division Name & Readiness Pin */}
                      <circle
                        cx={div.cx}
                        cy={div.cy}
                        r={isSelected ? 6 : 4}
                        fill={div.color}
                        className={div.status === 'risk' ? 'animate-pulse' : ''}
                      />
                      <text
                        x={div.cx}
                        y={div.cy - 10}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="11"
                        fontWeight="bold"
                        className="pointer-events-none font-sans select-none"
                      >
                        {div.bn_name}
                      </text>
                      <text
                        x={div.cx}
                        y={div.cy + 16}
                        textAnchor="middle"
                        fill={isSelected ? '#06b6d4' : '#94a3b8'}
                        fontSize="9"
                        fontWeight="bold"
                        className="pointer-events-none font-mono select-none"
                      >
                        {div.readiness}% রেডি
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Hover / Current Overlay Tooltip */}
              <div className="absolute top-4 left-4 bg-slate-900/90 border border-slate-700/80 px-3 py-2 rounded-xl text-xs backdrop-blur-md">
                <span className="text-slate-400 block text-[10px]">নির্বাচিত বিভাগ:</span>
                <span className="font-extrabold text-white text-sm">
                  {currentDivData.bn_name} বিভাগ ({currentDivData.name})
                </span>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">
                  সাংগঠনিক প্রস্তুতি: <strong>{currentDivData.readiness}%</strong>
                </div>
              </div>
            </div>
          ) : (
            /* Grid View of Districts */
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
          )}

          {/* Districts quick selector pills */}
          <div className="pt-2">
            <span className="text-[11px] font-bold text-slate-400 block mb-2">
              {currentDivData.bn_name} বিভাগের জেলাসমূহ:
            </span>
            <div className="flex flex-wrap gap-2">
              {divisionDistricts.map((dist) => {
                const isSel = selectedDistrict.id === dist.id;
                return (
                  <button
                    key={dist.id}
                    onClick={() => setSelectedDistrict(dist)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isSel
                        ? 'bg-cyan-500 text-slate-950 shadow-md font-extrabold'
                        : 'bg-obsidian-950 border border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {dist.bn_name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected District & Polling Booth Inspector (Right 1 col) */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                সিলেক্টেড জেলা কমান্ড সেন্টার
              </span>
              <h3 className="text-lg font-black text-white">{selectedDistrict.bn_name} জেলা</h3>
            </div>
            <span className="text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full">
              CODE: {selectedDistrict.code || '26'}
            </span>
          </div>

          {/* Quick Metrics */}
          <div className="space-y-3">
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">নিবন্ধিত সক্রিয় কর্মী:</span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {(selectedDistrict.cadre_count || 34500).toLocaleString()} জন
              </span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">নির্ধারিত ভোটকেন্দ্র:</span>
              <span className="text-xs font-mono font-bold text-cyan-400">৫২০টি কেন্দ্র</span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">বুথ কমান্ডার নিয়োজিত:</span>
              <span className="text-xs font-mono font-bold text-emerald-400">৫১০টি (৯৮.১%)</span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">পাতা প্রমুখ রেজিস্টার্ড:</span>
              <span className="text-xs font-mono font-bold text-amber-400">৮,৪৫০ জন</span>
            </div>
            <div className="p-3 bg-obsidian-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">লাইভ ভোটার টার্নআউট প্রজেকশন:</span>
              <span className="text-xs font-mono font-bold text-white">৭১.৪%</span>
            </div>
          </div>

          {/* Action: Open Booth Roster Modal */}
          <button
            onClick={() => setShowBoothModal(true)}
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-cyan-600/30 flex items-center justify-center gap-2"
          >
            <Users className="w-3.5 h-3.5" />
            <span>ভোটকেন্দ্র ও বুথ কমিটি কমান্ড রোস্টার ({centersList.length}টি কেন্দ্র)</span>
          </button>

          {/* Emergency Alert Dispatch Form */}
          <div className="pt-2">
            <div className="p-4 rounded-xl bg-gradient-to-br from-rose-950/40 via-obsidian-950 to-slate-900 border border-rose-500/30 text-rose-300 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
                <span>জেলাজুড়ে লাইভ জরুরি নির্দেশ ও পুশ অ্যালার্ট</span>
              </div>
              <p className="text-[11px] text-rose-200/80 leading-relaxed">
                {selectedDistrict.bn_name} জেলার সকল বুথ কমান্ডার ও পাতা প্রমুখদের মোবাইলে ১-ক্লিকে নির্বাচনী পুশ নোটিফিকেশন ও এসএমএস নির্দেশ জারি করুন।
              </p>

              {broadcastSent ? (
                <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-lg text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>জরুরি নির্দেশ {selectedDistrict.bn_name} জেলার ৫১০ জন বুথ কমান্ডারের ফোনে পাঠানো হয়েছে!</span>
                </div>
              ) : (
                <button
                  onClick={handleSendBroadcast}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/30 flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{selectedDistrict.bn_name} জেলায় নির্দেশ জারি করুন</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Booth Roster Modal */}
      {showBoothModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-obsidian-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-cyan-400" />
                <div>
                  <h3 className="font-bold text-white text-sm">
                    {selectedDistrict.bn_name} জেলা — ভোটকেন্দ্র ও বুথ কমিটি কমান্ড রোস্টার
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    প্রতিটি কেন্দ্রের বুথ এজেন্ট, উপস্থিতি স্ট্যাটাস ও লাইভ ভোট কাস্টিং মনিটর
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowBoothModal(false)}
                className="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            {/* Polling Centers Cards List */}
            <div className="space-y-3 overflow-y-auto pr-1 no-scrollbar flex-1">
              {centersList
                .slice((centersPage - 1) * CENTERS_PAGE_SIZE, centersPage * CENTERS_PAGE_SIZE)
                .map((center) => {
                const turnoutPct = Math.round((center.votedCount / center.totalVoters) * 100);
                const isRisk = center.status === 'HIGH_RISK';

                return (
                  <div
                    key={center.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isRisk
                        ? 'bg-rose-950/20 border-rose-500/40 text-rose-200'
                        : 'bg-obsidian-950 border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">{center.name}</span>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                              isRisk
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {isRisk ? '⚠️ ঝুঁকি চিহ্নিত' : '✓ নিরাপদ ও সক্রিয়'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{center.location}</p>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono">
                        <span className="text-slate-400">
                          বুথ: <strong className="text-white">{center.boothsCount}টি</strong>
                        </span>
                        <span className="text-slate-400">
                          ভোট কাস্ট: <strong className="text-cyan-400">{center.votedCount.toLocaleString()}</strong> / {center.totalVoters.toLocaleString()} ({turnoutPct}%)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-slate-400 text-[11px]">দায়িত্বপ্রাপ্ত এজেন্ট:</span>
                          <span className="font-bold text-white">{center.agentName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-300 font-mono text-[11px]">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>{center.agentPhone}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setCentersList((prev) =>
                              prev.map((c) =>
                                c.id === center.id
                                  ? {
                                      ...c,
                                      status: c.status === 'HIGH_RISK' ? 'SAFE_ACTIVE' : 'HIGH_RISK'
                                    }
                                  : c
                              )
                            );
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                            isRisk
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {isRisk ? 'ঝুঁকি মুক্ত মার্ক করুন' : 'ঝুঁকি ফ্ল্যাগ করুন'}
                        </button>

                        <button
                          onClick={() => {
                            setCentersList((prev) =>
                              prev.map((c) =>
                                c.id === center.id
                                  ? {
                                      ...c,
                                      votedCount: Math.min(c.totalVoters, c.votedCount + 10)
                                    }
                                  : c
                              )
                            );
                          }}
                          className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-[11px] font-bold shadow-sm transition-all"
                        >
                          +১০ ভোট কাউন্ট
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 rounded-xl overflow-hidden border border-slate-800 shrink-0">
              <PaginationBar
                currentPage={centersPage}
                totalItems={centersList.length}
                pageSize={CENTERS_PAGE_SIZE}
                onPageChange={setCentersPage}
                itemLabelBn="টি কেন্দ্র"
              />
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs shrink-0 mt-3">
              <span className="text-slate-400 font-mono text-[11px]">
                মোট বুথ: {centersList.reduce((acc, c) => acc + c.boothsCount, 0)}টি • মোট ভোটার: {centersList.reduce((acc, c) => acc + c.totalVoters, 0).toLocaleString()} জন
              </span>
              <button
                onClick={() => setShowBoothModal(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all text-xs"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
