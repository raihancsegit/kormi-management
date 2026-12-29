import {
  AppNotificationItem,
  BloodSosRequest,
  BoothVoterFamily,
  CadreUser,
  CalendarEventItem,
  CallLogEntry,
  CitizenServiceGuideItem,
  DailyMissionItem,
  DetentionDocument,
  DetentionEpisode,
  DetentionRecord,
  DetentionStatus,
  DirectivePriority,
  DirectiveScope,
  E10TallySubmission,
  EmergencySOSAlert,
  FactCheckItem,
  FieldTaskReport,
  HumanitarianAidRequest,
  KormiSubmissionStat,
  LearningModuleItem,
  LocalDirectoryEntry,
  MessageConversationSummary,
  MobileAppConfig,
  MobileMediaDossierEntry,
  PartyDirectiveItem,
  PartyEventItem,
  PartyFundTransaction,
  PartyNoticeDocItem,
  PartyPollItem,
  PartyWing,
  PointActionType,
  PointActivityEntry,
  PostComment,
  PosterTemplate,
  ReactionType,
  RolePermissions,
  SafetyCheckInCampaign,
  SocialPost,
  TeamMessage,
  UserRole,
  VoterRecord,
  VoterSurveyEntry,
  WelfareCaseItem,
  YouthOpportunityItem,
} from '../types';
import {
  enqueueOfflineRequest,
  findKnownSocialAccountByEmail,
  getOfflineQueue,
  loadAuthToken,
  loadCustomApiBase,
  rememberSocialAccount,
  saveAuthToken,
  saveCustomApiBase,
} from '../utils/offlineQueue';

const DEFAULT_API_BASE = 'https://trained-projector-normal-forest.trycloudflare.com/api';
let activeApiBase = DEFAULT_API_BASE;
let activeAuthToken: string | null = null;

function getHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'bypass-tunnel-reminder': 'true',
    ...(activeAuthToken ? { Authorization: `Bearer ${activeAuthToken}` } : {}),
    ...(extra || {}),
  };
}

const API_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'bypass-tunnel-reminder': 'true',
};

export function setAuthToken(token: string | null): void {
  activeAuthToken = token;
  saveAuthToken(token);
}

export async function initSavedApiBase(): Promise<string> {
  const [saved, savedToken] = await Promise.all([loadCustomApiBase(), loadAuthToken()]);
  if (saved && saved.startsWith('http')) {
    if (saved.includes('trycloudflare.com') && saved !== DEFAULT_API_BASE) {
      try {
        const res = await fetch(`${saved}/health`, { headers: API_HEADERS });
        if (res.ok) activeApiBase = saved;
      } catch {
        // Ignore stale dead trycloudflare URL and keep DEFAULT_API_BASE
      }
    } else {
      activeApiBase = saved;
    }
  }
  if (savedToken) {
    activeAuthToken = savedToken;
  }
  return activeApiBase;
}

export function getApiBase(): string {
  return activeApiBase;
}

export function setApiBase(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    activeApiBase = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
    saveCustomApiBase(activeApiBase);
  }
}

// Bulletproof Bengali geo normalizer (handles NFC/NFD ড়/ড়, ঢ়/ঢ়, য়/য় & unit suffixes)
export function normalizeBnArea(s?: string): string {
  return (s || '')
    .normalize('NFC')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/(ইউনিয়ন|ইউনিয়ন|উপজেলা|থানা|জেলা|বিভাগ|ওয়ার্ড|ওয়ার্ড|পৌরসভা|গ্রাম|কমিটি|কমান্ড|ইউনিট)/g, '')
    .replace(/[\s•,.\-–—]+/g, '')
    .trim()
    .toLowerCase();
}

export function areaMatches(a?: string, b?: string): boolean {
  const na = normalizeBnArea(a);
  const nb = normalizeBnArea(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

// Strict Jurisdictional Communication Policy (mirrors Backend security policy!)
export function canCommunicateLocal(
  actor: CadreUser | null | undefined,
  target: CadreUser | null | undefined
): { allowed: boolean; reason?: string } {
  if (!actor || !target) return { allowed: false, reason: 'ব্যবহারকারী পাওয়া যায়নি।' };
  if (actor.id === target.id) return { allowed: false, reason: 'নিজের সাথে কল বা মেসেজ করা যাবে না।' };
  if ((actor.approval_status || 'APPROVED') !== 'APPROVED' || actor.is_active === false) {
    return { allowed: false, reason: 'আপনার আইডি এখনো অনুমোদিত নয়।' };
  }
  if ((target.approval_status || 'APPROVED') !== 'APPROVED' || target.is_active === false) {
    return { allowed: false, reason: 'এই সদস্যের আইডি অনুমোদিত নয়।' };
  }
  const actorRank = ROLE_RANK[actor.role] ?? 0;
  const targetRank = ROLE_RANK[target.role] ?? 0;
  if (actorRank <= 0) {
    return { allowed: false, reason: 'সাধারণ সমর্থক একাউন্ট থেকে সরাসরি কল বা মেসেজ অনুমোদিত নয়।' };
  }
  if (actorRank >= 7) return { allowed: true };
  if (actor.supervisor_id === target.id || target.supervisor_id === actor.id) return { allowed: true };

  const sameDiv = Boolean(actor.division_name_bn && target.division_name_bn && areaMatches(actor.division_name_bn, target.division_name_bn));
  const sameDist = Boolean(actor.district_name_bn && target.district_name_bn && areaMatches(actor.district_name_bn, target.district_name_bn));
  const sameUpz = Boolean(actor.upazila_name_bn && target.upazila_name_bn && areaMatches(actor.upazila_name_bn, target.upazila_name_bn));
  const sameUni = Boolean(actor.union_name_bn && target.union_name_bn && areaMatches(actor.union_name_bn, target.union_name_bn));

  if (actorRank === 6) {
    if (sameDiv || targetRank >= 7) return { allowed: true };
    return { allowed: false, reason: '🔒 শুধুমাত্র আপনার বিভাগ ও কেন্দ্রীয় কমান্ডের সাথে যোগাযোগ অনুমোদিত।' };
  }
  if (actorRank === 5) {
    if (sameDist || (targetRank === 6 && sameDiv) || targetRank >= 7) return { allowed: true };
    return { allowed: false, reason: '🔒 শুধুমাত্র আপনার জেলা, বিভাগীয় নেতা ও কেন্দ্রীয় কমান্ডের সাথে যোগাযোগ অনুমোদিত।' };
  }
  if (actorRank === 4) {
    if (sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist)) return { allowed: true };
    if (targetRank === 5 && sameDist) return { allowed: true };
    return { allowed: false, reason: '🔒 শুধুমাত্র আপনার উপজেলা টিম ও জেলা নেতার সাথে কল/মেসেজ অনুমোদিত।' };
  }
  if (actorRank === 3) {
    if (sameUni && (!actor.upazila_name_bn || !target.upazila_name_bn || sameUpz)) return { allowed: true };
    if (sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist) && targetRank <= 4) return { allowed: true };
    return { allowed: false, reason: '🔒 শুধুমাত্র আপনার ইউনিয়ন ও উপজেলা টিমের সাথে কল/মেসেজ অনুমোদিত।' };
  }
  if (sameUni && (!actor.upazila_name_bn || !target.upazila_name_bn || sameUpz) && targetRank <= 3) {
    return { allowed: true };
  }
  if (!actor.union_name_bn && sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist) && targetRank <= 4) {
    return { allowed: true };
  }
  if (targetRank === 4 && sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist)) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: '🔒 এলাকাভিত্তিক নিরাপত্তা: শুধুমাত্র আপনার নিজ ইউনিয়ন/উপজেলার টিম ও উর্ধ্বতন নেতার সাথেই কল বা মেসেজ অনুমোদিত।'
  };
}

export {
  PARTY_WING_LABELS_BN,
  PARTY_WING_SHORT_BN,
  PARTY_WING_COLORS,
  PARTY_WING_LIST,
  AL_BRAND,
} from '../types';

export const ROLE_LABELS_BN: Record<UserRole, string> = {
  PUBLIC_CITIZEN: 'সাধারণ সমর্থক',
  CADRE_VILLAGE: 'গ্রাম / মহল্লা / সিটি কর্মী',
  PAGE_PRAMUKH: 'পেইজ প্রমুখ / বুথ প্রধান',
  POLLING_AGENT: 'ভোটকেন্দ্র / পোলিং এজেন্ট',
  LEADER_WARD: 'ওয়ার্ড নেতা (ইউনিয়ন/পৌর/সিটি)',
  LEADER_UNION: 'ইউনিয়ন নেতা',
  LEADER_UPAZILA: 'উপজেলা সর্বোচ্চ নেতা',
  LEADER_THANA: 'মেট্রো থানা নেতা (সিটি)',
  LEADER_POURASHAVA: 'পৌরসভা নেতা',
  MP_CONSTITUENCY: 'সংসদ সদস্য (MP / আসন প্রধান)',
  LEADER_DISTRICT: 'জেলা নেতা',
  LEADER_METROPOLITAN: 'মহানগর / সিটি কর্পোরেশন নেতা',
  LEADER_DIVISION: 'বিভাগীয় নেতা',
  HIGH_COMMAND_CENTRAL: 'কেন্দ্রীয় হাই-কমান্ড',
  CENTRAL_PRESIDIUM: 'প্রেসিডিয়াম সদস্য / মন্ত্রী-প্রতিমন্ত্রী',
  PRIME_MINISTER: 'মাননীয় প্রধানমন্ত্রী / দলীয় প্রধান',
};

export const ROLE_RANK: Record<UserRole, number> = {
  PRIME_MINISTER: 11,
  CENTRAL_PRESIDIUM: 10,
  HIGH_COMMAND_CENTRAL: 9,
  LEADER_DIVISION: 8,
  LEADER_METROPOLITAN: 7,
  LEADER_DISTRICT: 7,
  MP_CONSTITUENCY: 6,
  LEADER_UPAZILA: 5,
  LEADER_THANA: 5,
  LEADER_POURASHAVA: 5,
  LEADER_UNION: 4,
  LEADER_WARD: 3,
  PAGE_PRAMUKH: 2,
  POLLING_AGENT: 2,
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
  { key: 'can_access_fund', label: 'দলীয় তহবিল ও চাঁদা রশিদ' },
  { key: 'can_access_blood_medical', label: 'রক্তদান (Blood SOS) ও মেডিকেল সেল' },
  { key: 'can_manage_events_qr', label: 'QR মিটিং/মিছিল ইভেন্ট তৈরি' },
  { key: 'can_create_poster', label: '১-ক্লিকে দলীয় পোস্টার স্টুডিও' },
  { key: 'can_submit_survey', label: 'ডোর-টু-ডোর জনমত জরিপ' },
];

export const DEFAULT_MOBILE_CONFIG: MobileAppConfig = {
  allow_google_login: true,
  allow_facebook_login: true,
  allow_phone_otp_login: true,
  allow_self_registration: true,
  allow_anonymous_complaints: true,
  require_admin_approval_for_new_users: true,
  maintenance_mode: false,
  app_announcement_bn:
    'জয় বাংলা! বাংলাদেশ আওয়ামী লীগের সকল গ্রাম ও ইউনিয়ন কর্মীদের আগামীকাল সকাল ৯টায় নিজ নিজ ভোটকেন্দ্র ক্যাম্পে উপস্থিত থাকার অনুরোধ।',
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
      can_access_fund: false,
      can_access_blood_medical: true,
      can_manage_events_qr: false,
      can_create_poster: true,
      can_submit_survey: false,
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

export const FALLBACK_CADRES: CadreUser[] = [
  {
    id: 'user-001',
    full_name: 'মাহবুবউল আলম হানিফ',
    phone: '01711000001',
    email: 'central@awamileague-app.org',
    role: 'HIGH_COMMAND_CENTRAL',
    designation_bn: 'কেন্দ্রীয় যুগ্ম সাধারণ সম্পাদক ও সমন্বয়ক',
    unit_id: 'div-dhaka',
    unit_name_bn: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় কার্যালয় • ২৩ বঙ্গবন্ধু এভিনিউ',
    division_name_bn: 'ঢাকা',
    district_name_bn: 'ঢাকা',
    blood_group: 'B+',
    is_verified: true,
    is_active: true,
    loyalty_points: 980,
    qr_code_token: 'QR-AL-00001-CENTRAL',
    approval_status: 'APPROVED',
    approved_by_name: 'কেন্দ্রীয় কার্যনির্বাহী সংসদ',
    approved_by_role: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় পরিষদ',
    approved_by_unit: '২৩ বঙ্গবন্ধু এভিনিউ • ঢাকা',
    approved_at: '২০২০-০১-১৫ ১০:০০',
    approval_note: 'কেন্দ্রীয় সাংগঠনিক সমন্বয়ক হিসেবে অনুমোদিত',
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
    approval_status: 'APPROVED',
    approved_by_name: 'রাশেদ চৌধুরী জীবন',
    approved_by_role: 'ইউনিয়ন সভাপতি',
    approved_by_unit: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
    approved_at: '২০২৪-০২-১৩ ০৪:১৫',
    approval_note: 'সরেজমিনে যাচাইকৃত সক্রিয় গ্রাম কর্মী',
  },
  {
    id: 'user-pending-01',
    full_name: 'মো. সাইফুল ইসলাম রিয়াদ',
    phone: '01755112233',
    email: 'riyad.savar@gmail.com',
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
    blood_group: 'O+',
    is_verified: false,
    is_active: false,
    loyalty_points: 50,
    qr_code_token: 'QR-KS-PEND-091',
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
        ...API_HEADERS,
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

let lastLoginErrorMessage: string | null = null;

export const getLastLoginError = (): string | null => lastLoginErrorMessage;

export const mobileApi = {
  checkServerHealth: async (): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`${activeApiBase}/health`, {
        headers: API_HEADERS,
        signal: controller.signal,
      });
      clearTimeout(t);
      return res.ok;
    } catch {
      return false;
    }
  },

  checkSocialEmail: async (
    email: string
  ): Promise<{ exists: boolean; user: CadreUser | null; reachable: boolean; blockedError?: string }> => {
    const clean = email.trim().toLowerCase();
    let serverReachable = false;
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5500);
      const res = await fetch(`${activeApiBase}/auth/social-check`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify({ email: clean }),
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.status === 403) {
        const json = await res.json().catch(() => ({}));
        return {
          exists: false,
          user: null,
          reachable: true,
          blockedError: json.error || '⛔ আপনার অ্যাকাউন্টটি নিষ্ক্রিয় (Disabled) করা হয়েছে।',
        };
      }
      if (res.ok) {
        serverReachable = true;
        const json = await res.json();
        if (json.data?.exists && json.data?.user) {
          if (json.data?.token) setAuthToken(json.data.token);
          await rememberSocialAccount(json.data.user);
          return {
            exists: true,
            user: json.data.user,
            reachable: true,
          };
        }
      }
    } catch {
      // server temporarily unreachable — check device memory below
    }

    // Check remembered social accounts on this device (survives logout!)
    const knownLocal = await findKnownSocialAccountByEmail(clean);
    if (knownLocal) {
      // If server is online now but missed earlier offline signup, auto-sync silently!
      if (serverReachable) {
        try {
          const syncRes = await fetch(`${activeApiBase}/auth/social`, {
            method: 'POST',
            headers: API_HEADERS,
            body: JSON.stringify({
              provider: knownLocal.auth_provider === 'facebook' ? 'facebook' : 'google',
              full_name: knownLocal.full_name,
              email: clean,
              phone: knownLocal.phone,
              role: knownLocal.role,
              wing: knownLocal.wing,
              division_name_bn: knownLocal.division_name_bn || 'ঢাকা',
              district_name_bn: knownLocal.district_name_bn || 'ঢাকা',
              upazila_name_bn: knownLocal.upazila_name_bn || 'সাভার',
              union_name_bn: knownLocal.union_name_bn || '',
              village_name_bn: knownLocal.village_name_bn || '',
              requested_leader_id: knownLocal.requested_leader_id,
              requested_leader_name: knownLocal.requested_leader_name,
            }),
          });
          if (syncRes.ok) {
            const sj = await syncRes.json();
            if (sj.data?.token) setAuthToken(sj.data.token);
            if (sj.data?.user) {
              await rememberSocialAccount(sj.data.user);
              return { exists: true, user: sj.data.user, reachable: true };
            }
          }
        } catch { }
      }
      return { exists: true, user: knownLocal, reachable: serverReachable };
    }

    // Also check pending offline registration queue for this email
    try {
      const queue = await getOfflineQueue();
      const queuedSocial = queue.find(
        (q) =>
          (q.endpoint === '/auth/social' || q.endpoint === '/auth/register') &&
          String(q.body?.email || '').trim().toLowerCase() === clean
      );
      if (queuedSocial?.body) {
        const b = queuedSocial.body;
        const recovered: CadreUser = {
          id: `user-${b.provider || 'google'}-queued`,
          full_name: b.full_name || clean.split('@')[0],
          email: clean,
          phone: b.phone || '',
          role: b.role || 'CADRE_VILLAGE',
          designation_bn: ROLE_LABELS_BN[(b.role || 'CADRE_VILLAGE') as UserRole],
          unit_id: 'unit-queued',
          unit_name_bn: [b.village_name_bn, b.union_name_bn, b.upazila_name_bn, b.district_name_bn].filter(Boolean).join(' • ') || 'ঢাকা ইউনিট',
          division_name_bn: b.division_name_bn || 'ঢাকা',
          district_name_bn: b.district_name_bn || 'ঢাকা',
          upazila_name_bn: b.upazila_name_bn || '',
          union_name_bn: b.union_name_bn || '',
          village_name_bn: b.village_name_bn || '',
          auth_provider: b.provider || 'google',
          approval_status: 'PENDING',
          is_verified: false,
          is_active: false,
          loyalty_points: 100,
          qr_code_token: `QR-KS-QUEUED`,
        };
        await rememberSocialAccount(recovered);
        return { exists: true, user: recovered, reachable: serverReachable };
      }
    } catch { }

    const local = FALLBACK_CADRES.find((u) => u.email?.toLowerCase() === clean);
    return { exists: Boolean(local), user: local || null, reachable: serverReachable };
  },

  getAppConfig: async (): Promise<MobileAppConfig> => {
    return safeRequest<MobileAppConfig>('/app-config', DEFAULT_MOBILE_CONFIG);
  },

  getCadres: async (requesterId?: string): Promise<CadreUser[]> => {
    const qs = requesterId ? `?requesterId=${encodeURIComponent(requesterId)}` : '';
    return safeRequest<CadreUser[]>(`/cadres${qs}`, []);
  },

  loginByPhone: async (phone: string, pin?: string): Promise<CadreUser | null> => {
    lastLoginErrorMessage = null;
    const cleaned = phone.trim();
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${activeApiBase}/auth/login`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify({ identifier: cleaned, pin: pin?.trim() || undefined }),
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        const json = await res.json();
        if (json.data?.token) setAuthToken(json.data.token);
        if (json.data?.user) return json.data.user;
      }
      // Server was reachable and explicitly rejected unregistered/disabled/expelled/PIN-locked user -> DO NOT auto-approve!
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        const errJson = await res.json().catch(() => ({}));
        lastLoginErrorMessage = errJson.error || null;
        return null;
      }
    } catch {
      // Only fall back to built-in demo accounts when server is completely unreachable
    }
    const local = FALLBACK_CADRES.find((u) => u.phone === cleaned || u.id === cleaned);
    return local || null;
  },

  setLoginPin: async (
    userId: string,
    pin: string,
    currentPin?: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/auth/set-pin`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, pin, current_pin: currentPin }),
      });
      const json = await res.json().catch(() => ({}));
      return {
        ok: res.ok,
        message: json.message || json.error || 'পিন সেট করা যায়নি।',
      };
    } catch {
      return { ok: false, message: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  lookupCadre: async (
    id: string,
    email?: string,
    phone?: string
  ): Promise<CadreUser | null> => {
    // 1. Direct ID lookup
    const byId = await mobileApi.getCadreById(id);
    if (byId) return byId;
    // 2. Email lookup (handles offline-registered social users whose server ID differs)
    if (email) {
      const res = await mobileApi.checkSocialEmail(email);
      if (res.exists && res.user) return res.user;
    }
    // 3. Phone lookup
    if (phone) {
      const byPhone = await mobileApi.loginByPhone(phone);
      if (byPhone) return byPhone;
    }
    return null;
  },

  socialLogin: async (payload: {
    provider: 'google' | 'facebook';
    full_name: string;
    email: string;
    phone?: string;
    role?: UserRole;
    wing?: PartyWing;
    division_name_bn?: string;
    district_name_bn?: string;
    upazila_name_bn?: string;
    union_name_bn?: string;
    ward_name_bn?: string;
    city_corporation_bn?: string;
    village_name_bn?: string;
    requested_leader_id?: string;
    requested_leader_name?: string;
  }): Promise<{ user: CadreUser | null; syncedToServer: boolean; error?: string }> => {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${activeApiBase}/auth/social`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(t);
      const json = await res.json();
      if (!res.ok) {
        return { user: null, syncedToServer: true, error: json.error || 'সোশ্যাল লগইন ব্যর্থ হয়েছে।' };
      }
      if (json.data?.token) setAuthToken(json.data.token);
      if (json.data?.user) {
        await rememberSocialAccount(json.data.user);
        return { user: json.data.user, syncedToServer: true };
      }
    } catch {
      // Queue for auto-sync when server becomes reachable
      await enqueueOfflineRequest({
        endpoint: '/auth/social',
        method: 'POST',
        body: payload,
        labelBn: `নতুন সোশ্যাল নিবন্ধন: ${payload.full_name}`,
      });
    }

    const digits = Math.floor(10000 + Math.random() * 90000);
    const fullUnit = [
      payload.village_name_bn,
      payload.union_name_bn,
      payload.upazila_name_bn,
      payload.district_name_bn,
    ]
      .filter(Boolean)
      .join(' • ');
    const offlineUser: CadreUser = {
      id: `user-${payload.provider}-${Date.now()}`,
      full_name: payload.full_name,
      email: payload.email,
      phone: payload.phone || `017${Math.floor(10000000 + Math.random() * 89999999)}`,
      role: payload.role || 'CADRE_VILLAGE',
      designation_bn: ROLE_LABELS_BN[payload.role || 'CADRE_VILLAGE'],
      unit_id: `unit-${Date.now()}`,
      unit_name_bn: fullUnit || `${payload.district_name_bn || 'ঢাকা'} ইউনিট`,
      division_name_bn: payload.division_name_bn || 'ঢাকা',
      district_name_bn: payload.district_name_bn || 'ঢাকা',
      upazila_name_bn: payload.upazila_name_bn || '',
      union_name_bn: payload.union_name_bn || '',
      village_name_bn: payload.village_name_bn || '',
      requested_leader_id: payload.requested_leader_id || 'user-001',
      requested_leader_name: payload.requested_leader_name || 'সংশ্লিষ্ট এলাকার নেতা / অ্যাডমিন',
      auth_provider: payload.provider,
      approval_status: 'PENDING',
      blood_group: 'O+',
      is_verified: false,
      is_active: false,
      loyalty_points: 100,
      qr_code_token: `QR-KS-${digits}-${payload.provider.toUpperCase()}`,
    };
    await rememberSocialAccount(offlineUser);
    return { user: offlineUser, syncedToServer: false };
  },

  registerCadre: async (data: {
    full_name: string;
    phone: string;
    email?: string;
    role: UserRole;
    wing?: PartyWing;
    division_name_bn: string;
    district_name_bn: string;
    upazila_name_bn: string;
    union_name_bn: string;
    ward_name_bn?: string;
    city_corporation_bn?: string;
    village_name_bn: string;
    requested_leader_id?: string;
    requested_leader_name?: string;
    pin?: string;
    password?: string;
  }): Promise<{ user: CadreUser; syncedToServer: boolean }> => {
    const fullUnit = [data.village_name_bn, data.union_name_bn, data.upazila_name_bn, data.district_name_bn]
      .filter(Boolean)
      .join(' • ');
    const payload = {
      ...data,
      nid_number: `199${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      designation_bn: ROLE_LABELS_BN[data.role],
      unit_name_bn: fullUnit || `${data.district_name_bn} ইউনিট`,
    };
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${activeApiBase}/auth/register`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        const json = await res.json();
        if (json.data?.token) setAuthToken(json.data.token);
        if (json.data?.user) return { user: json.data.user, syncedToServer: true };
      }
    } catch {
      await enqueueOfflineRequest({
        endpoint: '/auth/register',
        method: 'POST',
        body: payload,
        labelBn: `নতুন কর্মী আবেদন: ${data.full_name}`,
      });
    }
    return {
      syncedToServer: false,
      user: {
        id: `user-${Date.now()}`,
        full_name: data.full_name,
        phone: data.phone,
        email: data.email,
        role: data.role,
        designation_bn: ROLE_LABELS_BN[data.role],
        unit_id: `unit-${Date.now()}`,
        unit_name_bn: fullUnit || `${data.district_name_bn} ইউনিট`,
        division_name_bn: data.division_name_bn,
        district_name_bn: data.district_name_bn,
        upazila_name_bn: data.upazila_name_bn,
        union_name_bn: data.union_name_bn,
        village_name_bn: data.village_name_bn,
        requested_leader_id: data.requested_leader_id || 'user-001',
        requested_leader_name: data.requested_leader_name || 'সংশ্লিষ্ট এলাকার নেতা / অ্যাডমিন',
        auth_provider: 'phone',
        approval_status: 'PENDING',
        blood_group: 'O+',
        is_verified: false,
        is_active: false,
        loyalty_points: 100,
        qr_code_token: `QR-KS-${Math.floor(10000 + Math.random() * 90000)}-REG`,
      },
    };
  },

  getCadreById: async (id: string): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${activeApiBase}/cadres/${id}`, { headers: API_HEADERS });
      if (res.ok) {
        const json = await res.json();
        return json.data || null;
      }
    } catch {
      // offline
    }
    return null;
  },

  approveOrRejectCadre: async (
    cadreId: string,
    payload: {
      status: 'APPROVED' | 'REJECTED';
      approver_id: string;
      approver_name: string;
      approver_role: string;
      approver_unit?: string;
      approval_note?: string;
    }
  ): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${activeApiBase}/cadres/${cadreId}/approval`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data || null;
      }
    } catch {
      // fallback offline
    }
    return null;
  },

  getMessages: async (userId?: string): Promise<TeamMessage[]> => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return safeRequest<TeamMessage[]>(`/messages${qs}`, []);
  },

  sendMessage: async (msg: Omit<TeamMessage, 'id' | 'created_at'>): Promise<TeamMessage | null> => {
    try {
      const res = await fetch(`${activeApiBase}/messages`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(msg),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return json.data;
      if (res.status === 403 && json.error) {
        throw new Error(json.error);
      }
      return null;
    } catch (e: any) {
      if (e?.message && e.message.includes('🔒')) throw e;
      return null;
    }
  },

  getMyComplaints: async (requesterId: string): Promise<any[]> => {
    try {
      const qs = new URLSearchParams({ requesterId, mineOnly: 'true' });
      const res = await fetch(`${activeApiBase}/dossiers?${qs.toString()}`, {
        headers: getHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        return Array.isArray(json.data) ? json.data : [];
      }
    } catch { }
    return [];
  },

  submitComplaint: async (payload: any): Promise<{ synced: boolean }> => {
    try {
      const res = await fetch(`${activeApiBase}/dossiers`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return { synced: true };
    } catch {
      // Queue for offline auto-sync
    }
    await enqueueOfflineRequest({
      endpoint: '/dossiers',
      method: 'POST',
      body: payload,
      labelBn: `অভিযোগ: ${payload.accused_person_name || 'নতুন ডসিয়ার'}`,
    });
    return { synced: false };
  },

  logCall: async (payload: any): Promise<void> => {
    try {
      await fetch(`${activeApiBase}/calls`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
    } catch {
      // ignore offline
    }
  },

  // Party Fund & Subscriptions (100% live from server, zero static mock data)
  getFunds: async (): Promise<PartyFundTransaction[]> => {
    return safeRequest<PartyFundTransaction[]>('/funds', []);
  },

  submitFund: async (
    payload: Omit<PartyFundTransaction, 'id' | 'receipt_no' | 'created_at'>
  ): Promise<{ item: PartyFundTransaction; synced: boolean }> => {
    const fallback: PartyFundTransaction = {
      ...payload,
      id: `fund-${Date.now()}`,
      receipt_no: `KS-FUND-${Math.floor(1000 + Math.random() * 9000)}`,
      created_at: 'এইমাত্র',
    };
    try {
      const res = await fetch(`${activeApiBase}/funds`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        return { item: json.data || fallback, synced: true };
      }
    } catch {
      // queue offline
    }
    await enqueueOfflineRequest({
      endpoint: '/funds',
      method: 'POST',
      body: payload,
      labelBn: `চাঁদা রশিদ: ৳${payload.amount_bdt}`,
    });
    return { item: fallback, synced: false };
  },

  // Blood SOS & Medical Cell (100% live from server, zero static mock data)
  getBloodRequests: async (): Promise<BloodSosRequest[]> => {
    return safeRequest<BloodSosRequest[]>('/blood', []);
  },

  submitBloodRequest: async (
    payload: Omit<BloodSosRequest, 'id' | 'status' | 'created_at'>
  ): Promise<{ item: BloodSosRequest; synced: boolean }> => {
    const fallback: BloodSosRequest = {
      ...payload,
      id: `bld-${Date.now()}`,
      status: 'ACTIVE',
      created_at: 'এইমাত্র',
    };
    try {
      const res = await fetch(`${activeApiBase}/blood`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        return { item: json.data || fallback, synced: true };
      }
    } catch {
      // queue offline
    }
    await enqueueOfflineRequest({
      endpoint: '/blood',
      method: 'POST',
      body: payload,
      labelBn: `রক্তের SOS: ${payload.blood_group}`,
    });
    return { item: fallback, synced: false };
  },

  // QR Events & Merit Attendance (100% live from server)
  getEvents: async (): Promise<PartyEventItem[]> => {
    return safeRequest<PartyEventItem[]>('/events', []);
  },

  createEvent: async (
    payload: Omit<PartyEventItem, 'id' | 'event_code' | 'attendees' | 'status'>
  ): Promise<PartyEventItem> => {
    const fallback: PartyEventItem = {
      ...payload,
      id: `evt-${Date.now()}`,
      event_code: `KS-${Math.floor(1000 + Math.random() * 9000)}`,
      attendees: [],
      status: 'ACTIVE',
    };
    return safeRequest<PartyEventItem>('/events', fallback, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  checkInEvent: async (payload: {
    event_code: string;
    cadre_id: string;
    cadre_name: string;
    unit_name_bn: string;
    gps_verified: boolean;
    latitude?: number;
    longitude?: number;
  }): Promise<{ event: PartyEventItem | null; synced: boolean; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/events/checkin`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        return { event: json.data, synced: true };
      }
      return { event: null, synced: true, error: json.error };
    } catch {
      await enqueueOfflineRequest({
        endpoint: '/events/checkin',
        method: 'POST',
        body: payload,
        labelBn: `QR হাজিরা: ${payload.event_code}`,
      });
      return { event: null, synced: false };
    }
  },

  // Central Poster Templates (100% live from server)
  getPosterTemplates: async (): Promise<PosterTemplate[]> => {
    return safeRequest<PosterTemplate[]>('/posters', []);
  },

  // Door-to-Door Voter Survey
  submitSurvey: async (
    payload: Omit<VoterSurveyEntry, 'id' | 'created_at'>
  ): Promise<{ synced: boolean }> => {
    try {
      const res = await fetch(`${activeApiBase}/surveys`, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload),
      });
      if (res.ok) return { synced: true };
    } catch {
      // queue offline
    }
    await enqueueOfflineRequest({
      endpoint: '/surveys',
      method: 'POST',
      body: payload,
      labelBn: `জনমত জরিপ: ${payload.village_bn}`,
    });
    return { synced: false };
  },

  // Self-Service User Profile & Photo Update (Syncs live to Web Admin Dashboard!)
  updateMyProfile: async (
    cadreId: string,
    payload: {
      full_name?: string;
      phone?: string;
      email?: string;
      nid_number?: string;
      blood_group?: string;
      wing?: PartyWing;
      designation_bn?: string;
      bio_bn?: string;
      avatar_url?: string;
      division_name_bn?: string;
      district_name_bn?: string;
      upazila_name_bn?: string;
      union_name_bn?: string;
      village_name_bn?: string;
    }
  ): Promise<{ user: CadreUser | null; synced: boolean; error?: string }> => {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${activeApiBase}/cadres/${cadreId}/profile`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(t);
      const json = await res.json();
      if (!res.ok) {
        return { user: null, synced: true, error: json.error || 'প্রোফাইল আপডেট করা যায়নি।' };
      }
      return { user: json.data || null, synced: true };
    } catch {
      await enqueueOfflineRequest({
        endpoint: `/cadres/${cadreId}/profile`,
        method: 'PUT',
        body: payload,
        labelBn: `প্রোফাইল আপডেট: ${payload.full_name || 'তথ্য পরিবর্তন'}`,
      });
      return { user: null, synced: false };
    }
  },

  // Paginated Party Work Contribution & Points Ledger (Zero N+1!)
  getPointActivities: async (
    cadreId: string,
    page = 1,
    limit = 5
  ): Promise<{ items: PointActivityEntry[]; total: number; page: number; totalPages: number }> => {
    try {
      const res = await fetch(
        `${activeApiBase}/points?cadreId=${encodeURIComponent(cadreId)}&page=${page}&limit=${limit}`,
        { headers: getHeaders() }
      );
      if (res.ok) {
        const json = await res.json();
        return {
          items: Array.isArray(json.data) ? json.data : [],
          total: json.meta?.total ?? (Array.isArray(json.data) ? json.data.length : 0),
          page: json.meta?.page ?? page,
          totalPages: json.meta?.totalPages ?? 1,
        };
      }
    } catch {
      // offline fallback
    }
    return { items: [], total: 0, page: 1, totalPages: 1 };
  },

  awardActionPoints: async (payload: {
    cadre_id: string;
    cadre_name: string;
    action_type: PointActionType;
    points?: number;
    description_bn: string;
  }): Promise<{ entry: PointActivityEntry | null; user?: CadreUser | null }> => {
    try {
      const res = await fetch(`${activeApiBase}/points/award`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        return { entry: json.data?.entry || null, user: json.data?.user || null };
      }
    } catch {
      // ignore offline
    }
    return { entry: null, user: null };
  },

  // v2.0 Missions, Fact-Checks, Learning Quizzes, Welfare, Booth Turnout & Notifications
  getMissions: async (wing?: PartyWing): Promise<DailyMissionItem[]> => {
    const qs = wing ? `?wing=${encodeURIComponent(wing)}` : '';
    return safeRequest<DailyMissionItem[]>(`/missions${qs}`, []);
  },

  completeMission: async (
    id: string,
    cadre_id: string,
    cadre_name: string
  ): Promise<DailyMissionItem | null> => {
    try {
      const res = await fetch(`${activeApiBase}/missions/${id}/complete`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ cadre_id, cadre_name }),
      });
      if (res.ok) return (await res.json()).data;
    } catch { }
    return null;
  },

  getFactChecks: async (): Promise<FactCheckItem[]> => {
    return safeRequest<FactCheckItem[]>('/fact-checks', []);
  },

  reportRumor: async (rumor_claim_bn: string, reported_by_name: string): Promise<FactCheckItem | null> => {
    try {
      const res = await fetch(`${activeApiBase}/fact-checks`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ rumor_claim_bn, reported_by_name }),
      });
      if (res.ok) return (await res.json()).data;
    } catch { }
    return null;
  },

  shareFactCheck: async (
    id: string,
    cadre_id: string,
    cadre_name: string
  ): Promise<FactCheckItem | null> => {
    try {
      const res = await fetch(`${activeApiBase}/fact-checks/${id}/share`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ cadre_id, cadre_name }),
      });
      if (res.ok) return (await res.json()).data;
    } catch { }
    return null;
  },

  getLearningModules: async (): Promise<LearningModuleItem[]> => {
    return safeRequest<LearningModuleItem[]>('/learning', []);
  },

  submitQuiz: async (
    id: string,
    cadre_id: string,
    cadre_name: string,
    selected_idx: number
  ): Promise<{ passed: boolean; module: LearningModuleItem | null } | null> => {
    try {
      const res = await fetch(`${activeApiBase}/learning/${id}/quiz`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ cadre_id, cadre_name, selected_idx }),
      });
      if (res.ok) return (await res.json()).data;
    } catch { }
    return null;
  },

  getWelfareCases: async (): Promise<WelfareCaseItem[]> => {
    return safeRequest<WelfareCaseItem[]>('/welfare', []);
  },

  getBoothFamilies: async (): Promise<BoothVoterFamily[]> => {
    return safeRequest<BoothVoterFamily[]>('/booth-families', []);
  },

  addBoothFamily: async (payload: Omit<BoothVoterFamily, 'id'>): Promise<BoothVoterFamily | null> => {
    try {
      const res = await fetch(`${activeApiBase}/booth-families`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data;
    } catch { }
    return null;
  },

  updateBoothFamily: async (
    id: string,
    voted_status: BoothVoterFamily['voted_status']
  ): Promise<BoothVoterFamily | null> => {
    try {
      const res = await fetch(`${activeApiBase}/booth-families/${id}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ voted_status }),
      });
      if (res.ok) return (await res.json()).data;
    } catch { }
    return null;
  },

  getNotifications: async (userId: string): Promise<AppNotificationItem[]> => {
    return safeRequest<AppNotificationItem[]>(
      `/notifications?userId=${encodeURIComponent(userId)}`,
      []
    );
  },

  markNotificationRead: async (id: string, userId?: string): Promise<void> => {
    try {
      await fetch(`${activeApiBase}/notifications/read`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ id, user_id: userId }),
      });
    } catch { }
  },

  markAllNotificationsRead: async (userId: string): Promise<void> => {
    try {
      await fetch(`${activeApiBase}/notifications/read-all`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId }),
      });
    } catch { }
  },

  getMessageInbox: async (
    userId: string
  ): Promise<{ conversations: MessageConversationSummary[]; total_unread: number }> => {
    return safeRequest<{ conversations: MessageConversationSummary[]; total_unread: number }>(
      `/messages/inbox?userId=${encodeURIComponent(userId)}`,
      { conversations: [], total_unread: 0 }
    );
  },

  markMessageThreadRead: async (userId: string, peerId: string): Promise<void> => {
    try {
      await fetch(`${activeApiBase}/messages/read`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, peer_id: peerId }),
      });
    } catch { }
  },

  // Live Social Posts, Full Details, Reactions & Comments
  getPosts: async (): Promise<SocialPost[]> => {
    return safeRequest<SocialPost[]>('/posts', []);
  },

  getPostById: async (postId: string): Promise<SocialPost | null> => {
    try {
      const res = await fetch(`${activeApiBase}/posts/${encodeURIComponent(postId)}`, {
        headers: getHeaders(),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  reactToPost: async (
    postId: string,
    reaction: ReactionType,
    userId?: string,
    userName?: string
  ): Promise<SocialPost | null> => {
    try {
      const res = await fetch(`${activeApiBase}/posts/${encodeURIComponent(postId)}/react`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ reaction, user_id: userId, user_name: userName }),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  commentOnPost: async (
    postId: string,
    payload: { user_id: string; user_name: string; user_role: string; user_avatar?: string; comment: string }
  ): Promise<{ post: SocialPost; comment: PostComment } | null> => {
    try {
      const res = await fetch(`${activeApiBase}/posts/${encodeURIComponent(postId)}/comment`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  // Live Call Logs & Real-Time Call Signaling (Strictly Scoped to User!)
  getCallLogs: async (userId?: string): Promise<CallLogEntry[]> => {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return safeRequest<CallLogEntry[]>(`/calls${qs}`, []);
  },

  sendRtcSignal: async (payload: {
    to_user_id: string;
    from_user_id: string;
    from_name: string;
    from_phone?: string;
    call_type?: 'DIRECT' | 'GROUP';
    signal: { type: 'CALL_INVITE' | 'CALL_ACCEPT' | 'CALL_DECLINE' | 'CALL_END'; call_id?: string };
  }): Promise<boolean> => {
    try {
      const res = await fetch(`${activeApiBase}/rtc/signal`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  pollRtcSignals: async (
    userId: string
  ): Promise<
    {
      from_user_id: string;
      from_name: string;
      from_phone?: string;
      call_type?: 'DIRECT' | 'GROUP';
      signal: { type: 'CALL_INVITE' | 'CALL_ACCEPT' | 'CALL_DECLINE' | 'CALL_END'; call_id?: string };
      at: number;
    }[]
  > => {
    return safeRequest(`/rtc/signal?userId=${encodeURIComponent(userId)}`, []);
  },

  // Official v1.0.0 Everyday Community & Organizational Features
  getPolls: async (): Promise<PartyPollItem[]> => safeRequest<PartyPollItem[]>('/polls', []),

  votePoll: async (
    pollId: string,
    userId: string,
    userName: string,
    optionIdx: number
  ): Promise<PartyPollItem | null> => {
    try {
      const res = await fetch(`${activeApiBase}/polls/${encodeURIComponent(pollId)}/vote`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, user_name: userName, option_idx: optionIdx }),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getNotices: async (): Promise<PartyNoticeDocItem[]> =>
    safeRequest<PartyNoticeDocItem[]>('/notices', []),

  getAidRequests: async (): Promise<HumanitarianAidRequest[]> =>
    safeRequest<HumanitarianAidRequest[]>('/aid', []),

  submitAidRequest: async (
    payload: Omit<HumanitarianAidRequest, 'id' | 'status' | 'created_at'>
  ): Promise<HumanitarianAidRequest | null> => {
    try {
      const res = await fetch(`${activeApiBase}/aid`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getCalendarEvents: async (): Promise<CalendarEventItem[]> =>
    safeRequest<CalendarEventItem[]>('/calendar', []),

  toggleCalendarRsvp: async (
    eventId: string,
    userId: string,
    userName: string
  ): Promise<CalendarEventItem | null> => {
    try {
      const res = await fetch(`${activeApiBase}/calendar/${encodeURIComponent(eventId)}/rsvp`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, user_name: userName }),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getYouthOpportunities: async (): Promise<YouthOpportunityItem[]> =>
    safeRequest<YouthOpportunityItem[]>('/opportunities', []),

  getLeaderboard: async (): Promise<
    {
      rank: number;
      id: string;
      full_name: string;
      designation_bn: string;
      unit_name_bn: string;
      district_name_bn: string;
      wing: string;
      loyalty_points: number;
      referrals_count: number;
      certificate_tier_bn: string;
    }[]
  > => safeRequest('/leaderboard', []),

  getCitizenHub: async (): Promise<{
    directory: LocalDirectoryEntry[];
    guides: CitizenServiceGuideItem[];
  }> => safeRequest('/citizen-hub', { directory: [], guides: [] }),

  sendWish: async (payload: {
    from_user_id: string;
    from_name: string;
    target_user_id: string;
    wish_type: 'BIRTHDAY' | 'MEMORIAL';
    message_bn?: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch(`${activeApiBase}/wishes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  // =========================================================================
  // REAL FIELD REPORTS, E-10 TALLIES, VOTER ROLL & EMERGENCY SOS (ZERO MOCKS)
  // =========================================================================
  getFieldTasks: async (): Promise<FieldTaskReport[]> =>
    safeRequest<FieldTaskReport[]>('/field-tasks', []),

  submitFieldTask: async (payload: {
    task_type: FieldTaskReport['task_type'];
    cadre_id: string;
    cadre_name: string;
    unit_id: string;
    unit_name_bn: string;
    attendees_count: number;
    notes: string;
    photo_url?: string;
    voice_note_data_url?: string;
    voice_note_duration_sec?: number;
    latitude?: number;
    longitude?: number;
  }): Promise<{ item: FieldTaskReport | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/field-tasks`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'রিপোর্ট জমা ব্যর্থ হয়েছে।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  getE10Tallies: async (): Promise<E10TallySubmission[]> =>
    safeRequest<E10TallySubmission[]>('/e10-tallies', []),

  submitE10Tally: async (payload: {
    center_name_bn: string;
    center_code?: string;
    boat_votes: number;
    opponent_votes: number;
    rejected_votes: number;
    cadre_id: string;
    cadre_name: string;
    unit_name_bn: string;
    district_name_bn?: string;
    upazila_name_bn?: string;
    union_name_bn?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<{ item: E10TallySubmission | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/e10-tallies`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'E-10 ফলাফল জমা ব্যর্থ হয়েছে।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  getVoters: async (query?: string): Promise<VoterRecord[]> => {
    const qs = query && query.trim() ? `?query=${encodeURIComponent(query.trim())}` : '';
    return safeRequest<VoterRecord[]>(`/voters${qs}`, []);
  },

  addVoter: async (payload: {
    nid: string;
    voter_no?: string;
    name_bn: string;
    father_or_husband_bn?: string;
    booth_bn: string;
    ward_bn?: string;
    union_name_bn?: string;
    upazila_name_bn?: string;
    district_name_bn?: string;
    phone?: string;
    added_by_id?: string;
  }): Promise<{ item: VoterRecord | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/voters`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'ভোটার যোগ করা যায়নি।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  getSosAlerts: async (): Promise<EmergencySOSAlert[]> =>
    safeRequest<EmergencySOSAlert[]>('/sos', []),

  sendSosAlert: async (payload: {
    cadre_id: string;
    cadre_name: string;
    cadre_phone: string;
    unit_name_bn: string;
    district_name_bn?: string;
    upazila_name_bn?: string;
    union_name_bn?: string;
    message_bn?: string;
    latitude: number;
    longitude: number;
  }): Promise<{ item: EmergencySOSAlert | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/sos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'SOS পাঠানো যায়নি।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  // =========================================================================
  // ZERO-TRUST PRIVACY, REMOTE WIPE CHECK, DURESS PIN & DETENTION REGISTRY
  // =========================================================================
  checkSessionStatus: async (): Promise<{ active: boolean; wiped: boolean }> => {
    try {
      const res = await fetch(`${activeApiBase}/security/session-status`, {
        headers: getHeaders(),
      });
      if (res.status === 401) {
        const json = await res.json().catch(() => ({}));
        return { active: false, wiped: Boolean(json.wiped) };
      }
      return { active: true, wiped: false };
    } catch {
      return { active: true, wiped: false };
    }
  },

  sendDuressAlert: async (payload: {
    user_id: string;
    user_name: string;
    latitude: number;
    longitude: number;
  }): Promise<boolean> => {
    try {
      const res = await fetch(`${activeApiBase}/security/duress-alert`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  updatePrivacySettings: async (
    cadreId: string,
    payload: { hide_phone?: boolean; disappearing_msg_hours?: 0 | 24 | 168 }
  ): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${activeApiBase}/cadres/${encodeURIComponent(cadreId)}/privacy`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getDetentions: async (params: {
    requesterId: string;
    status?: string;
    repeatOnly?: boolean;
    mineOnly?: boolean;
    query?: string;
  }): Promise<{
    items: DetentionRecord[];
    summary: {
      total_records: number;
      my_submissions: number;
      currently_in_jail: number;
      on_remand: number;
      repeat_detainees: number;
      martyrs_count?: number;
      injured_count?: number;
      upcoming_hearings_7d: number;
      total_legal_fund_bdt: number;
    };
    kormi_leaderboard?: KormiSubmissionStat[];
  }> => {
    const qs = new URLSearchParams();
    qs.set('requesterId', params.requesterId);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.repeatOnly) qs.set('repeatOnly', 'true');
    if (params.mineOnly) qs.set('mineOnly', 'true');
    if (params.query?.trim()) qs.set('query', params.query.trim());
    try {
      const res = await fetch(`${activeApiBase}/detentions?${qs.toString()}`, {
        headers: getHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        return {
          items: Array.isArray(json.data) ? json.data : [],
          summary: {
            total_records: json.summary?.total_records ?? 0,
            my_submissions: json.summary?.my_submissions ?? 0,
            currently_in_jail: json.summary?.currently_in_jail ?? 0,
            on_remand: json.summary?.on_remand ?? 0,
            repeat_detainees: json.summary?.repeat_detainees ?? 0,
            martyrs_count: json.summary?.martyrs_count ?? 0,
            injured_count: json.summary?.injured_count ?? 0,
            upcoming_hearings_7d: json.summary?.upcoming_hearings_7d ?? 0,
            total_legal_fund_bdt: json.summary?.total_legal_fund_bdt ?? 0,
          },
          kormi_leaderboard: Array.isArray(json.kormi_leaderboard) ? json.kormi_leaderboard : undefined,
        };
      }
    } catch { }
    return {
      items: [],
      summary: {
        total_records: 0,
        my_submissions: 0,
        currently_in_jail: 0,
        on_remand: 0,
        repeat_detainees: 0,
        upcoming_hearings_7d: 0,
        total_legal_fund_bdt: 0,
      },
    };
  },

  createDetention: async (payload: any): Promise<{ item: DetentionRecord | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/detentions`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'তথ্য সংরক্ষণ করা যায়নি।' };
    } catch {
      return { item: null, error: 'নেটওয়ার্ক ত্রুটি।' };
    }
  },

  getMediaDossiers: async (requesterId: string): Promise<{
    items: MobileMediaDossierEntry[];
    kormi_leaderboard?: KormiSubmissionStat[];
  }> => {
    try {
      const res = await fetch(`${activeApiBase}/media-monitor?requesterId=${encodeURIComponent(requesterId)}`, {
        headers: getHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        return {
          items: Array.isArray(json.data) ? json.data : [],
          kormi_leaderboard: Array.isArray(json.kormi_leaderboard) ? json.kormi_leaderboard : undefined,
        };
      }
    } catch { }
    return { items: [] };
  },

  submitMediaDossier: async (payload: {
    logged_by_id: string;
    logged_by_name: string;
    platform: string;
    source_name: string;
    speaker_name?: string;
    speaker_identity_bn?: string;
    sector_category?: string;
    posting_unit_bn?: string;
    post_url?: string;
    title_or_excerpt: string;
    screenshot_data_url?: string;
    division_name_bn?: string;
    district_name_bn?: string;
    upazila_name_bn?: string;
    union_name_bn?: string;
    village_name_bn?: string;
  }): Promise<{ item: MobileMediaDossierEntry | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/media-monitor`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ ...payload, sentiment: 'CRITICAL_OPPOSITION' }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'সংরক্ষণ করা যায়নি।' };
    } catch {
      return { item: null, error: 'নেটওয়ার্ক ত্রুটি।' };
    }
  },

  addMediaDossierEvidence: async (
    id: string,
    payload: {
      platform?: string;
      post_url?: string;
      excerpt: string;
      screenshot_data_url?: string;
      added_by_id: string;
      added_by_name: string;
    }
  ): Promise<{ item: MobileMediaDossierEntry | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/media-monitor/${encodeURIComponent(id)}/evidence`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'প্রমাণ যোগ করা যায়নি।' };
    } catch {
      return { item: null, error: 'নেটওয়ার্ক ত্রুটি।' };
    }
  },

  addDetentionEpisode: async (
    recordId: string,
    payload: Omit<DetentionEpisode, 'episode_no'> & { current_status?: DetentionStatus; actor_id?: string }
  ): Promise<{ item: DetentionRecord | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/detentions/${encodeURIComponent(recordId)}/episode`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'পুনঃগ্রেপ্তার যোগ করা যায়নি।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  updateDetention: async (recordId: string, payload: any): Promise<DetentionRecord | null> => {
    try {
      const res = await fetch(`${activeApiBase}/detentions/${encodeURIComponent(recordId)}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  uploadDetentionDocument: async (
    recordId: string,
    payload: {
      doc_type: DetentionDocument['doc_type'];
      title_bn: string;
      mime_type: string;
      file_data_url: string;
      uploaded_by_id: string;
      uploaded_by_name: string;
    }
  ): Promise<{ doc: DetentionDocument | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/detentions/${encodeURIComponent(recordId)}/documents`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { doc: json.data };
      return { doc: null, error: json.error || 'ডকুমেন্ট আপলোড করা যায়নি।' };
    } catch {
      return { doc: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  getSafetyCheckIns: async (requesterId?: string): Promise<SafetyCheckInCampaign[]> => {
    const qs = requesterId ? `?requesterId=${encodeURIComponent(requesterId)}` : '';
    return safeRequest<SafetyCheckInCampaign[]>(`/safety-checkins${qs}`, []);
  },

  createSafetyCheckIn: async (payload: {
    title_bn: string;
    message_bn: string;
    target_area_bn?: string;
    created_by_id: string;
    created_by_name: string;
  }): Promise<{ item: SafetyCheckInCampaign | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/safety-checkins`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'সেফটি চেক-ইন চালু করা যায়নি।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  respondSafetyCheckIn: async (
    campaignId: string,
    payload: {
      cadre_id: string;
      cadre_name: string;
      cadre_phone?: string;
      unit_name_bn: string;
      status: 'SAFE' | 'NEED_HELP';
      note_bn?: string;
      latitude?: number;
      longitude?: number;
    }
  ): Promise<{ item: SafetyCheckInCampaign | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/safety-checkins/${encodeURIComponent(campaignId)}/respond`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data };
      return { item: null, error: json.error || 'স্ট্যাটাস পাঠানো যায়নি।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  getDirectives: async (
    requesterId?: string,
    filter: 'ALL' | 'LOCAL' | 'GLOBAL' = 'ALL'
  ): Promise<PartyDirectiveItem[]> => {
    const qs = new URLSearchParams();
    if (requesterId) qs.set('requesterId', requesterId);
    if (filter) qs.set('filter', filter);
    return safeRequest<PartyDirectiveItem[]>(`/directives?${qs.toString()}`, []);
  },

  createDirective: async (payload: {
    title_bn: string;
    body_bn: string;
    scope: DirectiveScope;
    priority: DirectivePriority;
    target_wing?: PartyWing | 'ALL';
    target_division_bn?: string;
    target_district_bn?: string;
    target_upazila_bn?: string;
    target_union_bn?: string;
    sender_id: string;
  }): Promise<{ item: PartyDirectiveItem | null; message?: string; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/directives`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { item: json.data, message: json.message };
      return { item: null, error: json.error || 'নির্দেশনা পাঠানো যায়নি।' };
    } catch {
      return { item: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  acknowledgeDirective: async (
    directiveId: string,
    cadreId: string
  ): Promise<PartyDirectiveItem | null> => {
    try {
      const res = await fetch(`${activeApiBase}/directives/${encodeURIComponent(directiveId)}/ack`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ cadre_id: cadreId }),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getDailyHub: async (requesterId: string): Promise<{
    briefing: {
      id: string;
      title_bn: string;
      summary_bn: string;
      banner_slogan_bn: string;
      issued_by_bn: string;
      published_at: string;
    } | null;
    polls: {
      id: string;
      question_bn: string;
      created_at: string;
      options: { id: string; label_bn: string; votes: number }[];
      total_votes: number;
      my_vote_option_id: string | null;
    }[];
    banner_templates: {
      id: string;
      title_bn: string;
      headline_bn: string;
      subline_bn: string;
      theme_id: 'victory_green' | 'struggle_red' | 'royal_gold' | 'briefing_white';
    }[];
  }> => {
    try {
      const res = await fetch(
        `${activeApiBase}/daily-hub?requesterId=${encodeURIComponent(requesterId)}`,
        { headers: getHeaders() }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.data) return json.data;
      }
    } catch { }
    return { briefing: null, polls: [], banner_templates: [] };
  },

  voteDailyPoll: async (
    pollId: string,
    userId: string,
    optionId: string
  ): Promise<{ poll: any | null; pointsAwarded: number }> => {
    try {
      const res = await fetch(`${activeApiBase}/daily-hub/polls/${encodeURIComponent(pollId)}/vote`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, option_id: optionId }),
      });
      if (res.ok) {
        const json = await res.json();
        return { poll: json.data || null, pointsAwarded: json.data?.points_awarded || 0 };
      }
    } catch { }
    return { poll: null, pointsAwarded: 0 };
  },

  recordBannerShare: async (userId: string): Promise<number> => {
    try {
      const res = await fetch(`${activeApiBase}/daily-hub/banner-shared`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId }),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data?.points_awarded || 0;
      }
    } catch { }
    return 0;
  },

  getGroups: async (requesterId: string): Promise<any[]> => {
    try {
      const res = await fetch(
        `${activeApiBase}/groups?requesterId=${encodeURIComponent(requesterId)}`,
        { headers: getHeaders() }
      );
      if (res.ok) return (await res.json()).data || [];
    } catch { }
    return [];
  },

  createGroup: async (payload: {
    name_bn: string;
    description_bn?: string;
    created_by_id: string;
    created_by_name?: string;
    member_ids?: string[];
  }): Promise<{ group: any | null; error?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/groups`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) return { group: json.data };
      return { group: null, error: json.error || 'গ্রুপ তৈরি করা যায়নি।' };
    } catch {
      return { group: null, error: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  updateGroupMembers: async (
    groupId: string,
    payload: { actor_id: string; add_member_ids?: string[]; remove_member_id?: string }
  ): Promise<any | null> => {
    try {
      const res = await fetch(`${activeApiBase}/groups/${encodeURIComponent(groupId)}/members`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getGroupMessages: async (groupId: string): Promise<any[]> => {
    try {
      const res = await fetch(`${activeApiBase}/groups/${encodeURIComponent(groupId)}/messages`, {
        headers: getHeaders(),
      });
      if (res.ok) return (await res.json()).data || [];
    } catch { }
    return [];
  },

  sendGroupMessage: async (
    groupId: string,
    payload: { sender_id: string; sender_name: string; content_bn: string }
  ): Promise<any | null> => {
    try {
      const res = await fetch(`${activeApiBase}/groups/${encodeURIComponent(groupId)}/messages`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  getHierarchyStats: async (requesterId: string): Promise<{
    viewer: { id: string; full_name: string; role: UserRole; role_label_bn: string; rank: number; location_label_bn: string };
    summary: { subordinates_total: number; subordinates_online: number; pending_approvals: number; reports_under_me: number };
    location_breakdown: { area_name: string; total_cadres: number; online_cadres: number; pending_count: number; total_points: number }[];
    top_performers: {
      id: string;
      full_name: string;
      role: UserRole;
      role_label_bn: string;
      designation_bn: string;
      location_label_bn: string;
      is_online: boolean;
      loyalty_points: number;
      tasks_count: number;
      added_cadres_count: number;
      approved_cadres_count: number;
      performance_score: number;
    }[];
    leader_recruitment: {
      id: string;
      full_name: string;
      role: UserRole;
      role_label_bn: string;
      location_label_bn: string;
      is_online: boolean;
      added_count: number;
      approved_count: number;
      online_under_them: number;
    }[];
    online_users_list: {
      id: string;
      full_name: string;
      role: UserRole;
      role_label_bn: string;
      location_label_bn: string;
      phone: string;
      last_active_at?: string;
    }[];
    pending_approvals_list: {
      id: string;
      full_name: string;
      phone: string;
      role: UserRole;
      role_label_bn: string;
      designation_bn: string;
      location_label_bn: string;
      joined_at?: string;
    }[];
  } | null> => {
    try {
      const res = await fetch(`${activeApiBase}/hierarchy/stats?requesterId=${encodeURIComponent(requesterId)}`, {
        headers: getHeaders(),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  checkPersonReportCount: async (
    name: string,
    requesterId: string
  ): Promise<{ count: number; latest_date?: string | null }> => {
    try {
      const res = await fetch(
        `${activeApiBase}/dossiers/person-summary?name=${encodeURIComponent(name)}&requesterId=${encodeURIComponent(requesterId)}`,
        { headers: getHeaders() }
      );
      if (res.ok) {
        const json = await res.json();
        return json.data || { count: 0 };
      }
    } catch { }
    return { count: 0 };
  },

  sendHeartbeat: async (
    userId: string,
    loginAtMs?: number
  ): Promise<{ revoked: boolean; reason_bn?: string }> => {
    try {
      const res = await fetch(`${activeApiBase}/auth/heartbeat`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, login_at_ms: loginAtMs }),
      });
      if (res.ok) {
        const json = await res.json();
        return {
          revoked: Boolean(json.data?.revoked),
          reason_bn: json.data?.reason_bn,
        };
      }
    } catch { }
    return { revoked: false };
  },

  getDailyBriefing: async (requesterId: string): Promise<{
    area_label_bn: string;
    total_cadres: number;
    new_cadres_24h: number;
    online_now: number;
    pending_approvals: number;
    total_dossiers: number;
    new_dossiers_24h: number;
    new_tasks_24h: number;
    top_alert_area: string;
    top_performer: { full_name: string; loyalty_points: number } | null;
  } | null> => {
    try {
      const res = await fetch(`${activeApiBase}/briefing/daily?requesterId=${encodeURIComponent(requesterId)}`, {
        headers: getHeaders(),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  verifyCadreQr: async (token: string): Promise<{
    valid: boolean;
    status_code: string;
    status_bn: string;
    cadre?: {
      id: string;
      full_name: string;
      phone: string;
      role: string;
      designation_bn?: string;
      wing?: string;
      avatar_url?: string;
      qr_code_token?: string;
      loyalty_points: number;
      location_label_bn: string;
    };
  } | null> => {
    try {
      const res = await fetch(`${activeApiBase}/cadres/verify-qr?token=${encodeURIComponent(token)}`, {
        headers: getHeaders(),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  ackNoticeItem: async (noticeId: string, userId: string, userName: string): Promise<any | null> => {
    try {
      const res = await fetch(`${activeApiBase}/notices/${encodeURIComponent(noticeId)}/ack`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ user_id: userId, user_name: userName }),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },

  checkinFieldTaskItem: async (
    taskId: string,
    payload: { cadre_id: string; cadre_name: string; latitude?: number; longitude?: number; note?: string }
  ): Promise<any | null> => {
    try {
      const res = await fetch(`${activeApiBase}/field-tasks/${encodeURIComponent(taskId)}/checkin`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()).data || null;
    } catch { }
    return null;
  },
};
