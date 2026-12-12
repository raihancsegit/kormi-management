import {
  CadreUser,
  SocialPost,
  AdverseDossier,
  FieldTaskReport,
  DashboardKPIs,
  TeamMessage,
  CallLogEntry,
  MobileAppConfig,
  PartyFundTransaction,
  BloodSosRequest,
  PartyEventItem,
  PosterTemplate,
  VoterSurveyEntry,
  PointActivityEntry,
  PointActionType,
  PartyWing,
  DailyMissionItem,
  FactCheckItem,
  LearningModuleItem,
  WelfareCaseItem,
  BoothVoterFamily,
  AppNotificationItem,
  PartyPollItem,
  PartyNoticeDocItem,
  HumanitarianAidRequest,
  CalendarEventItem,
  YouthOpportunityItem,
  LocalDirectoryEntry,
  CitizenServiceGuideItem
} from '@kormi/shared-types';

export { PARTY_WING_LABELS_BN, PARTY_WING_SHORT_BN, PARTY_WING_COLORS, PARTY_WING_LIST, AL_BRAND } from '@kormi/shared-types';

export const INITIAL_KPIS: DashboardKPIs = {
  total_cadres: 384250,
  cadre_growth_pct: 12.4,
  active_today_programs: 1420,
  pending_dossiers: 12,
  critical_red_alerts: 3,
  booth_readiness_pct: 98.4,
  total_booths: 42000,
  online_cadres_count: 34190
};

export const SEED_USERS: CadreUser[] = [
  {
    id: 'user-pm-001',
    full_name: 'মাননীয় প্রধানমন্ত্রী / দলীয় প্রধান',
    phone: '01711000000',
    nid_number: '19470928000001',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    blood_group: 'O+',
    role: 'PRIME_MINISTER',
    designation_bn: 'মাননীয় প্রধানমন্ত্রী ও সভাপতি, বাংলাদেশ আওয়ামী লীগ',
    unit_id: 'national-hq',
    unit_name_bn: 'গণভবন / কেন্দ্রীয় কার্যালয় • সারা বাংলাদেশ',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    is_verified: true,
    is_active: true,
    loyalty_points: 5000,
    qr_code_token: 'QR-AL-00000-PM',
    approval_status: 'APPROVED',
    approved_by_id: 'system-root',
    approved_by_name: 'জাতীয় কাউন্সিল',
    approved_by_role: 'সর্বোচ্চ সাংগঠনিক কর্তৃপক্ষ',
    approved_by_unit: 'বাংলাদেশ',
    approved_at: '২০২০-০১-০১ ১০:০০',
    approval_note: 'দলীয় প্রধান ও প্রধানমন্ত্রী হিসেবে সর্বময় এখতিয়ার',
    joined_at: '2020-01-01'
  },
  {
    id: 'user-mp-raj3',
    full_name: 'আসাদুজ্জামান আসাদ (এমপি)',
    phone: '01711000303',
    nid_number: '19708100000303',
    avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
    blood_group: 'A+',
    role: 'MP_CONSTITUENCY',
    designation_bn: 'সংসদ সদস্য • রাজশাহী-৩ (পবা-মোহনপুর)',
    unit_id: 'dist-rajshahi',
    unit_name_bn: 'রাজশাহী-৩ নির্বাচনী এলাকা • পবা ও মোহনপুর',
    division_name_bn: 'রাজশাহী',
    district_name_bn: 'রাজশাহী',
    upazila_name_bn: 'পবা',
    constituency_name_bn: 'রাজশাহী-৩ (পবা-মোহনপুর)',
    constituency_upazilas: ['পবা', 'মোহনপুর'],
    is_verified: true,
    is_active: true,
    loyalty_points: 1850,
    qr_code_token: 'QR-AL-RAJ3-MP',
    approval_status: 'APPROVED',
    approved_by_id: 'user-001',
    approved_by_name: 'কেন্দ্রীয় কার্যনির্বাহী সংসদ',
    approved_by_role: 'কেন্দ্রীয় হাই-কমান্ড',
    approved_by_unit: '২৩ বঙ্গবন্ধু এভিনিউ • ঢাকা',
    approved_at: '২০২৪-০১-১০ ১০:০০',
    approval_note: 'রাজশাহী-৩ আসনের এমপি হিসেবে অনুমোদিত',
    joined_at: '2024-01-10'
  },
  {
    id: 'user-001',
    full_name: 'মাহবুবউল আলম হানিফ',
    phone: '01711000001',
    nid_number: '19752692500001',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    blood_group: 'B+',
    role: 'HIGH_COMMAND_CENTRAL',
    designation_bn: 'কেন্দ্রীয় যুগ্ম সাধারণ সম্পাদক ও সমন্বয়ক',
    unit_id: 'div-dhaka',
    unit_name_bn: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় কার্যালয় • ২৩ বঙ্গবন্ধু এভিনিউ',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    is_verified: true,
    is_active: true,
    loyalty_points: 980,
    qr_code_token: 'QR-AL-00001-CENTRAL',
    approval_status: 'APPROVED',
    approved_by_id: 'system-root',
    approved_by_name: 'কেন্দ্রীয় কার্যনির্বাহী সংসদ',
    approved_by_role: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় পরিষদ',
    approved_by_unit: '২৩ বঙ্গবন্ধু এভিনিউ • ঢাকা',
    approved_at: '২০২০-০১-১৫ ১০:০০',
    approval_note: 'কেন্দ্রীয় সাংগঠনিক সমন্বয়ক হিসেবে অনুমোদিত',
    joined_at: '2020-01-15'
  },
  {
    id: 'user-002',
    full_name: 'মো. আখতারুজ্জামান',
    phone: '01811000002',
    nid_number: '19782692500002',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    blood_group: 'O+',
    role: 'LEADER_DIVISION',
    designation_bn: 'বিভাগীয় সাংগঠনিক সম্পাদক (আওয়ামী লীগ)',
    unit_id: 'div-chattogram',
    unit_name_bn: 'চট্টগ্রাম বিভাগীয় আওয়ামী লীগ কার্যালয়',
    division_name_bn: 'চট্টগ্রাম',
    district_name_bn: 'চট্টগ্রাম',
    supervisor_id: 'user-001',
    is_verified: true,
    is_active: true,
    loyalty_points: 875,
    qr_code_token: 'QR-AL-00002-CTG-DIV',
    joined_at: '2021-03-10'
  },
  {
    id: 'user-003',
    full_name: 'তানভীর হাসান সৈকত',
    phone: '01712000003',
    nid_number: '19922692500003',
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    blood_group: 'A+',
    role: 'LEADER_DISTRICT',
    designation_bn: 'জেলা সভাপতি ও মনিটরিং প্রধান',
    unit_id: 'dist-bogura',
    unit_name_bn: 'বগুড়া জেলা কমিটি',
    division_name_bn: 'রাজশাহী',
    district_name_bn: 'বগুড়া',
    supervisor_id: 'user-001',
    is_verified: true,
    is_active: true,
    loyalty_points: 790,
    qr_code_token: 'QR-KS-00003-BOG-DIST',
    joined_at: '2022-05-20'
  },
  {
    id: 'user-004',
    full_name: 'মাহমুদুল হক শাকিল',
    phone: '01911000004',
    nid_number: '19952692500004',
    avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    blood_group: 'AB+',
    role: 'LEADER_UPAZILA',
    designation_bn: 'উপজেলা সাধারণ সম্পাদক',
    unit_id: 'upz-savar',
    unit_name_bn: 'সাভার উপজেলা কমান্ড',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    supervisor_id: 'user-001',
    is_verified: true,
    is_active: true,
    loyalty_points: 620,
    qr_code_token: 'QR-KS-00004-SAVAR-UPZ',
    joined_at: '2023-02-14'
  },
  {
    id: 'user-005',
    full_name: 'রাশেদ চৌধুরী জীবন',
    phone: '01511000005',
    nid_number: '19982692500005',
    avatar_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
    blood_group: 'B+',
    role: 'LEADER_UNION',
    designation_bn: 'ইউনিয়ন সভাপতি',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন ইউনিট',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_name_bn: 'হেমায়েতপুর পূর্বপাড়া',
    supervisor_id: 'user-004',
    is_verified: true,
    is_active: true,
    loyalty_points: 490,
    qr_code_token: 'QR-KS-00005-TETUL-UNI',
    approval_status: 'APPROVED',
    approved_by_id: 'user-004',
    approved_by_name: 'মাহমুদুল হক শাকিল',
    approved_by_role: 'উপজেলা সাধারণ সম্পাদক',
    approved_by_unit: 'সাভার উপজেলা কমান্ড',
    approved_at: '২০২৩-০৮-০২ ১১:৩০',
    approval_note: 'সাভার উপজেলা কমিটি কর্তৃক সরেজমিনে যাচাই ও অনুমোদিত',
    joined_at: '2023-08-01'
  },
  {
    id: 'user-006',
    full_name: 'আব্দুর রহমান নোমান',
    phone: '01611000006',
    nid_number: '20012692500006',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    blood_group: 'O+',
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
    is_verified: true,
    is_active: true,
    loyalty_points: 340,
    qr_code_token: 'QR-KS-00006-MIRPUR-CADRE',
    joined_at: '2024-01-10'
  },
  {
    id: 'user-007',
    full_name: 'কামরুল ইসলাম বাবু',
    phone: '01722000007',
    nid_number: '19962692500007',
    avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
    blood_group: 'A+',
    role: 'CADRE_VILLAGE',
    designation_bn: 'গ্রাম সাংগঠনিক সম্পাদক (তেঁতুলঝোড়া)',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • ৩নং ওয়ার্ড',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_name_bn: 'ঝাউচর পশ্চিমপাড়া',
    supervisor_id: 'user-005',
    is_verified: true,
    is_active: true,
    loyalty_points: 410,
    qr_code_token: 'QR-KS-00007-JHAUCHAR-VIL',
    approval_status: 'APPROVED',
    approved_by_id: 'user-005',
    approved_by_name: 'রাশেদ চৌধুরী জীবন',
    approved_by_role: 'ইউনিয়ন সভাপতি',
    approved_by_unit: 'তেঁতুলঝোড়া ইউনিয়ন ইউনিট',
    approved_at: '২০২৪-০২-১৩ ০৪:১৫',
    approval_note: 'তেঁতুলঝোড়া ৩নং ওয়ার্ডের ত্যাগী ও পরিচিত কর্মী হিসেবে অনুমোদিত',
    joined_at: '2024-02-12'
  },
  {
    id: 'user-008',
    full_name: 'মো. শফিকুল আলম সুমন',
    phone: '01822000008',
    nid_number: '19932692500008',
    avatar_url: 'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=150',
    blood_group: 'B+',
    role: 'LEADER_UNION',
    designation_bn: 'ইউনিয়ন সাধারণ সম্পাদক',
    unit_id: 'upz-shibganj',
    unit_name_bn: 'দেউলি ইউনিয়ন • শিবগঞ্জ',
    division_name_bn: 'রাজশাহী',
    district_name_bn: 'বগুড়া',
    upazila_name_bn: 'শিবগঞ্জ',
    union_name_bn: 'দেউলি ইউনিয়ন',
    village_name_bn: 'দেউলি মধ্যপাড়া',
    supervisor_id: 'user-003',
    approval_status: 'APPROVED',
    approved_by_id: 'user-003',
    approved_by_name: 'তানভীর হাসান সৈকত',
    approved_by_role: 'জেলা সভাপতি ও মনিটরিং প্রধান',
    approved_by_unit: 'বগুড়া জেলা কমিটি',
    approved_at: '২০২৩-০৬-২০ ০৯:৪০',
    approval_note: 'বগুড়া জেলা সভাপতি কর্তৃক যাচাই ও অনুমোদিত',
    is_verified: true,
    is_active: true,
    loyalty_points: 530,
    qr_code_token: 'QR-KS-00008-DEULI-UNI',
    joined_at: '2023-06-18'
  },
  {
    id: 'user-pending-01',
    full_name: 'মো. সাইফুল ইসলাম রিয়াদ',
    phone: '01755112233',
    email: 'riyad.savar@gmail.com',
    nid_number: '19992692500091',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    blood_group: 'O+',
    role: 'CADRE_VILLAGE',
    designation_bn: 'গ্রাম সক্রিয় কর্মী (আবেদনকারী)',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'ঝাউচর পূর্বপাড়া • তেঁতুলঝোড়া ইউনিয়ন',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_name_bn: 'ঝাউচর পূর্বপাড়া',
    requested_leader_id: 'user-005',
    requested_leader_name: 'রাশেদ চৌধুরী জীবন (ইউনিয়ন সভাপতি)',
    auth_provider: 'google',
    approval_status: 'PENDING',
    is_verified: false,
    is_active: false,
    loyalty_points: 50,
    qr_code_token: 'QR-KS-PEND-091',
    joined_at: '2026-12-01'
  },
  {
    id: 'user-pending-02',
    full_name: 'নাজমুল হাসান সজিব',
    phone: '01844556677',
    email: 'sojib.bogura@facebook.com',
    nid_number: '199710987654092',
    avatar_url: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=150',
    blood_group: 'A+',
    role: 'LEADER_UNION',
    designation_bn: 'ইউনিয়ন যুগ্ম আহ্বায়ক (আবেদনকারী)',
    unit_id: 'upz-shibganj',
    unit_name_bn: 'কিচক ইউনিয়ন • শিবগঞ্জ, বগুড়া',
    division_name_bn: 'রাজশাহী',
    district_name_bn: 'বগুড়া',
    upazila_name_bn: 'শিবগঞ্জ',
    union_name_bn: 'কিচক ইউনিয়ন',
    village_name_bn: 'কিচক বাজার',
    requested_leader_id: 'user-003',
    requested_leader_name: 'তানভীর হাসান সৈকত (জেলা সভাপতি)',
    auth_provider: 'facebook',
    approval_status: 'PENDING',
    is_verified: false,
    is_active: false,
    loyalty_points: 50,
    qr_code_token: 'QR-KS-PEND-092',
    joined_at: '2026-12-01'
  }
];

export const SEED_POSTS: SocialPost[] = [
  {
    id: 'post-101',
    author_id: 'user-004',
    author_name: 'মাহমুদুল হক শাকিল',
    author_role: 'উপজেলা সাধারণ সম্পাদক',
    author_avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    author_unit_bn: 'সাভার উপজেলা • ঢাকা',
    caption: 'আজ সাভার বাজার বাসস্ট্যান্ড চত্বরে আমাদের নবগঠিত তৃণমূল বুথ কমিটির প্রস্তুতিমূলক সভা ও লিফলেট বিতরণ কর্মসূচি সম্পন্ন হয়েছে। প্রায় ৪৫০+ কর্মী স্বতঃস্ফূর্তভাবে অংশ নিয়ে গণতন্ত্র পুনরুদ্ধারের শপথ নিয়েছেন! ✊🇧🇩',
    media_urls: [
      'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800',
      'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800'
    ],
    scope: 'NATIONAL_FEATURED',
    latitude: 23.8447,
    longitude: 90.2605,
    location_name: 'সাভার বাজার বাসস্ট্যান্ড',
    likes_count: 1284,
    salutes_count: 852,
    comments_count: 142,
    shares_count: 67,
    user_reaction: 'SALUTE',
    is_approved: true,
    created_at: '২০২৬-১১-২৯ ১০:৩০ মিনিট'
  },
  {
    id: 'post-102',
    author_id: 'user-003',
    author_name: 'তানভীর হাসান সৈকত',
    author_role: 'জেলা সভাপতি ও মনিটরিং প্রধান',
    author_avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    author_unit_bn: 'বগুড়া সদর • রাজশাহী',
    caption: 'বগুড়া সদর ও শিবগঞ্জ উপজেলার ৫০টি ভোটকেন্দ্রের পাতা প্রমুখ ও বুথ কমিটির সমন্বয় সভা অনুষ্ঠিত। প্রতি বুথে ১০ সদস্যের প্রতিরক্ষা স্কোয়াড প্রস্তুত। কোনো ধরণের ভোটাধিকার হরণের অপচেষ্টা বরদাস্ত করা হবে না!',
    media_urls: [
      'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800'
    ],
    scope: 'DISTRICT',
    latitude: 24.8465,
    longitude: 89.3777,
    location_name: 'বগুড়া জেলা কার্যালয় মিলনায়তন',
    likes_count: 890,
    salutes_count: 630,
    comments_count: 88,
    shares_count: 41,
    user_reaction: 'LIKE',
    is_approved: true,
    created_at: '২০২৬-১১-২৯ ১৫:৪৫ মিনিট'
  },
  {
    id: 'post-103',
    author_id: 'user-005',
    author_name: 'রাশেদ চৌধুরী জীবন',
    author_role: 'ইউনিয়ন সভাপতি',
    author_avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
    author_unit_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
    caption: 'তেঁতুলঝোড়া ইউনিয়নের ৩ ও ৪ নং ওয়ার্ডে ভোটার ডোর-টু-ডোর ভেরিফিকেশন ও গণসংযোগ। সাধারণ ভোটাররা স্বতঃস্ফূর্তভাবে আমাদের শুভেচ্ছা জানাচ্ছেন এবং পরিবর্তনের পক্ষে রায় দেওয়ার জন্য প্রস্তুত হচ্ছেন।',
    media_urls: [
      'https://images.unsplash.com/photo-1577962917302-cd874c4e31d2?w=800'
    ],
    scope: 'UNION',
    latitude: 23.8115,
    longitude: 90.2854,
    location_name: 'তেঁতুলঝোড়া ৩নং ওয়ার্ড',
    likes_count: 412,
    salutes_count: 310,
    comments_count: 35,
    shares_count: 18,
    user_reaction: null,
    is_approved: true,
    created_at: '২০২৬-১১-৩০ ০৯:১৫ মিনিট'
  }
];

export const SEED_DOSSIERS: AdverseDossier[] = [
  {
    id: 'dos-915',
    case_number: '#CASE-915',
    complaint_category: 'FALSE_CASE_OPPRESSION',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার, ঢাকা',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    upazila_name_bn: 'সাভার',
    union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_name_bn: 'ঝাউচর পশ্চিমপাড়া',
    victim_name: 'কামরুল ইসলাম বাবু (গ্রাম সাংগঠনিক সম্পাদক)',
    accused_person_name: 'মফিজুল ইসলাম ও স্থানীয় প্রতিপক্ষ ক্যাডার বাহিনী',
    accused_person_role: 'প্রতিপক্ষ ওয়ার্ড নেতা ও চিহ্নিত সন্ত্রাসী',
    perpetrator_identity: 'স্থানীয় প্রতিপক্ষ নেতা ও কতিপয় পুলিশ সদস্যের যোগসাজশ',
    fir_or_gd_number: 'সাভার মডেল থানা জিআর মামলা নং- ১০৪/২৬',
    incident_type: 'মিথ্যা মামলা, বাড়িঘর ভাঙচুর ও দলীয় কর্মীর ওপর হামলা',
    incident_location: 'ঝাউচর পশ্চিমপাড়া বাজার সংলগ্ন',
    incident_date: '2026-11-30',
    description: 'গতকাল রাতে আমাদের ঝাউচর গ্রামের কর্মী কামরুল ইসলাম বাবুর বাড়িতে পরিকল্পিত হামলা চালানো হয় এবং কোনো কারণ ছাড়াই বিস্ফোরক আইনে মিথ্যা মামলায় জড়ানো হয়েছে। প্রত্যক্ষদর্শী গ্রামবাসী ও সিসিটিভি ফুটেজে হামলাকারীদের স্পষ্ট শনাক্ত করা গেছে।',
    evidence_urls: [
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600',
      'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600'
    ],
    evidence_types: ['image', 'document'],
    evidence_files: [
      {
        name: 'মিথ্যা_মামলার_এজাহার_কপি.jpg',
        type: 'image',
        dataUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600'
      },
      {
        name: 'বাড়িঘর_হামলার_ছবি_প্রমাণ.jpg',
        type: 'image',
        dataUrl: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600'
      }
    ],
    witness_info: 'তেঁতুলঝোড়া ৩নং ওয়ার্ডের ৫ জন স্থানীয় গ্রামবাসী ও ইউনিয়ন সভাপতি',
    severity: 'CRITICAL_EMERGENCY',
    is_anonymous: false,
    reporter_id: 'user-005',
    reporter_name: 'রাশেদ চৌধুরী জীবন (ইউনিয়ন সভাপতি)',
    status: 'NEW',
    internal_notes: 'জরুরি ভিত্তিতে কেন্দ্রীয় লিগ্যাল সেল ও মানবাধিকার ডেস্ককে ফাইল ফরোয়ার্ড করা হয়েছে।',
    created_at: '2026-11-30 21:15:00'
  },
  {
    id: 'dos-891',
    case_number: '#CASE-891',
    complaint_category: 'ANTI_PARTY_SABOTAGE',
    unit_id: 'dist-bogura',
    unit_name_bn: 'দেউলি ইউনিয়ন • শিবগঞ্জ, বগুড়া',
    division_name_bn: 'রাজশাহী',
    district_name_bn: 'বগুড়া',
    upazila_name_bn: 'শিবগঞ্জ',
    union_name_bn: 'দেউলি ইউনিয়ন',
    village_name_bn: 'দেউলি মধ্যপাড়া',
    accused_person_name: 'মোঃ আজহারুল ইসলাম মিন্টু',
    accused_person_role: 'সহ-সাংগঠনিক সম্পাদক (উপজেলা শাখা)',
    perpetrator_identity: 'দলের ভেতরের বিশ্বাসঘাতক / বিপক্ষের হয়ে কাজকারী',
    incident_type: 'বিপক্ষ দলের সাথে গোপন আঁতাত ও অর্থ লেনদেন',
    incident_location: 'শিবগঞ্জ ডাকবাংলো মোড়, রেস্তোরাঁ ভিআইপি রুম',
    incident_date: '2026-11-26',
    description: 'গত ২৬ নভেম্বর রাত ৯টা ১৫ মিনিটে অভিযুক্ত ব্যক্তি স্থানীয় বিপক্ষ দলের পৌর আহ্বায়কের সাথে দেড় ঘণ্টাব্যাপী রুদ্ধদ্বার বৈঠক করেন। নির্ভরযোগ্য তথ্যানুযায়ী আসন্ন উপজেলা কর্মসূচির গোপন পরিকল্পনা ও বুথ এজেন্টদের খসড়া তালিকা তাদের কাছে হস্তান্তর করা হয়েছে।',
    evidence_urls: [
      'https://assets.kormishakti.internal/evidence/dos-891/audio_meeting_record.mp3',
      'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=600',
      'https://assets.kormishakti.internal/evidence/dos-891/bkash_transaction_slip.png'
    ],
    evidence_types: ['audio', 'image', 'document'],
    evidence_files: [
      {
        name: 'গোপন_বৈঠকের_ছবি_প্রমাণ.jpg',
        type: 'image',
        dataUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=600'
      }
    ],
    witness_info: '২ জন স্থানীয় ওয়ার্ড সদস্য ও রেস্তোরাঁ সার্ভিস স্টাফ (নাম সুরক্ষার স্বার্থে এনক্রিপ্টেড)',
    severity: 'CRITICAL_EMERGENCY',
    is_anonymous: true,
    reporter_hash: 'HASH-SHA256-WHISTLE-994A1F',
    status: 'UNDER_INVESTIGATION',
    internal_notes: 'জেলা সভাপতি ও বিভাগীয় টিমকে নিরপেক্ষ অডিট পরিচালনার নির্দেশ দেওয়া হয়েছে। প্রাথমিক অডিও ক্লিপ সত্য বলে ফরেনসিক নিশ্চিত করেছে।',
    created_at: '2026-11-27 08:30:00'
  },
  {
    id: 'dos-894',
    case_number: '#CASE-894',
    unit_id: 'dist-chattogram',
    unit_name_bn: 'হাটহাজারী উপজেলা • চট্টগ্রাম',
    accused_person_name: 'কামাল উদ্দিন চৌধুরী রনি',
    accused_person_role: 'সদস্য, যুব সমন্বয় সেল',
    incident_type: 'দলীয় নেতাকর্মীদের বিরুদ্ধে বিভ্রান্তিকর সোশ্যাল অপপ্রচার',
    incident_location: 'চট্টগ্রাম প্রেস ক্লাব সংলগ্ন',
    incident_date: '2026-11-28',
    description: 'ভুয়া ফেসবুক আইডি ব্যবহার করে দলীয় নীতি ও জেলা নেতৃত্বের বিরুদ্ধে আপত্তিকর পোস্ট ছড়ানো। সাইবার ফরেনসিক ল্যাবের আইপি ট্র্যাকিংয়ে অভিযুক্তের ব্যবহৃত ফোনের আইএমইআই শনাক্ত হয়েছে।',
    evidence_urls: [
      'https://assets.kormishakti.internal/evidence/dos-894/ip_tracking_report.pdf',
      'https://assets.kormishakti.internal/evidence/dos-894/facebook_chat_leaks.png'
    ],
    evidence_types: ['document', 'image'],
    witness_info: 'সাইবার সেল সমন্বয়কারী টিম',
    severity: 'HIGH',
    is_anonymous: false,
    reporter_id: 'user-002',
    status: 'SHOW_CAUSE_ISSUED',
    internal_notes: '৭২ ঘণ্টার শোকজ নোটিশ জারি করা হয়েছে। জবাব সন্তোষজনক না হলে স্থায়ী বহিষ্কার কার্যকর হবে।',
    created_at: '2026-11-28 14:10:00'
  },
  {
    id: 'dos-902',
    case_number: '#CASE-902',
    unit_id: 'dist-faridpur',
    unit_name_bn: 'ফরিদপুর সদর • ফরিদপুর',
    accused_person_name: 'সোহরাব হোসেন সজল',
    accused_person_role: 'ওয়ার্ড সহ-সভাপতি',
    incident_type: 'দলীয় শৃঙ্খলাভঙ্গ ও চাঁদা দাবির অভিযোগ',
    incident_location: 'ফরিদপুর বাজার রোড',
    incident_date: '2026-11-29',
    description: 'স্থানীয় ব্যবসায়ীদের কাছে দলীয় নাম ভাঙিয়ে চাঁদা দাবি এবং বাধা দিলে বিশৃঙ্খলা তৈরির হুমকি প্রদান।',
    evidence_urls: [
      'https://assets.kormishakti.internal/evidence/dos-902/extortion_audio_tape.mp3'
    ],
    evidence_types: ['audio'],
    witness_info: 'বাজার বণিক সমিতি সাধারণ সম্পাদক',
    severity: 'MEDIUM',
    is_anonymous: true,
    reporter_hash: 'HASH-SHA256-WHISTLE-772B4C',
    status: 'NEW',
    internal_notes: 'নতুন অভিযোগ। জেলা শৃঙ্খলা সেলকে নোটিফিকেশন পাঠানো হয়েছে।',
    created_at: '2026-11-29 19:20:00'
  },
  {
    id: 'dos-880',
    case_number: '#CASE-880',
    unit_id: 'dist-dhaka',
    unit_name_bn: 'সাভার উপজেলা • ঢাকা',
    accused_person_name: 'মিজানুর রহমান তোতা',
    accused_person_role: 'সাবেক ইউনিয়ন সাংগঠনিক সম্পাদক',
    incident_type: 'বিপক্ষের অর্থায়নে সমান্তরাল বিদ্রোহী প্যানেল গঠন',
    incident_location: 'সাভার হেমায়েতপুর',
    incident_date: '2026-11-20',
    description: 'কেন্দ্রীয় সিদ্ধান্তের বিরুদ্ধে গিয়ে গোপনে স্বতন্ত্র বিদ্রোহী প্রার্থী দাঁড় করানো এবং দলীয় কর্মীদের চাপ প্রয়োগ করা। তদন্তে সত্যতা প্রমাণিত হওয়ায় স্থায়ী বহিষ্কার অনুমোদন করা হয়েছে।',
    evidence_urls: [
      'https://assets.kormishakti.internal/evidence/dos-880/rebel_meeting_video.mp4',
      'https://assets.kormishakti.internal/evidence/dos-880/affidavit_copy.pdf'
    ],
    evidence_types: ['video', 'document'],
    witness_info: 'উপজেলা তদন্ত ট্রাইব্যুনাল',
    severity: 'CRITICAL_EMERGENCY',
    is_anonymous: false,
    reporter_id: 'user-004',
    status: 'ACTION_TAKEN',
    internal_notes: 'হাই-কমান্ড অনুমোদিত। দল থেকে আজীবন বহিষ্কার ও ডিজিটাল আইডি বাতিল।',
    created_at: '2026-11-20 11:00:00'
  }
];

export const SEED_FIELD_TASKS: FieldTaskReport[] = [
  {
    id: 'task-501',
    task_type: 'MEETING_UTTHAN',
    cadre_id: 'user-005',
    cadre_name: 'রাশেদ চৌধুরী জীবন',
    unit_id: 'uni-savar-union',
    unit_name_bn: 'তেঁতুলঝোড়া ৩নং ওয়ার্ড',
    attendees_count: 140,
    notes: 'উঠান বৈঠক সফলভাবে সম্পন্ন হয়েছে। মহিলাদের অংশগ্রহণ ছিল চোখে পড়ার মতো।',
    photo_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=600',
    latitude: 23.8115,
    longitude: 90.2854,
    timestamp: '2026-11-30 08:30',
    verified_status: 'VERIFIED'
  },
  {
    id: 'task-502',
    task_type: 'DOOR_TO_DOOR',
    cadre_id: 'user-006',
    cadre_name: 'আব্দুর রহমান নোমান',
    unit_id: 'uni-mirpur-10',
    unit_name_bn: '১৪ নং মিরপুর ওয়ার্ড',
    attendees_count: 85,
    notes: 'মিরপুর এলাকায় পাতা প্রমুখ ভোটারদের সাথে সরাসরি মতবিনিময় এবং ভোটার আইডি তালিকা আপডেট।',
    photo_url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=600',
    latitude: 23.8067,
    longitude: 90.3687,
    timestamp: '2026-11-30 09:45',
    verified_status: 'VERIFIED'
  }
];

export const SEED_TEAM_MESSAGES: TeamMessage[] = [
  {
    id: 'msg-101',
    sender_id: 'user-001',
    sender_name: 'মাহবুবউল আলম হানিফ',
    sender_role: 'মহাসচিব ও কেন্দ্রীয় কোঅর্ডিনেটর',
    receiver_id: 'GROUP_ALL',
    receiver_name: 'সকল অধীনস্থ নেতাকর্মী (টিম ব্রডকাস্ট)',
    is_broadcast: true,
    text: 'আসসালামু আলাইকুম। প্রতিটি গ্রাম ও ইউনিয়নের কোনো কর্মীর ওপর মিথ্যা মামলা বা হামলা হলে সাথে সাথে ছবিসহ অভিযোগ পোর্টালে জমা দিন। আমাদের আইন সহায়তা সেল ২৪ ঘণ্টা প্রস্তুত।',
    created_at: 'সকাল ০৯:০০',
    read_count: 14
  },
  {
    id: 'msg-102',
    sender_id: 'user-004',
    sender_name: 'মাহমুদুল হক শাকিল',
    sender_role: 'উপজেলা সাধারণ সম্পাদক',
    receiver_id: 'user-001',
    receiver_name: 'মাহবুবউল আলম হানিফ',
    is_broadcast: false,
    text: 'স্যার, সাভারের তেঁতুলঝোড়া ইউনিয়নের ঝাউচর গ্রামের কর্মীদের ওপর মিথ্যা মামলার এজাহার ও হামলার ছবি অভিযোগ সেলে আপলোড করেছি।',
    created_at: 'সকাল ০৯:১২',
    read_count: 1
  },
  {
    id: 'msg-103',
    sender_id: 'user-003',
    sender_name: 'তানভীর হাসান সৈকত',
    sender_role: 'জেলা সভাপতি ও মনিটরিং প্রধান',
    receiver_id: 'user-001',
    receiver_name: 'মাহবুবউল আলম হানিফ',
    is_broadcast: false,
    text: 'বগুড়ার শিবগঞ্জ ও দেউলি ইউনিয়নের সকল ওয়ার্ড কর্মীরা অনলাইনে আছেন। সন্ধ্যা ৭টায় টিম ভয়েস কনফারেন্সের জন্য সবাই প্রস্তুত।',
    created_at: 'সকাল ০৯:২৫',
    read_count: 1
  }
];

export const SEED_CALL_LOGS: CallLogEntry[] = [
  {
    id: 'call-01',
    caller_id: 'user-001',
    caller_name: 'মাহবুবউল আলম হানিফ',
    target_ids: ['user-002', 'user-003', 'user-004'],
    target_names: ['মো. আখতারুজ্জামান', 'তানভীর হাসান সৈকত', 'মাহমুদুল হক শাকিল'],
    call_type: 'GROUP_CONFERENCE',
    duration_seconds: 845,
    status: 'COMPLETED',
    started_at: 'গতকাল রাত ০৯:৩০'
  },
  {
    id: 'call-02',
    caller_id: 'user-001',
    caller_name: 'মাহবুবউল আলম হানিফ',
    target_ids: ['user-004'],
    target_names: ['মাহমুদুল হক শাকিল'],
    call_type: 'DIRECT_VOICE',
    duration_seconds: 214,
    status: 'COMPLETED',
    started_at: 'আজ সকাল ০৮:৪৫'
  }
];

export const DEFAULT_MOBILE_APP_CONFIG: MobileAppConfig = {
  allow_google_login: true,
  allow_facebook_login: true,
  allow_phone_otp_login: true,
  allow_self_registration: true,
  allow_anonymous_complaints: true,
  require_admin_approval_for_new_users: true,
  maintenance_mode: false,
  app_announcement_bn: 'জয় বাংলা! বাংলাদেশ আওয়ামী লীগের সকল গ্রাম ও ইউনিয়ন কর্মীদের আগামীকাল সকাল ৯টায় নিজ নিজ ভোটকেন্দ্র ক্যাম্পে উপস্থিত থাকার অনুরোধ।',
  updated_at: '2026-12-01T09:50:00Z',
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: false,
      can_create_poster: true,
      can_submit_survey: true,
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: false,
      can_create_poster: true,
      can_submit_survey: true,
    },
    POLLING_AGENT: {
      can_post_feed: true,
      can_submit_field_report: true,
      can_submit_complaint: true,
      can_view_subordinates: false,
      can_send_direct_message: true,
      can_broadcast_team: false,
      can_voice_call: true,
      can_walkie_talkie: true,
      can_submit_e10_tally: true,
      can_generate_voter_slip: true,
      can_access_legal_cell: true,
      can_review_dossiers: false,
      can_access_web_admin: false,
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: false,
      can_create_poster: true,
      can_submit_survey: true,
    },
    LEADER_WARD: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
    LEADER_THANA: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
    LEADER_POURASHAVA: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
    LEADER_METROPOLITAN: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
    MP_CONSTITUENCY: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
    CENTRAL_PRESIDIUM: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
    PRIME_MINISTER: {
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
      can_access_fund: true,
      can_access_blood_medical: true,
      can_manage_events_qr: true,
      can_create_poster: true,
      can_submit_survey: true,
    },
  },
};

export const SEED_FUND_TRANSACTIONS: PartyFundTransaction[] = [
  {
    id: 'fund-101',
    receipt_no: 'KS-FUND-2026-001',
    cadre_id: 'user-005',
    cadre_name: 'রাশেদ চৌধুরী জীবন',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
    tx_type: 'MONTHLY_FEE',
    payment_method: 'BKASH',
    trx_id: 'BK98234KL01',
    amount_bdt: 2500,
    purpose_bn: 'নভেম্বর মাসের ইউনিয়ন সাংগঠনিক চাঁদা (২৫ জন কর্মী)',
    status: 'VERIFIED',
    created_at: '২০২৬-১১-২৯'
  },
  {
    id: 'fund-102',
    receipt_no: 'KS-FUND-2026-002',
    cadre_id: 'user-003',
    cadre_name: 'তানভীর হাসান সৈকত',
    unit_name_bn: 'বগুড়া জেলা কমিটি',
    tx_type: 'ELECTION_DONATION',
    payment_method: 'NAGAD',
    trx_id: 'NG77412MN89',
    amount_bdt: 50000,
    purpose_bn: 'বগুড়া সদর ও শিবগঞ্জ নির্বাচনী ক্যাম্প ও পোলিং এজেন্ট তহবিল',
    status: 'VERIFIED',
    created_at: '২০২৬-১১-৩০'
  },
  {
    id: 'fund-103',
    receipt_no: 'KS-FUND-2026-003',
    cadre_id: 'user-007',
    cadre_name: 'কামরুল ইসলাম বাবু',
    unit_name_bn: 'ঝাউচর পশ্চিমপাড়া • সাভার',
    tx_type: 'MONTHLY_FEE',
    payment_method: 'BKASH',
    trx_id: 'BK55190XZ42',
    amount_bdt: 500,
    purpose_bn: 'ডিসেম্বর মাসের কর্মী চাঁদা ও আহত সহায়তা',
    status: 'PENDING',
    created_at: '২০২৬-১২-০১'
  },
  {
    id: 'fund-104',
    receipt_no: 'KS-AID-2026-004',
    cadre_id: 'user-001',
    cadre_name: 'কেন্দ্রীয় কল্যাণ তহবিল',
    unit_name_bn: 'তেজগাঁও শিল্পাঞ্চল • ঢাকা',
    tx_type: 'WELFARE_PAYOUT',
    payment_method: 'BANK',
    trx_id: 'AID-JAIL-094',
    amount_bdt: 25000,
    purpose_bn: 'কারাবন্দি নেতা তৌহিদুল ইসলামের পরিবার ও চিকিৎসা সহায়তা প্রদান',
    status: 'VERIFIED',
    created_at: '২০২৬-১১-৩০'
  }
];

export const SEED_BLOOD_REQUESTS: BloodSosRequest[] = [
  {
    id: 'bld-01',
    patient_name: 'মো. আরিফুর রহমান (আহত ওয়ার্ড কর্মী)',
    blood_group: 'O+',
    bags_needed: 2,
    hospital_name: 'ঢাকা মেডিকেল কলেজ হাসপাতাল (জরুরি ওয়ার্ড-১০২)',
    district_bn: 'ঢাকা',
    union_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    contact_phone: '01711000001',
    requester_name: 'রাশেদ চৌধুরী জীবন',
    urgency: 'CRITICAL',
    is_injured_cadre: true,
    injury_note: 'গতকালের শান্তিপূর্ণ মিছিলে প্রতিপক্ষের হামলায় গুরুতর আহত হয়েছেন। জরুরি রক্ত প্রয়োজন।',
    status: 'ACTIVE',
    created_at: '৩০ মিনিট আগে'
  },
  {
    id: 'bld-02',
    patient_name: 'মোসাম্মৎ রাহেলা বেগম (কর্মীর মাতা)',
    blood_group: 'B+',
    bags_needed: 1,
    hospital_name: 'শহীদ জিয়াউর রহমান মেডিকেল কলেজ, বগুড়া',
    district_bn: 'বগুড়া',
    union_bn: 'দেউলি ইউনিয়ন',
    contact_phone: '01712000003',
    requester_name: 'মো. শফিকুল আলম সুমন',
    urgency: 'URGENT',
    is_injured_cadre: false,
    status: 'ACTIVE',
    created_at: '২ ঘণ্টা আগে'
  }
];

export const SEED_PARTY_EVENTS: PartyEventItem[] = [
  {
    id: 'evt-101',
    event_code: 'KS-SAVAR-2026',
    title_bn: 'সাভার উপজেলা ও ইউনিয়ন বুথ কমান্ডার প্রস্তুতি সমাবেশ',
    event_type: 'MEETING',
    unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার, ঢাকা',
    organizer_name: 'মাহমুদুল হক শাকিল',
    scheduled_at: 'আজ বিকাল ০৪:০০',
    latitude: 23.8447,
    longitude: 90.2605,
    points_reward: 50,
    attendees: [
      { cadre_id: 'user-005', cadre_name: 'রাশেদ চৌধুরী জীবন', unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন', checked_in_at: '০৩:৫২', gps_verified: true },
      { cadre_id: 'user-007', cadre_name: 'কামরুল ইসলাম বাবু', unit_name_bn: 'ঝাউচর পশ্চিমপাড়া', checked_in_at: '০৩:৫৮', gps_verified: true }
    ],
    status: 'ACTIVE'
  },
  {
    id: 'evt-102',
    event_code: 'KS-BOGURA-99',
    title_bn: 'বগুড়া জেলা বিক্ষোভ ও গণমিছিল কর্মসূচি',
    event_type: 'RALLY',
    unit_name_bn: 'বগুড়া সদর ও শিবগঞ্জ',
    organizer_name: 'তানভীর হাসান সৈকত',
    scheduled_at: 'আগামীকাল সকাল ১০:০০',
    latitude: 24.8465,
    longitude: 89.3777,
    points_reward: 75,
    attendees: [
      { cadre_id: 'user-008', cadre_name: 'মো. শফিকুল আলম সুমন', unit_name_bn: 'দেউলি ইউনিয়ন', checked_in_at: '০৯:৪৫', gps_verified: true }
    ],
    status: 'ACTIVE'
  }
];

export const SEED_POSTER_TEMPLATES: PosterTemplate[] = [
  {
    id: 'tpl-01',
    title_bn: '⛵ নৌকা মার্কার নির্বাচনী প্রচারণা পোস্টার',
    category: 'ELECTION',
    slogan_bn: 'জয় বাংলা, জয় বঙ্গবন্ধু! উন্নয়ন, শান্তি ও মুক্তিযুদ্ধের চেতনায় নৌকা মার্কায় ভোট দিন।',
    leader_line_bn: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় প্রচার ও প্রকাশনা উপ-কমিটি',
    accent_color: '#10b981',
    bg_color: '#064e3b',
    is_active: true
  },
  {
    id: 'tpl-02',
    title_bn: 'মিথ্যা মামলা ও নির্যাতনের প্রতিবাদ ব্যানার',
    category: 'PROTEST',
    slogan_bn: 'আওয়ামী লীগ ও সহযোগী সংগঠনের নেতাকর্মীদের ওপর মিথ্যা মামলা প্রত্যাহার ও নিঃশর্ত মুক্তি চাই!',
    leader_line_bn: 'বাংলাদেশ আওয়ামী লীগ তৃণমূল ও আইন সহায়তা সেল',
    accent_color: '#e11d48',
    bg_color: '#4c0519',
    is_active: true
  },
  {
    id: 'tpl-03',
    title_bn: 'জয় বাংলা • জাতীয় ও বিজয় দিবস শুভেচ্ছা',
    category: 'GREETING',
    slogan_bn: 'জয় বাংলা! জাতির পিতার আদর্শে গড়া সমৃদ্ধ বাংলাদেশের সকল দেশবাসীকে শুভেচ্ছা।',
    leader_line_bn: 'বাংলাদেশ আওয়ামী লীগ তৃণমূল ইউনিট',
    accent_color: '#22c55e',
    bg_color: '#052e16',
    is_active: true
  }
];

export const SEED_VOTER_SURVEYS: VoterSurveyEntry[] = [
  {
    id: 'srv-01',
    surveyor_id: 'user-007',
    surveyor_name: 'কামরুল ইসলাম বাবু',
    district_bn: 'ঢাকা',
    upazila_bn: 'সাভার',
    union_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_bn: 'ঝাউচর পশ্চিমপাড়া',
    voter_age_group: '18-30',
    sentiment: 'STRONG_SUPPORTER',
    top_issue_bn: 'দ্রব্যমূল্যের ঊর্ধ্বগতি ও কর্মসংস্থান',
    notes: 'তরুণ ভোটাররা পরিবর্তনের পক্ষে অত্যন্ত আগ্রহী।',
    created_at: 'আজ সকাল ০৯:৩০'
  },
  {
    id: 'srv-02',
    surveyor_id: 'user-005',
    surveyor_name: 'রাশেদ চৌধুরী জীবন',
    district_bn: 'ঢাকা',
    upazila_bn: 'সাভার',
    union_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
    village_bn: 'হেমায়েতপুর পূর্বপাড়া',
    voter_age_group: '31-45',
    sentiment: 'SWING_UNDECIDED',
    top_issue_bn: 'স্থানীয় রাস্তাঘাট ও জলাবদ্ধতা নিরসন',
    notes: 'এলাকার রাস্তা সংস্কারের প্রতিশ্রুতি দিলে ভোট আমাদের দিকে আসবে।',
    created_at: 'আজ সকাল ০৯:৪৫'
  },
  {
    id: 'srv-03',
    surveyor_id: 'user-008',
    surveyor_name: 'মো. শফিকুল আলম সুমন',
    district_bn: 'বগুড়া',
    upazila_bn: 'শিবগঞ্জ',
    union_bn: 'দেউলি ইউনিয়ন',
    village_bn: 'দেউলি মধ্যপাড়া',
    voter_age_group: '46-60',
    sentiment: 'STRONG_SUPPORTER',
    top_issue_bn: 'কৃষি পণ্যের ন্যায্যমূল্য ও সার সরবরাহ',
    notes: 'কৃষক পরিবারগুলো দৃঢ়ভাবে আমাদের প্রার্থীর পক্ষে।',
    created_at: 'গতকাল বিকাল ০৫:২০'
  },
  {
    id: 'srv-04',
    surveyor_id: 'user-006',
    surveyor_name: 'আব্দুর রহমান নোমান',
    district_bn: 'ঢাকা',
    upazila_bn: 'মিরপুর',
    union_bn: '১৪ নং মিরপুর ওয়ার্ড',
    village_bn: 'সেনপাড়া পর্বতা',
    voter_age_group: '31-45',
    sentiment: 'OPPONENT',
    top_issue_bn: 'নিরাপত্তা ও চাঁদাবাজি বন্ধ',
    notes: 'ব্যবসায়ী ভোটারদের সাথে পুনরায় মতবিনিময় প্রয়োজন।',
    created_at: 'গতকাল সন্ধ্যা ০৭:১০'
  }
];

export const POINT_REWARDS: Record<PointActionType, { points: number; title_bn: string }> = {
  FIELD_REPORT: { points: 25, title_bn: 'মাঠ রিপোর্ট / উঠান বৈঠক পোস্ট' },
  COMPLAINT_EVIDENCE: { points: 40, title_bn: 'প্রমাণসহ অভিযোগ ও সত্য উদঘাটন' },
  FUND_CONTRIBUTION: { points: 30, title_bn: 'দলীয় তহবিল ও চাঁদা প্রদান' },
  BLOOD_SOS: { points: 60, title_bn: 'জরুরি রক্তদান ও আহত কর্মী সহায়তা' },
  EVENT_CHECKIN: { points: 50, title_bn: 'QR + GPS মিটিং / মিছিলে উপস্থিতি' },
  VOTER_SURVEY: { points: 20, title_bn: 'ডোর-টু-ডোর জনমত ও ভোটার জরিপ' },
  POSTER_CAMPAIGN: { points: 15, title_bn: 'দলীয় প্রচারণা পোস্টার শেয়ার' },
  CADRE_RECRUIT: { points: 35, title_bn: 'নতুন সক্রিয় কর্মী সংগ্রহ' },
  DAILY_MISSION: { points: 35, title_bn: 'দৈনিক দলীয় মিশন সম্পন্ন' },
  FACT_CHECK_SHARE: { points: 15, title_bn: 'গুজব প্রতিরোধ ও সত্য প্রচার' },
  QUIZ_LEARNING: { points: 30, title_bn: 'সাংগঠনিক প্রশিক্ষণ কুইজ উত্তীর্ণ' },
  ADMIN_BONUS: { points: 50, title_bn: 'নেতৃত্বের বিশেষ সাংগঠনিক পুরস্কার' }
};

export const SEED_POINT_ACTIVITIES: PointActivityEntry[] = [
  {
    id: 'pts-101',
    cadre_id: 'user-007',
    cadre_name: 'কামরুল ইসলাম বাবু',
    action_type: 'EVENT_CHECKIN',
    points: 60,
    title_bn: 'QR + GPS মিটিং / মিছিলে উপস্থিতি',
    description_bn: 'সাভার উপজেলা কেন্দ্র-প্রস্তুতি মহাসমাবেশে সময়মতো GPS চেক-ইন সম্পন্ন।',
    reference_id: 'evt-01',
    verified_by: 'GPS অটো-ভেরিফাইড',
    created_at: 'আজ সকাল ১০:১৫'
  },
  {
    id: 'pts-102',
    cadre_id: 'user-007',
    cadre_name: 'কামরুল ইসলাম বাবু',
    action_type: 'COMPLAINT_EVIDENCE',
    points: 40,
    title_bn: 'প্রমাণসহ অভিযোগ ও সত্য উদঘাটন',
    description_bn: 'ঝাউচর পশ্চিমপাড়ায় মিথ্যা মামলার এজাহার ও হামলার ছবিসহ প্রমাণ দাখিল।',
    reference_id: 'dos-001',
    verified_by: 'ভিজিল্যান্স সেল',
    created_at: 'গতকাল রাত ০৮:৪০'
  },
  {
    id: 'pts-103',
    cadre_id: 'user-007',
    cadre_name: 'কামরুল ইসলাম বাবু',
    action_type: 'VOTER_SURVEY',
    points: 20,
    title_bn: 'ডোর-টু-ডোর জনমত ও ভোটার জরিপ',
    description_bn: 'তেঁতুলঝোড়া ৩নং ওয়ার্ডে বাড়ি বাড়ি গিয়ে তরুণ ভোটার জরিপ জমা।',
    reference_id: 'srv-01',
    verified_by: 'সার্ভে সিস্টেম',
    created_at: 'গতকাল বিকাল ০৪:২০'
  },
  {
    id: 'pts-104',
    cadre_id: 'user-005',
    cadre_name: 'রাশেদ চৌধুরী জীবন',
    action_type: 'FUND_CONTRIBUTION',
    points: 50,
    title_bn: 'দলীয় তহবিল ও চাঁদা প্রদান',
    description_bn: 'নভেম্বর মাসের ইউনিয়ন সাংগঠনিক চাঁদা (৳২,৫০০) ভেরিফাইড রশিদ।',
    reference_id: 'fund-01',
    verified_by: 'কেন্দ্রীয় অর্থ সম্পাদক',
    created_at: '২০২৬-১১-২৯'
  },
  {
    id: 'pts-105',
    cadre_id: 'user-005',
    cadre_name: 'রাশেদ চৌধুরী জীবন',
    action_type: 'BLOOD_SOS',
    points: 60,
    title_bn: 'জরুরি রক্তদান ও আহত কর্মী সহায়তা',
    description_bn: 'আহত ওয়ার্ড কর্মী আরিফুর রহমানের জন্য জরুরি O+ রক্তের ব্যবস্থা করা হয়েছে।',
    reference_id: 'bld-01',
    verified_by: 'মেডিকেল সেল',
    created_at: 'আজ সকাল ০৯:১০'
  },
  {
    id: 'pts-106',
    cadre_id: 'user-004',
    cadre_name: 'মাহমুদুল হক শাকিল',
    action_type: 'FIELD_REPORT',
    points: 25,
    title_bn: 'মাঠ রিপোর্ট / উঠান বৈঠক পোস্ট',
    description_bn: 'সাভার উপজেলার ১২টি ইউনিয়নে মোটরসাইকেল জরুরি স্কোয়াড মহড়ার লাইভ রিপোর্ট।',
    reference_id: 'post-02',
    verified_by: 'মনিটরিং সেল',
    created_at: 'গতকাল সন্ধ্যা ০৬:৩০'
  },
  {
    id: 'pts-107',
    cadre_id: 'user-003',
    cadre_name: 'তানভীর হাসান সৈকত',
    action_type: 'ADMIN_BONUS',
    points: 100,
    title_bn: 'নেতৃত্বের বিশেষ সাংগঠনিক পুরস্কার',
    description_bn: 'বগুড়া-৬ এর ১৪২টি ভোটকেন্দ্রে পোলিং এজেন্ট ডাটাবেস সম্পন্ন করার স্বীকৃতি।',
    verified_by: 'মাহবুবউল আলম হানিফ',
    created_at: '২০২৬-১১-২৮'
  }
];


// ==============================================================================
// v2.0 ENTERPRISE AWAMI LEAGUE MODULES: MISSIONS, FACT-CHECK, LEARNING, WELFARE, BOOTH & NOTIFICATIONS
// ==============================================================================
export const SEED_DAILY_MISSIONS: DailyMissionItem[] = [
  {
    id: 'msn-01',
    title_bn: 'নিজ ওয়ার্ডের ১০টি পরিবারের সাথে গণসংযোগ ও খোঁজখবর',
    description_bn: 'আপনার গ্রাম বা ওয়ার্ডের অন্তত ১০টি পরিবারের সাথে দেখা করে কুশল বিনিময় করুন এবং তাদের সমস্যার কথা শুনুন।',
    target_wing: 'ALL',
    points_reward: 35,
    deadline_bn: 'আজ রাত ৮:০০',
    created_by_name: 'মাহবুবউল আলম হানিফ',
    completed_by_ids: ['user-005'],
    status: 'ACTIVE',
    created_at: 'আজ সকাল ০৮:০০'
  },
  {
    id: 'msn-02',
    title_bn: 'যুবলীগ ও ছাত্রলীগ: ফেসবুক-হোয়াটসঅ্যাপে গুজবের সঠিক জবাব শেয়ার',
    description_bn: 'অ্যাপের গুজব যাচাই (Fact-Check) সেকশন থেকে অন্তত ২টি সত্য তথ্য নিজের ফেসবুক ও গ্রুপে শেয়ার করুন।',
    target_wing: 'JUBO_LEAGUE',
    points_reward: 40,
    deadline_bn: 'আজ রাত ১০:০০',
    created_by_name: 'কেন্দ্রীয় প্রচার ও মিডিয়া সেল',
    completed_by_ids: [],
    status: 'ACTIVE',
    created_at: 'আজ সকাল ০৯:৩০'
  },
  {
    id: 'msn-03',
    title_bn: 'নির্যাতিত ও মামলাভুক্ত কর্মীর পরিবারের খোঁজ নেওয়া',
    description_bn: 'আপনার ইউনিয়নে কারাবন্দি বা আহত কোনো কর্মীর পরিবার থাকলে তাদের সাথে যোগাযোগ করে রিপোর্ট করুন।',
    target_wing: 'AWAMI_LEAGUE',
    points_reward: 50,
    deadline_bn: 'আগামীকাল সন্ধ্যা ৬:০০',
    created_by_name: 'কেন্দ্রীয় আইন ও কল্যাণ সেল',
    completed_by_ids: [],
    status: 'ACTIVE',
    created_at: 'আজ সকাল ১০:০০'
  }
];

export const SEED_FACT_CHECKS: FactCheckItem[] = [
  {
    id: 'fc-01',
    rumor_claim_bn: 'ভাইরাল ভিডিও: "সাভার উপজেলায় আওয়ামী লীগের স্থানীয় কার্যালয় নিয়ে বিভ্রান্তিকর এডিটেড ক্লিপ"',
    verdict: 'DEEPFAKE_AI',
    truth_explanation_bn: 'কেন্দ্রীয় ফরেনসিক ল্যাব যাচাই করে দেখেছে এটি পুরোনো অন্য একটি স্থানের ভিডিওর ওপর এআই ভয়েস বসিয়ে বানানো হয়েছে।',
    share_reply_bn: '⚠️ সতর্কতা! ভাইরাল এই ভিডিওটি সম্পূর্ণ ভুয়া ও AI এডিটেড। মূল ঘটনা ভিন্ন স্থানের পুরোনো ফুটেজ। গুজবে কান দেবেন না — জয় বাংলা!',
    source_proof_bn: 'কেন্দ্রীয় মিডিয়া ও ফরেনসিক সেল (যাচাইকৃত)',
    share_count: 142,
    created_at: '১ ঘণ্টা আগে'
  },
  {
    id: 'fc-02',
    rumor_claim_bn: 'ফেসবুক পোস্টে দাবি: "কমিটি ভেঙে নতুন অচেনা তালিকা প্রকাশ করা হয়েছে"',
    verdict: 'FALSE_RUMOR',
    truth_explanation_bn: 'কেন্দ্রীয় দপ্তর থেকে এমন কোনো প্রেস বিজ্ঞপ্তি দেওয়া হয়নি। প্যাড ও স্বাক্ষর নকল করে বিভ্রান্তি ছড়ানো হচ্ছে।',
    share_reply_bn: '❌ গুজব সতর্কতা: সামাজিক মাধ্যমে ছড়ানো ভুয়া কমিটি তালিকাটি নকল। শুধুমাত্র দলীয় অফিশিয়াল অ্যাপ ও কেন্দ্রীয় দপ্তরের বিজ্ঞপ্তি বিশ্বাস করুন।',
    source_proof_bn: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় দপ্তর',
    share_count: 89,
    created_at: '৩ ঘণ্টা আগে'
  }
];

export const SEED_LEARNING_MODULES: LearningModuleItem[] = [
  {
    id: 'lrn-01',
    title_bn: 'মুক্তিযুদ্ধের চেতনা ও জাতির পিতার ৭ই মার্চের ভাষণ',
    category_bn: 'আদর্শ ও ইতিহাস',
    duration_bn: '১ মিনিট পড়া',
    summary_bn: '১৯৭১ সালের ৭ই মার্চ ঐতিহাসিক রেসকোর্স ময়দানে জাতির পিতা বঙ্গবন্ধু শেখ মুজিবুর রহমানের ভাষণ ছিল বাঙালির মুক্তির সনদ, যা ইউনেস্কো বিশ্ব ঐতিহ্য হিসেবে স্বীকৃতি দিয়েছে।',
    key_points_bn: [
      'ইউনেস্কো ২০১৭ সালে ৭ই মার্চের ভাষণকে "Memory of the World" হিসেবে স্বীকৃতি দেয়।',
      'অসাম্প্রদায়িক, শোষণমুক্ত ও সমৃদ্ধ সোনার বাংলা গড়াই আমাদের মূল আদর্শ।',
      'তৃণমূলের প্রতিটি কর্মীকে শৃঙ্খলা, জনসেবা ও মানুষের পাশে থাকার মানসিকতা রাখতে হবে।'
    ],
    quiz_question_bn: 'বঙ্গবন্ধুর ঐতিহাসিক ৭ই মার্চের ভাষণ কোন আন্তর্জাতিক সংস্থা বিশ্ব ঐতিহ্য হিসেবে স্বীকৃতি দিয়েছে?',
    quiz_options_bn: ['ইউনেস্কো (UNESCO)', 'বিশ্বব্যাংক', 'আইএমএফ'],
    correct_option_idx: 0,
    points_reward: 30,
    completed_by_ids: []
  },
  {
    id: 'lrn-02',
    title_bn: 'ভোটকেন্দ্রে পোলিং এজেন্টের ৫টি প্রধান দায়িত্ব',
    category_bn: 'নির্বাচনী প্রশিক্ষণ',
    duration_bn: '১ মিনিট পড়া',
    summary_bn: 'নির্বাচনের দিন ভোটকেন্দ্রে প্রতিটি ভোট রক্ষা করা এবং প্রিসাইডিং অফিসারের স্বাক্ষরিত ফলাফল শিট সংগ্রহ করা পোলিং এজেন্টের সবচেয়ে বড় দায়িত্ব।',
    key_points_bn: [
      'ভোট শুরুর ৩০ মিনিট আগে কেন্দ্রে পৌঁছে খালি ব্যালট বাক্স সিল করা যাচাই করুন।',
      'নিজের ভোটার তালিকা মিলিয়ে সমর্থক ভোটারদের উপস্থিতি ট্র্যাক করুন।',
      'গণনা শেষে প্রিসাইডিং অফিসারের স্বাক্ষরিত ফলাফল শিটের ছবি তুলে অ্যাপে আপলোড করুন।'
    ],
    quiz_question_bn: 'ভোট গণনা শেষে পোলিং এজেন্টের সবচেয়ে গুরুত্বপূর্ণ কাজ কোনটি?',
    quiz_options_bn: ['স্বাক্ষরিত ফলাফল শিটের ছবি অ্যাপে পাঠানো', 'কেন্দ্র আগে ছেড়ে চলে যাওয়া', 'ফলাফল না লিখে রাখা'],
    correct_option_idx: 0,
    points_reward: 30,
    completed_by_ids: []
  },
  {
    id: 'lrn-03',
    title_bn: 'কর্মীর ডিজিটাল নিরাপত্তা ও গুজব চেনার উপায়',
    category_bn: 'সাইবার নিরাপত্তা',
    duration_bn: '১ মিনিট পড়া',
    summary_bn: 'অপরিচিত লিংকে ক্লিক না করা, শক্তিশালী পিন ব্যবহার করা এবং কোনো খবর শেয়ার করার আগে অ্যাপের ফ্যাক্ট-চেক সেকশনে যাচাই করা প্রতিটি কর্মীর দায়িত্ব।',
    key_points_bn: [
      'কখনোই নিজের ওটিপি বা গোপন পিন কাউকে দেবেন না।',
      'জরুরি প্রয়োজনে অ্যাপের "🧮 ক্যালকুলেটর লুকান" মোড ব্যবহার করুন।',
      'কোনো সন্দেহজনক ভিডিও দেখলে আগে গুজব যাচাই সেকশনে রিপোর্ট করুন।'
    ],
    quiz_question_bn: 'সন্দেহজনক বা বিভ্রান্তিকর ভিডিও দেখলে একজন সচেতন কর্মীর কী করা উচিত?',
    quiz_options_bn: ['যাচাই না করে শেয়ার করা', 'অ্যাপের গুজব যাচাই সেকশনে রিপোর্ট ও যাচাই করা', 'অপরিচিত লিংকে পাসওয়ার্ড দেওয়া'],
    correct_option_idx: 1,
    points_reward: 30,
    completed_by_ids: []
  }
];

export const SEED_WELFARE_CASES: WelfareCaseItem[] = [
  {
    id: 'welf-01',
    cadre_name: 'মো. আনোয়ার হোসেন (ওয়ার্ড যুবলীগ নেতা)',
    wing: 'JUBO_LEAGUE',
    unit_name_bn: 'তেঁতুলঝোড়া ৩নং ওয়ার্ড • সাভার',
    case_type: 'JAILED_POLITICAL',
    fir_case_no: 'সাভার থানা জিআর-৪২২/২০২৬',
    next_court_date: '০৫ ডিসেম্বর ২০২৬ (সকাল ১০:৩০)',
    assigned_lawyer_bn: 'অ্যাডভোকেট সাইফুল ইসলাম (ঢাকা বার)',
    lawyer_phone: '01711889900',
    monthly_stipend_bdt: 12000,
    family_contact_phone: '01755001122',
    status: 'URGENT_COURT',
    notes_bn: 'জামিন শুনানির কাগজপত্র প্রস্তুত। পরিবারের মাসিক সহায়তা পাঠানো হয়েছে।'
  },
  {
    id: 'welf-02',
    cadre_name: 'মো. আরিফুর রহমান (ছাত্রলীগ কর্মী)',
    wing: 'CHHATRA_LEAGUE',
    unit_name_bn: 'বগুড়া সদর শহর শাখা',
    case_type: 'INJURED_MOVEMENT',
    next_court_date: 'চিকিৎসাধীন (ঢাকা মেডিকেল)',
    assigned_lawyer_bn: 'মেডিকেল ও কল্যাণ সেল',
    lawyer_phone: '01711000001',
    monthly_stipend_bdt: 15000,
    family_contact_phone: '01812003344',
    status: 'SUPPORT_ACTIVE',
    notes_bn: 'চিকিৎসা ব্যয় ও ওষুধের জন্য জরুরি কল্যাণ ফান্ড থেকে সহায়তা অনুমোদিত।'
  }
];

export const SEED_BOOTH_FAMILIES: BoothVoterFamily[] = [
  {
    id: 'fam-01',
    head_name: 'হাজী মো. আব্দুল করিম পরিবার',
    phone: '01712334455',
    ward_village_bn: 'ঝাউচর পশ্চিমপাড়া, ৩নং ওয়ার্ড',
    booth_name_bn: 'ঝাউচর সরকারি প্রাথমিক বিদ্যালয় কেন্দ্র',
    voter_count: 6,
    voted_status: 'VOTED',
    assigned_cadre_id: 'user-007',
    updated_at: 'সকাল ১০:২০'
  },
  {
    id: 'fam-02',
    head_name: 'মো. নুরুল ইসলাম পরিবার',
    phone: '01819445566',
    ward_village_bn: 'ঝাউচর পশ্চিমপাড়া, ৩নং ওয়ার্ড',
    booth_name_bn: 'ঝাউচর সরকারি প্রাথমিক বিদ্যালয় কেন্দ্র',
    voter_count: 5,
    voted_status: 'NOT_YET',
    assigned_cadre_id: 'user-007'
  },
  {
    id: 'fam-03',
    head_name: 'মোছা. রোকেয়া বেগম পরিবার (প্রবীণ ভোটার)',
    phone: '01911556677',
    ward_village_bn: 'ঝাউচর মধ্যপাড়া, ৩নং ওয়ার্ড',
    booth_name_bn: 'ঝাউচর সরকারি প্রাথমিক বিদ্যালয় কেন্দ্র',
    voter_count: 4,
    voted_status: 'NEEDS_TRANSPORT',
    assigned_cadre_id: 'user-007'
  }
];

export const SEED_NOTIFICATIONS: AppNotificationItem[] = [
  {
    id: 'noti-01',
    target_user_id: 'ALL',
    title_bn: '⛵ নতুন দৈনিক মিশন (+৩৫ পয়েন্ট)',
    body_bn: 'আজ নিজ ওয়ার্ডের ১০টি পরিবারের সাথে গণসংযোগ সম্পন্ন করে পয়েন্ট বুঝে নিন।',
    category: 'MISSION',
    is_read: false,
    created_at: '৩০ মিনিট আগে'
  },
  {
    id: 'noti-02',
    target_user_id: 'ALL',
    title_bn: '🔍 গুজব সতর্কতা (Fact-Check)',
    body_bn: 'ভুয়া AI ভিডিওর সঠিক জবাব মিডিয়া সেলে দেওয়া হয়েছে — শেয়ার করে মানুষকে সচেতন করুন।',
    category: 'FACT_CHECK',
    is_read: false,
    created_at: '১ ঘণ্টা আগে'
  }
];

// =========================================================================
// OFFICIAL v1.0.0 EVERYDAY COMMUNITY & ORGANIZATIONAL SEED DATA
// =========================================================================
export const SEED_PARTY_POLLS: PartyPollItem[] = [
  {
    id: 'poll-01',
    question_bn: 'আগামী শুক্রবারের ইউনিয়ন ও ওয়ার্ড পর্যায়ের গণসংযোগ কোন সময়ে করলে সবচেয়ে বেশি মানুষের সাড়া পাওয়া যাবে?',
    scope_bn: 'সারাদেশ • সকল কর্মী',
    options_bn: ['সকাল ৯:০০ - ১১:৩০', 'জুম্মার নামাজের পর (বিকাল ২:৩০)', 'বিকাল ৪:০০ - সন্ধ্যা ৬:৩০'],
    votes_by_option: [84, 142, 198],
    voted_user_ids: ['user-002', 'user-003'],
    created_by_name: 'কেন্দ্রীয় সাংগঠনিক সেল',
    status: 'OPEN',
    created_at: 'আজ সকাল ০৮:৩০'
  },
  {
    id: 'poll-02',
    question_bn: 'আপনার এলাকার সাধারণ মানুষের জন্য কোন নাগরিক সহায়তা ক্যাম্পটি সবার আগে চালু করা উচিত?',
    scope_bn: 'জেলা ও উপজেলা পর্যায়',
    options_bn: ['ফ্রি স্বাস্থ্য ও রক্তের গ্রুপ ক্যাম্প', 'বয়স্ক/বিধবা ভাতা ও NID সহায়তা ডেস্ক', 'কৃষক বীজ/সার ও যুব আইটি প্রশিক্ষণ'],
    votes_by_option: [115, 234, 96],
    voted_user_ids: ['user-004'],
    created_by_name: 'তৃণমূল জনসংযোগ ডেস্ক',
    status: 'OPEN',
    created_at: 'গতকাল'
  }
];

export const SEED_PARTY_NOTICES: PartyNoticeDocItem[] = [
  {
    id: 'doc-01',
    title_bn: 'কেন্দ্রীয় প্রেস বিজ্ঞপ্তি: সকল ওয়ার্ড ও ইউনিয়নে জনসংযোগ ও ডিজিটাল কমিটি হালনাগাদ নির্দেশনা',
    category: 'PRESS_RELEASE',
    summary_bn: 'সকল জেলা, উপজেলা ও ইউনিয়ন পর্যায়ে কর্মীদের পরিচয় যাচাই ও নিয়মিত উঠান বৈঠক পরিচালনার নির্দেশ।',
    full_body_bn:
      'বাংলাদেশ আওয়ামী লীগের সকল জেলা, মহানগর, উপজেলা, পৌরসভা, ইউনিয়ন ও ওয়ার্ড কমিটির নেতৃবৃন্দের প্রতি নির্দেশনা:\n\n১. প্রতিটি ওয়ার্ডে সক্রিয় কর্মীদের ডিজিটাল আইডি যাচাই ও অনুমোদন আগামী ১৫ দিনের মধ্যে সম্পন্ন করুন।\n২. সাধারণ মানুষের নাগরিক সেবা (ভাতা, জন্ম নিবন্ধন, চিকিৎসা, জরুরি রক্তদান) নিশ্চিতে প্রতিটি ইউনিয়নে হেল্প ডেস্ক চালু রাখুন।\n৩. গুজব ও অপপ্রচারের বিরুদ্ধে শান্তিপূর্ণভাবে তথ্যভিত্তিক সত্য প্রচার করুন।\n\n— জয় বাংলা, জয় বঙ্গবন্ধু!\nবাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় কার্যালয়, ২৩ বঙ্গবন্ধু এভিনিউ, ঢাকা।',
    issued_by_bn: 'কেন্দ্রীয় দপ্তর সেল • ২৩ বঙ্গবন্ধু এভিনিউ',
    published_at: 'আজ সকাল ০৯:০০'
  },
  {
    id: 'doc-02',
    title_bn: 'বাংলাদেশ আওয়ামী লীগের সংক্ষিপ্ত গঠনতন্ত্র ও কর্মীর আচরণবিধি',
    category: 'CONSTITUTION',
    summary_bn: 'দলের মূলনীতি (বাঙালি জাতীয়তাবাদ, গণতন্ত্র, ধর্মনিরপেক্ষতা ও সমাজতন্ত্র) এবং শৃঙ্খলাবিধি।',
    full_body_bn:
      'বাংলাদেশ আওয়ামী লীগের প্রতিষ্ঠা ২৩ জুন ১৯৪৯। দলের চার মূলনীতি: বাঙালি জাতীয়তাবাদ, গণতন্ত্র, ধর্মনিরপেক্ষতা এবং শোষণমুক্ত সমাজতান্ত্রিক অর্থনীতি।\n\nপ্রতিটি কর্মীর অবশ্য পালনীয়:\n• মুক্তিযুদ্ধের চেতনা ও বঙ্গবন্ধুর আদর্শ সমুন্নত রাখা।\n• এলাকার সাধারণ মানুষ, প্রবীণ, নারী ও সংখ্যালঘুদের নিরাপত্তা ও সম্মান রক্ষা করা।\n• সাংগঠনিক শৃঙ্খলা মেনে চলা এবং জ্যেষ্ঠ নেতৃবৃন্দের নির্দেশনা অনুসরণ করা।\n• দুর্নীতি, চাঁদাবাজি ও দলবিরোধী যেকোনো কর্মকাণ্ড থেকে সম্পূর্ণ দূরে থাকা।',
    issued_by_bn: 'কেন্দ্রীয় প্রচার ও প্রকাশনা উপ-কমিটি',
    published_at: 'স্থায়ী দলিল'
  },
  {
    id: 'doc-03',
    title_bn: 'স্মার্ট বাংলাদেশ ও উন্নয়ন ইশতেহার — কর্মীদের জানার মূল ১০টি পয়েন্ট',
    category: 'MANIFESTO',
    summary_bn: 'পদ্মা সেতু, মেট্রোরেল, শতভাগ বিদ্যুৎ, কমিউনিটি ক্লিনিক ও স্মার্ট কর্মসংস্থানের তথ্যচিত্র।',
    full_body_bn:
      'জনসংযোগে সাধারণ মানুষের কাছে তুলে ধরার মূল অর্জনসমূহ:\n\n১. নিজস্ব অর্থায়নে পদ্মা সেতু, ঢাকা মেট্রোরেল, কর্ণফুলী টানেল ও এলিভেটেড এক্সপ্রেসওয়ে।\n২. গ্রাম পর্যায়ে ১৪,০০০+ কমিউনিটি ক্লিনিকে বিনামূল্যে ৩০ ধরনের ওষুধ ও মাতৃস্বাস্থ্য সেবা।\n৩. শতভাগ বিদ্যুতায়ন ও ডিজিটাল ইউনিয়ন তথ্যসেবা কেন্দ্র।\n৪. বছরের প্রথম দিনে বিনামূল্যে কোটি শিক্ষার্থীর হাতে নতুন বই এবং উপবৃত্তি।\n৫. বয়স্ক, বিধবা ও প্রতিবন্ধী ভাতা সরাসরি মোবাইল ব্যাংকিংয়ে।',
    issued_by_bn: 'গবেষণা ও তথ্য সেল (CRI)',
    published_at: 'স্থায়ী দলিল'
  },
  {
    id: 'doc-04',
    title_bn: 'ঐতিহাসিক ৭ই মার্চের ভাষণ ও মহান মুক্তিযুদ্ধের সংক্ষিপ্ত ইতিহাস',
    category: 'HISTORY',
    summary_bn: 'জাতির পিতা বঙ্গবন্ধু শেখ মুজিবুর রহমানের ইউনেস্কো স্বীকৃত ঐতিহাসিক ভাষণ ও মুক্তির সংগ্রাম।',
    full_body_bn:
      '"এবারের সংগ্রাম আমাদের মুক্তির সংগ্রাম, এবারের সংগ্রাম স্বাধীনতার সংগ্রাম — জয় বাংলা!"\n\n১৯৭১ সালের ৭ই মার্চ তৎকালীন রেসকোর্স ময়দানে (সোহরাওয়ার্দী উদ্যান) লাখো জনতার সামনে জাতির পিতা বঙ্গবন্ধু শেখ মুজিবুর রহমান বাঙালির স্বাধীনতার অলিখিত সনদ ঘোষণা করেন। ২০১৭ সালে ইউনেস্কো এই ভাষণকে "বিশ্ব প্রামাণ্য ঐতিহ্য" হিসেবে স্বীকৃতি দেয়।',
    issued_by_bn: 'ইতিহাস ও ঐতিহ্য আর্কাইভ',
    published_at: 'আর্কাইভ'
  }
];

export const SEED_AID_REQUESTS: HumanitarianAidRequest[] = [
  {
    id: 'aid-01',
    applicant_id: 'user-007',
    applicant_name: 'আব্দুর রহমান নোমান',
    applicant_phone: '01711000007',
    unit_name_bn: 'তেঁতুলঝোড়া ৩নং ওয়ার্ড, সাভার',
    aid_type: 'MEDICAL_EMERGENCY',
    amount_needed_bdt: 15000,
    description_bn: 'ওয়ার্ডের প্রবীণ কর্মী মো. জসিম উদ্দিন হৃদরোগে আক্রান্ত হয়ে সাভার এনাম মেডিকেলে ভর্তি। জরুরি চিকিৎসা সহায়তা প্রয়োজন।',
    status: 'APPROVED',
    created_at: 'গতকাল'
  },
  {
    id: 'aid-02',
    applicant_id: 'user-006',
    applicant_name: 'কামরুল ইসলাম বাবু',
    applicant_phone: '01711000006',
    unit_name_bn: '১৪নং মিরপুর ওয়ার্ড, ঢাকা',
    aid_type: 'STUDENT_SCHOLARSHIP',
    amount_needed_bdt: 8000,
    description_bn: 'দরিদ্র পরিবারের মেধাবী ছাত্রলীগ কর্মীর বিশ্ববিদ্যালয়ে ভর্তি ফি সহায়তার আবেদন।',
    status: 'PENDING',
    created_at: '৩ ঘণ্টা আগে'
  }
];

export const SEED_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    id: 'cal-01',
    title_bn: 'মহান বিজয় দিবস — শ্রদ্ধাঞ্জলি ও বিজয় র‍্যালি',
    date_bn: '১৬ ডিসেম্বর',
    time_bn: 'সকাল ৭:৩০ মিনিট',
    location_bn: 'জাতীয় স্মৃতিসৌধ ও সকল জেলা/উপজেলা শহীদ মিনার',
    event_kind: 'NATIONAL_DAY',
    description_bn: 'মুক্তিযুদ্ধের বীর শহীদদের প্রতি শ্রদ্ধা নিবেদন ও বর্ণাঢ্য বিজয় শোভাযাত্রা।',
    rsvp_user_ids: ['user-001', 'user-003', 'user-007']
  },
  {
    id: 'cal-02',
    title_bn: 'উপজেলা ও ইউনিয়ন পর্যায়ে কর্মী সমন্বয় ও বুথ প্রশিক্ষণ সভা',
    date_bn: 'আগামী শুক্রবার',
    time_bn: 'বিকাল ৩:৩০ মিনিট',
    location_bn: 'নিজ নিজ উপজেলা আওয়ামী লীগ কার্যালয়',
    event_kind: 'PARTY_MEETING',
    description_bn: 'ভোটকেন্দ্র কমিটি, ভোটার স্লিপ ও নাগরিক সেবা ক্যাম্প সমন্বয় সভা।',
    rsvp_user_ids: ['user-004', 'user-005']
  },
  {
    id: 'cal-03',
    title_bn: 'ঐতিহাসিক ৭ই মার্চ দিবস — আলোচনা সভা ও প্রামাণ্যচিত্র প্রদর্শনী',
    date_bn: '৭ মার্চ',
    time_bn: 'সকাল ১০:০০ মিনিট',
    location_bn: 'সকল ওয়ার্ড ও ইউনিয়ন কার্যালয়',
    event_kind: 'NATIONAL_DAY',
    description_bn: 'বঙ্গবন্ধুর ৭ই মার্চের ভাষণ প্রচার ও নতুন প্রজন্মের মাঝে মুক্তিযুদ্ধের চেতনা ছড়িয়ে দেওয়া।',
    rsvp_user_ids: ['user-001']
  },
  {
    id: 'cal-04',
    title_bn: 'বাংলাদেশ আওয়ামী লীগের প্রতিষ্ঠাবার্ষিকী (প্লাটিনাম জয়ন্তী উদযাপন)',
    date_bn: '২৩ জুন',
    time_bn: 'সকাল ৮:০০ মিনিট',
    location_bn: '২৩ বঙ্গবন্ধু এভিনিউ ও সারাদেশ',
    event_kind: 'NATIONAL_DAY',
    description_bn: 'দলীয় পতাকা উত্তোলন, বৃক্ষরোপণ কর্মসূচি ও দুস্থদের মাঝে খাবার বিতরণ।',
    rsvp_user_ids: ['user-001', 'user-002']
  }
];

export const SEED_YOUTH_OPPORTUNITIES: YouthOpportunityItem[] = [
  {
    id: 'opp-01',
    title_bn: 'বিনামূল্যে ফ্রিল্যান্সিং, ওয়েব ডেভেলপমেন্ট ও গ্রাফিক্স ডিজাইন প্রশিক্ষণ (লার্নিং অ্যান্ড আর্নিং)',
    category: 'IT_SKILL_TRAINING',
    organization_bn: 'আইসিটি বিভাগ ও যুব উন্নয়ন অধিদপ্তর',
    deadline_bn: 'চলমান (সকল ৬৪ জেলা)',
    details_bn: 'ন্যূনতম এইচএসসি পাস তরুণ-তরুণীরা নিজ জেলা যুব উন্নয়ন কেন্দ্রে বিনামূল্যে ৩ মাসব্যাপী আইটি প্রশিক্ষণ নিতে পারবেন।',
    contact_or_link: 'https://dyd.gov.bd'
  },
  {
    id: 'opp-02',
    title_bn: 'সরকারি প্রাথমিক ও কারিগরি প্রতিষ্ঠানে সহকারী শিক্ষক / অফিস সহায়ক প্রস্তুতি গাইড',
    category: 'GOVT_JOB',
    organization_bn: 'চাকরি সহায়তা সেল — ছাত্রলীগ ও যুবলীগ',
    deadline_bn: 'আগামী ২০ তারিখ',
    details_bn: 'বিনামূল্যে মডেল টেস্ট, বিগত বছরের প্রশ্নপত্র ও আবেদন ফরম পূরণে সহায়তার জন্য উপজেলা হেল্প ডেস্কে যোগাযোগ করুন।',
    contact_or_link: '01711000001'
  },
  {
    id: 'opp-03',
    title_bn: 'বৈধভাবে বিদেশ গমন, ভিসা যাচাই ও প্রবাসী কল্যাণ ব্যাংক ঋণ হেল্প ডেস্ক',
    category: 'PROBASHI_MIGRATION',
    organization_bn: 'প্রবাসী আওয়ামী লীগ ও BMET তথ্য সহায়তা',
    deadline_bn: '২৪ ঘণ্টা উন্মুক্ত',
    details_bn: 'দালাল ছাড়া বৈধ ভিসা যাচাই, বিএমইটি কার্ড তৈরি এবং মাত্র ৯% সুদে অভিবাসন ঋণের সঠিক নিয়ম জানতে কল করুন।',
    contact_or_link: '16135'
  }
];

export const SEED_LOCAL_DIRECTORY: LocalDirectoryEntry[] = [
  { id: 'dir-01', title_bn: 'কেন্দ্রীয় কন্ট্রোল রুম (আওয়ামী লীগ)', category: 'PARTY_LEADER', area_bn: '২৩ বঙ্গবন্ধু এভিনিউ, ঢাকা', phone: '01711000001', note_bn: '২৪ ঘণ্টা সাংগঠনিক সমন্বয়' },
  { id: 'dir-02', title_bn: 'জাতীয় জরুরি সেবা (পুলিশ, ফায়ার, অ্যাম্বুলেন্স)', category: 'POLICE_THANA', area_bn: 'সারাদেশ (টোল ফ্রি)', phone: '999', note_bn: 'যেকোনো জরুরি বিপদে ফ্রি কল' },
  { id: 'dir-03', title_bn: 'ফায়ার সার্ভিস ও সিভিল ডিফেন্স হটলাইন', category: 'FIRE_SERVICE', area_bn: 'সারাদেশ', phone: '16163', note_bn: 'অগ্নিকাণ্ড ও উদ্ধার তৎপরতা' },
  { id: 'dir-04', title_bn: 'সরকারি স্বাস্থ্য বাতায়ন ও ফ্রি ডাক্তার পরামর্শ', category: 'HOSPITAL_AMBULANCE', area_bn: 'সারাদেশ (২৪ ঘণ্টা)', phone: '16263', note_bn: 'অ্যাম্বুলেন্স ও জরুরি চিকিৎসক' },
  { id: 'dir-05', title_bn: 'পল্লী বিদ্যুৎ / বিদ্যুৎ জরুরি অভিযোগ কেন্দ্র', category: 'ELECTRICITY', area_bn: 'সকল উপজেলা ও গ্রাম', phone: '16999', note_bn: 'বিদ্যুৎ বিভ্রাট ও ট্রান্সফরমার জরুরি' },
  { id: 'dir-06', title_bn: 'সরকারি তথ্য ও নাগরিক সেবা কল সেন্টার', category: 'ADMIN_UNO', area_bn: 'ইউনিয়ন / উপজেলা / জেলা', phone: '333', note_bn: 'ভাতা, জন্ম নিবন্ধন ও দুর্যোগ তথ্য' },
  { id: 'dir-07', title_bn: '২৪ ঘণ্টা দলীয় আইনি সহায়তা হটলাইন', category: 'PARTY_LEADER', area_bn: 'সুপ্রিম কোর্ট ও জেলা বার প্যানেল', phone: '01711999999', note_bn: 'মিথ্যা মামলা ও জামিন সহায়তা' },
  { id: 'dir-08', title_bn: 'প্রবাসী কল্যাণ ও বৈধ ভিসা যাচাই হেল্পলাইন', category: 'ADMIN_UNO', area_bn: 'দেশে ও বিদেশে', phone: '16135', note_bn: 'BMET ও প্রবাসী সহায়তা' }
];

export const SEED_CITIZEN_GUIDES: CitizenServiceGuideItem[] = [
  {
    id: 'guide-01',
    title_bn: 'বয়স্ক, বিধবা ও প্রতিবন্ধী ভাতা আবেদন গাইড',
    icon: '👴',
    office_bn: 'উপজেলা সমাজসেবা কার্যালয় / ইউনিয়ন ডিজিটাল সেন্টার',
    summary_bn: 'অসহায় প্রবীণ, বিধবা ও প্রতিবন্ধী নাগরিকরা সরাসরি নগদ/বিকাশে সরকারি মাসিক ভাতা পাবেন।',
    required_docs_bn: [
      'আবেদনকারীর জাতীয় পরিচয়পত্র (NID) ফটোকপি',
      'পাসপোর্ট সাইজ ২ কপি রঙিন ছবি',
      'নিজ নামে নিবন্ধিত সচল মোবাইল নম্বর (নগদ/বিকাশ)',
      'বিধবা হলে স্বামীর মৃত্যু সনদ / প্রতিবন্ধী হলে সুবর্ণ নাগরিক কার্ড'
    ],
    steps_bn: [
      '১. ইউনিয়ন ডিজিটাল সেন্টার বা mis.bhata.gov.bd ওয়েবসাইটে অনলাইন আবেদন করুন।',
      '২. আবেদনের প্রিন্ট কপি ও কাগজপত্র ওয়ার্ড মেম্বার/ইউনিয়ন সমাজকর্মীর কাছে জমা দিন।',
      '৩. উপজেলা যাচাই-বাছাই কমিটি অনুমোদন করলে মোবাইলে SMS আসবে ও নিয়মিত ভাতা ঢুকবে।'
    ],
    helpline: '333'
  },
  {
    id: 'guide-02',
    title_bn: 'ডিজিটাল জন্ম ও মৃত্যু নিবন্ধন (অনলাইন)',
    icon: '👶',
    office_bn: 'ইউনিয়ন পরিষদ / পৌরসভা / সিটি কর্পোরেশন',
    summary_bn: 'নতুন জন্ম সনদ তৈরি বা ভুল সংশোধনের সহজ ধাপ ও প্রয়োজনীয় কাগজপত্র।',
    required_docs_bn: [
      'শিশুর টিকা কার্ড (EPI Card) বা হাসপাতালের ছাড়পত্র',
      'পিতা ও মাতার জন্ম নিবন্ধন ও NID কপি',
      'বাড়ির হোল্ডিং ট্যাক্স রশিদ বা বিদ্যুৎ বিলের কপি'
    ],
    steps_bn: [
      '১. bdris.gov.bd ওয়েবসাইটে গিয়ে নতুন আবেদন বা সংশোধন ফরম পূরণ করুন।',
      '২. আবেদনের প্রিন্ট কপি ও সংযুক্তি নিজ ইউনিয়ন পরিষদ সচিবের কাছে জমা দিন।',
      '৩. নির্ধারিত সরকারি ফি জমা দিয়ে ৭ কার্যদিবসের মধ্যে সনদ সংগ্রহ করুন।'
    ],
    helpline: '333'
  },
  {
    id: 'guide-03',
    title_bn: 'জাতীয় পরিচয়পত্র (NID) ভুল সংশোধন ও হারানো কার্ড তোলা',
    icon: '🪪',
    office_bn: 'উপজেলা নির্বাচন অফিস / services.nidw.gov.bd',
    summary_bn: 'নাম, পিতা-মাতার নাম, জন্ম তারিখ সংশোধন বা হারানো স্মার্টকার্ড রি-ইস্যু করার নিয়ম।',
    required_docs_bn: [
      'বর্তমান NID নম্বর ও সচল মোবাইল নম্বর',
      'এসএসসি সনদ বা অনলাইন জন্ম সনদ (সংশোধনের প্রমাণ হিসেবে)',
      'হারানো কার্ড হলে নিকটস্থ থানায় সাধারণ ডায়েরি (GD) কপি'
    ],
    steps_bn: [
      '১. services.nidw.gov.bd সাইটে রেজিস্ট্রেশন করে লগইন করুন।',
      '২. বিকাশ/রকেটে নির্ধারিত সরকারি ফি (২৩০ টাকা) পরিশোধ করুন।',
      '৩. প্রমাণপত্র স্ক্যান করে আপলোড করলে SMS-এর মাধ্যমে অনুমোদনের খবর পাবেন এবং অনলাইন থেকে কপি ডাউনলোড করতে পারবেন।'
    ],
    helpline: '105'
  },
  {
    id: 'guide-04',
    title_bn: 'জমির অনলাইন খতিয়ান (পর্চা) ও নামজারি সেবা',
    icon: '🌾',
    office_bn: 'উপজেলা ভূমি অফিস (AC Land) / land.gov.bd',
    summary_bn: 'দালাল ছাড়াই ঘরে বসে জমির খতিয়ান যাচাই, খাজনা প্রদান ও ই-নামজারির নিয়ম।',
    required_docs_bn: [
      'মালিকের NID ও সচল মোবাইল নম্বর',
      'ক্রয় দলিল বা ওয়ারিশ সনদ ও পূর্ববর্তী খতিয়ানের কপি',
      'সর্বশেষ ভূমি উন্নয়ন কর (খাজনা) পরিশোধের দাখিলা'
    ],
    steps_bn: [
      '১. land.gov.bd পোর্টালে গিয়ে নাগরিক অ্যাকাউন্ট খুলুন।',
      '২. মৌজা, খতিয়ান ও দাগ নম্বর দিয়ে অনলাইন আবেদন জমা দিন এবং নির্ধারিত ফি পরিশোধ করুন।',
      '৩. ২৮ দিনের মধ্যে শুনানির SMS পাবেন এবং কিউআর কোডযুক্ত অনলাইন খতিয়ান ডাউনলোড করতে পারবেন।'
    ],
    helpline: '16122'
  },
  {
    id: 'guide-05',
    title_bn: 'টিসিবি ফ্যামিলি কার্ড, ভিজিএফ ও ভিজিডি সহায়তা',
    icon: '🍚',
    office_bn: 'ইউনিয়ন পরিষদ ও উপজেলা প্রকল্প বাস্তবায়ন অফিস',
    summary_bn: 'স্বল্প আয়ের পরিবারের জন্য ন্যায্যমূল্যে চাল, ডাল, তেল ও খাদ্য সহায়তা প্রাপ্তির নিয়ম।',
    required_docs_bn: [
      'পরিবারের প্রধানের জাতীয় পরিচয়পত্র (NID)',
      'আয় কম হওয়ার প্রমাণ বা ওয়ার্ড প্রতিনিধির সুপারিশ',
      '১ কপি পাসপোর্ট ছবি ও মোবাইল নম্বর'
    ],
    steps_bn: [
      '১. নিজ ওয়ার্ডের আওয়ামী লীগ নেতা ও ইউপি সদস্যের মাধ্যমে উপকারভোগী তালিকায় নাম অন্তর্ভুক্ত করুন।',
      '২. NID যাচাই সম্পন্ন হলে স্মার্ট ফ্যামিলি কার্ড বিতরণ করা হবে।',
      '৩. প্রতি মাসে নির্ধারিত ডিলার পয়েন্ট থেকে সাশ্রয়ী মূল্যে পণ্য সংগ্রহ করুন।'
    ],
    helpline: '333'
  }
];
