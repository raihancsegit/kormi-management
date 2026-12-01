import {
  CadreUser,
  MobileAppConfig,
  RolePermissions,
  TeamMessage,
  UserRole,
} from '@kormi/shared-types';

let activeApiBase = 'http://localhost:4000/api';

export function getApiBase(): string {
  return activeApiBase;
}

export function setApiBase(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    activeApiBase = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  }
}

export const ROLE_LABELS_BN: Record<UserRole, string> = {
  PUBLIC_CITIZEN: 'সাধারণ সমর্থক',
  CADRE_VILLAGE: 'গ্রাম / তৃণমূল কর্মী',
  PAGE_PRAMUKH: 'পাতা প্রমুখ / বুথ এজেন্ট',
  LEADER_UNION: 'ইউনিয়ন / ওয়ার্ড নেতা',
  LEADER_UPAZILA: 'উপজেলা / থানা নেতা',
  LEADER_DISTRICT: 'জেলা নেতা',
  LEADER_DIVISION: 'বিভাগীয় নেতা',
  HIGH_COMMAND_CENTRAL: 'কেন্দ্রীয় হাই-কমান্ড',
};

export const ROLE_RANK: Record<UserRole, number> = {
  HIGH_COMMAND_CENTRAL: 7,
  LEADER_DIVISION: 6,
  LEADER_DISTRICT: 5,
  LEADER_UPAZILA: 4,
  LEADER_UNION: 3,
  PAGE_PRAMUKH: 2,
  CADRE_VILLAGE: 1,
  PUBLIC_CITIZEN: 0,
};

export const PERMISSION_LABELS_BN: { key: keyof RolePermissions; label: string }[] = [
  { key: 'can_post_feed', label: 'মাঠ সোশ্যাল ফিডে পোস্ট' },
  { key: 'can_submit_field_report', label: 'GPS উঠান বৈঠক ও ফিল্ড রিপোর্ট' },
  { key: 'can_submit_complaint', label: 'গ্রাম/ইউনিয়ন ছবিসহ অভিযোগ' },
  { key: 'can_view_subordinates', label: 'অধীনস্থ কর্মী ও টিম পরিচালনা' },
  { key: 'can_send_direct_message', label: 'সরাসরি ১-টু-১ মেসেজ' },
  { key: 'can_broadcast_team', label: 'সকল অধীনস্থকে টিম ব্রডকাস্ট' },
  { key: 'can_voice_call', label: 'ভয়েস কল ও টিম গ্রুপ কল' },
  { key: 'can_walkie_talkie', label: 'ওয়াকি-টকি (PTT) ও SOS অ্যালার্ট' },
  { key: 'can_generate_voter_slip', label: 'ভোটার স্লিপ ও কেন্দ্র ক্যাম্প' },
  { key: 'can_submit_e10_tally', label: 'ভোটের ফলাফল ও E-10 শিট' },
  { key: 'can_access_legal_cell', label: 'আইন সহায়তা ও লিগ্যাল হটলাইন' },
  { key: 'can_review_dossiers', label: 'অভিযোগ তদন্ত ও পর্যালোচনা' },
];

export const DEFAULT_MOBILE_CONFIG: MobileAppConfig = {
  allow_google_login: true,
  allow_facebook_login: true,
  allow_phone_otp_login: true,
  allow_self_registration: true,
  allow_anonymous_complaints: true,
  require_admin_approval_for_new_users: false,
  maintenance_mode: false,
  app_announcement_bn:
    'সকল গ্রাম ও ইউনিয়ন কর্মীদের আগামীকাল সকাল ৯টায় নিজ নিজ ভোটকেন্দ্র ক্যাম্পে উপস্থিত থাকার নির্দেশ।',
  role_permissions: {
    PUBLIC_CITIZEN: {
      can_post_feed: false,
      can_submit_field_report: false,
      can_submit_complaint: true,
      can_view_subordinates: false,
      can_send_direct_message: false,
      can_broadcast_team: false,
      can_voice_call: false,
      can_walkie_talkie: false,
      can_submit_e10_tally: false,
      can_generate_voter_slip: true,
      can_access_legal_cell: false,
      can_review_dossiers: false,
      can_access_web_admin: false,
    },
    CADRE_VILLAGE: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: false,
      can_send_direct_message: true,
      can_broadcast_team: false,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: false,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: false,
      can_access_web_admin: false,
    },
    PAGE_PRAMUKH: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: true,
      can_send_direct_message: true,
      can_broadcast_team: false,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: false,
      can_access_web_admin: false,
    },
    LEADER_UNION: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: true,
      can_send_direct_message: true,
      can_broadcast_team: true,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: false,
      can_access_web_admin: false,
    },
    LEADER_UPAZILA: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: true,
      can_send_direct_message: true,
      can_broadcast_team: true,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: true,
      can_access_web_admin: true,
    },
    LEADER_DISTRICT: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: true,
      can_send_direct_message: true,
      can_broadcast_team: true,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: true,
      can_access_web_admin: true,
    },
    LEADER_DIVISION: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: true,
      can_send_direct_message: true,
      can_broadcast_team: true,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: true,
      can_access_web_admin: true,
    },
    HIGH_COMMAND_CENTRAL: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: true,
      can_send_direct_message: true,
      can_broadcast_team: true,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: true,
      can_access_web_admin: true,
    },
  },
};

export const FALLBACK_CADRES: CadreUser[] = [
  {
    id: 'user-001',
    full_name: 'মির্জা ফখরুল ইসলাম',
    phone: '01711000001',
    email: 'central@kormishakti.org',
    role: 'HIGH_COMMAND_CENTRAL',
    designation_bn: 'মহাসচিব ও কেন্দ্রীয় কোঅর্ডিনেটর',
    unit_id: 'div-dhaka',
    unit_name_bn: 'কেন্দ্রীয় হাই-কমান্ড • ঢাকা',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    blood_group: 'B+',
    is_verified: true,
    is_active: true,
    loyalty_points: 980,
    qr_code_token: 'QR-KS-00001-CENTRAL',
  },
  {
    id: 'user-003',
    full_name: 'তানভীর হাসান সৈকত',
    phone: '01712000003',
    email: 'bogura@kormishakti.org',
    role: 'LEADER_DISTRICT',
    designation_bn: 'জেলা সভাপতি ও মনিটরিং প্রধান',
    unit_id: 'dist-bogura',
    unit_name_bn: 'বগুড়া জেলা কমিটি',
    division_name_bn: 'রাজশাহী',
    district_name_bn: 'বগুড়া',
    supervisor_id: 'user-001',
    blood_group: 'A+',
    is_verified: true,
    is_active: true,
    loyalty_points: 790,
    qr_code_token: 'QR-KS-00003-BOG-DIST',
  },
  {
    id: 'user-004',
    full_name: 'মাহমুদুল হক শাকিল',
    phone: '01911000004',
    email: 'savar@kormishakti.org',
    role: 'LEADER_UPAZILA',
    designation_bn: 'উপজেলা সাধারণ সম্পাদক',
    unit_id: 'upz-savar',
    unit_name_bn: 'সাভার উপজেলা কমান্ড',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    supervisor_id: 'user-001',
    blood_group: 'AB+',
    is_verified: true,
    is_active: true,
    loyalty_points: 620,
    qr_code_token: 'QR-KS-00004-SAVAR-UPZ',
  },
  {
    id: 'user-005',
    full_name: 'রাশেদ চৌধুরী জীবন',
    phone: '01511000005',
    role: 'LEADER_UNION',
    designation_bn: 'ইউনিয়ন সভাপতি',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_name_bn: 'হেমায়েতপুর পূর্বপাড়া',
    supervisor_id: 'user-004',
    blood_group: 'B+',
    is_verified: true,
    is_active: true,
    loyalty_points: 490,
    qr_code_token: 'QR-KS-00005-TETUL-UNI',
  },
  {
    id: 'user-007',
    full_name: 'কামরুল ইসলাম বাবু',
    phone: '01722000007',
    role: 'CADRE_VILLAGE',
    designation_bn: 'গ্রাম সাংগঠনিক সম্পাদক',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • ৩নং ওয়ার্ড',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_name_bn: 'ঝাউচর পশ্চিমপাড়া',
    supervisor_id: 'user-005',
    blood_group: 'A+',
    is_verified: true,
    is_active: true,
    loyalty_points: 410,
    qr_code_token: 'QR-KS-00007-JHAUCHAR-VIL',
  },
  {
    id: 'user-006',
    full_name: 'আব্দুর রহমান নোমান',
    phone: '01611000006',
    role: 'CADRE_VILLAGE',
    designation_bn: 'তৃণমূল মাঠ কর্মী ও বুথ সহায়ক',
    unit_id: 'uni-mirpur-10',
    unit_name_bn: '১৪ নং মিরপুর ওয়ার্ড ইউনিট',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'মিরপুর',
    union_name_bn: '১৪ নং মিরপুর ওয়ার্ড',
    village_name_bn: 'সেনপাড়া পর্বতা',
    supervisor_id: 'user-005',
    blood_group: 'O+',
    is_verified: true,
    is_active: true,
    loyalty_points: 340,
    qr_code_token: 'QR-KS-00006-MIRPUR-CADRE',
  },
];

async function safeRequest<T>(path: string, fallback: T, options?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`${activeApiBase}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return json.data !== undefined ? json.data : json;
  } catch {
    return fallback;
  }
}

export const mobileApi = {
  getAppConfig: async (): Promise<MobileAppConfig> => {
    return safeRequest<MobileAppConfig>('/app-config', DEFAULT_MOBILE_CONFIG);
  },

  getCadres: async (): Promise<CadreUser[]> => {
    return safeRequest<CadreUser[]>('/cadres', FALLBACK_CADRES);
  },

  loginByPhone: async (phone: string): Promise<CadreUser | null> => {
    const cleaned = phone.trim();
    try {
      const res = await fetch(`${activeApiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleaned }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.user) return json.data.user;
      }
    } catch {
      // fallback below
    }
    const local = FALLBACK_CADRES.find((u) => u.phone === cleaned || u.id === cleaned);
    if (local) return local;
    if (/^01[3-9]\d{8}$/.test(cleaned)) {
      return {
        id: `user-${Date.now()}`,
        full_name: 'তৃণমূল সক্রিয় কর্মী',
        phone: cleaned,
        role: 'CADRE_VILLAGE',
        designation_bn: 'গ্রাম মাঠ কর্মী',
        unit_id: 'uni-savar-union',
        unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
        division_name_bn: 'ঢাকা',
        district_name_bn: 'ঢাকা',
        upazila_name_bn: 'সাভার',
        union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
        village_name_bn: 'পূর্বপাড়া',
        supervisor_id: 'user-005',
        auth_provider: 'phone',
        blood_group: 'O+',
        is_verified: true,
        is_active: true,
        loyalty_points: 150,
        qr_code_token: `QR-KS-${Math.floor(10000 + Math.random() * 90000)}-MOB`,
      };
    }
    return null;
  },

  socialLogin: async (payload: {
    provider: 'google' | 'facebook';
    full_name: string;
    email: string;
    phone?: string;
    role?: UserRole;
  }): Promise<{ user: CadreUser | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/auth/social`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        return { user: null, error: json.error || 'সোশ্যাল লগইন ব্যর্থ হয়েছে।' };
      }
      if (json.data?.user) {
        return { user: json.data.user };
      }
    } catch {
      // Offline graceful social login
    }

    const digits = Math.floor(10000 + Math.random() * 90000);
    const offlineUser: CadreUser = {
      id: `user-${payload.provider}-${Date.now()}`,
      full_name: payload.full_name,
      email: payload.email,
      phone: payload.phone || `017${Math.floor(10000000 + Math.random() * 89999999)}`,
      role: payload.role || 'CADRE_VILLAGE',
      designation_bn:
        payload.role === 'LEADER_UNION'
          ? 'ইউনিয়ন নেতা'
          : payload.role === 'LEADER_UPAZILA'
          ? 'উপজেলা নেতা'
          : 'তৃণমূল মাঠ কর্মী',
      unit_id: 'uni-savar-union',
      unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
      division_name_bn: 'ঢাকা',
      district_name_bn: 'ঢাকা',
      upazila_name_bn: 'সাভার',
      union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
      village_name_bn: 'ঝাউচর পশ্চিমপাড়া',
      supervisor_id: 'user-005',
      auth_provider: payload.provider,
      blood_group: 'O+',
      is_verified: true,
      is_active: true,
      loyalty_points: 180,
      qr_code_token: `QR-KS-${digits}-${payload.provider.toUpperCase()}`,
    };
    return { user: offlineUser };
  },

  registerCadre: async (data: {
    full_name: string;
    phone: string;
    role: UserRole;
    district_name_bn: string;
    upazila_name_bn: string;
    union_name_bn: string;
    village_name_bn: string;
  }): Promise<CadreUser> => {
    try {
      const res = await fetch(`${activeApiBase}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          nid_number: `199${Math.floor(1000000000 + Math.random() * 9000000000)}`,
          designation_bn: ROLE_LABELS_BN[data.role],
          unit_name_bn: `${data.village_name_bn}, ${data.union_name_bn}`,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.user) return json.data.user;
      }
    } catch {
      // fallback
    }
    return {
      id: `user-${Date.now()}`,
      full_name: data.full_name,
      phone: data.phone,
      role: data.role,
      designation_bn: ROLE_LABELS_BN[data.role],
      unit_id: `unit-${Date.now()}`,
      unit_name_bn: `${data.village_name_bn}, ${data.union_name_bn}`,
      division_name_bn: 'ঢাকা',
      district_name_bn: data.district_name_bn,
      upazila_name_bn: data.upazila_name_bn,
      union_name_bn: data.union_name_bn,
      village_name_bn: data.village_name_bn,
      supervisor_id: 'user-005',
      auth_provider: 'phone',
      blood_group: 'O+',
      is_verified: true,
      is_active: true,
      loyalty_points: 150,
      qr_code_token: `QR-KS-${Math.floor(10000 + Math.random() * 90000)}-REG`,
    };
  },

  getMessages: async (): Promise<TeamMessage[]> => {
    return safeRequest<TeamMessage[]>('/messages', [
      {
        id: 'm1',
        sender_id: 'user-001',
        sender_name: 'মির্জা ফখরুল ইসলাম',
        sender_role: 'কেন্দ্রীয় মহাসচিব',
        receiver_id: 'GROUP_ALL',
        receiver_name: 'সকল অধীনস্থ টিম',
        is_broadcast: true,
        text: 'আসসালামু আলাইকুম। প্রতিটি গ্রাম ও ইউনিয়নের কর্মীরা সজাগ থাকুন। কারো ওপর মিথ্যা মামলা বা অত্যাচার হলে সাথে সাথে ছবিসহ অভিযোগ পোর্টালে জানান।',
        created_at: 'সকাল ০৯:০০',
        read_count: 14,
      },
    ]);
  },

  sendMessage: async (msg: Omit<TeamMessage, 'id' | 'created_at'>): Promise<TeamMessage> => {
    const fallback: TeamMessage = {
      ...msg,
      id: `msg-${Date.now()}`,
      created_at: 'এইমাত্র',
    };
    return safeRequest<TeamMessage>('/messages', fallback, {
      method: 'POST',
      body: JSON.stringify(msg),
    });
  },

  submitComplaint: async (payload: any): Promise<boolean> => {
    try {
      const res = await fetch(`${activeApiBase}/dossiers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  logCall: async (payload: any): Promise<void> => {
    try {
      await fetch(`${activeApiBase}/calls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // ignore offline
    }
  },
};
