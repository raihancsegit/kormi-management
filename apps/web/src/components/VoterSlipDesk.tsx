'use client';

import React, { useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Phone,
  QrCode,
  MapPin,
  Check,
  X,
  Share2,
  Download,
  Users,
  Compass,
  Building,
  HeartHandshake
} from 'lucide-react';
import { CadreUser } from '@kormi/shared-types';

export interface VoterRecord {
  id: string;
  serial_no: number;
  name_bn: string;
  father_or_spouse: string;
  nid: string;
  gender: 'M' | 'F' | 'OTHER';
  age: number;
  constituency: string;
  polling_center: string;
  booth_no: number;
  area_address: string;
  phone?: string;
  turnout_status: 'NOT_VOTED' | 'VOTED' | 'NEEDS_ASSISTANCE' | 'ABSENT';
  assistance_note?: string;
}

const INITIAL_VOTERS: VoterRecord[] = [
  {
    id: 'v-101',
    serial_no: 1042,
    name_bn: 'মো. রফিকুল ইসলাম',
    father_or_spouse: 'মৃত শামসুল হক',
    nid: '19842691234567891',
    gender: 'M',
    age: 42,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 3,
    area_address: 'পশ্চিম তেজতুরী বাজার, বাসা নং- ৪২/খ',
    phone: '01711-234567',
    turnout_status: 'VOTED'
  },
  {
    id: 'v-102',
    serial_no: 1043,
    name_bn: 'মোসাম্মৎ শাহানা বেগম',
    father_or_spouse: 'মো. রফিকুল ইসলাম',
    nid: '19892691234567892',
    gender: 'F',
    age: 38,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 3,
    area_address: 'পশ্চিম তেজতুরী বাজার, বাসা নং- ৪২/খ',
    phone: '01711-234568',
    turnout_status: 'VOTED'
  },
  {
    id: 'v-103',
    serial_no: 1044,
    name_bn: 'আব্দুল কাদের চৌধুরী',
    father_or_spouse: 'মৃত জালাল উদ্দিন',
    nid: '19522691234567893',
    gender: 'M',
    age: 74,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 1,
    area_address: 'নাখালপাড়া রেলগেট সংলগ্ন, হোল্ডিং- ৮',
    phone: '01819-876543',
    turnout_status: 'NEEDS_ASSISTANCE',
    assistance_note: 'বয়স্ক ও পক্ষাঘাতগ্রস্ত; কেন্দ্র ক্যাম্পে হুইলচেয়ার বা রিকশা সহায়তা প্রয়োজন।'
  },
  {
    id: 'v-104',
    serial_no: 1045,
    name_bn: 'তানভীর হাসান জয়',
    father_or_spouse: 'এম এ জলিল',
    nid: '19982691234567894',
    gender: 'M',
    age: 26,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 4,
    area_address: 'পূর্ব তেজতুরী বাজার, গলি- ৩',
    phone: '01912-334455',
    turnout_status: 'NOT_VOTED'
  },
  {
    id: 'v-105',
    serial_no: 1046,
    name_bn: 'নুসরাত জাহান মিম',
    father_or_spouse: 'মুশতাক আহমেদ',
    nid: '20012691234567895',
    gender: 'F',
    age: 23,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 2,
    area_address: 'গ্রিন রোড স্টাফ কোয়ার্টার',
    phone: '01611-998877',
    turnout_status: 'NOT_VOTED'
  },
  {
    id: 'v-106',
    serial_no: 1047,
    name_bn: 'হাজী মহিউদ্দিন আহমেদ',
    father_or_spouse: 'মৃত হাজী তমিজ উদ্দিন',
    nid: '19602691234567896',
    gender: 'M',
    age: 65,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 1,
    area_address: 'কাওরান বাজার সংলগ্ন কাঁচাবাজার',
    phone: '01715-443322',
    turnout_status: 'VOTED'
  },
  {
    id: 'v-107',
    serial_no: 1048,
    name_bn: 'ফারজানা আক্তার রুমি',
    father_or_spouse: 'ফারুক হোসেন',
    nid: '19942691234567897',
    gender: 'F',
    age: 31,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 3,
    area_address: 'মণিপুরিপাড়া ২নং রোড',
    phone: '01552-112233',
    turnout_status: 'ABSENT',
    assistance_note: 'পেশাগত কারণে বর্তমানে চট্টগ্রামে অবস্থান করছেন।'
  },
  {
    id: 'v-108',
    serial_no: 890,
    name_bn: 'মো. তারেক আজিজ',
    father_or_spouse: 'মকবুল হোসেন',
    nid: '19921098765432101',
    gender: 'M',
    age: 33,
    constituency: 'বগুড়া-৬ (সদর)',
    polling_center: 'বগুড়া জিলা স্কুল (কেন্দ্র-০১)',
    booth_no: 2,
    area_address: 'সূত্রাপুর প্রধান সড়ক, বাসা- ১৫/এ',
    phone: '01712-998800',
    turnout_status: 'VOTED'
  },
  {
    id: 'v-109',
    serial_no: 891,
    name_bn: 'বেগম রাজিয়া সুলতানা',
    father_or_spouse: 'মৃত আশরাফ আলী',
    nid: '19581098765432102',
    gender: 'F',
    age: 68,
    constituency: 'বগুড়া-৬ (সদর)',
    polling_center: 'বগুড়া জিলা স্কুল (কেন্দ্র-০১)',
    booth_no: 1,
    area_address: 'বড়গোলা লেন, বগুড়া',
    phone: '01817-554433',
    turnout_status: 'NEEDS_ASSISTANCE',
    assistance_note: 'দৃষ্টিশক্তি ক্ষীণ; সাথে সহায়তাকারী দরকার।'
  }
];

interface VoterSlipDeskProps {
  currentUser?: CadreUser;
}

export const VoterSlipDesk: React.FC<VoterSlipDeskProps> = ({ currentUser }) => {
  const [voters, setVoters] = useState<VoterRecord[]>(INITIAL_VOTERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [constituencyFilter, setConstituencyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'NOT_VOTED' | 'VOTED' | 'NEEDS_ASSISTANCE' | 'ABSENT'>('ALL');
  const [centerFilter, setCenterFilter] = useState('ALL');

  // Modals state
  const [activeSlip, setActiveSlip] = useState<VoterRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);

  // Form state for adding voter
  const [newVoter, setNewVoter] = useState<Partial<VoterRecord>>({
    name_bn: '',
    father_or_spouse: '',
    nid: '',
    serial_no: 1049,
    gender: 'M',
    age: 30,
    constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
    polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
    booth_no: 1,
    area_address: '',
    phone: '',
    turnout_status: 'NOT_VOTED'
  });

  // Filtered Voters
  const filteredVoters = voters.filter((v) => {
    const matchConstituency = constituencyFilter === 'ALL' || v.constituency.includes(constituencyFilter);
    const matchStatus = statusFilter === 'ALL' || v.turnout_status === statusFilter;
    const matchCenter = centerFilter === 'ALL' || v.polling_center.includes(centerFilter);
    const query = searchQuery.trim().toLowerCase();
    const matchSearch =
      !query ||
      v.name_bn.toLowerCase().includes(query) ||
      v.nid.includes(query) ||
      v.serial_no.toString().includes(query) ||
      (v.phone && v.phone.includes(query)) ||
      v.area_address.toLowerCase().includes(query);

    return matchConstituency && matchStatus && matchCenter && matchSearch;
  });

  // KPI Calculations
  const totalInView = filteredVoters.length;
  const votedCount = filteredVoters.filter((v) => v.turnout_status === 'VOTED').length;
  const notVotedCount = filteredVoters.filter((v) => v.turnout_status === 'NOT_VOTED').length;
  const assistanceCount = filteredVoters.filter((v) => v.turnout_status === 'NEEDS_ASSISTANCE').length;
  const turnoutPercent = totalInView > 0 ? Math.round((votedCount / totalInView) * 100) : 0;

  // Toggle Turnout Status
  const handleToggleStatus = (id: string, newStatus: VoterRecord['turnout_status']) => {
    setVoters((prev) =>
      prev.map((v) => (v.id === id ? { ...v, turnout_status: newStatus } : v))
    );
  };

  const handleAddVoterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVoter.name_bn || !newVoter.nid) return;

    const record: VoterRecord = {
      id: `v-${Date.now()}`,
      serial_no: Number(newVoter.serial_no) || Math.floor(1000 + Math.random() * 9000),
      name_bn: newVoter.name_bn,
      father_or_spouse: newVoter.father_or_spouse || 'উক্ত নহে',
      nid: newVoter.nid,
      gender: newVoter.gender || 'M',
      age: Number(newVoter.age) || 25,
      constituency: newVoter.constituency || 'ঢাকা-১২ (তেজগাঁও-রমনা)',
      polling_center: newVoter.polling_center || 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
      booth_no: Number(newVoter.booth_no) || 1,
      area_address: newVoter.area_address || 'স্থানীয় এলাকা',
      phone: newVoter.phone || '',
      turnout_status: 'NOT_VOTED',
      assistance_note: newVoter.assistance_note
    };

    setVoters([record, ...voters]);
    setShowAddModal(false);
    setNewVoter({
      name_bn: '',
      father_or_spouse: '',
      nid: '',
      serial_no: record.serial_no + 1,
      gender: 'M',
      age: 30,
      constituency: 'ঢাকা-১২ (তেজগাঁও-রমনা)',
      polling_center: 'তেজগাঁও মডেল সরকারি উচ্চ বিদ্যালয় (কেন্দ্র-০৪)',
      booth_no: 1,
      area_address: '',
      phone: '',
      turnout_status: 'NOT_VOTED'
    });
  };

  const handlePrintSlip = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Module Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-emerald-950/30 border border-emerald-500/20 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-100">
                ভোটার স্লিপ ও কেন্দ্র ক্যাম্প ডেস্ক
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                GOTV সহায়তা সক্রিয়
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              ভোটকেন্দ্রের বাইরে দলীয় সহায়তা ক্যাম্প থেকে ভোটার তালিকা তল্লাশি, স্লিপ প্রিন্ট ও লাইভ ভোটার উপস্থিতি ট্র্যাকিং
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowBatchModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all shadow-md"
          >
            <Printer className="w-4 h-4 text-cyan-400" />
            <span>ব্যাচ স্লিপ শিট</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন ভোটার এন্ট্রি</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total In View */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">মোট ভোটার (তালিকাভুক্ত)</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{totalInView} জন</div>
          <div className="text-[11px] text-slate-400 mt-1">ক্যাম্প বুথের দায়িত্বপ্রাপ্ত তালিকা</div>
        </div>

        {/* Turnout Voted */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">ভোট কাস্ট সম্পন্ন</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-400 font-mono">{votedCount} জন</span>
            <span className="text-xs font-bold text-emerald-400/80">({turnoutPercent}%)</span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${turnoutPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Pending Mobilization */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">বাকি ভোটার (GOTV লক্ষ্য)</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">{notVotedCount} জন</div>
          <div className="text-[11px] text-slate-400 mt-1">মাঠকর্মীদের বাড়ি বাড়ি তলব প্রয়োজন</div>
        </div>

        {/* Special Assistance */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">অসুস্থ / রিকশা সহায়তা</span>
            <HeartHandshake className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400 font-mono">{assistanceCount} জন</div>
          <div className="text-[11px] text-rose-400/80 mt-1">ক্যাম্প স্বেচ্ছাসেবক মোবিলাইজড</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="এনআইডি, ভোটার নাম, ক্রমিক নং অথবা ফোন দিয়ে খুঁজুন..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
            />
          </div>

          {/* Constituency Filter */}
          <div className="md:col-span-3">
            <select
              value={constituencyFilter}
              onChange={(e) => setConstituencyFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50"
            >
              <option value="ALL">সকল আসন (সার্বজনীন)</option>
              <option value="ঢাকা-১২">ঢাকা-১২ (তেজগাঁও-রমনা)</option>
              <option value="বগুড়া-৬">বগুড়া-৬ (সদর)</option>
            </select>
          </div>

          {/* Turnout Status Filter */}
          <div className="md:col-span-4">
            <div className="flex rounded-xl bg-obsidian-950 p-1 border border-slate-800">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'ALL'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                সব
              </button>
              <button
                onClick={() => setStatusFilter('VOTED')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'VOTED'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ভোট সম্পন্ন
              </button>
              <button
                onClick={() => setStatusFilter('NOT_VOTED')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'NOT_VOTED'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                বাকি আছেন
              </button>
              <button
                onClick={() => setStatusFilter('NEEDS_ASSISTANCE')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'NEEDS_ASSISTANCE'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                জরুরি সহায়তা
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Voters Table */}
      <div className="rounded-2xl bg-obsidian-900/80 border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 bg-obsidian-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">ক্রমিক নং</th>
                <th className="py-3.5 px-4">ভোটারের নাম ও তথ্য</th>
                <th className="py-3.5 px-4">এনআইডি নম্বর</th>
                <th className="py-3.5 px-4">ভোটকেন্দ্র ও কক্ষ নং</th>
                <th className="py-3.5 px-4">ঠিকানা ও এলাকা</th>
                <th className="py-3.5 px-4 text-center">উপস্থিতি স্ট্যাটাস</th>
                <th className="py-3.5 px-4 text-right">স্লিপ অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-xs">
              {filteredVoters.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <AlertCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    কোনো ভোটার রেকর্ড পাওয়া যায়নি। অনুসন্ধান ফিল্টার পরিবর্তন করুন।
                  </td>
                </tr>
              ) : (
                filteredVoters.map((voter) => (
                  <tr
                    key={voter.id}
                    className={`hover:bg-slate-800/30 transition-colors ${
                      voter.turnout_status === 'VOTED'
                        ? 'bg-emerald-950/10'
                        : voter.turnout_status === 'NEEDS_ASSISTANCE'
                        ? 'bg-rose-950/15'
                        : ''
                    }`}
                  >
                    {/* Serial No */}
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                      #{voter.serial_no}
                    </td>

                    {/* Name & Details */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-100">{voter.name_bn}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>পিতা/স্বামী: {voter.father_or_spouse}</span>
                        <span>•</span>
                        <span>বয়স: {voter.age}</span>
                        <span>({voter.gender === 'M' ? 'পুরুষ' : 'মহিলা'})</span>
                      </div>
                    </td>

                    {/* NID */}
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {voter.nid}
                    </td>

                    {/* Center & Booth */}
                    <td className="py-3 px-4">
                      <div className="text-slate-200 font-medium truncate max-w-[200px]" title={voter.polling_center}>
                        {voter.polling_center}
                      </div>
                      <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
                        কক্ষ / বুথ নং: {voter.booth_no}
                      </div>
                    </td>

                    {/* Address & Note */}
                    <td className="py-3 px-4 text-slate-400">
                      <div className="truncate max-w-[180px]">{voter.area_address}</div>
                      {voter.assistance_note && (
                        <div className="text-[10px] text-rose-400 font-bold mt-0.5 truncate max-w-[180px]">
                          ⚠️ {voter.assistance_note}
                        </div>
                      )}
                    </td>

                    {/* Turnout Status Action */}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex rounded-lg bg-obsidian-950 p-1 border border-slate-800">
                        <button
                          onClick={() => handleToggleStatus(voter.id, 'VOTED')}
                          title="ভোট দিয়েছেন মার্ক করুন"
                          className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                            voter.turnout_status === 'VOTED'
                              ? 'bg-emerald-500 text-obsidian-950 font-black'
                              : 'text-slate-400 hover:text-emerald-400'
                          }`}
                        >
                          ভোট সম্পন্ন
                        </button>
                        <button
                          onClick={() => handleToggleStatus(voter.id, 'NOT_VOTED')}
                          title="বাকি আছেন"
                          className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                            voter.turnout_status === 'NOT_VOTED'
                              ? 'bg-amber-500 text-obsidian-950 font-black'
                              : 'text-slate-400 hover:text-amber-400'
                          }`}
                        >
                          বাকি
                        </button>
                        <button
                          onClick={() => handleToggleStatus(voter.id, 'NEEDS_ASSISTANCE')}
                          title="জরুরি সহায়তা"
                          className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                            voter.turnout_status === 'NEEDS_ASSISTANCE'
                              ? 'bg-rose-500 text-white font-black'
                              : 'text-slate-400 hover:text-rose-400'
                          }`}
                        >
                          সহায়তা
                        </button>
                      </div>
                    </td>

                    {/* Action: Slip & Call */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {voter.phone && (
                          <a
                            href={`tel:${voter.phone}`}
                            title={`কল করুন: ${voter.phone}`}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          </a>
                        )}
                        <button
                          onClick={() => setActiveSlip(voter)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>স্লিপ প্রিন্ট</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Single Printable Slip Modal */}
      {activeSlip && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-3xl p-6 max-w-md w-full shadow-2xl relative border-4 border-slate-900">
            {/* Top Close Button for screen */}
            <button
              onClick={() => setActiveSlip(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all print:hidden"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Printable Slip Layout */}
            <div id="voter-slip-printable" className="space-y-4">
              {/* Slip Header */}
              <div className="text-center border-b-2 border-dashed border-slate-400 pb-3">
                <div className="text-[10px] font-bold text-slate-600 tracking-wider">
                  জাতীয় সংসদ নির্বাচন ২০২৬ • কর্মীশক্তি সহায়তা ডেস্ক
                </div>
                <h3 className="text-lg font-black text-slate-950 mt-0.5">
                  ভোটার তথ্য ও নির্দেশিকা স্লিপ
                </h3>
                <div className="inline-block mt-1 px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black border border-emerald-300">
                  {activeSlip.constituency}
                </div>
              </div>

              {/* Voter Identity Grid */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-center border-b border-slate-200 pb-1.5">
                  <span className="text-xs text-slate-600 font-medium">ভোটার ক্রমিক নম্বর:</span>
                  <span className="text-lg font-black font-mono text-emerald-700">
                    #{activeSlip.serial_no}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-1.5">
                  <span className="text-xs text-slate-600 font-medium">ভোটারের নাম:</span>
                  <span className="text-sm font-black text-slate-900">{activeSlip.name_bn}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-1.5">
                  <span className="text-xs text-slate-600 font-medium">পিতা/স্বামীর নাম:</span>
                  <span className="text-xs font-bold text-slate-800">{activeSlip.father_or_spouse}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-1.5">
                  <span className="text-xs text-slate-600 font-medium">জাতীয় পরিচয়পত্র (NID):</span>
                  <span className="text-xs font-mono font-bold text-slate-900">{activeSlip.nid}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-600 font-medium">বয়স ও লিঙ্গ:</span>
                  <span className="text-xs font-bold text-slate-800">
                    {activeSlip.age} বছর ({activeSlip.gender === 'M' ? 'পুরুষ' : 'মহিলা'})
                  </span>
                </div>
              </div>

              {/* Polling Station & Booth Highlight */}
              <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-3.5 text-center space-y-1">
                <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide">
                  ভোটকেন্দ্রের নাম:
                </div>
                <div className="text-sm font-black text-emerald-950">
                  {activeSlip.polling_center}
                </div>
                <div className="mt-2 pt-2 border-t border-emerald-200 flex justify-around items-center">
                  <div>
                    <span className="text-[10px] text-emerald-700 block">কক্ষ / বুথ নম্বর:</span>
                    <span className="text-2xl font-black text-emerald-900">
                      কক্ষ-{activeSlip.booth_no}
                    </span>
                  </div>
                  <div className="border-l border-emerald-300 pl-4">
                    <span className="text-[10px] text-emerald-700 block">ভোটগ্রহণের সময়:</span>
                    <span className="text-xs font-bold text-emerald-900">
                      সকাল ৮:০০ - বিকাল ৪:০০
                    </span>
                  </div>
                </div>
              </div>

              {/* Instructions & Candidate Symbol Badge */}
              <div className="border-t-2 border-dashed border-slate-400 pt-3 flex items-center justify-between text-[11px] text-slate-600">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800">ভোটারদের জন্য জরুরি নির্দেশ:</div>
                  <div>• ভোটকেন্দ্রে মোবাইল ফোন সঙ্গে নিয়ে প্রবেশ নিষেধ।</div>
                  <div>• এনআইডি বা এই স্লিপ প্রিজাইডিং অফিসারকে দেখান।</div>
                </div>
                {/* QR Simulation */}
                <div className="w-14 h-14 bg-slate-900 p-1 rounded-lg flex items-center justify-center text-white shrink-0">
                  <QrCode className="w-12 h-12" />
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-500 pt-1">
                ভোট আপনার নাগরিক অধিকার ও পবিত্র আমানত • সুস্থ ধারার রাজনীতি গড়ুন
              </div>
            </div>

            {/* Print Action Button */}
            <div className="mt-5 flex gap-3 print:hidden">
              <button
                onClick={handlePrintSlip}
                className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>স্লিপ প্রিন্ট করুন</span>
              </button>
              <button
                onClick={() => setActiveSlip(null)}
                className="px-5 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm transition-all"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Print Preview Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 rounded-3xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Printer className="w-5 h-5 text-cyan-400" />
                  <span>ব্যাচ ভোটার স্লিপ বিতরণ শিট (A4 শিট প্রিভিউ)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  মাঠকর্মীদের জন্য একসাথে {filteredVoters.slice(0, 6).length} টি ভোটার স্লিপ ফরম্যাট করা হয়েছে
                </p>
              </div>
              <button
                onClick={() => setShowBatchModal(false)}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grid of Slips */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              {filteredVoters.slice(0, 6).map((v) => (
                <div
                  key={v.id}
                  className="bg-white text-slate-900 p-4 rounded-2xl border-2 border-slate-800 shadow-md space-y-2 text-xs"
                >
                  <div className="flex justify-between items-center border-b border-dashed border-slate-400 pb-1 font-mono font-bold">
                    <span className="text-emerald-700">ভোটার ক্রমিক #{v.serial_no}</span>
                    <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded text-[10px]">
                      কক্ষ-{v.booth_no}
                    </span>
                  </div>
                  <div>
                    <div className="font-black text-sm text-slate-950">{v.name_bn}</div>
                    <div className="text-[11px] text-slate-600">পিতা/স্বামী: {v.father_or_spouse}</div>
                    <div className="text-[11px] text-slate-600 font-mono">NID: {v.nid}</div>
                  </div>
                  <div className="bg-slate-100 p-2 rounded-lg text-[11px] font-bold text-slate-800">
                    কেন্দ্র: {v.polling_center}
                  </div>
                  <div className="text-[10px] text-slate-500 text-center pt-1 border-t border-slate-200">
                    সময়: সকাল ৮:০০ - বিকাল ৪:০০ • কর্মীশক্তি ক্যাম্প ডেস্ক
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => window.print()}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg"
              >
                <Printer className="w-4 h-4" />
                <span>সবগুলো প্রিন্ট করুন</span>
              </button>
              <button
                onClick={() => setShowBatchModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Voter Record Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 rounded-3xl p-6 max-w-lg w-full shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-400" />
                  <span>নতুন ভোটার ডাটা এন্ট্রি</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  কেন্দ্র ক্যাম্পের জন্য সরাসরি রেজিস্টারে ভোটার যুক্ত করুন
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddVoterSubmit} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">ভোটারের পুরো নাম *</label>
                  <input
                    type="text"
                    required
                    value={newVoter.name_bn}
                    onChange={(e) => setNewVoter({ ...newVoter, name_bn: e.target.value })}
                    placeholder="উদাঃ মো. রফিকুল ইসলাম"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">পিতা বা স্বামীর নাম</label>
                  <input
                    type="text"
                    value={newVoter.father_or_spouse}
                    onChange={(e) => setNewVoter({ ...newVoter, father_or_spouse: e.target.value })}
                    placeholder="উদাঃ শামসুল হক"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-400 font-bold mb-1">এনআইডি নম্বর (১০/১৩/১৭ ডিজিট) *</label>
                  <input
                    type="text"
                    required
                    value={newVoter.nid}
                    onChange={(e) => setNewVoter({ ...newVoter, nid: e.target.value })}
                    placeholder="উদাঃ 19842691234567891"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">ভোটার ক্রমিক নং *</label>
                  <input
                    type="number"
                    required
                    value={newVoter.serial_no}
                    onChange={(e) => setNewVoter({ ...newVoter, serial_no: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">লিঙ্গ</label>
                  <select
                    value={newVoter.gender}
                    onChange={(e) => setNewVoter({ ...newVoter, gender: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-emerald-500/50"
                  >
                    <option value="M">পুরুষ</option>
                    <option value="F">মহিলা</option>
                    <option value="OTHER">অন্যান্য</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">বয়স</label>
                  <input
                    type="number"
                    value={newVoter.age}
                    onChange={(e) => setNewVoter({ ...newVoter, age: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">কক্ষ / বুথ নং *</label>
                  <input
                    type="number"
                    required
                    value={newVoter.booth_no}
                    onChange={(e) => setNewVoter({ ...newVoter, booth_no: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">ভোটকেন্দ্রের নাম</label>
                <input
                  type="text"
                  value={newVoter.polling_center}
                  onChange={(e) => setNewVoter({ ...newVoter, polling_center: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">ঠিকানা / গ্রাম / লেন</label>
                  <input
                    type="text"
                    value={newVoter.area_address}
                    onChange={(e) => setNewVoter({ ...newVoter, area_address: e.target.value })}
                    placeholder="উদাঃ পশ্চিম তেজতুরী বাজার"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">মোবাইল নম্বর (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={newVoter.phone}
                    onChange={(e) => setNewVoter({ ...newVoter, phone: e.target.value })}
                    placeholder="017xxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">বিশেষ সহায়তা বা মন্তব্য (যদি থাকে)</label>
                <input
                  type="text"
                  value={newVoter.assistance_note || ''}
                  onChange={(e) => setNewVoter({ ...newVoter, assistance_note: e.target.value })}
                  placeholder="উদাঃ বয়স্ক, হুইলচেয়ার প্রয়োজন"
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 text-white font-bold shadow-lg"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
