'use client';

import React, { useState, useMemo } from 'react';
import { PaginationBar } from './PaginationBar';
import {
  Scale,
  ShieldAlert,
  FileCheck,
  AlertOctagon,
  Calendar,
  Phone,
  Plus,
  Search,
  Filter,
  CheckCircle,
  Copy,
  Printer,
  X,
  ExternalLink,
  Users,
  Building2,
  DollarSign,
  Clock,
  Check
} from 'lucide-react';
import { CadreUser } from '@kormi/shared-types';

export interface DetainedCadre {
  id: string;
  name: string;
  role_designation: string;
  unit_name: string;
  phone: string;
  nid: string;
  arrest_date: string;
  arrest_time: string;
  thana_name: string;
  investigating_officer?: string;
  io_phone?: string;
  fir_case_no: string;
  penal_sections: string;
  current_location: string;
  custody_status: 'POLICE_CUSTODY' | 'REMAND' | 'JAIL_CUSTODY' | 'BAIL_GRANTED' | 'HOSPITALIZED';
  assigned_lawyer: string;
  lawyer_phone: string;
  lawyer_bar: string;
  next_hearing_date: string;
  court_name: string;
  legal_aid_fund_allocated: number;
  family_contact: string;
  family_phone: string;
  urgent_notes?: string;
}

const INITIAL_DETAINED: DetainedCadre[] = [
  {
    id: 'det-1',
    name: 'তৌহিদুল ইসলাম শাকিল',
    role_designation: 'যুগ্ম সাধারণ সম্পাদক',
    unit_name: 'ঢাকা মহানগর উত্তর যুব সেল',
    phone: '01712-345678',
    nid: '19852691234567890',
    arrest_date: '২৮ নভেম্বর ২০২৬',
    arrest_time: 'রাত ১১:৩০',
    thana_name: 'তেজগাঁও শিল্পাঞ্চল থানা',
    investigating_officer: 'এসআই মো. কামরুল হাসান',
    io_phone: '01713-377000',
    fir_case_no: 'জিআর মামলা নং- ৪২/২৬ (তেজগাঁও)',
    penal_sections: 'দণ্ডবিধি ১৪৩/৩২৩/৩২৫/৩০৭ ও বিস্ফোরক ৩/৪ ধারা',
    current_location: 'কেরানীগঞ্জ ঢাকা কেন্দ্রীয় কারাগার (সেল-০৭)',
    custody_status: 'JAIL_CUSTODY',
    assigned_lawyer: 'অ্যাডভোকেট সৈয়দ নাজমুল হক',
    lawyer_phone: '01819-223344',
    lawyer_bar: 'ঢাকা বার অ্যাসোসিয়েশন / সুপ্রিম কোর্ট',
    next_hearing_date: '০৩ ডিসেম্বর ২০২৬',
    court_name: 'বিজ্ঞ মহানগর দায়রা জজ আদালত, ঢাকা',
    legal_aid_fund_allocated: 35000,
    family_contact: 'মোসাম্মৎ সুলতানা রাজিয়া (স্ত্রী)',
    family_phone: '01712-998877',
    urgent_notes: 'ডায়াবেটিস ও হৃদরোগের নিয়মিত ইনসুলিন ওষুধ কারাগারে পৌঁছানো জরুরি।'
  },
  {
    id: 'det-2',
    name: 'মো. আসিফ ইকবাল জয়',
    role_designation: 'আহ্বায়ক, ওয়ার্ড কমিটি',
    unit_name: 'তেজগাঁও ২৪নং ওয়ার্ড',
    phone: '01911-556677',
    nid: '19952691234567899',
    arrest_date: '২৯ নভেম্বর ২০২৬',
    arrest_time: 'বিকেল ০৪:১৫',
    thana_name: 'রমনা মডেল থানা',
    investigating_officer: 'ইন্সপেক্টর (তদন্ত) আব্দুল খালেক',
    io_phone: '01713-377111',
    fir_case_no: 'রমনা থানা মামলা নং- ১৮/২৬',
    penal_sections: 'দণ্ডবিধি ১৪৩/১৪৭/১৪৮/৩৫৩ (সরকারি কাজে বাধা)',
    current_location: 'ডিবি কার্যালয় (মিন্টো রোড, ২ দিনের রিমান্ডে)',
    custody_status: 'REMAND',
    assigned_lawyer: 'ব্যারিস্টার কায়সার কামাল সাদী',
    lawyer_phone: '01711-445566',
    lawyer_bar: 'সুপ্রিম কোর্ট বার অ্যাসোসিয়েশন',
    next_hearing_date: '০২ ডিসেম্বর ২০২৬',
    court_name: 'বিজ্ঞ চীফ মেট্রোপলিটন ম্যাজিস্ট্রেট (সিএমএম) আদালত',
    legal_aid_fund_allocated: 50000,
    family_contact: 'আনোয়ারুল কবির (পিতা)',
    family_phone: '01815-112233',
    urgent_notes: 'রিমান্ডে শারীরিক নির্যাতন প্রতিরোধে মহামান্য হাইকোর্টের রিমান্ড নির্দেশনা মনিটর করা হচ্ছে।'
  },
  {
    id: 'det-3',
    name: 'ফারহানা শারমিন লিমা',
    role_designation: 'সদস্য সচিব, মহিলা উইং',
    unit_name: 'মিরপুর থানা কমিটি',
    phone: '01552-667788',
    nid: '19902691234567888',
    arrest_date: '২৬ নভেম্বর ২০২৬',
    arrest_time: 'সন্ধ্যা ০৬:০০',
    thana_name: 'মিরপুর মডেল থানা',
    investigating_officer: 'এসআই তাহমিনা আক্তার',
    io_phone: '01713-377222',
    fir_case_no: 'মিরপুর মামলা নং- ৩১/২৬',
    penal_sections: 'দণ্ডবিধি ১৪৩/৪২৭ (যানবাহন ভাঙচুর)',
    current_location: 'কাশিমপুর মহিলা কেন্দ্রীয় কারাগার',
    custody_status: 'BAIL_GRANTED',
    assigned_lawyer: 'অ্যাডভোকেট সেলিনা পারভীন',
    lawyer_phone: '01715-990011',
    lawyer_bar: 'ঢাকা বার অ্যাসোসিয়েশন',
    next_hearing_date: '১৫ জানুয়ারি ২০২৭',
    court_name: 'বিজ্ঞ অতিরিক্ত সিএমএম আদালত-৩',
    legal_aid_fund_allocated: 20000,
    family_contact: 'মো. রিয়াজ উদ্দিন (স্বামী)',
    family_phone: '01711-002233',
    urgent_notes: 'জামিন বন্ড দাখিল সম্পন্ন হয়েছে। কারাগার থেকে মুক্তির অপেক্ষায়।'
  },
  {
    id: 'det-4',
    name: 'মাহমুদুল হাসান তারেক',
    role_designation: 'সাধারণ সম্পাদক',
    unit_name: 'বগুড়া জেলা ছাত্র সেল',
    phone: '01719-887766',
    nid: '19981098765432199',
    arrest_date: '২৭ নভেম্বর ২০২৬',
    arrest_time: 'রাত ০১:০০',
    thana_name: 'বগুড়া সদর থানা',
    investigating_officer: 'এসআই মোস্তাফিজুর রহমান',
    fir_case_no: 'বগুড়া সদর মামলা নং- ৫৬/২৬',
    penal_sections: 'বিশেষ ক্ষমতা আইন ১৯৭৪ এর ১৫(৩)/২৫(ঘ) ধারা',
    current_location: 'বগুড়া জেলা কারাগার (হাজতখানা)',
    custody_status: 'JAIL_CUSTODY',
    assigned_lawyer: 'অ্যাডভোকেট একেএম সাইফুল ইসলাম',
    lawyer_phone: '01712-443322',
    lawyer_bar: 'বগুড়া জেলা বার অ্যাসোসিয়েশন',
    next_hearing_date: '০৪ ডিসেম্বর ২০২৬',
    court_name: 'বিজ্ঞ জেলা ও দায়রা জজ আদালত, বগুড়া',
    legal_aid_fund_allocated: 25000,
    family_contact: 'মুর্শেদা বেগম (মাতা)',
    family_phone: '01719-001122',
    urgent_notes: 'গায়েবি ও রাজনৈতিক উদ্দেশ্যে মামলা। দ্রুত মিস কেস ফাইলিং প্রয়োজন।'
  }
];

interface LegalDefenseCellProps {
  currentUser?: CadreUser;
}

export const LegalDefenseCell: React.FC<LegalDefenseCellProps> = ({ currentUser }) => {
  const [detainedList, setDetainedList] = useState<DetainedCadre[]>(INITIAL_DETAINED);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedCaseForDraft, setSelectedCaseForDraft] = useState<DetainedCadre | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Form State for Adding New Detained Cadre
  const [newCase, setNewCase] = useState<Partial<DetainedCadre>>({
    name: '',
    role_designation: '',
    unit_name: '',
    phone: '',
    nid: '',
    arrest_date: 'আজকের তারিখ',
    arrest_time: 'রাত ১০:০০',
    thana_name: '',
    investigating_officer: '',
    fir_case_no: '',
    penal_sections: 'দণ্ডবিধি ১৪৩/৩২৩/৩২৫/৩০৭ ধারা',
    current_location: 'ঢাকা কেন্দ্রীয় কারাগার',
    custody_status: 'POLICE_CUSTODY',
    assigned_lawyer: 'কেন্দ্রীয় প্যানেল আইনজীবী',
    lawyer_phone: '01819-000000',
    lawyer_bar: 'ঢাকা বার অ্যাসোসিয়েশন',
    next_hearing_date: 'পরবর্তী কার্যদিবস',
    court_name: 'বিজ্ঞ সিএমএম আদালত, ঢাকা',
    legal_aid_fund_allocated: 25000,
    family_contact: '',
    family_phone: '',
    urgent_notes: ''
  });

  const [legalPage, setLegalPage] = useState(1);

  // Filtered List
  const filteredList = useMemo(
    () =>
      detainedList.filter((item) => {
        const matchStatus = statusFilter === 'ALL' || item.custody_status === statusFilter;
        const q = searchQuery.trim().toLowerCase();
        const matchSearch =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.thana_name.toLowerCase().includes(q) ||
          item.fir_case_no.toLowerCase().includes(q) ||
          item.assigned_lawyer.toLowerCase().includes(q) ||
          item.current_location.toLowerCase().includes(q);

        return matchStatus && matchSearch;
      }),
    [detainedList, statusFilter, searchQuery]
  );

  const pagedLegalList = useMemo(
    () => filteredList.slice((legalPage - 1) * 6, legalPage * 6),
    [filteredList, legalPage]
  );

  // KPI Calculations
  const totalDetained = detainedList.length;
  const inJail = detainedList.filter((d) => d.custody_status === 'JAIL_CUSTODY').length;
  const inRemand = detainedList.filter((d) => d.custody_status === 'REMAND').length;
  const bailGranted = detainedList.filter((d) => d.custody_status === 'BAIL_GRANTED').length;
  const totalFundAllocated = detainedList.reduce((acc, curr) => acc + curr.legal_aid_fund_allocated, 0);

  const getStatusBadge = (status: DetainedCadre['custody_status']) => {
    switch (status) {
      case 'REMAND':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse">
            🚨 রিমান্ডে রয়েছে
          </span>
        );
      case 'POLICE_CUSTODY':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
            থানা কাস্টডিতে
          </span>
        );
      case 'JAIL_CUSTODY':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">
            কারাগারে বন্দি
          </span>
        );
      case 'BAIL_GRANTED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            ✓ জামিন মঞ্জুর
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-500/20 text-slate-400">
            পর্যবেক্ষণে
          </span>
        );
    }
  };

  const handleCopyBailPetition = () => {
    if (!selectedCaseForDraft) return;

    const draftText = `বিজ্ঞ চীফ মেট্রোপলিটন ম্যাজিস্ট্রেট (সিএমএম) আদালত, ঢাকা।
    
মামলা নং: ${selectedCaseForDraft.fir_case_no}
থানা: ${selectedCaseForDraft.thana_name}
ধারা: ${selectedCaseForDraft.penal_sections}

সরকার ..................................................... বাদী
বনাম
${selectedCaseForDraft.name}, পিতা: উক্ত নহে, সাং: ${selectedCaseForDraft.unit_name}
............................................................. হাজতি আসামি

আসামি পক্ষে ফৌজদারি কার্যবিধির ৪৯৭ ধারা মোতাবেক নিয়মিত জামিনের দরখাস্ত:

সবিনয় বিনীত নিবেদন এই যে,
১. এজাহারে বর্ণিত তারিখ ও সময়ে আসামি ঘটনাস্থলে উপস্থিত ছিলেন না এবং তিনি কোনো বেআইনি সমাবেশের সহিত জড়িত ছিলেন না।
২. আসামি একজন সম্মানিত রাজনৈতিক কর্মী ও সামাজিক ব্যক্তি। রাজনৈতিক প্রতিহিংসা ও প্রতিপক্ষের সাজানো মিথ্যা তথ্যের ভিত্তিতে তাঁহাকে অত্র মামলায় ফাঁসানো হইয়াছে।
৩. আসামির হেফাজত হইতে কোনো প্রকার অবৈধ অস্ত্র বা বিস্ফোরক দ্রব্য উদ্ধার হয় নাই এবং এজাহারে তাঁহার বিরুদ্ধে কোনো সুনির্দিষ্ট ফৌজদারি কার্যকলাপে অংশগ্রহণের প্রমাণ নাই।
৪. আসামি কোনো দাগী অপরাধী নহেন, তিনি স্থানীয় স্থায়ী বাসিন্দা এবং জামিন পাইলে কোনো অবস্থাতেই পলায়ন বা সাক্ষ্যপ্রমাণ নষ্ট করিবেন না। বিজ্ঞ আদালতের নির্দেশিত সকল শর্ত তিনি মান্য করিতে বাধ্য থাকিবেন।

অতএব, প্রার্থনা এই যে, উপরোক্ত সকল পারিপার্শ্বিক অবস্থা ও আইনগত দিক বিবেচনা করত অত্র নিয়মিত জামিন আবেদন মঞ্জুর করিতে আদালতের সদয় মর্জি হয়।

আবেদনকারী পক্ষে—
${selectedCaseForDraft.assigned_lawyer}
অ্যাডভোকেট, ${selectedCaseForDraft.lawyer_bar}
মোবাইল: ${selectedCaseForDraft.lawyer_phone}`;

    try {
      navigator.clipboard.writeText(draftText);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 3000);
    } catch (e) {
      // fallback
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCase.name || !newCase.thana_name) return;

    const record: DetainedCadre = {
      id: `det-${Date.now()}`,
      name: newCase.name,
      role_designation: newCase.role_designation || 'সক্রিয় কর্মী',
      unit_name: newCase.unit_name || 'থানা কমিটি',
      phone: newCase.phone || '01xxxxxxxxx',
      nid: newCase.nid || 'N/A',
      arrest_date: newCase.arrest_date || 'এইমাত্র',
      arrest_time: newCase.arrest_time || 'অজ্ঞাত সময়',
      thana_name: newCase.thana_name,
      investigating_officer: newCase.investigating_officer,
      fir_case_no: newCase.fir_case_no || 'মামলা তদন্তাধীন',
      penal_sections: newCase.penal_sections || 'দণ্ডবিধি ১৪৩/৩২৩/৩০৭ ধারা',
      current_location: newCase.current_location || 'থানা হাজত',
      custody_status: newCase.custody_status || 'POLICE_CUSTODY',
      assigned_lawyer: newCase.assigned_lawyer || 'প্যানেল আইনজীবী দল',
      lawyer_phone: newCase.lawyer_phone || '০১৯৭৭-৮৮৯৯০০',
      lawyer_bar: newCase.lawyer_bar || 'জেলা বার অ্যাসোসিয়েশন',
      next_hearing_date: newCase.next_hearing_date || 'শুনানির তারিখ অপেক্ষমাণ',
      court_name: newCase.court_name || 'বিজ্ঞ সিএমএম আদালত',
      legal_aid_fund_allocated: Number(newCase.legal_aid_fund_allocated) || 20000,
      family_contact: newCase.family_contact || 'পরিবারের সাথে যোগাযোগকৃত',
      family_phone: newCase.family_phone || '',
      urgent_notes: newCase.urgent_notes
    };

    setDetainedList([record, ...detainedList]);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Module Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-rose-950/30 border border-rose-500/20 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-inner">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-100">
                আইন সহায়তা ও বন্দি নেতাকর্মী সেল
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                ২৪/৭ লিগ্যাল এইড সক্রিয়
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              রাজনৈতিক মামলায় আটক নেতাকর্মীদের কারাগার ট্র্যাকিং, জামিন শুনানির তারিখ, প্যানেল আইনজীবী সমন্বয় ও জরুরি বেল পিটিশন ড্রাফটার
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
            <Phone className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            <span>জরুরি লিগ্যাল হটলাইন: <strong className="text-white font-mono">০১৯৭৭-৮৮৯৯০০</strong></span>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white shadow-lg shadow-rose-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন মামলা / গ্রেপ্তার ডকেট</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Detained */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">মোট আটক / মামলাভুক্ত</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{totalDetained} জন</div>
          <div className="text-[11px] text-slate-400 mt-1">দলের কেন্দ্রীয় তালিকায় নিবন্ধিত</div>
        </div>

        {/* Remand Alert */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-rose-900/30 backdrop-blur-md">
          <div className="flex items-center justify-between text-rose-400 mb-2">
            <span className="text-xs font-bold">রিমান্ডে জিজ্ঞাসাবাদ</span>
            <AlertOctagon className="w-4 h-4 text-rose-500 animate-pulse" />
          </div>
          <div className="text-2xl font-black text-rose-400 font-mono">{inRemand} জন</div>
          <div className="text-[11px] text-rose-400/80 mt-1">হাইকোর্ট লিগ্যাল সেল সার্বক্ষণিক তদারকিতে</div>
        </div>

        {/* In Jail Custody */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">কারাগারে বন্দি / জামিন শুনানি</span>
            <Building2 className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-400 font-mono">{inJail} জন</div>
          <div className="text-[11px] text-slate-400 mt-1">কেরানীগঞ্জ ও কাশিমপুর কারাগারে</div>
        </div>

        {/* Bail Granted & Defense Fund */}
        <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 backdrop-blur-md">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-bold">জামিন লাভ / লড়াই ফান্ড</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-emerald-400 font-mono">
              ৳ {totalFundAllocated.toLocaleString('bn-BD')}
            </span>
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-1">
            {bailGranted} জনের জামিন বন্ড মঞ্জুর সম্পন্ন
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নেতাকর্মীর নাম, থানা, মামলা নম্বর বা আইনজীবী দিয়ে খুঁজুন..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500/50"
            />
          </div>

          <div className="md:col-span-5">
            <div className="flex rounded-xl bg-obsidian-950 p-1 border border-slate-800">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'ALL'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                সব
              </button>
              <button
                onClick={() => setStatusFilter('REMAND')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'REMAND'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                রিমান্ডে
              </button>
              <button
                onClick={() => setStatusFilter('JAIL_CUSTODY')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'JAIL_CUSTODY'
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                কারাগারে
              </button>
              <button
                onClick={() => setStatusFilter('BAIL_GRANTED')}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all ${
                  statusFilter === 'BAIL_GRANTED'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                জামিন প্রাপ্ত
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detained Cadres Cards / Dossiers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {pagedLegalList.map((cadre) => (
          <div
            key={cadre.id}
            className="p-5 rounded-2xl bg-obsidian-900/80 border border-slate-800 hover:border-slate-700 transition-all space-y-4 shadow-lg"
          >
            {/* Top row: Name & Status */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-black text-sm text-slate-200">
                  {cadre.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">{cadre.name}</h3>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {cadre.role_designation} • {cadre.unit_name}
                  </div>
                </div>
              </div>
              <div>{getStatusBadge(cadre.custody_status)}</div>
            </div>

            {/* Detention Details Grid */}
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-obsidian-950 border border-slate-800/80 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">আটকের সময় ও থানা:</span>
                <span className="text-slate-200 font-medium">
                  {cadre.arrest_date} ({cadre.arrest_time})
                </span>
                <span className="text-[11px] text-cyan-400 block mt-0.5 font-bold">
                  {cadre.thana_name}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold block">বর্তমান অবস্থান / হেফাজত:</span>
                <span className="text-slate-200 font-medium truncate block" title={cadre.current_location}>
                  {cadre.current_location}
                </span>
                <span className="text-[11px] text-rose-400 block mt-0.5 font-mono">
                  {cadre.investigating_officer || 'তদন্ত কর্মকর্তা নির্ধারিত'}
                </span>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-800/60">
                <span className="text-[10px] text-slate-500 font-bold block">মামলা ও ধারা:</span>
                <span className="text-amber-400 font-mono font-bold">{cadre.fir_case_no}</span>
                <div className="text-[11px] text-slate-300 mt-0.5">{cadre.penal_sections}</div>
              </div>
            </div>

            {/* Lawyer & Bail Hearing */}
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                  <Scale className="w-3.5 h-3.5 text-emerald-400" />
                  <span>আইনজীবী: {cadre.assigned_lawyer}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  আদালত: {cadre.court_name}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-bold">পরবর্তী শুনানি:</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono font-bold text-[11px] inline-block mt-0.5">
                  {cadre.next_hearing_date}
                </span>
              </div>
            </div>

            {/* Urgent Note if exists */}
            {cadre.urgent_notes && (
              <div className="text-[11px] p-2.5 rounded-xl bg-rose-950/20 border border-rose-900/30 text-rose-300">
                <strong className="text-rose-400 font-bold block mb-0.5">⚠️ জরুরি সতর্কতা / চিকিৎসা সহায়তা:</strong>
                {cadre.urgent_notes}
              </div>
            )}

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${cadre.lawyer_phone}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold transition-all"
                >
                  <Phone className="w-3.5 h-3.5 text-cyan-400" />
                  <span>আইনজীবী কল</span>
                </a>
                {cadre.family_phone && (
                  <a
                    href={`tel:${cadre.family_phone}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold transition-all"
                  >
                    <span>পরিবার</span>
                  </a>
                )}
              </div>

              <button
                onClick={() => setSelectedCaseForDraft(cadre)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 font-bold transition-all"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>জামিন পিটিশন ড্রাফট</span>
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl overflow-hidden border border-slate-800">
        <PaginationBar
          currentPage={legalPage}
          totalItems={filteredList.length}
          pageSize={6}
          onPageChange={setLegalPage}
          itemLabelBn="টি আইনি কেস"
        />
      </div>

      {/* Bail Petition Draft Modal */}
      {selectedCaseForDraft && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Scale className="w-5 h-5 text-rose-400" />
                  <span>জরুরি নিয়মিত জামিন আবেদন ড্রাফট</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  আসামি: <strong className="text-white">{selectedCaseForDraft.name}</strong> •{' '}
                  {selectedCaseForDraft.fir_case_no}
                </p>
              </div>
              <button
                onClick={() => setSelectedCaseForDraft(null)}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Generated Petition Content */}
            <div className="mt-4 p-5 rounded-2xl bg-white text-slate-900 font-serif text-xs leading-relaxed space-y-3 border-2 border-slate-300 shadow-inner">
              <div className="text-center font-bold pb-2 border-b border-slate-300">
                <div className="text-sm font-black">{selectedCaseForDraft.court_name}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {selectedCaseForDraft.fir_case_no} • ধারা: {selectedCaseForDraft.penal_sections}
                </div>
              </div>

              <div className="flex justify-between font-bold text-[11px] pt-1">
                <div>রাষ্ট্র / বাদী</div>
                <div>বনাম</div>
                <div>{selectedCaseForDraft.name} (হাজতি আসামি)</div>
              </div>

              <div className="text-center font-bold text-xs bg-slate-100 py-1 rounded">
                ফৌজদারি কার্যবিধির ৪৯৭ ধারা মোতাবেক নিয়মিত জামিনের প্রার্থনা
              </div>

              <p>সবিনয় বিনীত নিবেদন এই যে,</p>
              <ol className="list-decimal pl-4 space-y-1 text-slate-800">
                <li>
                  এজাহারে বর্ণিত কথিত ঘটনার দিন ও সময়ে আসামি উক্ত ঘটনাস্থলে উপস্থিত ছিলেন না এবং কোনো প্রকার সহিংস বা বেআইনি কর্মকান্ডের সহিত জড়িত নহেন।
                </li>
                <li>
                  আসামি একজন সম্মানিত রাজনৈতিক ও সামাজিক ব্যক্তি। রাজনৈতিক প্রতিহিংসা ও প্রতিপক্ষের ভিত্তিহীন তথ্যের প্রেক্ষিতে অত্র অসত্য মামলায় তাঁহাকে উদ্দেশ্যপ্রণোদিতভাবে জড়ানো হইয়াছে।
                </li>
                <li>
                  আসামির দখল বা হেফাজত হইতে কোনো প্রকার অবৈধ মালামাল উদ্ধার করা হয় নাই। তিনি দীর্ঘ সময় যাবত কারাগারে আটক থাকিয়া অমানবিক কষ্ট ভোগ করিতেছেন।
                </li>
                <li>
                  আসামি একজন স্থায়ী বাসিন্দা ও পরিবারের একমাত্র উপার্জনক্ষম ব্যক্তি। জামিন মঞ্জুর হইলে তিনি মামলার শুনানিতে নিয়মিত হাজির থাকিবেন এবং কোনো অবস্থাতেই পলায়ন বা সাক্ষ্য বিনষ্ট করিবেন না।
                </li>
              </ol>

              <p className="pt-2">
                অতএব, প্রার্থনা এই যে, সার্বিক ন্যায়বিচারের স্বার্থে বিজ্ঞ আদালত দয়া প্রদর্শনপূর্বক আসামির নিয়মিত জামিনের আবেদন মঞ্জুর করিতে আজ্ঞা হয়।
              </p>

              <div className="pt-4 text-right">
                <div className="font-bold">{selectedCaseForDraft.assigned_lawyer}</div>
                <div className="text-[10px] text-slate-600">অ্যাডভোকেট, {selectedCaseForDraft.lawyer_bar}</div>
                <div className="text-[10px] text-slate-600">মোবাইল: {selectedCaseForDraft.lawyer_phone}</div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-5 flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={handleCopyBailPetition}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg transition-all"
              >
                {copiedDraft ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                <span>{copiedDraft ? 'কপি সম্পন্ন হয়েছে!' : 'পিটিশন কপি করুন'}</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>প্রিন্ট করুন</span>
              </button>
              <button
                onClick={() => setSelectedCaseForDraft(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-xs"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Arrest Case Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-rose-400" />
                  <span>নতুন গ্রেপ্তার / মামলা ডকেট এন্ট্রি</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  আটক নেতাকর্মীর আইনি সুরক্ষা নিশ্চিতে দ্রুত তথ্য রেজিস্ট্রি করুন
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">আটক নেতাকর্মীর নাম *</label>
                  <input
                    type="text"
                    required
                    value={newCase.name}
                    onChange={(e) => setNewCase({ ...newCase, name: e.target.value })}
                    placeholder="উদাঃ তৌহিদুল ইসলাম"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">পদবি ও দলীয় উইং</label>
                  <input
                    type="text"
                    value={newCase.role_designation}
                    onChange={(e) => setNewCase({ ...newCase, role_designation: e.target.value })}
                    placeholder="উদাঃ যুগ্ম সাধারণ সম্পাদক"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">সংশ্লিষ্ট থানা *</label>
                  <input
                    type="text"
                    required
                    value={newCase.thana_name}
                    onChange={(e) => setNewCase({ ...newCase, thana_name: e.target.value })}
                    placeholder="উদাঃ তেজগাঁও শিল্পাঞ্চল থানা"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">আটকের তারিখ ও সময়</label>
                  <input
                    type="text"
                    value={newCase.arrest_date}
                    onChange={(e) => setNewCase({ ...newCase, arrest_date: e.target.value })}
                    placeholder="উদাঃ ৩০ নভেম্বর, রাত ০৯:০০"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">মামলা নম্বর (FIR / জিআর)</label>
                  <input
                    type="text"
                    value={newCase.fir_case_no}
                    onChange={(e) => setNewCase({ ...newCase, fir_case_no: e.target.value })}
                    placeholder="উদাঃ মামলা নং ৪৫/২৬"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">দণ্ডবিধির ধারা</label>
                  <input
                    type="text"
                    value={newCase.penal_sections}
                    onChange={(e) => setNewCase({ ...newCase, penal_sections: e.target.value })}
                    placeholder="উদাঃ ১৪৩/৩২৩/৩০৭ পেনাল কোড"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">বর্তমান হেফাজত অবস্থা</label>
                  <select
                    value={newCase.custody_status}
                    onChange={(e) => setNewCase({ ...newCase, custody_status: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-rose-500/50"
                  >
                    <option value="POLICE_CUSTODY">থানা পুলিশ কাস্টডি</option>
                    <option value="REMAND">রিমান্ডে জিজ্ঞাসাবাদ</option>
                    <option value="JAIL_CUSTODY">কারাগারে বন্দি (হাজত)</option>
                    <option value="BAIL_GRANTED">জামিন মঞ্জুর</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">বর্তমান কারাগার / অবস্থান</label>
                  <input
                    type="text"
                    value={newCase.current_location}
                    onChange={(e) => setNewCase({ ...newCase, current_location: e.target.value })}
                    placeholder="উদাঃ ঢাকা কেন্দ্রীয় কারাগার"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">নিযুক্ত প্যানেল আইনজীবী</label>
                  <input
                    type="text"
                    value={newCase.assigned_lawyer}
                    onChange={(e) => setNewCase({ ...newCase, assigned_lawyer: e.target.value })}
                    placeholder="উদাঃ অ্যাডভোকেট সৈয়দ নাজমুল হক"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">আইনজীবীর ফোন নম্বর</label>
                  <input
                    type="text"
                    value={newCase.lawyer_phone}
                    onChange={(e) => setNewCase({ ...newCase, lawyer_phone: e.target.value })}
                    placeholder="01xxxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-rose-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">জরুরি আইনি লড়াই ফান্ড বরাদ্দ (টাকা)</label>
                <input
                  type="number"
                  value={newCase.legal_aid_fund_allocated}
                  onChange={(e) => setNewCase({ ...newCase, legal_aid_fund_allocated: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-rose-500/50"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">জরুরি ওষুধ বা পরিবার বার্তা</label>
                <textarea
                  rows={2}
                  value={newCase.urgent_notes}
                  onChange={(e) => setNewCase({ ...newCase, urgent_notes: e.target.value })}
                  placeholder="উদাঃ প্রেসার ও ডায়াবেটিসের ওষুধ পৌঁছানো জরুরি..."
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500/50"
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
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-lg"
                >
                  ডকেট সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
