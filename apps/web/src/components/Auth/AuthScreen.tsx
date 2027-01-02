'use client';

import React, { useState } from 'react';
import {
  Shield,
  Lock,
  Phone,
  KeyRound,
  User,
  CreditCard,
  Droplet,
  MapPin,
  ChevronRight,
  Database,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Radio,
  ArrowRight,
  Layers,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { dbStore } from '@kormi/database';
import {
  saveSupabaseRuntimeConfig,
  clearSupabaseRuntimeConfig,
  testSupabaseConnection,
  getSupabaseCredentials
} from '@/lib/supabase';
import { PARTY_WING_LABELS_BN, PARTY_WING_LIST, PartyWing, UserRole } from '@kormi/shared-types';

interface AuthScreenProps {
  onBack?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onBack }) => {
  const {
    login,
    loginWithOtp,
    loginWithOAuth,
    quickLoginAs,
    register,
    authError,
    setAuthError,
    isLoading,
    supabaseConfig,
    refreshSupabaseConfig
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');

  // Login form state
  const [phoneOrId, setPhoneOrId] = useState('01711000001');
  const [password, setPassword] = useState('kormi123');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regNid, setRegNid] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regBloodGroup, setRegBloodGroup] = useState('B+');
  const [regWing, setRegWing] = useState<PartyWing>('AWAMI_LEAGUE');
  const [regRole, setRegRole] = useState<UserRole>('CADRE_VILLAGE');
  const [regDesignation, setRegDesignation] = useState('তৃণমূল মাঠ কর্মী');
  const [regDivision, setRegDivision] = useState('ঢাকা');
  const [regDistrict, setRegDistrict] = useState('ঢাকা');
  const [regSuccessMsg, setRegSuccessMsg] = useState<string | null>(null);

  // Supabase Modal state
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const creds = getSupabaseCredentials();
  const [sbUrlInput, setSbUrlInput] = useState(creds.url || '');
  const [sbKeyInput, setSbKeyInput] = useState(creds.anonKey || '');
  const [sbTestStatus, setSbTestStatus] = useState<{
    tested: boolean;
    success: boolean;
    message: string;
  } | null>(null);
  const [isTestingSb, setIsTestingSb] = useState(false);

  // Divisions & Districts helper
  const divisions = dbStore.getDivisions();
  const selectedDivObj = divisions.find((d) => d.bn_name === regDivision);
  const availableDistricts = selectedDivObj
    ? dbStore.getDistrictsByDivision(selectedDivObj.id)
    : dbStore.districts;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginMethod === 'password') {
      if (!phoneOrId.trim()) {
        setAuthError('মোবাইল নম্বর বা কর্মী আইডি দিন।');
        return;
      }
      if (!password.trim() || password.trim().length < 4) {
        setAuthError('নিরাপত্তার জন্য কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড / পিন দিন।');
        return;
      }
      await login(phoneOrId, password);
    } else {
      if (!otpCode.trim()) {
        setAuthError('৬-সংখ্যার ওটিপি কোড দিন।');
        return;
      }
      await loginWithOtp(phoneOrId, otpCode);
    }
  };

  const handleSendOtp = () => {
    if (!phoneOrId.trim()) {
      setAuthError('প্রথমে আপনার মোবাইল নম্বর লিখুন।');
      return;
    }
    setOtpSent(true);
    setOtpCode('123456');
    setAuthError(null);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName.trim() || !regPhone.trim() || !regNid.trim()) {
      setAuthError('নাম, মোবাইল নম্বর এবং জাতীয় পরিচয়পত্র আবশ্যক।');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(regPhone.trim())) {
      setAuthError('সঠিক ১১-সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }

    setRegSuccessMsg(null);
    const ok = await register({
      full_name: regFullName,
      phone: regPhone,
      email: regEmail || undefined,
      password: regPassword || 'kormi123',
      nid_number: regNid,
      blood_group: regBloodGroup,
      wing: regWing,
      role: regRole,
      designation_bn: regDesignation,
      division_name_bn: regDivision,
      district_name_bn: regDistrict
    });
    if (ok) {
      setRegSuccessMsg(
        `✅ ${regFullName} — আপনার নিবন্ধন আবেদন কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন ও এলাকার নেতার কাছে সফলভাবে পাঠানো হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলেই আপনি লগইন করতে পারবেন।`
      );
      setRegFullName('');
      setRegPhone('');
      setRegNid('');
      setRegEmail('');
      setMode('login');
    }
  };

  const handleTestAndSaveSupabase = async () => {
    setIsTestingSb(true);
    setSbTestStatus(null);
    saveSupabaseRuntimeConfig(sbUrlInput, sbKeyInput);
    refreshSupabaseConfig();

    const res = await testSupabaseConnection();
    setSbTestStatus({
      tested: true,
      success: res.success,
      message: res.message
    });
    setIsTestingSb(false);
  };

  const handleRemoveSupabaseConfig = () => {
    clearSupabaseRuntimeConfig();
    setSbUrlInput('');
    setSbKeyInput('');
    setSbTestStatus(null);
    refreshSupabaseConfig();
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Military Grid Accent */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a15_1px,transparent_1px),linear-gradient(to_bottom,#0f172a15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Decorative Glow Orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Authentication Card */}
      <div className="w-full max-w-xl bg-obsidian-900/90 border border-slate-800/80 rounded-3xl p-6 sm:p-8 backdrop-blur-2xl shadow-2xl relative z-10">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-4 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 transition"
          >
            ← মূল পেজে (শহীদ ও কারাবন্দি তালিকা) ফিরে যান
          </button>
        )}
        {/* Top Header & Brand */}
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-5 mb-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/al-logo.png"
              alt="বাংলাদেশ আওয়ামী লীগ লোগো"
              className="w-14 h-14 rounded-full bg-white p-0.5 ring-2 ring-emerald-600/70 shadow-lg shadow-emerald-900/40 object-contain"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-white tracking-tight">
                  বাংলাদেশ আওয়ামী লীগ
                </h1>
                <span className="text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                  অ্যাডমিন প্যানেল
                </span>
              </div>
              <p className="text-xs text-slate-400">
                জয় বাংলা • কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন ও সাংগঠনিক কন্ট্রোল ড্যাশবোর্ড
              </p>
            </div>
          </div>

          {/* Supabase Status Pill */}
          <button
            onClick={() => setShowSupabaseModal(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-all ${
              supabaseConfig.isConfigured
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
            }`}
            title="Supabase ক্লাউড ডাটাবেজ সেটিংস"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{supabaseConfig.isConfigured ? 'Supabase সিঙ্ক' : 'হাইব্রিড মোড'}</span>
            <Settings className="w-3 h-3 ml-0.5 opacity-60" />
          </button>
        </div>

        {/* Auth Error Banner */}
        {authError && (
          <div className="mb-5 p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-300 text-xs flex items-start gap-2.5 animate-fadeIn">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">ত্রুটি পরিলক্ষিত হয়েছে</p>
              <p className="text-rose-200/80">{authError}</p>
            </div>
          </div>
        )}

        {/* Tab Toggle: Login vs Register */}
        <div className="grid grid-cols-2 p-1 bg-obsidian-950/80 border border-slate-800 rounded-2xl mb-6">
          <button
            onClick={() => {
              setMode('login');
              setAuthError(null);
            }}
            className={`py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              mode === 'login'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>নিরাপদ লগইন</span>
          </button>
          <button
            onClick={() => {
              setMode('register');
              setAuthError(null);
            }}
            className={`py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              mode === 'register'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>নতুন কর্মী রেজিস্ট্রেশন</span>
          </button>
        </div>

        {/* Success Banner after Registration Submitted for Approval */}
        {regSuccessMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{regSuccessMsg}</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* MODE 1: LOGIN */}
        {/* ================================================================= */}
        {mode === 'login' && (
          <div>
            {/* Login Method Sub-Toggle */}
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs text-slate-400 font-medium">লগইন পদ্ধতি:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLoginMethod('password')}
                  className={`px-3 py-1 text-xs rounded-lg font-semibold transition-all ${
                    loginMethod === 'password'
                      ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  পাসওয়ার্ড
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMethod('otp')}
                  className={`px-3 py-1 text-xs rounded-lg font-semibold transition-all ${
                    loginMethod === 'otp'
                      ? 'bg-slate-800 text-cyan-400 border border-slate-700'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  ওটিপি (SMS OTP)
                </button>
              </div>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Phone or Identifier Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  মোবাইল নম্বর অথবা কর্মী আইডি / NID
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={phoneOrId}
                    onChange={(e) => setPhoneOrId(e.target.value)}
                    placeholder="01711000001 অথবা NID"
                    className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-all font-mono"
                    required
                  />
                </div>
              </div>

              {/* Password or OTP Input */}
              {loginMethod === 'password' ? (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-300">
                      গোপন পাসওয়ার্ড
                    </label>
                    <span className="text-[10px] text-slate-500">ডিফল্ট: kormi123</span>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-all font-mono"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-300">
                      ৬-সংখ্যার গোপন ওটিপি কোড
                    </label>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="text-[11px] text-cyan-400 hover:underline font-semibold"
                    >
                      {otpSent ? 'পুনরায় ওটিপি পাঠান' : 'ওটিপি পাঠান (Send OTP)'}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-mono tracking-widest text-center"
                    required
                  />
                  {otpSent && (
                    <p className="text-[10px] text-emerald-400 mt-1 text-center font-medium">
                      ✓ টেস্ট ওটিপি কোড (123456) ইনপুট বক্সে দেওয়া হয়েছে।
                    </p>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs tracking-wide shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <span>যাচাই করা হচ্ছে...</span>
                ) : (
                  <>
                    <span>কমান্ড সেন্টারে প্রবেশ করুন</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Direct Supabase Google / Facebook OAuth Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => loginWithOAuth('google')}
                  className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>🔵 Google লগইন</span>
                </button>
                <button
                  type="button"
                  onClick={() => loginWithOAuth('facebook')}
                  className="py-2 px-3 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>🔷 Facebook লগইন</span>
                </button>
              </div>
            </form>

            {/* Quick 1-Click Demo Profiles (Dev/Testing Only — hidden in production unless NEXT_PUBLIC_ENABLE_DEMO=true) */}
            {(process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_DEMO === 'true') && (
            <div className="mt-6 pt-5 border-t border-slate-800/80">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  ১-ক্লিকে পরীক্ষামূলক রোল লগইন (Quick Demo)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => quickLoginAs('user-001')}
                  className="p-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 rounded-xl text-left transition-all group"
                >
                  <div className="text-[11px] font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center justify-between">
                    <span>মাহবুবউল আলম হানিফ</span>
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono">
                      কেন্দ্রীয়
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">কেন্দ্রীয় যুগ্ম সাধারণ সম্পাদক</div>
                </button>

                <button
                  type="button"
                  onClick={() => quickLoginAs('user-002')}
                  className="p-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 rounded-xl text-left transition-all group"
                >
                  <div className="text-[11px] font-bold text-white group-hover:text-cyan-400 transition-colors flex items-center justify-between">
                    <span>মো. আখতারুজ্জামান</span>
                    <span className="text-[9px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.2 rounded font-mono">
                      বিভাগ
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">চট্টগ্রাম বিভাগীয় সাংগঠনিক সম্পাদক</div>
                </button>

                <button
                  type="button"
                  onClick={() => quickLoginAs('user-003')}
                  className="p-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 rounded-xl text-left transition-all group"
                >
                  <div className="text-[11px] font-bold text-white group-hover:text-amber-400 transition-colors flex items-center justify-between">
                    <span>তানভীর হাসান সৈকত</span>
                    <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded font-mono">
                      জেলা
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">বগুড়া জেলা কমিটি</div>
                </button>

                <button
                  type="button"
                  onClick={() => quickLoginAs('user-004')}
                  className="p-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-purple-500/40 rounded-xl text-left transition-all group"
                >
                  <div className="text-[11px] font-bold text-white group-hover:text-purple-400 transition-colors flex items-center justify-between">
                    <span>মাহমুদুল হক শাকিল</span>
                    <span className="text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.2 rounded font-mono">
                      উপজেলা
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">সাভার উপজেলা অ্যাডমিন</div>
                </button>
              </div>
              <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 text-center">
                📱 মাঠ কর্মী, পাতা প্রমুখ ও ইউনিয়ন নেতারা <strong>কর্মীশক্তি মোবাইল অ্যাপে</strong> Google, Facebook বা OTP দিয়ে লগইন করবেন
              </div>
            </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* MODE 2: FULL CADRE REGISTRATION */}
        {/* ================================================================= */}
        {mode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1 no-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Full Name */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  পুরো নাম (বাংলায়) *
                </label>
                <input
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="যেমন: তানভীর চৌধুরী"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  মোবাইল নম্বর *
                </label>
                <input
                  type="text"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* NID */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  জাতীয় পরিচয়পত্র (NID নম্বর) *
                </label>
                <input
                  type="text"
                  value={regNid}
                  onChange={(e) => setRegNid(e.target.value)}
                  placeholder="১০ বা ১৭ ডিজিটের NID"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>

              {/* Blood Group */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  রক্তের গ্রুপ
                </label>
                <select
                  value={regBloodGroup}
                  onChange={(e) => setRegBloodGroup(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="A+">A+ (পজিটিভ)</option>
                  <option value="A-">A- (নেগেটিভ)</option>
                  <option value="B+">B+ (পজিটিভ)</option>
                  <option value="B-">B- (নেগেটিভ)</option>
                  <option value="O+">O+ (পজিটিভ)</option>
                  <option value="O-">O- (নেগেটিভ)</option>
                  <option value="AB+">AB+ (পজিটিভ)</option>
                  <option value="AB-">AB- (নেগেটিভ)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Party Wing / Associate Organization */}
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  সংগঠন / সহযোগী উইং (আওয়ামী লীগ, ছাত্রলীগ, যুবলীগ ইত্যাদি) *
                </label>
                <select
                  value={regWing}
                  onChange={(e) => setRegWing(e.target.value as PartyWing)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {PARTY_WING_LIST.map((w) => (
                    <option key={w} value={w}>
                      {PARTY_WING_LABELS_BN[w]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Role / Tier */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  সাংগঠনিক স্তর / ভূমিকা *
                </label>
                <select
                  value={regRole}
                  onChange={(e) => {
                    const r = e.target.value as UserRole;
                    setRegRole(r);
                    if (r === 'HIGH_COMMAND_CENTRAL') setRegDesignation('কেন্দ্রীয় সমন্বয়ক');
                    else if (r === 'LEADER_DIVISION') setRegDesignation('বিভাগীয় সম্পাদক');
                    else if (r === 'LEADER_DISTRICT') setRegDesignation('জেলা সভাপতি');
                    else if (r === 'LEADER_UPAZILA') setRegDesignation('উপজেলা সমন্বয়ক');
                    else if (r === 'PAGE_PRAMUKH') setRegDesignation('পৃষ্ঠা প্রধান / বুথ এজেন্ট');
                    else setRegDesignation('তৃণমূল মাঠ কর্মী');
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="HIGH_COMMAND_CENTRAL">কেন্দ্রীয় হাই-কমান্ড</option>
                  <option value="LEADER_DIVISION">বিভাগীয় নেতৃত্ব</option>
                  <option value="LEADER_DISTRICT">জেলা নেতৃত্ব</option>
                  <option value="LEADER_UPAZILA">উপজেলা নেতৃত্ব</option>
                  <option value="LEADER_UNION">ইউনিয়ন / ওয়ার্ড নেতৃত্ব</option>
                  <option value="PAGE_PRAMUKH">পৃষ্ঠা প্রধান / বুথ এজেন্ট</option>
                  <option value="CADRE_VILLAGE">তৃণমূল মাঠ কর্মী</option>
                </select>
              </div>

              {/* Designation */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  পদবী / সাংগঠনিক দায়িত্ব
                </label>
                <input
                  type="text"
                  value={regDesignation}
                  onChange={(e) => setRegDesignation(e.target.value)}
                  placeholder="যেমন: সাংগঠনিক সম্পাদক"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Division */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  বিভাগ
                </label>
                <select
                  value={regDivision}
                  onChange={(e) => {
                    const divName = e.target.value;
                    setRegDivision(divName);
                    const foundDiv = divisions.find((d) => d.bn_name === divName);
                    if (foundDiv) {
                      const dists = dbStore.getDistrictsByDivision(foundDiv.id);
                      if (dists.length > 0) setRegDistrict(dists[0].bn_name);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {divisions.map((d) => (
                    <option key={d.id} value={d.bn_name}>
                      {d.bn_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* District */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  জেলা
                </label>
                <select
                  value={regDistrict}
                  onChange={(e) => setRegDistrict(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {availableDistricts.map((d) => (
                    <option key={d.id} value={d.bn_name}>
                      {d.bn_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                লগইন পাসওয়ার্ড (ঐচ্ছিক, ডিফল্ট: kormi123)
              </label>
              <input
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            {/* Smart Registration Notice */}
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[11px] text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                রেজিস্ট্রেশন বাটনে চাপলে সাথে সাথে আপনার জন্য একটি সিকিউর ডিজিটাল স্মার্ট কিউআর টোকেন তৈরি হবে এবং স্বয়ংক্রিয়ভাবে লগইন হবে।
              </span>
            </div>

            {/* Submit Register Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs tracking-wide shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 mt-3 disabled:opacity-50"
            >
              {isLoading ? (
                <span>অ্যাকাউন্ট তৈরি হচ্ছে...</span>
              ) : (
                <>
                  <span>রেজিস্ট্রেশন সম্পন্ন করে ড্যাশবোর্ডে প্রবেশ করুন</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* =================================================================== */}
      {/* SUPABASE CLOUD CONFIGURATION MODAL */}
      {/* =================================================================== */}
      {showSupabaseModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-obsidian-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">
                  Supabase ক্লাউড ডাটাবেজ ইন্টিগ্রেশন
                </h3>
              </div>
              <button
                onClick={() => setShowSupabaseModal(false)}
                className="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              আপনার Supabase প্রজেক্ট থেকে URL এবং Anon Public API Key এখানে বসিয়ে এক ক্লিকে লাইভ ক্লাউড ডাটাবেজের সাথে সংযুক্ত করুন।
            </p>

            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Project URL (https://xxxx.supabase.co)
                </label>
                <input
                  type="text"
                  value={sbUrlInput}
                  onChange={(e) => setSbUrlInput(e.target.value)}
                  placeholder="https://xyzabcdefg.supabase.co"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Anon / Publishable API Key (স্ক্রিনশটের Publishable key বা Legacy anon key)
                </label>
                <textarea
                  rows={2}
                  value={sbKeyInput}
                  onChange={(e) => setSbKeyInput(e.target.value)}
                  placeholder="sb_publishable_... অথবা eyJhbGciOi..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Test Status Banner */}
            {sbTestStatus && (
              <div
                className={`p-3 rounded-xl text-xs mb-4 flex items-start gap-2 ${
                  sbTestStatus.success
                    ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                }`}
              >
                {sbTestStatus.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="text-[11px] leading-relaxed">{sbTestStatus.message}</div>
              </div>
            )}

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-[11px] text-slate-400">
              <p className="font-semibold text-slate-200 mb-1">💡 ডাটাবেজ টেবিল সেটআপ নোট:</p>
              <p>
                প্রজেক্ট রুট ফোল্ডারে <code className="text-emerald-400 font-mono">supabase-schema.sql</code> ফাইল তৈরি করা আছে। Supabase এর SQL Editor এ গিয়ে স্ক্রিপ্টটি রান করলেই সব টেবিল, RLS রুলস ও সিড ডাটা তৈরি হয়ে যাবে।
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
              {supabaseConfig.isConfigured ? (
                <button
                  type="button"
                  onClick={handleRemoveSupabaseConfig}
                  className="px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl border border-rose-500/20 transition-all"
                >
                  কনফিগ মুছুন (Clear)
                </button>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowSupabaseModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all"
                >
                  বন্ধ করুন
                </button>
                <button
                  type="button"
                  onClick={handleTestAndSaveSupabase}
                  disabled={isTestingSb || !sbUrlInput || !sbKeyInput}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isTestingSb ? (
                    <span>সংযোগ পরীক্ষা হচ্ছে...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>টেস্ট ও সেভ করুন</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
