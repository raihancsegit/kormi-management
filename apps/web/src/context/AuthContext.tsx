'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CadreUser, MobileAppConfig } from '@kormi/shared-types';
import { dbStore, DEFAULT_MOBILE_APP_CONFIG } from '@kormi/database';
import { api, getStoredAuthToken, setStoredAuthToken } from '@/lib/api';
import {
  getSupabaseClient,
  getSupabaseCredentials,
  isSupabaseConfigured,
  supabaseInsertCadre
} from '@/lib/supabase';

interface AuthContextType {
  user: CadreUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  setAuthError: (msg: string | null) => void;
  login: (identifier: string, password?: string) => Promise<boolean>;
  loginWithOtp: (phone: string, otp: string) => Promise<boolean>;
  loginWithOAuth: (provider: 'google' | 'facebook') => Promise<void>;
  quickLoginAs: (userId: string) => void;
  register: (cadreData: {
    full_name: string;
    phone: string;
    email?: string;
    password?: string;
    nid_number: string;
    blood_group: string;
    role: CadreUser['role'];
    wing?: CadreUser['wing'];
    designation_bn: string;
    division_name_bn: string;
    district_name_bn: string;
    upazila_name_bn?: string;
  }) => Promise<boolean>;
  logout: () => void;
  supabaseConfig: { isConfigured: boolean; url: string };
  refreshSupabaseConfig: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'kormi_auth_session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CadreUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [supabaseConfig, setSupabaseConfig] = useState<{ isConfigured: boolean; url: string }>({
    isConfigured: false,
    url: ''
  });

  const refreshSupabaseConfig = () => {
    const creds = getSupabaseCredentials();
    setSupabaseConfig({
      isConfigured: creds.isConfigured,
      url: creds.url
    });
  };

  // Restore saved session on initial mount (and refresh stale seed names automatically!)
  useEffect(() => {
    refreshSupabaseConfig();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const token = getStoredAuthToken();
      if (saved && token) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.id) {
          const freshSeed = dbStore.getUserById(parsed.id);
          const merged =
            freshSeed && (parsed.id === 'user-001' || parsed.id === 'user-002')
              ? { ...parsed, ...freshSeed }
              : parsed;
          setUser(merged);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }
      } else if (saved && !token) {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.error('Failed to parse saved auth session:', e);
    } finally {
      setIsLoading(false);
    }

    const handleExpired = () => {
      localStorage.removeItem(STORAGE_KEY);
      setStoredAuthToken(null);
      setUser(null);
      setAuthError('সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।');
    };
    window.addEventListener('kormi-auth-expired', handleExpired);
    return () => window.removeEventListener('kormi-auth-expired', handleExpired);
  }, []);

  const isRoleAllowedOnWebAdmin = async (role: CadreUser['role']): Promise<boolean> => {
    try {
      const cfg: MobileAppConfig = await api.getAppConfig();
      if (cfg?.role_permissions?.[role]) {
        return Boolean(cfg.role_permissions[role].can_access_web_admin);
      }
    } catch {
      // fallback to localStorage or default
    }
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kormi_mobile_app_config_v1');
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as MobileAppConfig;
          if (parsed?.role_permissions?.[role]) {
            return Boolean(parsed.role_permissions[role].can_access_web_admin);
          }
        } catch {
          // ignore
        }
      }
    }
    return Boolean(DEFAULT_MOBILE_APP_CONFIG.role_permissions[role]?.can_access_web_admin);
  };

  const saveSession = (cadre: CadreUser) => {
    setUser(cadre);
    setAuthError(null);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cadre));
    } catch (e) {
      // LocalStorage quota or privacy mode
    }
  };

  const login = async (identifier: string, password?: string): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    const cleanId = identifier.trim();

    try {
      // 1. Live Backend API check FIRST so JWT token is ALWAYS obtained and stored!
      const apiUser = await api.login(cleanId, password);
      if (apiUser) {
        if (apiUser.approval_status === 'PENDING') {
          setAuthError('আপনার একাউন্টটি এখনও অনুমোদনের অপেক্ষায় রয়েছে। কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন অনুমোদন করলে লগইন করতে পারবেন।');
          setIsLoading(false);
          return false;
        }
        if (apiUser.approval_status === 'REJECTED') {
          setAuthError('আপনার নিবন্ধন আবেদন বাতিল করা হয়েছে। অনুগ্রহ করে কেন্দ্রীয় অ্যাডমিনের সাথে যোগাযোগ করুন।');
          setIsLoading(false);
          return false;
        }
        const allowed = await isRoleAllowedOnWebAdmin(apiUser.role);
        if (!allowed) {
          setAuthError(
            'ওয়েব ড্যাশবোর্ড শুধুমাত্র অ্যাডমিনিস্ট্রেশনের (কেন্দ্রীয়, বিভাগ, জেলা ও উপজেলা) জন্য সংরক্ষিত। কর্মী ও ইউনিয়ন নেতারা অনুগ্রহ করে কর্মীশক্তি মোবাইল অ্যাপ (Google / Facebook / ফোন লগইন) ব্যবহার করুন।'
          );
          setIsLoading(false);
          return false;
        }
        saveSession(apiUser);
        setIsLoading(false);
        return true;
      }

      // 2. Try Supabase if configured (and backend didn't match)
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const safeFilterVal = cleanId.replace(/[,()*%'"\\]/g, '');
          const { data, error } = await supabase
            .from('cadre_users')
            .select('*')
            .or(`phone.eq.${safeFilterVal},email.eq.${safeFilterVal},nid_number.eq.${safeFilterVal}`)
            .limit(1);

          if (!error && data && data.length > 0) {
            const matchedUser = data[0] as CadreUser;
            const allowed = await isRoleAllowedOnWebAdmin(matchedUser.role);
            if (!allowed) {
              setAuthError(
                'ওয়েব ড্যাশবোর্ড শুধুমাত্র অ্যাডমিনিস্ট্রেশনের (কেন্দ্রীয়, বিভাগ, জেলা ও উপজেলা) জন্য সংরক্ষিত। কর্মী ও ইউনিয়ন নেতারা অনুগ্রহ করে কর্মীশক্তি মোবাইল অ্যাপ (Google / Facebook / ফোন লগইন) ব্যবহার করুন।'
              );
              setIsLoading(false);
              return false;
            }
            saveSession(matchedUser);
            setIsLoading(false);
            return true;
          }
        } catch (sbErr) {
          console.warn('Supabase login check skipped:', sbErr);
        }
      }

      // 3. Local database store fallback check
      const localUsers = dbStore.getUsers();
      const localUser = localUsers.find(
        (u) =>
          u.phone === cleanId ||
          (u.email && u.email.toLowerCase() === cleanId.toLowerCase()) ||
          (u.nid_number && u.nid_number === cleanId) ||
          u.id === cleanId
      );

      if (localUser) {
        const allowed = await isRoleAllowedOnWebAdmin(localUser.role);
        if (!allowed) {
          setAuthError(
            'ওয়েব ড্যাশবোর্ড শুধুমাত্র অ্যাডমিনিস্ট্রেশনের (কেন্দ্রীয়, বিভাগ, জেলা ও উপজেলা) জন্য সংরক্ষিত। কর্মী ও ইউনিয়ন নেতারা অনুগ্রহ করে কর্মীশক্তি মোবাইল অ্যাপ (Google / Facebook / ফোন লগইন) ব্যবহার করুন।'
          );
          setIsLoading(false);
          return false;
        }
        saveSession(localUser);
        setIsLoading(false);
        return true;
      }

      // If user provided a valid BD phone number (e.g. 017... or 018...) but not found
      if (/^01[3-9]\d{8}$/.test(cleanId)) {
        setAuthError('এই মোবাইল নম্বরে কোনো সক্রিয় কর্মী আইডি পাওয়া যায়নি। অনুগ্রহ করে নিচে "কর্মী রেজিস্ট্রেশন" করুন।');
        setIsLoading(false);
        return false;
      }

      setAuthError('ভুল মোবাইল নম্বর অথবা জাতীয় পরিচয়পত্র নম্বর। সঠিক তথ্য প্রদান করুন।');
      setIsLoading(false);
      return false;
    } catch (err: any) {
      setAuthError(err.message || 'লগইন প্রক্রিয়া ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
      setIsLoading(false);
      return false;
    }
  };

  const loginWithOtp = async (phone: string, otp: string): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    const cleanPhone = phone.trim();

    // Standard demo or backend verification
    if (otp !== '123456' && otp !== '654321') {
      setAuthError('ভুল ওটিপি কোড। সঠিক ৬-সংখ্যার কোড দিন (পরীক্ষামূলক ওটিপি: 123456)।');
      setIsLoading(false);
      return false;
    }

    let matched = await api.login(cleanPhone);
    if (!matched) {
      const localUsers = dbStore.getUsers();
      matched = localUsers.find((u) => u.phone === cleanPhone) || null;
    }

    if (!matched) {
      setAuthError(
        'এই নম্বরে কোনো অনুমোদিত ওয়েব অ্যাডমিন আইডি পাওয়া যায়নি। মাঠ কর্মী ও সাধারণ নেতারা কর্মীশক্তি মোবাইল অ্যাপে লগইন করুন।'
      );
      setIsLoading(false);
      return false;
    }

    if (matched.approval_status === 'PENDING' || matched.approval_status === 'REJECTED') {
      setAuthError('আপনার একাউন্টটি এখনও অনুমোদিত হয়নি। অনুমোদনের পর পুনরায় চেষ্টা করুন।');
      setIsLoading(false);
      return false;
    }

    const allowed = await isRoleAllowedOnWebAdmin(matched.role);
    if (!allowed) {
      setAuthError(
        'ওয়েব ড্যাশবোর্ড শুধুমাত্র অ্যাডমিনিস্ট্রেশনের জন্য সংরক্ষিত। আপনি কর্মীশক্তি মোবাইল অ্যাপ ব্যবহার করুন।'
      );
      setIsLoading(false);
      return false;
    }

    saveSession(matched);
    setIsLoading(false);
    return true;
  };

  const loginWithOAuth = async (provider: 'google' | 'facebook') => {
    setAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError('Supabase কনফিগার করা নেই।');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }
    });
    if (error) {
      setAuthError(`${provider === 'google' ? 'Google' : 'Facebook'} OAuth ত্রুটি: ${error.message}`);
    }
  };

  const quickLoginAs = async (userId: string) => {
    setIsLoading(true);
    const found = dbStore.getUserById(userId) || dbStore.getUsers()[0];
    if (found) {
      const apiUser = await api.login(found.phone || found.id, '1234');
      saveSession(apiUser || found);
    }
    setIsLoading(false);
  };

  const register = async (cadreData: {
    full_name: string;
    phone: string;
    email?: string;
    password?: string;
    nid_number: string;
    blood_group: string;
    role: CadreUser['role'];
    wing?: CadreUser['wing'];
    designation_bn: string;
    division_name_bn: string;
    district_name_bn: string;
    upazila_name_bn?: string;
  }): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);

    try {
      const cleanPhone = cadreData.phone.trim();
      const res = await api.registerWithResult({
        full_name: cadreData.full_name.trim(),
        phone: cleanPhone,
        email: cadreData.email?.trim() || undefined,
        nid_number: cadreData.nid_number.trim(),
        blood_group: cadreData.blood_group || 'O+',
        role: cadreData.role || 'CADRE_VILLAGE',
        wing: cadreData.wing || 'AWAMI_LEAGUE',
        designation_bn: cadreData.designation_bn || 'তৃণমূল মাঠ কর্মী',
        division_name_bn: cadreData.division_name_bn,
        district_name_bn: cadreData.district_name_bn,
        upazila_name_bn: cadreData.upazila_name_bn || '',
        unit_name_bn: [cadreData.upazila_name_bn, cadreData.district_name_bn].filter(Boolean).join(' • ') || `${cadreData.district_name_bn} সাংগঠনিক কমিটি`,
        auth_provider: 'phone'
      });

      if (!res.ok || !res.user) {
        setAuthError(res.error || 'রেজিস্ট্রেশন সম্পন্ন করা যায়নি।');
        setIsLoading(false);
        return false;
      }

      // Sync to Supabase if connected
      await supabaseInsertCadre(res.user);

      // Respect Admin Approval gate: NEVER bypass PENDING approval!
      if (res.user.approval_status === 'PENDING') {
        setIsLoading(false);
        return true;
      }

      const allowed = await isRoleAllowedOnWebAdmin(res.user.role);
      if (allowed) {
        saveSession(res.user);
      }
      setIsLoading(false);
      return true;
    } catch (err: any) {
      setAuthError(err.message || 'রেজিস্ট্রেশন প্রক্রিয়া সম্পন্ন করা সম্ভব হয়নি।');
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setAuthError(null);
    setStoredAuthToken(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        authError,
        setAuthError,
        login,
        loginWithOtp,
        loginWithOAuth,
        quickLoginAs,
        register,
        logout,
        supabaseConfig,
        refreshSupabaseConfig
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
