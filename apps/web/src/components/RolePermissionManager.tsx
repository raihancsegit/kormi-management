'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Sliders,
  Save,
  RotateCcw,
  CheckCircle2,
  Lock,
  Unlock,
  Globe,
  Megaphone,
  AlertTriangle,
  Users,
  PhoneCall,
  FileWarning,
  Vote,
  Scale,
  Radio,
  MessageSquare
} from 'lucide-react';
import { MobileAppConfig, RolePermissions, UserRole } from '@kormi/shared-types';
import { DEFAULT_MOBILE_APP_CONFIG } from '@kormi/database';
import { api } from '@/lib/api';
import { getSupabaseClient } from '@/lib/supabase';

const STORAGE_CONFIG_KEY = 'kormi_mobile_app_config_v1';

const ROLE_META: { role: UserRole; labelBn: string; tierBn: string; badge: string }[] = [
  { role: 'CADRE_VILLAGE', labelBn: 'গ্রাম / মহল্লা / সিটি কর্মী', tierBn: 'লেভেল-১ (মোবাইল অ্যাপ)', badge: 'bg-emerald-500/20 text-emerald-300' },
  { role: 'PAGE_PRAMUKH', labelBn: 'পাতা প্রমুখ / বুথ প্রধান', tierBn: 'লেভেল-২ (মোবাইল অ্যাপ)', badge: 'bg-teal-500/20 text-teal-300' },
  { role: 'POLLING_AGENT', labelBn: 'ভোটকেন্দ্র / পোলিং এজেন্ট', tierBn: 'লেভেল-২ (মোবাইল অ্যাপ)', badge: 'bg-teal-500/20 text-teal-200' },
  { role: 'LEADER_WARD', labelBn: 'ওয়ার্ড নেতা (ইউনিয়ন/পৌর/সিটি)', tierBn: 'লেভেল-৩ (মোবাইল অ্যাপ)', badge: 'bg-sky-500/20 text-sky-300' },
  { role: 'LEADER_UNION', labelBn: 'ইউনিয়ন নেতা', tierBn: 'লেভেল-৪ (মোবাইল অ্যাপ)', badge: 'bg-cyan-500/20 text-cyan-300' },
  { role: 'LEADER_UPAZILA', labelBn: 'উপজেলা সর্বোচ্চ নেতা', tierBn: 'লেভেল-৫ (অ্যাপ + ওয়েব)', badge: 'bg-blue-500/20 text-blue-300' },
  { role: 'LEADER_THANA', labelBn: 'মেট্রো থানা নেতা (সিটি)', tierBn: 'লেভেল-৫ (অ্যাপ + ওয়েব)', badge: 'bg-blue-500/20 text-blue-200' },
  { role: 'LEADER_POURASHAVA', labelBn: 'পৌরসভা নেতা', tierBn: 'লেভেল-৫ (অ্যাপ + ওয়েব)', badge: 'bg-sky-500/20 text-sky-200' },
  { role: 'MP_CONSTITUENCY', labelBn: 'সংসদ সদস্য (MP / আসন প্রধান)', tierBn: 'লেভেল-৬ (অ্যাপ + ওয়েব)', badge: 'bg-indigo-500/20 text-indigo-300' },
  { role: 'LEADER_DISTRICT', labelBn: 'জেলা অ্যাডমিন কমান্ড', tierBn: 'লেভেল-৭ (অ্যাপ + ওয়েব)', badge: 'bg-amber-500/20 text-amber-300' },
  { role: 'LEADER_METROPOLITAN', labelBn: 'মহানগর / সিটি কর্পোরেশন নেতা', tierBn: 'লেভেল-৭ (অ্যাপ + ওয়েব)', badge: 'bg-amber-500/20 text-amber-200' },
  { role: 'LEADER_DIVISION', labelBn: 'বিভাগীয় অ্যাডমিন', tierBn: 'লেভেল-৮ (অ্যাপ + ওয়েব)', badge: 'bg-purple-500/20 text-purple-300' },
  { role: 'HIGH_COMMAND_CENTRAL', labelBn: 'কেন্দ্রীয় হাই-কমান্ড', tierBn: 'লেভেল-৯ (সুপার অ্যাডমিন)', badge: 'bg-rose-500/20 text-rose-300' },
  { role: 'CENTRAL_PRESIDIUM', labelBn: 'প্রেসিডিয়াম সদস্য / মন্ত্রী-প্রতিমন্ত্রী', tierBn: 'লেভেল-১০ (সুপার অ্যাডমিন)', badge: 'bg-rose-500/25 text-rose-200' },
  { role: 'PRIME_MINISTER', labelBn: 'মাননীয় প্রধানমন্ত্রী / দলীয় প্রধান', tierBn: 'লেভেল-১১ (সর্বোচ্চ কমান্ড)', badge: 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40' },
  { role: 'PUBLIC_CITIZEN', labelBn: 'সাধারণ সমর্থক / ভোটার', tierBn: 'পাবলিক (মোবাইল অ্যাপ)', badge: 'bg-slate-700 text-slate-300' },
];

const PERMISSION_META: {
  key: keyof RolePermissions;
  labelBn: string;
  descBn: string;
  icon: React.ComponentType<any>;
  isAdminOnly?: boolean;
}[] = [
  { key: 'can_post_feed', labelBn: 'মাঠ সোশ্যাল ফিডে পোস্ট', descBn: 'মোবাইল অ্যাপে কর্মসূচির ছবি ও স্ট্যাটাস পোস্ট করা', icon: MessageSquare },
  { key: 'can_submit_field_report', labelBn: 'GPS ফিল্ড রিপোর্ট জমা', descBn: 'উঠান বৈঠক, মিছিল ও উপস্থিতি রিপোর্ট পাঠানো', icon: Globe },
  { key: 'can_submit_complaint', labelBn: 'গ্রাম/ইউনিয়ন অভিযোগ ও ছবিসহ প্রমাণ', descBn: 'মিথ্যা মামলা, অত্যাচার ও দলবিরোধী অভিযোগ দাখিল', icon: FileWarning },
  { key: 'can_view_subordinates', labelBn: 'অধীনস্থ কর্মী তালিকা ও টিম যুক্তকরণ', descBn: 'নিজের অধীনে থাকা কর্মী দেখা ও নতুন কর্মী অ্যাড করা', icon: Users },
  { key: 'can_send_direct_message', labelBn: '১-টু-১ সরাসরি মেসেজ ও ভয়েস নোট', descBn: 'নেতা-কর্মীর মাঝে এনক্রিপ্টেড চ্যাট ও অডিও বার্তা', icon: MessageSquare },
  { key: 'can_broadcast_team', labelBn: 'সকল অধীনস্থকে টিম ব্রডকাস্ট', descBn: 'এক ক্লিকে নিজের অধীনস্থ সবার কাছে নির্দেশনা পাঠানো', icon: Megaphone },
  { key: 'can_voice_call', labelBn: 'সরাসরি ভয়েস ও গ্রুপ কনফারেন্স কল', descBn: 'অ্যাপের ভেতর থেকে কথা বলা ও টিম কল করা', icon: PhoneCall },
  { key: 'can_walkie_talkie', labelBn: 'ওয়াকি-টকি (PTT) ও SOS প্যানিক বাটন', descBn: 'জরুরি বিপদে ৩-সেকেন্ড SOS অ্যালার্ট ও রেডিও চ্যানেল', icon: Radio },
  { key: 'can_generate_voter_slip', labelBn: 'ভোটার স্লিপ ও কেন্দ্র ক্যাম্প ডেস্ক', descBn: 'ভোটার তল্লাশি ও ভোটকেন্দ্রের কক্ষ নম্বর দেখা', icon: Vote },
  { key: 'can_submit_e10_tally', labelBn: 'ভোটের ফলাফল ও ফর্ম E-10 আপলোড', descBn: 'ভোটের রাতে কেন্দ্রভিত্তিক ফলাফল শিট পাঠানো', icon: Vote },
  { key: 'can_access_legal_cell', labelBn: 'আইন সহায়তা ও বন্দি সেল অ্যাক্সেস', descBn: 'মামলা, আটক কর্মী তথ্য ও লিগ্যাল হটলাইন দেখা', icon: Scale },
  { key: 'can_access_fund', labelBn: 'দলীয় তহবিল ও চাঁদা রশিদ জমা', descBn: 'বিকাশ/নগদে মাসিক চাঁদা ও নির্বাচনী অনুদান পাঠানো', icon: ShieldCheck },
  { key: 'can_access_blood_medical', labelBn: 'রক্তদান (Blood SOS) ও মেডিকেল সেল', descBn: 'জরুরি রক্তের আবেদন ও দলীয় রক্তদাতা খোঁজা', icon: AlertTriangle },
  { key: 'can_manage_events_qr', labelBn: 'QR মিটিং/মিছিল ইভেন্ট কোড তৈরি', descBn: 'কর্মসূচির হাজিরা নেওয়ার জন্য নতুন QR কোড বানানো', icon: Users },
  { key: 'can_create_poster', labelBn: '১-ক্লিকে দলীয় পোস্টার স্টুডিও', descBn: 'নিজের ছবি ও নামসহ দলীয় ব্যানার বানিয়ে শেয়ার করা', icon: Megaphone },
  { key: 'can_submit_survey', labelBn: 'ডোর-টু-ডোর জনমত জরিপ জমা', descBn: 'বাড়ি বাড়ি গিয়ে ভোটার মনোভাব ও সুইং সার্ভে এন্ট্রি', icon: Globe },
  { key: 'can_review_dossiers', labelBn: 'অভিযোগ তদন্ত ও শাস্তিমূলক ব্যবস্থা', descBn: 'দাখিলকৃত ডসিয়ারের স্ট্যাটাস পরিবর্তন ও বিচার', icon: ShieldCheck, isAdminOnly: true },
  { key: 'can_access_web_admin', labelBn: 'ওয়েব অ্যাডমিন ড্যাশবোর্ডে প্রবেশ', descBn: 'ওয়েব অ্যাডমিনিস্ট্রেশন পোর্টালে লগইনের অনুমতি (শুধু অ্যাডমিন)', icon: Lock, isAdminOnly: true },
];

export const RolePermissionManager: React.FC = () => {
  const [config, setConfig] = useState<MobileAppConfig>(() =>
    JSON.parse(JSON.stringify(DEFAULT_MOBILE_APP_CONFIG))
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>('CADRE_VILLAGE');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const live = await api.getAppConfig();
        if (live && live.role_permissions) {
          setConfig(live);
          return;
        }
      } catch {
        // fallback below
      }
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
        if (saved) {
          try {
            setConfig(JSON.parse(saved));
          } catch {
            // ignore
          }
        }
      }
    }
    loadConfig();
  }, []);

  const toggleRolePermission = (permKey: keyof RolePermissions) => {
    // Prevent locking Prime Minister or Central High Command out of Web Admin
    if ((selectedRole === 'HIGH_COMMAND_CENTRAL' || selectedRole === 'PRIME_MINISTER') && permKey === 'can_access_web_admin') {
      return;
    }
    setConfig((prev) => ({
      ...prev,
      role_permissions: {
        ...prev.role_permissions,
        [selectedRole]: {
          ...prev.role_permissions[selectedRole],
          [permKey]: !prev.role_permissions[selectedRole][permKey],
        },
      },
    }));
  };

  const toggleGlobalSetting = (
    key:
      | 'allow_google_login'
      | 'allow_facebook_login'
      | 'allow_phone_otp_login'
      | 'allow_self_registration'
      | 'allow_anonymous_complaints'
      | 'require_admin_approval_for_new_users'
      | 'maintenance_mode'
  ) => {
    setConfig((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const updated = await api.updateAppConfig(config);
      setConfig(updated);

      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(updated));
      }

      // Sync to Supabase if configured
      const sb = getSupabaseClient();
      if (sb) {
        try {
          await sb.from('app_config').upsert({
            id: 'default',
            config: updated,
            updated_at: new Date().toISOString(),
          });
        } catch {
          // ignore if table not yet migrated
        }
      }

      setSaveMessage('সব রোল পারমিশন এবং মোবাইল অ্যাপ লগইন সেটিংস সফলভাবে সেভ ও লাইভ সিঙ্ক হয়েছে!');
      setTimeout(() => setSaveMessage(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setConfig(JSON.parse(JSON.stringify(DEFAULT_MOBILE_APP_CONFIG)));
    setSaveMessage('ডিফল্ট রোল পারমিশন লোড করা হয়েছে — কার্যকর করতে "সেভ ও সিঙ্ক" বাটনে ক্লিক করুন।');
  };

  const activePerms = config.role_permissions[selectedRole];
  const activeRoleInfo = ROLE_META.find((r) => r.role === selectedRole);
  const enabledCount = Object.values(activePerms).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-purple-950/35 border border-purple-500/25 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black text-white">
                রোল পারমিশন ও মোবাইল অ্যাপ কন্ট্রোল সেন্টার
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                শুধুমাত্র অ্যাডমিনিস্ট্রেশন কন্ট্রোল
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              কর্মী থেকে কেন্দ্রীয় নেতা—মোবাইল অ্যাপে কে কোন ফিচার ব্যবহার করতে পারবে, Google/Facebook লগইন এবং ওয়েব অ্যাডমিন অ্যাক্সেস এখান থেকেই নিয়ন্ত্রণ করুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ডিফল্ট</span>
          </button>
          <button
            onClick={handleSaveAll}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 text-white text-xs font-black shadow-lg shadow-emerald-600/25 flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'সিঙ্ক হচ্ছে...' : 'সেভ ও সকল অ্যাপে সিঙ্ক করুন'}</span>
          </button>
        </div>
      </div>

      {/* Save Toast */}
      {saveMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* SECTION A: Global Mobile App Login & Announcement Settings */}
      <div className="p-5 rounded-3xl bg-obsidian-900/90 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-cyan-400" />
            <span>মোবাইল অ্যাপ লগইন (Google / Facebook / OTP) ও গ্লোবাল সেটিংস</span>
          </h2>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full font-bold">
            রিয়েল-টাইম অ্যাপ সিঙ্ক
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              key: 'allow_google_login' as const,
              title: 'Google দিয়ে ১-ট্যাপ লগইন',
              desc: 'কর্মী ও নেতারা জিমেইল/গুগল একাউন্ট দিয়ে সহজে অ্যাপে ঢুকতে পারবেন',
              accent: 'text-cyan-400',
            },
            {
              key: 'allow_facebook_login' as const,
              title: 'Facebook দিয়ে ১-ট্যাপ লগইন',
              desc: 'ফেসবুক একাউন্ট দিয়ে সরাসরি অ্যাপে লগইন ও প্রোফাইল তৈরি',
              accent: 'text-blue-400',
            },
            {
              key: 'allow_phone_otp_login' as const,
              title: 'মোবাইল নম্বর ও OTP লগইন',
              desc: 'বাংলাদেশি ১১-সংখ্যার মোবাইল নম্বর ও ওটিপি ভেরিফিকেশন',
              accent: 'text-emerald-400',
            },
            {
              key: 'allow_self_registration' as const,
              title: 'নতুন কর্মী স্ব-নিবন্ধন চালু',
              desc: 'অ্যাপ থেকেই নতুন কর্মীরা গ্রাম/ইউনিয়ন সিলেক্ট করে রেজিস্ট্রেশন করতে পারবেন',
              accent: 'text-teal-400',
            },
            {
              key: 'allow_anonymous_complaints' as const,
              title: 'নাম গোপন রেখে অভিযোগ (Anonymous)',
              desc: 'দলবিরোধী বা অত্যাচারের প্রমাণ পাঠাতে কর্মীরা নাম গোপন রাখতে পারবেন',
              accent: 'text-amber-400',
            },
            {
              key: 'maintenance_mode' as const,
              title: 'জরুরি অ্যাপ মেইনটেন্যান্স লক',
              desc: 'চালু করলে সাধারণ কর্মীদের মোবাইল অ্যাপ সাময়িকভাবে লক থাকবে',
              accent: 'text-rose-400',
            },
          ].map((item) => {
            const isOn = config[item.key];
            return (
              <div
                key={item.key}
                onClick={() => toggleGlobalSetting(item.key)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                  isOn
                    ? 'bg-obsidian-950 border-emerald-500/35'
                    : 'bg-obsidian-950/40 border-slate-800/80 opacity-75'
                }`}
              >
                <div className="space-y-0.5">
                  <div className={`text-xs font-bold ${item.accent}`}>{item.title}</div>
                  <p className="text-[11px] text-slate-400 leading-snug">{item.desc}</p>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-all shrink-0 mt-0.5 ${
                    isOn
                      ? item.key === 'maintenance_mode'
                        ? 'bg-rose-500'
                        : 'bg-emerald-500'
                      : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      isOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Central Announcement Input */}
        <div className="pt-2 space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-1.5">
              <Megaphone className="w-3.5 h-3.5 text-amber-400" />
              <span>মোবাইল অ্যাপ হোম স্ক্রিনে কেন্দ্রীয় ঘোষণা (সকল কর্মী ও নেতা দেখতে পাবেন):</span>
            </label>
            <input
              type="text"
              value={config.app_announcement_bn}
              onChange={(e) => setConfig({ ...config, app_announcement_bn: e.target.value })}
              placeholder="যেমন: আগামীকাল সকাল ৯টায় সকল ইউনিয়নে জরুরি প্রস্তুতি সভা..."
              className="w-full px-4 py-2.5 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Force App Update Control */}
          <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-slate-300 font-bold block mb-1">
                ⬆️ মিনিমাম অ্যাপ ভার্সন (Force Update):
              </label>
              <input
                type="text"
                value={config.min_app_version || '1.0.0'}
                onChange={(e) => setConfig({ ...config, min_app_version: e.target.value })}
                placeholder="যেমন: 1.0.0 বা 1.1.0"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-slate-300 font-bold block mb-1">
                ⬇️ নতুন APK ডাউনলোড লিংক:
              </label>
              <input
                type="text"
                value={
                  config.apk_download_url ||
                  'https://github.com/raihancsegit/kormi-management/releases/latest/download/AwamiLeague-Kormi-App-v1.0.0.apk'
                }
                onChange={(e) => setConfig({ ...config, apk_download_url: e.target.value })}
                placeholder="https://.../AwamiLeague-Kormi-App-v1.0.0.apk"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION B: Role-by-Role Permission Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Role Selector List */}
        <div className="lg:col-span-4 rounded-3xl bg-obsidian-900/90 border border-slate-800 p-4 space-y-2.5">
          <div className="pb-2 border-b border-slate-800">
            <h3 className="text-sm font-black text-white">পদবি / রোল নির্বাচন করুন</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              যেকোনো রোলে ক্লিক করে ডানপাশে তার অনুমতি অন/অফ করুন
            </p>
          </div>

          <div className="space-y-1.5">
            {ROLE_META.map((item) => {
              const isSelected = selectedRole === item.role;
              const perms = config.role_permissions[item.role];
              const count = Object.values(perms).filter(Boolean).length;
              return (
                <button
                  key={item.role}
                  onClick={() => setSelectedRole(item.role)}
                  className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-500/40 shadow-md'
                      : 'bg-obsidian-950/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">{item.labelBn}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${item.badge}`}>
                        {item.tierBn}
                      </span>
                      {perms.can_access_web_admin && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          ওয়েব অ্যাডমিন
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-emerald-400 shrink-0">
                    {count}/{PERMISSION_META.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Granular Permission Switches for Selected Role */}
        <div className="lg:col-span-8 rounded-3xl bg-obsidian-900/90 border border-slate-800 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">{activeRoleInfo?.labelBn}</h3>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${activeRoleInfo?.badge}`}>
                  {enabledCount}টি ফিচার সক্রিয়
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                এই রোলের কোনো ইউজার মোবাইল অ্যাপে লগইন করলে নিচের অনুমোদিত ফিচারগুলোই শুধুমাত্র দেখতে পাবেন
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PERMISSION_META.map((perm) => {
              const Icon = perm.icon;
              const isEnabled = activePerms[perm.key];
              const isLockedCentral =
                selectedRole === 'HIGH_COMMAND_CENTRAL' && perm.key === 'can_access_web_admin';

              return (
                <div
                  key={perm.key}
                  onClick={() => toggleRolePermission(perm.key)}
                  className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                    isLockedCentral ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                  } ${
                    isEnabled
                      ? perm.isAdminOnly
                        ? 'bg-amber-950/20 border-amber-500/35'
                        : 'bg-emerald-950/20 border-emerald-500/35'
                      : 'bg-obsidian-950/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isEnabled
                          ? perm.isAdminOnly
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{perm.labelBn}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{perm.descBn}</p>
                    </div>
                  </div>

                  <div
                    className={`w-10 h-5 rounded-full p-0.5 transition-all shrink-0 mt-1 ${
                      isEnabled
                        ? perm.isAdminOnly
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                        : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        isEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Info Note about Web Admin Separation */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3 text-xs text-slate-300">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>নিরাপত্তা নীতি:</strong> যে রোলগুলোর <strong className="text-amber-300">"ওয়েব অ্যাডমিন ড্যাশবোর্ডে প্রবেশ"</strong> বন্ধ থাকবে, তারা ওয়েব ড্যাশবোর্ডে ঢুকতে পারবে না—শুধুমাত্র <strong>কর্মীশক্তি মোবাইল অ্যাপ</strong> ব্যবহার করবে।
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
