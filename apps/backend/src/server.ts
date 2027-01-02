import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as nodeCrypto from 'crypto';
import { dbStore, paginateArray } from '@kormi/database';
import {
  ReactionType, AdverseDossier, CadreUser, UserRole, PointActivityEntry, DetentionRecord, SecurityAuditEntry, SocialMediaMonitorEntry, SocialPlatform, MonitorSentiment,
  PARTY_WING_LIST,
  PartyWing,
  DirectiveScope,
  DirectivePriority,
  PartyDirectiveItem
} from '@kormi/shared-types';
import {
  SECURITY_HEADERS,
  MAX_BODY_BYTES,
  signAuthToken,
  verifyAuthToken,
  getClientIp,
  checkRateLimit,
  sanitizePayload,
  isValidImageUrl,
  encryptJsonAtRest,
  decryptJsonAtRest
} from './security';
import {
  initSupabaseSync,
  upsertTableToSupabase,
  mapCadreRow,
  mapDetentionRow,
  mapMediaRow,
  mapSosRow,
  mapDossierRow,
  mapFieldTaskRow,
  mapMessageRow,
  saveStateBlob,
  uploadBase64ToSupabaseStorage,
  deleteRowFromSupabase
} from './supabaseSync';

const sseClients = new Set<http.ServerResponse>();
function broadcastSseEvent(event: string, data: any) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;
const PERSIST_FILE = path.join(__dirname, '..', 'kormi-cadres-store.json');
const CONFIG_PERSIST_FILE = path.join(__dirname, '..', 'kormi-config-store.json');
const DOSSIERS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-dossiers-store.json');
const POINTS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-points-store.json');
const NOTIFICATIONS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-notifications-store.json');
const MESSAGES_PERSIST_FILE = path.join(__dirname, '..', 'kormi-messages-store.json');
const POSTS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-posts-store.json');
const FIELDTASKS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-fieldtasks-store.json');
const E10_PERSIST_FILE = path.join(__dirname, '..', 'kormi-e10-store.json');
const VOTERS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-voters-store.json');
const SOS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-sos-store.json');
const COMMUNITY_PERSIST_FILE = path.join(__dirname, '..', 'kormi-community-store.json');
const DETENTIONS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-detentions-store.enc.json');
const AUDIT_PERSIST_FILE = path.join(__dirname, '..', 'kormi-audit-store.enc.json');
const REVOKED_PERSIST_FILE = path.join(__dirname, '..', 'kormi-revoked-store.json');
const MEDIA_MONITOR_PERSIST_FILE = path.join(__dirname, '..', 'kormi-media-monitor-store.json');
const MEDIA_CONFIG_PERSIST_FILE = path.join(__dirname, '..', 'kormi-media-config.enc.json');
const SAFETY_CHECKINS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-safety-checkins.enc.json');
const DIRECTIVES_PERSIST_FILE = path.join(__dirname, '..', 'kormi-directives-store.json');
const EVENTS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-events-store.json');
const DAILY_HUB_PERSIST_FILE = path.join(__dirname, '..', 'kormi-daily-hub-store.json');
const LEARNING_PERSIST_FILE = path.join(__dirname, '..', 'kormi-learning-store.json');
const GROUPS_PERSIST_FILE = path.join(__dirname, '..', 'kormi-groups-store.json');
const BACKUPS_DIR = path.join(__dirname, '..', 'backups');

interface DailyBriefingItem {
  id: string;
  title_bn: string;
  summary_bn: string;
  banner_slogan_bn: string;
  issued_by_bn: string;
  published_at: string;
}

interface DailyPollItem {
  id: string;
  question_bn: string;
  created_at: string;
  options: { id: string; label_bn: string; votes: number }[];
  votes_by_user: Record<string, string>;
}

interface DailyBannerTemplate {
  id: string;
  title_bn: string;
  headline_bn: string;
  subline_bn: string;
  theme_id: 'victory_green' | 'struggle_red' | 'royal_gold' | 'briefing_white';
}

const DEFAULT_DAILY_HUB: {
  briefing: DailyBriefingItem;
  polls: DailyPollItem[];
  banner_templates: DailyBannerTemplate[];
} = {
  briefing: {
    id: 'brief-001',
    title_bn: 'আজকের সাংগঠনিক ব্রিফিং: তৃণমূল ঐক্য ও জনসংযোগ জোরদার',
    summary_bn:
      'প্রতিটি ওয়ার্ড ও ইউনিয়ন পর্যায়ে কর্মীদের সাথে নিয়মিত যোগাযোগ রাখুন, কারাবন্দি কর্মীদের পরিবারের খোঁজ নিন এবং অপপ্রচারের বিরুদ্ধে সত্য তথ্য প্রচার করুন।',
    banner_slogan_bn: 'গণতন্ত্র ও উন্নয়নের প্রতীক নৌকা — তৃণমূলই আমাদের শক্তি',
    issued_by_bn: 'কেন্দ্রীয় সমন্বয় সেল • বাংলাদেশ আওয়ামী লীগ',
    published_at: new Date().toISOString().split('T')[0]
  },
  polls: [
    {
      id: 'poll-001',
      question_bn: 'আপনার ওয়ার্ড/ইউনিয়নে এই সপ্তাহে গণসংযোগ ও কর্মীসভা করতে প্রস্তুত?',
      created_at: new Date().toISOString().split('T')[0],
      options: [
        { id: 'opt-yes', label_bn: '✅ হ্যাঁ, সম্পূর্ণ প্রস্তুত', votes: 14 },
        { id: 'opt-support', label_bn: '🤝 সিনিয়র নেতার সহায়তা চাই', votes: 4 },
        { id: 'opt-later', label_bn: '📅 আগামী সপ্তাহে করব', votes: 2 }
      ],
      votes_by_user: {}
    }
  ],
  banner_templates: [
    {
      id: 'tpl-victory',
      title_bn: '🟢 ক্লাসিক নৌকা ও সবুজ-লাল',
      headline_bn: 'জয় বাংলা • জয় বঙ্গবন্ধু',
      subline_bn: 'গণতন্ত্র ও উন্নয়নের প্রতীক নৌকা — তৃণমূলই আমাদের শক্তি',
      theme_id: 'victory_green'
    },
    {
      id: 'tpl-struggle',
      title_bn: '🔴 সংগ্রামী লাল-সোনালী',
      headline_bn: 'অন্যায়ের বিরুদ্ধে ঐক্যবদ্ধ প্রতিরোধ',
      subline_bn: 'মিথ্যা মামলা ও নির্যাতনের বিরুদ্ধে আমরা একসাথে আছি',
      theme_id: 'struggle_red'
    },
    {
      id: 'tpl-gold',
      title_bn: '🌙 রয়্যাল ডার্ক গোল্ড',
      headline_bn: 'বঙ্গবন্ধুর আদর্শে অবিচল পথচলা',
      subline_bn: 'শেখ হাসিনার নেতৃত্বে স্মার্ট ও সমৃদ্ধ বাংলাদেশ গড়ার অঙ্গীকার',
      theme_id: 'royal_gold'
    },
    {
      id: 'tpl-white',
      title_bn: '⬜ পরিচ্ছন্ন দলীয় বার্তা',
      headline_bn: 'জনগণের পাশে বাংলাদেশ আওয়ামী লীগ',
      subline_bn: 'বিপদে-আপদে সর্বদা তৃণমূল মানুষের পাশে আমরা',
      theme_id: 'briefing_white'
    }
  ]
};

let dailyHubState: {
  briefing: DailyBriefingItem;
  polls: DailyPollItem[];
  banner_templates: DailyBannerTemplate[];
} = JSON.parse(JSON.stringify(DEFAULT_DAILY_HUB));

try {
  if (fs.existsSync(DAILY_HUB_PERSIST_FILE)) {
    const rawDaily = JSON.parse(fs.readFileSync(DAILY_HUB_PERSIST_FILE, 'utf8'));
    if (rawDaily && rawDaily.briefing && Array.isArray(rawDaily.polls)) {
      dailyHubState = {
        briefing: rawDaily.briefing,
        polls: rawDaily.polls,
        banner_templates: Array.isArray(rawDaily.banner_templates) && rawDaily.banner_templates.length > 0
          ? rawDaily.banner_templates
          : DEFAULT_DAILY_HUB.banner_templates
      };
    }
  }
} catch { }

function saveDailyHubToDisk() {
  try {
    fs.writeFileSync(DAILY_HUB_PERSIST_FILE, JSON.stringify(dailyHubState, null, 2), 'utf8');
  } catch { }
}

try {
  if (fs.existsSync(LEARNING_PERSIST_FILE)) {
    const savedLearning = JSON.parse(fs.readFileSync(LEARNING_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedLearning) && savedLearning.length > 0) {
      dbStore.learningModules = savedLearning;
    }
  }
} catch { }

function saveLearningToDisk() {
  try {
    fs.writeFileSync(LEARNING_PERSIST_FILE, JSON.stringify(dbStore.learningModules, null, 2), 'utf8');
  } catch { }
}

interface CommunityGroupRecord {
  id: string;
  name_bn: string;
  description_bn: string;
  wing?: PartyWing | 'ALL';
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  created_by_id: string;
  created_by_name: string;
  admin_ids: string[];
  member_ids: string[];
  is_active: boolean;
  created_at: string;
}

interface GroupMessageRecord {
  id: string;
  group_id: string;
  sender_id: string;
  sender_name: string;
  sender_role_bn?: string;
  content_bn: string;
  created_at: string;
}

let groupsStore: { groups: CommunityGroupRecord[]; messages: GroupMessageRecord[] } = {
  groups: [
    {
      id: 'grp-central-01',
      name_bn: 'বাংলাদেশ আওয়ামী লীগ • কেন্দ্রীয় ও মাঠ সমন্বয় গ্রুপ',
      description_bn: 'সারাদেশের নেতা ও সক্রিয় কর্মীদের দলীয় আলোচনা, দিকনির্দেশনা ও তাৎক্ষণিক সমন্বয় গ্রুপ।',
      wing: 'AWAMI_LEAGUE',
      created_by_id: 'user-001',
      created_by_name: 'কেন্দ্রীয় সমন্বয় সেল',
      admin_ids: ['user-001'],
      member_ids: ['user-001', 'user-002', 'user-003', 'user-004', 'user-005', 'user-006', 'user-007'],
      is_active: true,
      created_at: new Date().toISOString().split('T')[0]
    }
  ],
  messages: [
    {
      id: 'gmsg-001',
      group_id: 'grp-central-01',
      sender_id: 'user-001',
      sender_name: 'কেন্দ্রীয় সমন্বয় সেল',
      sender_role_bn: 'কেন্দ্রীয় কমান্ড',
      content_bn: 'স্বাগতম! এই গ্রুপে আপনার ইউনিটের কর্মীরা সবাই একসাথে সাংগঠনিক আলোচনা করতে পারবেন।',
      created_at: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })
    }
  ]
};

try {
  if (fs.existsSync(GROUPS_PERSIST_FILE)) {
    const rawGrp = JSON.parse(fs.readFileSync(GROUPS_PERSIST_FILE, 'utf8'));
    if (rawGrp && Array.isArray(rawGrp.groups)) {
      groupsStore = {
        groups: rawGrp.groups,
        messages: Array.isArray(rawGrp.messages) ? rawGrp.messages : []
      };
    }
  }
} catch { }

function saveGroupsToDisk() {
  try {
    fs.writeFileSync(GROUPS_PERSIST_FILE, JSON.stringify(groupsStore, null, 2), 'utf8');
  } catch { }
  void saveStateBlob('groups', groupsStore);
}

// In-memory WebRTC live call signaling inbox (per target userId)
const rtcSignalInbox = new Map<string, any[]>();

// Fire real Expo Push Notification (non-blocking, safe on offline/dev)
function sendExpoPush(targetUserId: string, title: string, body: string) {
  const tokens: string[] = [];
  if (targetUserId === 'ALL') {
    for (const tk of Object.values(dbStore.pushTokens)) {
      if (tk && tk.startsWith('ExponentPushToken[')) tokens.push(tk);
    }
  } else {
    const tk = dbStore.pushTokens[targetUserId];
    if (tk && tk.startsWith('ExponentPushToken[')) tokens.push(tk);
  }
  if (tokens.length === 0) return;
  const messages = tokens.slice(0, 90).map((to) => ({
    to,
    sound: 'default',
    title,
    body
  }));
  fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages)
  }).catch(() => { });
}

const ROLE_RANK: Record<UserRole, number> = {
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
  PUBLIC_CITIZEN: 0
};

function isTopCommand(role?: UserRole): boolean {
  return role === 'PRIME_MINISTER' || role === 'CENTRAL_PRESIDIUM' || role === 'HIGH_COMMAND_CENTRAL';
}

function matchesMpConstituency(
  mp: CadreUser,
  target: { district_name_bn?: string; upazila_name_bn?: string }
): boolean {
  const distOk = !mp.district_name_bn || !target.district_name_bn || areaMatches(mp.district_name_bn, target.district_name_bn);
  if (!distOk) return false;
  if (Array.isArray(mp.constituency_upazilas) && mp.constituency_upazilas.length > 0) {
    return mp.constituency_upazilas.some((u) => areaMatches(u, target.upazila_name_bn));
  }
  if (mp.upazila_name_bn) {
    return areaMatches(mp.upazila_name_bn, target.upazila_name_bn);
  }
  return Boolean(mp.district_name_bn && target.district_name_bn && areaMatches(mp.district_name_bn, target.district_name_bn));
}

function matchesLeaderJurisdiction(
  viewer: CadreUser,
  item: {
    division_name_bn?: string;
    district_name_bn?: string;
    upazila_name_bn?: string;
    union_name_bn?: string;
    ward_name_bn?: string;
    city_corporation_bn?: string;
  }
): boolean {
  const rank = ROLE_RANK[viewer.role] ?? 0;
  if (rank >= 9) return true;
  if (rank === 8) return areaMatches(viewer.division_name_bn, item.division_name_bn);
  if (rank === 7) {
    if (viewer.role === 'LEADER_METROPOLITAN') {
      return (
        areaMatches(viewer.city_corporation_bn || viewer.district_name_bn, item.city_corporation_bn || item.district_name_bn) ||
        areaMatches(viewer.district_name_bn, item.district_name_bn)
      );
    }
    return areaMatches(viewer.district_name_bn, item.district_name_bn);
  }
  if (rank === 6) return matchesMpConstituency(viewer, item);
  if (rank === 5) {
    return (
      (!viewer.district_name_bn || !item.district_name_bn || areaMatches(viewer.district_name_bn, item.district_name_bn)) &&
      areaMatches(viewer.upazila_name_bn, item.upazila_name_bn)
    );
  }
  if (rank === 4) {
    return (
      (!viewer.upazila_name_bn || !item.upazila_name_bn || areaMatches(viewer.upazila_name_bn, item.upazila_name_bn)) &&
      areaMatches(viewer.union_name_bn, item.union_name_bn)
    );
  }
  if (rank === 3) {
    const viewerWard = viewer.ward_name_bn || viewer.union_name_bn;
    const itemWard = item.ward_name_bn || item.union_name_bn;
    return (
      (!viewer.upazila_name_bn || !item.upazila_name_bn || areaMatches(viewer.upazila_name_bn, item.upazila_name_bn)) &&
      areaMatches(viewerWard, itemWard)
    );
  }
  return false;
}

// Normalize Bengali Unicode (NFC + ড়/ড়, ঢ়/ঢ়, য়/য়) and strip generic unit suffixes
function normalizeBnArea(s?: string): string {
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

function areaMatches(a?: string, b?: string): boolean {
  const na = normalizeBnArea(a);
  const nb = normalizeBnArea(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

// =========================================================================
// STRICT JURISDICTIONAL COMMUNICATION & DIRECTORY SECURITY POLICY
// Users can ONLY call, direct-message, or view phone/contact of approved
// teammates within their own Union / Upazila / District & direct command chain.
// =========================================================================
function canCommunicate(
  actor: CadreUser,
  target: CadreUser
): { allowed: boolean; reason?: string } {
  if (!actor || !target) {
    return { allowed: false, reason: 'ব্যবহারকারী পাওয়া যায়নি।' };
  }
  if (actor.id === target.id) {
    return { allowed: false, reason: 'নিজের সাথে কল বা ডাইরেক্ট মেসেজ করা যাবে না।' };
  }
  if ((actor.approval_status || 'APPROVED') !== 'APPROVED' || actor.is_active === false) {
    return { allowed: false, reason: 'আপনার আইডি এখনো অনুমোদিত বা সক্রিয় নয়।' };
  }
  if ((target.approval_status || 'APPROVED') !== 'APPROVED' || target.is_active === false) {
    return { allowed: false, reason: 'এই ব্যবহারকারীর আইডি অনুমোদিত বা সক্রিয় নয়।' };
  }

  const actorRank = ROLE_RANK[actor.role] ?? 0;
  const targetRank = ROLE_RANK[target.role] ?? 0;

  // Public citizens cannot initiate private calls or direct messages
  if (actorRank <= 0) {
    return {
      allowed: false,
      reason: 'সাধারণ নাগরিক একাউন্ট থেকে সরাসরি কল বা ব্যক্তিগত মেসেজ পাঠানো অনুমোদিত নয়।'
    };
  }

  // Prime Minister & Central High Command have nationwide authority
  if (actorRank >= 8) {
    return { allowed: true };
  }

  // Direct supervisor / subordinate link is always allowed
  if (actor.supervisor_id === target.id || target.supervisor_id === actor.id) {
    return { allowed: true };
  }

  const sameDiv = Boolean(actor.division_name_bn && target.division_name_bn && areaMatches(actor.division_name_bn, target.division_name_bn));
  const sameDist = Boolean(actor.district_name_bn && target.district_name_bn && areaMatches(actor.district_name_bn, target.district_name_bn));
  const sameUpz = Boolean(actor.upazila_name_bn && target.upazila_name_bn && areaMatches(actor.upazila_name_bn, target.upazila_name_bn));
  const sameUni = Boolean(actor.union_name_bn && target.union_name_bn && areaMatches(actor.union_name_bn, target.union_name_bn));

  // Division Leader (rank 7): same division OR Central/PM
  if (actorRank === 7) {
    if (sameDiv || targetRank >= 8) return { allowed: true };
    return { allowed: false, reason: '🔒 নিরাপত্তা নীতি: আপনি শুধুমাত্র আপনার বিভাগের নেতাকর্মী ও কেন্দ্রীয় কমান্ডের সাথে যোগাযোগ করতে পারবেন।' };
  }

  // District Leader (rank 6): same district OR own Division Leader OR Central/PM
  if (actorRank === 6) {
    if (sameDist || (targetRank === 7 && sameDiv) || targetRank >= 8) return { allowed: true };
    return { allowed: false, reason: '🔒 নিরাপত্তা নীতি: আপনি শুধুমাত্র আপনার জেলার নেতাকর্মী, বিভাগীয় নেতা ও কেন্দ্রীয় কমান্ডের সাথে যোগাযোগ করতে পারবেন।' };
  }

  // MP Constituency (rank 5): all cadres/leaders in constituency upazilas OR District/Division/Central/PM
  if (actorRank === 5) {
    if (matchesMpConstituency(actor, target) || (targetRank >= 6 && sameDist) || (targetRank === 7 && sameDiv) || targetRank >= 8) {
      return { allowed: true };
    }
    return { allowed: false, reason: '🔒 নিরাপত্তা নীতি: আপনি শুধুমাত্র আপনার নির্বাচনী আসনের নেতাকর্মী এবং জেলা/বিভাগীয়/কেন্দ্রীয় কমান্ডের সাথে যোগাযোগ করতে পারবেন।' };
  }

  // Upazila Leader (rank 4): same upazila OR own MP / District Leader
  if (actorRank === 4) {
    if (sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist)) return { allowed: true };
    if (targetRank === 5 && matchesMpConstituency(target, actor)) return { allowed: true };
    if (targetRank === 6 && sameDist) return { allowed: true };
    return { allowed: false, reason: '🔒 নিরাপত্তা নীতি: আপনি শুধুমাত্র আপনার উপজেলার নেতাকর্মী, এমপি এবং জেলা নেতার সাথেই কল/মেসেজ করতে পারবেন।' };
  }

  // Union Leader (rank 3): same union OR own Upazila Leader / MP
  if (actorRank === 3) {
    if (sameUni && (!actor.upazila_name_bn || !target.upazila_name_bn || sameUpz)) return { allowed: true };
    if (sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist) && targetRank <= 4) return { allowed: true };
    if (targetRank === 5 && matchesMpConstituency(target, actor)) return { allowed: true };
    return { allowed: false, reason: '🔒 নিরাপত্তা নীতি: আপনি শুধুমাত্র আপনার নিজ ইউনিয়ন, উপজেলা ও আসনের এমপির সাথেই কল/মেসেজ করতে পারবেন।' };
  }

  // Village Cadre / Page Pramukh (rank 1-2):
  if (sameUni && (!actor.upazila_name_bn || !target.upazila_name_bn || sameUpz) && targetRank <= 3) {
    return { allowed: true };
  }
  if (!actor.union_name_bn && sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist) && targetRank <= 4) {
    return { allowed: true };
  }
  if (targetRank === 4 && sameUpz && (!actor.district_name_bn || !target.district_name_bn || sameDist)) {
    return { allowed: true };
  }
  if (targetRank === 5 && matchesMpConstituency(target, actor)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: '🔒 এলাকাভিত্তিক নিরাপত্তা নীতি: আপনি শুধুমাত্র আপনার নিজ ইউনিয়ন/উপজেলার অনুমোদিত টিম ও সরাসরি উর্ধ্বতন নেতার সাথেই কল বা মেসেজ করতে পারবেন।'
  };
}

function maskCadreForViewer(viewer: CadreUser, target: CadreUser): CadreUser {
  const viewerRank = ROLE_RANK[viewer.role] ?? 0;
  if (viewer.id === target.id || viewerRank >= 4) {
    return target;
  }
  const maskedNid = target.nid_number
    ? `••••••••••${target.nid_number.slice(-4)}`
    : '';
  return {
    ...target,
    phone: target.hide_phone ? '🔒 গোপন (ইন-অ্যাপ কল)' : target.phone,
    nid_number: maskedNid,
    email: undefined
  };
}

function canViewDetentionRecord(viewer: CadreUser, rec: DetentionRecord): boolean {
  if (rec.current_status === 'MARTYR_DECEASED' || rec.reported_by_id === 'user-001') return true;
  const rank = ROLE_RANK[viewer.role] ?? 0;
  if (rank >= 8) return true;
  if (rec.reported_by_id === viewer.id || rec.cadre_id === viewer.id) return true;
  if (rank <= 1) return false;
  return matchesLeaderJurisdiction(viewer, rec);
}

function computeKormiLeaderboard(viewer?: CadreUser) {
  if (!viewer || (ROLE_RANK[viewer.role] ?? 0) < 2) {
    return undefined;
  }
  const map = new Map<
    string,
    {
      user_id: string;
      full_name: string;
      role: UserRole;
      district_name_bn: string;
      upazila_name_bn: string;
      detention_count: number;
      media_dossier_count: number;
      total_count: number;
    }
  >();

  const ensureEntry = (uid: string, fallbackName?: string) => {
    if (!map.has(uid)) {
      const u = dbStore.getUserById(uid);
      map.set(uid, {
        user_id: uid,
        full_name: u?.full_name || fallbackName || 'কর্মী',
        role: u?.role || 'CADRE_VILLAGE',
        district_name_bn: u?.district_name_bn || '',
        upazila_name_bn: u?.upazila_name_bn || '',
        detention_count: 0,
        media_dossier_count: 0,
        total_count: 0,
      });
    }
    return map.get(uid)!;
  };

  for (const rec of dbStore.getDetentionRecords()) {
    if (!canViewDetentionRecord(viewer, rec)) continue;
    const uid = rec.reported_by_id;
    if (!uid) continue;
    const row = ensureEntry(uid, rec.reported_by_name);
    row.detention_count += 1;
    row.total_count += 1;
  }

  for (const entry of dbStore.getSocialMonitorEntries()) {
    const uid = entry.logged_by_id;
    if (!uid) continue;
    const row = ensureEntry(uid, entry.logged_by_name);
    row.media_dossier_count += 1;
    row.total_count += 1;
  }

  return Array.from(map.values()).sort((a, b) => b.total_count - a.total_count);
}

function sanitizeDetentionForViewer(viewer: CadreUser | undefined, rec: DetentionRecord): DetentionRecord {
  const rank = viewer ? (ROLE_RANK[viewer.role] ?? 0) : 7;
  if (rank >= 3 || (viewer && rec.reported_by_id === viewer.id)) {
    return rec;
  }
  return {
    ...rec,
    family_contact_phone: rec.family_contact_phone ? '🔒 লিগ্যাল সেলে সংরক্ষিত' : undefined
  };
}

// Load persisted cadres, config & dossiers on startup so mobile data survives restarts
try {
  if (fs.existsSync(PERSIST_FILE)) {
    const saved = JSON.parse(fs.readFileSync(PERSIST_FILE, 'utf8'));
    if (Array.isArray(saved) && saved.length > 0) {
      const existingIds = new Set(dbStore.users.map((u) => u.id));
      saved.forEach((u: CadreUser) => {
        if (existingIds.has(u.id)) {
          const idx = dbStore.users.findIndex((x) => x.id === u.id);
          if (idx !== -1) dbStore.users[idx] = u;
        } else {
          dbStore.users.unshift(u);
        }
      });
    }
  }
  if (fs.existsSync(CONFIG_PERSIST_FILE)) {
    const savedCfg = JSON.parse(fs.readFileSync(CONFIG_PERSIST_FILE, 'utf8'));
    if (savedCfg && savedCfg.role_permissions) {
      dbStore.updateAppConfig(savedCfg);
    }
  }
  if (fs.existsSync(DOSSIERS_PERSIST_FILE)) {
    const savedDos = decryptJsonAtRest<AdverseDossier[]>(fs.readFileSync(DOSSIERS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedDos) && savedDos.length > 0) {
      const existingDosIds = new Set(dbStore.dossiers.map((d) => d.id));
      savedDos.forEach((d: AdverseDossier) => {
        if (existingDosIds.has(d.id)) {
          const idx = dbStore.dossiers.findIndex((x) => x.id === d.id);
          if (idx !== -1) dbStore.dossiers[idx] = d;
        } else {
          dbStore.dossiers.unshift(d);
        }
      });
    }
  }
  if (fs.existsSync(POINTS_PERSIST_FILE)) {
    const savedPts = JSON.parse(fs.readFileSync(POINTS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedPts) && savedPts.length > 0) {
      const existingPtsIds = new Set(dbStore.pointActivities.map((p) => p.id));
      savedPts.forEach((p: PointActivityEntry) => {
        if (!existingPtsIds.has(p.id)) dbStore.pointActivities.unshift(p);
      });
    }
  }
  if (fs.existsSync(NOTIFICATIONS_PERSIST_FILE)) {
    const savedNotis = JSON.parse(fs.readFileSync(NOTIFICATIONS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedNotis) && savedNotis.length > 0) {
      const existingNotiIds = new Set(dbStore.notifications.map((n) => n.id));
      savedNotis.forEach((n: any) => {
        if (existingNotiIds.has(n.id)) {
          const idx = dbStore.notifications.findIndex((x) => x.id === n.id);
          if (idx !== -1) dbStore.notifications[idx] = n;
        } else {
          dbStore.notifications.unshift(n);
        }
      });
    }
  }
  if (fs.existsSync(MESSAGES_PERSIST_FILE)) {
    const savedMsgs = JSON.parse(fs.readFileSync(MESSAGES_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedMsgs) && savedMsgs.length > 0) {
      const existingMsgIds = new Set(dbStore.teamMessages.map((m) => m.id));
      savedMsgs.forEach((m: any) => {
        if (existingMsgIds.has(m.id)) {
          const idx = dbStore.teamMessages.findIndex((x) => x.id === m.id);
          if (idx !== -1) dbStore.teamMessages[idx] = m;
        } else {
          dbStore.teamMessages.push(m);
        }
      });
    }
  }
  if (fs.existsSync(POSTS_PERSIST_FILE)) {
    const savedPosts = JSON.parse(fs.readFileSync(POSTS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedPosts) && savedPosts.length > 0) {
      dbStore.posts = savedPosts;
    }
  }
  if (fs.existsSync(FIELDTASKS_PERSIST_FILE)) {
    const savedFt = JSON.parse(fs.readFileSync(FIELDTASKS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedFt) && savedFt.length > 0) {
      dbStore.fieldTasks = savedFt;
    }
  }
  if (fs.existsSync(E10_PERSIST_FILE)) {
    const savedE10 = JSON.parse(fs.readFileSync(E10_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedE10)) {
      dbStore.e10Tallies = savedE10;
    }
  }
  if (fs.existsSync(VOTERS_PERSIST_FILE)) {
    const savedVoters = JSON.parse(fs.readFileSync(VOTERS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedVoters) && savedVoters.length > 0) {
      dbStore.voters = savedVoters;
    }
  }
  if (fs.existsSync(SOS_PERSIST_FILE)) {
    const savedSos = JSON.parse(fs.readFileSync(SOS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedSos)) {
      dbStore.sosAlerts = savedSos;
    }
  }
  if (fs.existsSync(COMMUNITY_PERSIST_FILE)) {
    const savedCom = JSON.parse(fs.readFileSync(COMMUNITY_PERSIST_FILE, 'utf8'));
    if (savedCom && typeof savedCom === 'object') {
      if (Array.isArray(savedCom.partyPolls)) dbStore.partyPolls = savedCom.partyPolls;
      if (Array.isArray(savedCom.partyNotices)) dbStore.partyNotices = savedCom.partyNotices;
      if (Array.isArray(savedCom.aidRequests)) dbStore.aidRequests = savedCom.aidRequests;
      if (Array.isArray(savedCom.calendarEvents)) dbStore.calendarEvents = savedCom.calendarEvents;
      if (Array.isArray(savedCom.youthOpportunities)) dbStore.youthOpportunities = savedCom.youthOpportunities;
      if (Array.isArray(savedCom.callLogs)) dbStore.callLogs = savedCom.callLogs;
    }
  }
  if (fs.existsSync(DETENTIONS_PERSIST_FILE)) {
    const savedDet = decryptJsonAtRest<DetentionRecord[]>(fs.readFileSync(DETENTIONS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedDet) && savedDet.length > 0) {
      dbStore.detentionRecords = savedDet;
    }
  }
  if (fs.existsSync(AUDIT_PERSIST_FILE)) {
    const savedAud = decryptJsonAtRest<SecurityAuditEntry[]>(fs.readFileSync(AUDIT_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedAud)) {
      dbStore.securityAuditLogs = savedAud;
    }
  }
  if (fs.existsSync(REVOKED_PERSIST_FILE)) {
    const savedRev = JSON.parse(fs.readFileSync(REVOKED_PERSIST_FILE, 'utf8'));
    if (savedRev && typeof savedRev === 'object') {
      dbStore.revokedBeforeByUser = savedRev;
    }
  }
  if (fs.existsSync(MEDIA_MONITOR_PERSIST_FILE)) {
    const savedMon = JSON.parse(fs.readFileSync(MEDIA_MONITOR_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedMon)) {
      dbStore.socialMonitorEntries = savedMon;
    }
  }
  if (fs.existsSync(MEDIA_CONFIG_PERSIST_FILE)) {
    const savedMCfg = decryptJsonAtRest<any>(fs.readFileSync(MEDIA_CONFIG_PERSIST_FILE, 'utf8'));
    if (savedMCfg && typeof savedMCfg === 'object') {
      dbStore.updateMediaMonitorConfig(savedMCfg);
    }
  }
  if (fs.existsSync(SAFETY_CHECKINS_PERSIST_FILE)) {
    const savedChk = decryptJsonAtRest<any[]>(fs.readFileSync(SAFETY_CHECKINS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedChk)) {
      dbStore.safetyCheckIns = savedChk;
    }
  }
  if (fs.existsSync(DIRECTIVES_PERSIST_FILE)) {
    const savedDir = JSON.parse(fs.readFileSync(DIRECTIVES_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedDir) && savedDir.length > 0) {
      dbStore.partyDirectives = savedDir;
    }
  }
  if (fs.existsSync(EVENTS_PERSIST_FILE)) {
    const savedEvt = JSON.parse(fs.readFileSync(EVENTS_PERSIST_FILE, 'utf8'));
    if (Array.isArray(savedEvt) && savedEvt.length > 0) {
      dbStore.partyEvents = savedEvt;
    }
  }
} catch (e) {
  console.warn('[Persist] Could not load saved store:', e);
}

function saveMediaMonitorToDisk() {
  try { fs.writeFileSync(MEDIA_MONITOR_PERSIST_FILE, JSON.stringify(dbStore.socialMonitorEntries.slice(0, 600), null, 2), 'utf8'); } catch { }
  void upsertTableToSupabase('social_monitor_entries', dbStore.socialMonitorEntries.slice(0, 100).map(mapMediaRow));
}
function saveMediaConfigToDisk() {
  try { fs.writeFileSync(MEDIA_CONFIG_PERSIST_FILE, encryptJsonAtRest(dbStore.getMediaMonitorConfig()), 'utf8'); } catch { }
}
function saveSafetyCheckInsToDisk() {
  try { fs.writeFileSync(SAFETY_CHECKINS_PERSIST_FILE, encryptJsonAtRest(dbStore.safetyCheckIns.slice(0, 100)), 'utf8'); } catch { }
}
function saveDirectivesToDisk() {
  try { fs.writeFileSync(DIRECTIVES_PERSIST_FILE, JSON.stringify(dbStore.partyDirectives.slice(0, 300), null, 2), 'utf8'); } catch { }
}
function saveEventsToDisk() {
  try { fs.writeFileSync(EVENTS_PERSIST_FILE, JSON.stringify(dbStore.partyEvents.slice(0, 300), null, 2), 'utf8'); } catch { }
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function createEncryptedBackup(label = 'auto'): { filename: string; size_kb: number; created_at: string } {
  if (!fs.existsSync(BACKUPS_DIR)) fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `kormi-backup-${label}-${stamp}.kormi.enc.json`;
  const fullPath = path.join(BACKUPS_DIR, filename);
  const snapshot = {
    version: '1.0.0',
    exported_at: now.toISOString(),
    trigger: label,
    data: {
      users: dbStore.users,
      detentionRecords: dbStore.detentionRecords,
      dossiers: dbStore.dossiers,
      partyDirectives: dbStore.partyDirectives,
      safetyCheckIns: dbStore.safetyCheckIns,
      fieldTasks: dbStore.fieldTasks,
      e10Tallies: dbStore.e10Tallies,
      voters: dbStore.voters,
      partyEvents: dbStore.partyEvents,
      fundTransactions: dbStore.fundTransactions,
      bloodRequests: dbStore.bloodRequests,
      teamMessages: dbStore.teamMessages,
      notifications: dbStore.notifications,
      pointActivities: dbStore.pointActivities,
      securityAuditLogs: dbStore.securityAuditLogs,
      socialMonitorEntries: dbStore.socialMonitorEntries,
      appConfig: dbStore.getAppConfig()
    }
  };
  const encrypted = encryptJsonAtRest(snapshot);
  fs.writeFileSync(fullPath, encrypted, 'utf8');

  // Keep latest 14 backups to prevent disk bloat
  try {
    const files = fs
      .readdirSync(BACKUPS_DIR)
      .filter((f) => f.endsWith('.kormi.enc.json'))
      .sort()
      .reverse();
    for (const old of files.slice(14)) {
      fs.unlinkSync(path.join(BACKUPS_DIR, old));
    }
  } catch { }

  const sizeKb = Math.max(1, Math.round(Buffer.byteLength(encrypted, 'utf8') / 1024));
  return { filename, size_kb: sizeKb, created_at: now.toLocaleString('bn-BD') };
}

function runDailyBackupCheck() {
  try {
    if (!fs.existsSync(BACKUPS_DIR)) fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    const todayPrefix = `kormi-backup-daily-${new Date().toISOString().slice(0, 10)}`;
    const existsToday = fs.readdirSync(BACKUPS_DIR).some((f) => f.startsWith(todayPrefix));
    if (!existsToday) {
      createEncryptedBackup('daily');
    }
  } catch (e) {
    console.warn('[Backup] Daily backup check warning:', e);
  }
}
setTimeout(runDailyBackupCheck, 8000);
setInterval(runDailyBackupCheck, 24 * 60 * 60 * 1000);

function doesCadreMatchDirective(user: CadreUser, d: PartyDirectiveItem): boolean {
  if (d.target_wing && d.target_wing !== 'ALL' && (user.wing || 'AWAMI_LEAGUE') !== d.target_wing) {
    return false;
  }
  if (d.scope === 'GLOBAL') return true;
  if (d.scope === 'DIVISION') {
    return !d.target_division_bn || areaMatches(user.division_name_bn, d.target_division_bn);
  }
  if (d.scope === 'DISTRICT') {
    return (
      (!d.target_division_bn || areaMatches(user.division_name_bn, d.target_division_bn)) &&
      (!d.target_district_bn || areaMatches(user.district_name_bn, d.target_district_bn))
    );
  }
  if (d.scope === 'UPAZILA') {
    return (
      (!d.target_district_bn || areaMatches(user.district_name_bn, d.target_district_bn)) &&
      (!d.target_upazila_bn || areaMatches(user.upazila_name_bn, d.target_upazila_bn))
    );
  }
  if (d.scope === 'UNION') {
    return (
      (!d.target_district_bn || areaMatches(user.district_name_bn, d.target_district_bn)) &&
      (!d.target_upazila_bn || areaMatches(user.upazila_name_bn, d.target_upazila_bn)) &&
      (!d.target_union_bn || areaMatches(user.union_name_bn, d.target_union_bn))
    );
  }
  return false;
}

function canIssueDirectiveScope(
  sender: CadreUser,
  scope: DirectiveScope,
  target: { div?: string; dist?: string; upz?: string; uni?: string }
): { allowed: boolean; reason?: string } {
  const rank = ROLE_RANK[sender.role] ?? 0;
  if (rank < 3) {
    return { allowed: false, reason: 'শুধুমাত্র ইউনিয়ন, উপজেলা, জেলা, বিভাগ বা কেন্দ্রীয় নেতারা নির্দেশনা পাঠাতে পারবেন।' };
  }
  if (rank >= 7) return { allowed: true };
  if (scope === 'GLOBAL') {
    return { allowed: false, reason: 'গ্লোবাল (সারাদেশ) নির্দেশনা শুধুমাত্র কেন্দ্রীয় হাই-কমান্ড পাঠাতে পারবেন।' };
  }
  if (rank === 6) {
    if (target.div && sender.division_name_bn && !areaMatches(sender.division_name_bn, target.div)) {
      return { allowed: false, reason: 'বিভাগীয় নেতা কেবল নিজ বিভাগের আওতায় নির্দেশনা পাঠাতে পারবেন।' };
    }
    return { allowed: true };
  }
  if (rank === 5) {
    if (scope === 'DIVISION') {
      return { allowed: false, reason: 'জেলা নেতা কেবল নিজ জেলা, উপজেলা বা ইউনিয়নে নির্দেশনা পাঠাতে পারবেন।' };
    }
    if (target.dist && sender.district_name_bn && !areaMatches(sender.district_name_bn, target.dist)) {
      return { allowed: false, reason: 'জেলা নেতা কেবল নিজ জেলার আওতায় নির্দেশনা পাঠাতে পারবেন।' };
    }
    return { allowed: true };
  }
  if (rank === 4) {
    if (scope === 'DIVISION' || scope === 'DISTRICT') {
      return { allowed: false, reason: 'উপজেলা নেতা কেবল নিজ উপজেলা বা ইউনিয়নের অধীনে নির্দেশনা পাঠাতে পারবেন।' };
    }
    if (target.upz && sender.upazila_name_bn && !areaMatches(sender.upazila_name_bn, target.upz)) {
      return { allowed: false, reason: 'উপজেলা নেতা কেবল নিজ উপজেলার আওতায় নির্দেশনা পাঠাতে পারবেন।' };
    }
    return { allowed: true };
  }
  // rank === 3 (LEADER_UNION)
  if (scope !== 'UNION') {
    return { allowed: false, reason: 'ইউনিয়ন নেতা কেবল নিজ ইউনিয়ন / ওয়ার্ডের কর্মীদের জন্য নির্দেশনা পাঠাতে পারবেন।' };
  }
  if (target.uni && sender.union_name_bn && !areaMatches(sender.union_name_bn, target.uni)) {
    return { allowed: false, reason: 'ইউনিয়ন নেতা কেবল নিজ ইউনিয়নের কর্মীদের জন্য নির্দেশনা পাঠাতে পারবেন।' };
  }
  return { allowed: true };
}

function isSafeAudioOrDocDataUrl(url: any, maxLen = 4_200_000): boolean {
  if (typeof url !== 'string' || !url || url.length > maxLen) return false;
  return (
    url.startsWith('data:audio/') ||
    url.startsWith('data:image/') ||
    url.startsWith('data:application/pdf') ||
    url.startsWith('https://')
  );
}

const sentHearingReminderKeys = new Set<string>();
function runCourtHearingReminderCheck(): { checked: number; reminders_sent: number; upcoming: any[] } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const records = dbStore.getDetentionRecords();
  let remindersSent = 0;
  const upcoming: any[] = [];

  for (const rec of records) {
    if (rec.current_status === 'BAIL_GRANTED_RELEASED' || !rec.next_hearing_date) continue;
    const hDate = new Date(rec.next_hearing_date);
    if (Number.isNaN(hDate.getTime())) continue;
    hDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((hDate.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays >= 0 && diffDays <= 14) {
      upcoming.push({ ...rec, days_left: diffDays });
    }
    if (diffDays === 0 || diffDays === 1 || diffDays === 3) {
      const key = `${rec.id}:${rec.next_hearing_date}:${diffDays}`;
      if (sentHearingReminderKeys.has(key)) continue;
      sentHearingReminderKeys.add(key);
      const urgencyLabel =
        diffDays === 0 ? '🔴 আজ কোর্ট হাজিরা!' : diffDays === 1 ? '🟠 আগামীকাল কোর্ট হাজিরা!' : '🟡 ৩ দিন পর কোর্ট হাজিরা';
      const titleBn = `${urgencyLabel} — ${rec.full_name}`;
      const bodyBn = `তারিখ: ${rec.next_hearing_date} • ${rec.current_jail_bn || rec.unit_name_bn}${rec.assigned_lawyer_bn ? ` • উকিল: ${rec.assigned_lawyer_bn} (${rec.lawyer_phone || ''})` : ''}`;

      const targets = new Set<string>(['user-001']);
      for (const u of dbStore.getUsers()) {
        if ((u.approval_status || 'APPROVED') !== 'APPROVED') continue;
        const r = ROLE_RANK[u.role] ?? 0;
        if (r >= 5 && areaMatches(u.district_name_bn, rec.district_name_bn)) targets.add(u.id);
        if (r === 4 && areaMatches(u.upazila_name_bn, rec.upazila_name_bn)) targets.add(u.id);
      }
      for (const tid of Array.from(targets)) {
        dbStore.addNotification({
          target_user_id: tid,
          title_bn: titleBn,
          body_bn: bodyBn,
          category: 'WELFARE',
          sender_name: 'কোর্ট-হাজিরা রিমাইন্ডার',
          link_tab: 'detention',
          link_id: rec.id
        });
        sendExpoPush(tid, titleBn, bodyBn);
      }
      remindersSent++;
    }
  }
  if (remindersSent > 0) saveNotificationsToDisk();
  upcoming.sort((a, b) => a.days_left - b.days_left);
  return { checked: records.length, reminders_sent: remindersSent, upcoming };
}

setTimeout(() => { try { runCourtHearingReminderCheck(); } catch { } }, 5000);
setInterval(() => { try { runCourtHearingReminderCheck(); } catch { } }, 6 * 60 * 60 * 1000);

// Shared Bangla/English Public Narrative Classifiers & Topic Extractor
function detectSocialPlatform(url: string, src = ''): SocialPlatform {
  const u = (url + ' ' + src).toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'YOUTUBE';
  if (u.includes('facebook.com') || u.includes('fb.com') || u.includes('fb.watch')) return 'FACEBOOK';
  if (u.includes('instagram.com')) return 'INSTAGRAM';
  if (u.includes('linkedin.com')) return 'LINKEDIN';
  if (u.includes('tiktok.com')) return 'TIKTOK';
  if (u.includes('twitter.com') || u.includes('x.com')) return 'X_TWITTER';
  return 'NEWS_PORTAL';
}

function classifyNarrativeSentiment(text: string): MonitorSentiment {
  const lower = text.toLowerCase();
  const disinfoWords = ['গুজব', 'ভুয়া', 'ভুয়া', 'ডিপফেক', 'অপপ্রচার', 'fake', 'rumor', 'deepfake', 'hoax', 'মিথ্যা', 'বানোয়াট'];
  const criticalWords = ['বিরোধ', 'সমালোচন', 'বিক্ষোভ', 'প্রতিবাদ', 'অভিযোগ', 'হামলা', 'নিষিদ্ধ', 'মামলা', 'গ্রেপ্তার', 'পতন', 'দুর্নীতি', 'critic', 'protest', 'against', 'ban', 'arrest', 'attack', 'oppos', 'corrupt'];
  const supportWords = ['স্বাগত', 'উন্নয়ন', 'জয় বাংলা', 'সমর্থন', 'সাফল্য', 'support', 'rally', 'victory', 'উৎসব'];
  if (disinfoWords.some((w) => lower.includes(w))) return 'DISINFO_RUMOR';
  if (criticalWords.some((w) => lower.includes(w))) return 'CRITICAL_OPPOSITION';
  if (supportWords.some((w) => lower.includes(w))) return 'SUPPORTIVE';
  return 'NEUTRAL_NEWS';
}

function extractNarrativeTopics(text: string): string[] {
  const lower = text.toLowerCase();
  const topicRules: { label: string; keys: string[] }[] = [
    { label: 'মামলা ও গ্রেপ্তার', keys: ['মামলা', 'গ্রেপ্তার', 'কারাগার', 'রিমান্ড', 'জামিন', 'আদালত', 'arrest', 'jail', 'court', 'case'] },
    { label: 'নির্বাচন ও রাজনীতি', keys: ['নির্বাচন', 'ভোট', 'রাজনীতি', 'দল', 'কমিটি', 'election', 'vote', 'politic'] },
    { label: 'গুজব ও অপপ্রচার', keys: ['গুজব', 'ভুয়া', 'ভুয়া', 'ডিপফেক', 'অপপ্রচার', 'fake', 'rumor', 'deepfake'] },
    { label: 'আন্দোলন ও বিক্ষোভ', keys: ['বিক্ষোভ', 'মিছিল', 'সমাবেশ', 'হরতাল', 'প্রতিবাদ', 'হামলা', 'protest', 'rally', 'clash'] },
    { label: 'অর্থনীতি ও দ্রব্যমূল্য', keys: ['বাজার', 'দাম', 'মূল্য', 'অর্থনীতি', 'ব্যাংক', 'টাকা', 'economy', 'price', 'inflation'] },
    { label: 'আন্তর্জাতিক ও কূটনীতি', keys: ['ভারত', 'আমেরিকা', 'জাতিসংঘ', 'দিল্লি', 'বিদেশ', 'india', 'us ', 'un ', 'diplom'] }
  ];
  const matched = topicRules.filter((r) => r.keys.some((k) => lower.includes(k))).map((r) => r.label);
  return matched.length > 0 ? matched : ['সাধারণ রাজনৈতিক আলোচনা'];
}

function stripXmlHtml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function runFullSocialListeningScan(keywordOverride?: string, platformScope = 'ALL'): Promise<{
  scanned_count: number;
  added_count: number;
  sources_used: string[];
  items: SocialMediaMonitorEntry[];
}> {
  const cfg = dbStore.getMediaMonitorConfig();
  const primaryKeyword = (keywordOverride || cfg.keywords[0] || 'আওয়ামী লীগ').trim();
  const matchKeywords = Array.from(new Set([primaryKeyword, ...(cfg.keywords || [])].map((k) => k.trim().toLowerCase()).filter(Boolean)));
  const addedItems: SocialMediaMonitorEntry[] = [];
  const sourcesUsed: string[] = [];
  let scannedCount = 0;

  // SOURCE 1: Official Public Watchlist Feeds (YouTube Channel Atom Feeds + Bangla News RSS — Zero API Key!)
  const activeFeeds = (cfg.watchlist_feeds || []).filter(
    (f) => f.enabled && isSafePublicHttpUrl(f.feed_url) && (platformScope === 'ALL' || f.platform === platformScope)
  );
  for (const feed of activeFeeds) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      const resp = await fetch(feed.feed_url, {
        headers: { 'User-Agent': 'Mozilla/5.0 KormiMediaMonitor/2.0' },
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!resp.ok) continue;
      sourcesUsed.push(feed.label);
      const xml = await resp.text();
      // Support BOTH YouTube Atom (<entry>) and Standard RSS (<item>)
      const blocks = xml.match(/<(entry|item)[\s>][\s\S]*?<\/\1>/g) || [];
      for (const blk of blocks.slice(0, 15)) {
        const titleM = blk.match(/<title[^>]*>([\s\S]*?)<\/title>/);
        const linkHrefM = blk.match(/<link[^>]*href="([^"]+)"/);
        const linkTagM = blk.match(/<link[^>]*>([\s\S]*?)<\/link>/);
        const pubM = blk.match(/<(published|pubDate|updated)>([\s\S]*?)<\/\1>/);
        const vidIdM = blk.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
        const title = titleM ? stripXmlHtml(titleM[1]) : '';
        const link = linkHrefM ? linkHrefM[1].trim() : linkTagM ? stripXmlHtml(linkTagM[1]) : '';
        if (!title || !link) continue;
        scannedCount++;

        // Only store watchlist posts that match one of the configured keywords!
        const lowerTitle = title.toLowerCase();
        const matchedKws = matchKeywords.filter((kw) => lowerTitle.includes(kw));
        if (matchedKws.length === 0) continue;

        let dateIso = new Date().toISOString().split('T')[0];
        if (pubM) {
          const pd = new Date(pubM[2]);
          if (!Number.isNaN(pd.getTime())) dateIso = pd.toISOString().split('T')[0];
        }
        const thumb = vidIdM ? `https://i.ytimg.com/vi/${vidIdM[1].trim()}/hqdefault.jpg` : undefined;
        const prevLen = dbStore.socialMonitorEntries.length;
        const entry = dbStore.addSocialMonitorEntry({
          date_iso: dateIso,
          platform: feed.platform,
          source_name: feed.label,
          post_url: link,
          title_or_excerpt: title,
          thumbnail_url: thumb,
          sentiment: classifyNarrativeSentiment(title),
          keywords_matched: matchedKws,
          top_topics: extractNarrativeTopics(title),
          source_type: 'WATCHLIST_RSS',
          response_status: 'PENDING_REVIEW',
          logged_by_name: 'ওয়াচলিস্ট অটো-স্ক্যানার'
        });
        if (dbStore.socialMonitorEntries.length > prevLen) addedItems.push(entry);
      }
    } catch {
      // skip unreachable feed
    }
  }

  // SOURCE 2: Official YouTube Data API v3 (Public Videos + Public Comment Sentiment Analysis!)
  if (cfg.youtube_api_key && (platformScope === 'ALL' || platformScope === 'YOUTUBE')) {
    try {
      const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&order=date&maxResults=6&q=${encodeURIComponent(primaryKeyword)}&key=${encodeURIComponent(cfg.youtube_api_key)}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch(ytUrl, { signal: ctrl.signal });
      clearTimeout(timer);
      if (r.ok) {
        sourcesUsed.push('YouTube Data API v3');
        const ytJson: any = await r.json();
        const vids = Array.isArray(ytJson.items) ? ytJson.items : [];
        for (const v of vids) {
          const vidId = v?.id?.videoId;
          const sn = v?.snippet;
          if (!vidId || !sn?.title) continue;
          scannedCount++;
          const dateIso = sn.publishedAt ? String(sn.publishedAt).slice(0, 10) : new Date().toISOString().split('T')[0];

          // Pull real public comments on this video for aggregate sentiment analysis
          let commentSamples: { text: string; sentiment: MonitorSentiment; published_at: string; like_count?: number }[] = [];
          let criticalComments = 0;
          try {
            const cUrl = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&maxResults=10&order=relevance&videoId=${encodeURIComponent(vidId)}&key=${encodeURIComponent(cfg.youtube_api_key)}`;
            const cr = await fetch(cUrl);
            if (cr.ok) {
              const cj: any = await cr.json();
              const cItems = Array.isArray(cj.items) ? cj.items : [];
              commentSamples = cItems.map((ci: any) => {
                const top = ci?.snippet?.topLevelComment?.snippet;
                const txt = stripXmlHtml(String(top?.textOriginal || top?.textDisplay || '')).slice(0, 220);
                const sent = classifyNarrativeSentiment(txt);
                if (sent === 'CRITICAL_OPPOSITION' || sent === 'DISINFO_RUMOR') criticalComments++;
                return {
                  text: txt,
                  sentiment: sent,
                  published_at: String(top?.publishedAt || dateIso).slice(0, 10),
                  like_count: Number(top?.likeCount) || 0
                };
              }).filter((c: any) => Boolean(c.text));
            }
          } catch { }

          const fullText = `${sn.title} ${sn.description || ''}`;
          const prevLen = dbStore.socialMonitorEntries.length;
          const entry = dbStore.addSocialMonitorEntry({
            date_iso: dateIso,
            platform: 'YOUTUBE',
            source_name: sn.channelTitle || 'YouTube Public Channel',
            post_url: `https://www.youtube.com/watch?v=${vidId}`,
            title_or_excerpt: stripXmlHtml(sn.title),
            thumbnail_url: sn.thumbnails?.high?.url || `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`,
            sentiment: classifyNarrativeSentiment(fullText),
            keywords_matched: [primaryKeyword],
            top_topics: extractNarrativeTopics(fullText),
            comment_sample_count: commentSamples.length,
            critical_comments_count: criticalComments,
            public_comments_preview: commentSamples.slice(0, 6),
            source_type: 'YOUTUBE_API_V3',
            response_status: 'PENDING_REVIEW',
            logged_by_name: 'YouTube API v3'
          });
          if (dbStore.socialMonitorEntries.length > prevLen) addedItems.push(entry);
        }
      }
    } catch { }
  }

  // SOURCE 3: Official Meta Graph API (Party's Own Facebook Page Posts & Public Comments!)
  if (cfg.meta_page_id && cfg.meta_access_token && (platformScope === 'ALL' || platformScope === 'FACEBOOK')) {
    try {
      const mUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(cfg.meta_page_id)}/posts?fields=id,message,created_time,permalink_url,comments.limit(10){message,created_time,like_count}&limit=6&access_token=${encodeURIComponent(cfg.meta_access_token)}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const mr = await fetch(mUrl, { signal: ctrl.signal });
      clearTimeout(timer);
      if (mr.ok) {
        sourcesUsed.push('Meta Graph API (Official Page)');
        const mj: any = await mr.json();
        const fbPosts = Array.isArray(mj.data) ? mj.data : [];
        for (const p of fbPosts) {
          if (!p.message && !p.permalink_url) continue;
          scannedCount++;
          const dateIso = p.created_time ? String(p.created_time).slice(0, 10) : new Date().toISOString().split('T')[0];
          const rawComments = Array.isArray(p.comments?.data) ? p.comments.data : [];
          let criticalComments = 0;
          const commentSamples = rawComments.map((c: any) => {
            const txt = stripXmlHtml(String(c.message || '')).slice(0, 220);
            const sent = classifyNarrativeSentiment(txt);
            if (sent === 'CRITICAL_OPPOSITION' || sent === 'DISINFO_RUMOR') criticalComments++;
            return {
              text: txt,
              sentiment: sent,
              published_at: String(c.created_time || dateIso).slice(0, 10),
              like_count: Number(c.like_count) || 0
            };
          }).filter((c: any) => Boolean(c.text));

          const excerpt = stripXmlHtml(String(p.message || 'Facebook Page Post')).slice(0, 220);
          const prevLen = dbStore.socialMonitorEntries.length;
          const entry = dbStore.addSocialMonitorEntry({
            date_iso: dateIso,
            platform: 'FACEBOOK',
            source_name: `Official FB Page (${cfg.meta_page_id})`,
            post_url: p.permalink_url || `https://facebook.com/${p.id}`,
            title_or_excerpt: excerpt,
            sentiment: criticalComments > 0 ? 'CRITICAL_OPPOSITION' : classifyNarrativeSentiment(excerpt),
            keywords_matched: [primaryKeyword],
            top_topics: extractNarrativeTopics(excerpt),
            comment_sample_count: commentSamples.length,
            critical_comments_count: criticalComments,
            public_comments_preview: commentSamples.slice(0, 6),
            source_type: 'META_GRAPH_API',
            response_status: 'PENDING_REVIEW',
            logged_by_name: 'Meta Graph API'
          });
          if (dbStore.socialMonitorEntries.length > prevLen) addedItems.push(entry);
        }
      }
    } catch { }
  }

  // SOURCE 4: Live Google News Public RSS Index
  const rssQueries: { q: string; forced?: SocialPlatform }[] = [];
  if (platformScope === 'ALL' || platformScope === 'NEWS_PORTAL') rssQueries.push({ q: primaryKeyword });
  if (platformScope === 'ALL' || platformScope === 'YOUTUBE') rssQueries.push({ q: `${primaryKeyword} youtube`, forced: 'YOUTUBE' });
  if (platformScope === 'ALL' || platformScope === 'FACEBOOK') rssQueries.push({ q: `${primaryKeyword} facebook`, forced: 'FACEBOOK' });
  if (platformScope === 'ALL' || platformScope === 'INSTAGRAM') rssQueries.push({ q: `${primaryKeyword} instagram`, forced: 'INSTAGRAM' });
  if (platformScope === 'ALL' || platformScope === 'LINKEDIN') rssQueries.push({ q: `${primaryKeyword} linkedin`, forced: 'LINKEDIN' });

  for (const rq of rssQueries) {
    try {
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(rq.q)}&hl=bn&gl=BD&ceid=BD:bn`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      const resp = await fetch(rssUrl, { headers: { 'User-Agent': 'Mozilla/5.0 KormiMediaMonitor/2.0' }, signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) continue;
      if (!sourcesUsed.includes('Google News Public RSS')) sourcesUsed.push('Google News Public RSS');
      const xml = await resp.text();
      const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
      for (const rawItem of itemMatches.slice(0, 8)) {
        scannedCount++;
        const titleM = rawItem.match(/<title>([\s\S]*?)<\/title>/);
        const linkM = rawItem.match(/<link>([\s\S]*?)<\/link>/);
        const pubM = rawItem.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
        const srcM = rawItem.match(/<source[^>]*>([\s\S]*?)<\/source>/);
        const title = titleM ? stripXmlHtml(titleM[1]) : '';
        const link = linkM ? stripXmlHtml(linkM[1]) : '';
        const sourceName = srcM ? stripXmlHtml(srcM[1]) : 'পাবলিক অনলাইন সোর্স';
        if (!title || !link) continue;
        let dateIso = new Date().toISOString().split('T')[0];
        if (pubM) {
          const pd = new Date(pubM[1]);
          if (!Number.isNaN(pd.getTime())) dateIso = pd.toISOString().split('T')[0];
        }
        const detected = detectSocialPlatform(link, sourceName + ' ' + title);
        const finalPlatform =
          detected !== 'NEWS_PORTAL'
            ? detected
            : rq.forced && (title.toLowerCase().includes(rq.forced.toLowerCase()) || sourceName.toLowerCase().includes(rq.forced.toLowerCase()))
              ? rq.forced
              : detected;
        const prevLen = dbStore.socialMonitorEntries.length;
        const entry = dbStore.addSocialMonitorEntry({
          date_iso: dateIso,
          platform: finalPlatform,
          source_name: sourceName,
          post_url: link,
          title_or_excerpt: title,
          sentiment: classifyNarrativeSentiment(title),
          keywords_matched: [primaryKeyword],
          top_topics: extractNarrativeTopics(title),
          source_type: 'LIVE_AUTO_SCAN',
          response_status: 'PENDING_REVIEW',
          logged_by_name: 'লাইভ অটো-স্ক্যানার'
        });
        if (dbStore.socialMonitorEntries.length > prevLen) addedItems.push(entry);
      }
    } catch { }
  }

  dbStore.updateMediaMonitorConfig({ last_auto_scan_at: new Date().toLocaleString('bn-BD') });
  saveMediaConfigToDisk();
  if (addedItems.length > 0) saveMediaMonitorToDisk();
  return { scanned_count: scannedCount, added_count: addedItems.length, sources_used: sourcesUsed, items: addedItems };
}

// Background Scheduled Auto-Scan (respects Admin interval setting!)
let lastAutoRunMs = 0;
setInterval(() => {
  const cfg = dbStore.getMediaMonitorConfig();
  if (!cfg.auto_scan_enabled) return;
  const intervalMs = Math.max(30, Number(cfg.auto_scan_interval_min) || 180) * 60 * 1000;
  if (Date.now() - lastAutoRunMs >= intervalMs) {
    lastAutoRunMs = Date.now();
    runFullSocialListeningScan(cfg.keywords?.[0] || 'আওয়ামী লীগ', 'ALL').catch(() => { });
  }
}, 5 * 60 * 1000).unref();

function saveDetentionsToDisk() {
  try { fs.writeFileSync(DETENTIONS_PERSIST_FILE, encryptJsonAtRest(dbStore.detentionRecords), 'utf8'); } catch { }
  void upsertTableToSupabase('detention_records', dbStore.detentionRecords.map(mapDetentionRow));
}
function saveAuditLogsToDisk() {
  try { fs.writeFileSync(AUDIT_PERSIST_FILE, encryptJsonAtRest(dbStore.securityAuditLogs.slice(0, 500)), 'utf8'); } catch { }
}
function saveRevokedToDisk() {
  try { fs.writeFileSync(REVOKED_PERSIST_FILE, JSON.stringify(dbStore.revokedBeforeByUser, null, 2), 'utf8'); } catch { }
}

function savePostsToDisk() {
  try { fs.writeFileSync(POSTS_PERSIST_FILE, JSON.stringify(dbStore.posts.slice(0, 200), null, 2), 'utf8'); } catch { }
  void saveStateBlob('posts', dbStore.posts.slice(0, 200));
}
function saveFieldTasksToDisk() {
  try { fs.writeFileSync(FIELDTASKS_PERSIST_FILE, JSON.stringify(dbStore.fieldTasks.slice(0, 300), null, 2), 'utf8'); } catch { }
  void upsertTableToSupabase('field_tasks', dbStore.fieldTasks.slice(0, 100).map(mapFieldTaskRow));
}
function saveE10ToDisk() {
  try { fs.writeFileSync(E10_PERSIST_FILE, JSON.stringify(dbStore.e10Tallies.slice(0, 300), null, 2), 'utf8'); } catch { }
  void saveStateBlob('e10_tallies', dbStore.e10Tallies.slice(0, 300));
}
function saveVotersToDisk() {
  try { fs.writeFileSync(VOTERS_PERSIST_FILE, JSON.stringify(dbStore.voters.slice(0, 1000), null, 2), 'utf8'); } catch { }
  void saveStateBlob('voters', dbStore.voters.slice(0, 1000));
}
function saveSosToDisk() {
  try { fs.writeFileSync(SOS_PERSIST_FILE, JSON.stringify(dbStore.sosAlerts.slice(0, 200), null, 2), 'utf8'); } catch { }
  void upsertTableToSupabase('sos_alerts', dbStore.sosAlerts.slice(0, 50).map(mapSosRow));
}
function saveCommunityToDisk() {
  const communityPayload = {
    partyPolls: dbStore.partyPolls,
    partyNotices: dbStore.partyNotices,
    aidRequests: dbStore.aidRequests,
    calendarEvents: dbStore.calendarEvents,
    youthOpportunities: dbStore.youthOpportunities,
    callLogs: dbStore.callLogs.slice(0, 200)
  };
  try {
    fs.writeFileSync(COMMUNITY_PERSIST_FILE, JSON.stringify(communityPayload, null, 2), 'utf8');
  } catch { }
  void saveStateBlob('community', communityPayload);
}

function saveNotificationsToDisk() {
  try {
    fs.writeFileSync(NOTIFICATIONS_PERSIST_FILE, JSON.stringify(dbStore.notifications.slice(0, 250), null, 2), 'utf8');
  } catch (e) {
    console.warn('[Persist] Could not save notifications:', e);
  }
  void saveStateBlob('notifications', dbStore.notifications.slice(0, 250));
}

function saveMessagesToDisk() {
  try {
    fs.writeFileSync(MESSAGES_PERSIST_FILE, JSON.stringify(dbStore.teamMessages.slice(-500), null, 2), 'utf8');
  } catch (e) {
    console.warn('[Persist] Could not save messages:', e);
  }
  void upsertTableToSupabase('team_messages', dbStore.teamMessages.slice(-100).map(mapMessageRow));
}

function savePointsToDisk() {
  try {
    fs.writeFileSync(POINTS_PERSIST_FILE, JSON.stringify(dbStore.pointActivities, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Persist] Could not save points:', e);
  }
}

function saveCadresToDisk() {
  try {
    fs.writeFileSync(PERSIST_FILE, JSON.stringify(dbStore.users, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Persist] Could not save cadres:', e);
  }
  void upsertTableToSupabase('cadre_users', dbStore.users.map(mapCadreRow));
}

function saveConfigToDisk() {
  try {
    fs.writeFileSync(CONFIG_PERSIST_FILE, JSON.stringify(dbStore.getAppConfig(), null, 2), 'utf8');
  } catch (e) {
    console.warn('[Persist] Could not save config:', e);
  }
}

function saveDossiersToDisk() {
  try {
    fs.writeFileSync(DOSSIERS_PERSIST_FILE, encryptJsonAtRest(dbStore.dossiers), 'utf8');
  } catch (e) {
    console.warn('[Persist] Could not save dossiers:', e);
  }
  void upsertTableToSupabase('adverse_dossiers', dbStore.dossiers.map(mapDossierRow));
}

// Strict allowlist for Awami League wings / associate organisations (ছাত্রলীগ, যুবলীগ ইত্যাদি)
const VALID_PARTY_WINGS = new Set<string>(PARTY_WING_LIST);
function sanitizeWing(value: unknown): PartyWing {
  return typeof value === 'string' && VALID_PARTY_WINGS.has(value) ? (value as PartyWing) : 'AWAMI_LEAGUE';
}
function sanitizeOptionalWing(value: unknown): PartyWing | undefined {
  return typeof value === 'string' && VALID_PARTY_WINGS.has(value) ? (value as PartyWing) : undefined;
}

// Find the closest matching superior leader for a new cadre's area & role
function findAreaSuperiorLeader(applicant: {
  role: UserRole;
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
}): { id: string; name: string } {
  const myRank = ROLE_RANK[applicant.role] ?? 1;
  const approvedLeaders = dbStore.users.filter(
    (u) => (u.approval_status || 'APPROVED') === 'APPROVED' && (ROLE_RANK[u.role] ?? 0) > myRank
  );

  // 1. Exact Union match (for Village / Booth cadres)
  if (applicant.union_name_bn) {
    const uniMatch = approvedLeaders.find(
      (l) =>
        l.role === 'LEADER_UNION' &&
        areaMatches(l.union_name_bn, applicant.union_name_bn) &&
        (!applicant.district_name_bn || !l.district_name_bn || areaMatches(l.district_name_bn, applicant.district_name_bn))
    );
    if (uniMatch) return { id: uniMatch.id, name: `${uniMatch.full_name} (${uniMatch.designation_bn || 'ইউনিয়ন নেতা'})` };
  }
  // 2. Exact Thana / Upazila match
  if (applicant.upazila_name_bn) {
    const upzMatch = approvedLeaders.find(
      (l) =>
        l.role === 'LEADER_UPAZILA' &&
        areaMatches(l.upazila_name_bn, applicant.upazila_name_bn) &&
        (!applicant.district_name_bn || !l.district_name_bn || areaMatches(l.district_name_bn, applicant.district_name_bn))
    );
    if (upzMatch) return { id: upzMatch.id, name: `${upzMatch.full_name} (${upzMatch.designation_bn || 'উপজেলা/থানা নেতা'})` };
  }
  // 2.5 Exact MP Constituency match
  if (applicant.upazila_name_bn || applicant.district_name_bn) {
    const mpMatch = approvedLeaders.find(
      (l) => l.role === 'MP_CONSTITUENCY' && matchesMpConstituency(l, applicant)
    );
    if (mpMatch) return { id: mpMatch.id, name: `${mpMatch.full_name} (${mpMatch.designation_bn || 'সংসদ সদস্য'})` };
  }
  // 3. Exact District match
  if (applicant.district_name_bn) {
    const distMatch = approvedLeaders.find(
      (l) => l.role === 'LEADER_DISTRICT' && areaMatches(l.district_name_bn, applicant.district_name_bn)
    );
    if (distMatch) return { id: distMatch.id, name: `${distMatch.full_name} (${distMatch.designation_bn || 'জেলা নেতা'})` };
  }
  // 4. Exact Division match
  if (applicant.division_name_bn) {
    const divMatch = approvedLeaders.find(
      (l) => l.role === 'LEADER_DIVISION' && areaMatches(l.division_name_bn, applicant.division_name_bn)
    );
    if (divMatch) return { id: divMatch.id, name: `${divMatch.full_name} (${divMatch.designation_bn || 'বিভাগীয় নেতা'})` };
  }
  // 5. Fallback to Central Administration / Prime Minister
  const central =
    dbStore.users.find((u) => u.role === 'HIGH_COMMAND_CENTRAL') ||
    dbStore.users.find((u) => u.role === 'PRIME_MINISTER');
  return {
    id: central?.id || 'user-001',
    name: `${central?.full_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'} (কেন্দ্রীয় হাই-কমান্ড)`
  };
}

interface JsonResponse {
  success: boolean;
  data?: any;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message?: string;
  error?: string;
}

function resolveCorsOrigin(req?: http.IncomingMessage): string {
  const origin = String(req?.headers?.origin || '').trim();
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (configured.length > 0) {
    return configured.includes(origin) ? origin : configured[0];
  }
  if (!origin) return '*';
  if (/^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return 'http://localhost:3000';
}

function sendJson(res: http.ServerResponse, statusCode: number, data: JsonResponse, extraHeaders?: Record<string, string>) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': resolveCorsOrigin((res as any).req),
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, bypass-tunnel-reminder',
    ...SECURITY_HEADERS,
    ...(extraHeaders || {})
  });
  res.end(JSON.stringify(data));
}

function sendList<T>(res: http.ServerResponse, items: T[], urlObj: URL, extra?: Record<string, any>) {
  const pageParam = urlObj.searchParams.get('page');
  const limitParam = urlObj.searchParams.get('limit');
  if (pageParam || limitParam) {
    const paged = paginateArray(items, Number(pageParam) || 1, Number(limitParam) || 15);
    return sendJson(res, 200, {
      success: true,
      data: paged.items,
      meta: { total: paged.total, page: paged.page, limit: paged.limit, totalPages: paged.totalPages },
      ...(extra || {})
    } as any);
  }
  return sendJson(res, 200, {
    success: true,
    data: items,
    meta: { total: items.length, page: 1, limit: items.length || 1, totalPages: 1 },
    ...(extra || {})
  } as any);
}

function parseJsonBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    let aborted = false;
    req.on('data', chunk => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        aborted = true;
        const err: any = new Error('অনুরোধের ডেটা সীমা (6 MB) অতিক্রম করেছে।');
        err.statusCode = 413;
        reject(err);
        return;
      }
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const parsed = body ? JSON.parse(body) : {};
        resolve(sanitizePayload(parsed));
      } catch (e) {
        const err: any = new Error('অবৈধ JSON ডেটা পাঠানো হয়েছে।');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', err => reject(err));
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': resolveCorsOrigin(req),
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, bypass-tunnel-reminder',
      ...SECURITY_HEADERS
    });
    res.end();
    return;
  }

  // Sliding-Window Rate Limiting (Anti-Brute-Force / Anti-DDoS)
  const ip = getClientIp(req);
  const bucket = pathname.startsWith('/api/auth/') ? 'auth' : method === 'GET' ? 'read' : 'write';
  const rl = checkRateLimit(ip, bucket);
  if (!rl.allowed) {
    return sendJson(
      res,
      429,
      { success: false, error: 'অতিরিক্ত অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।' },
      { 'Retry-After': String(rl.retryAfterSec) }
    );
  }

  const authToken = verifyAuthToken(req.headers.authorization);

  const getUserBlockReason = (u?: CadreUser | null): string | null => {
    if (!u) return null;
    if (u.account_status === 'DISABLED') {
      return '⛔ আপনার অ্যাকাউন্টটি নিষ্ক্রিয় (Disabled) করা হয়েছে — লগইন বা ব্যবহার অনুমোদিত নয়।';
    }
    if (u.account_status === 'EXPELLED') {
      return '🚫 আপনার অ্যাকাউন্টটি দল থেকে বহিষ্কার / ব্লক করা হয়েছে — লগইন অনুমোদিত নয়।';
    }
    if (u.approval_status === 'REJECTED') {
      return '❌ আপনার নিবন্ধন আবেদনটি অনুমোদিত হয়নি।';
    }
    if (u.approval_status === 'PENDING') {
      return '⏳ আপনার আবেদনটি এখনো অনুমোদনের অপেক্ষায় আছে। আপনার এলাকার নেতা বা কেন্দ্রীয় অ্যাডমিন অনুমোদন করলে লগইন করতে পারবেন।';
    }
    return null;
  };

  // Instant Remote Kill-Switch / Session Revocation / Disabled Account Guard!
  if (authToken && dbStore.isTokenRevoked(authToken.sub, authToken.iat)) {
    return sendJson(res, 401, {
      success: false,
      wiped: true,
      error: '🔴 নিরাপত্তার স্বার্থে আপনার এই ডিভাইসের সেশন রিমোটলি বাতিল করা হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।'
    } as any);
  }
  if (authToken) {
    const tokenUser = dbStore.getUserById(authToken.sub);
    const blockReason = getUserBlockReason(tokenUser);
    if (blockReason) {
      return sendJson(res, 403, {
        success: false,
        wiped: true,
        error: blockReason
      } as any);
    }
    if (tokenUser) {
      const nowIso = new Date().toISOString();
      const prevMs = tokenUser.last_active_at ? Date.parse(tokenUser.last_active_at) : 0;
      if (!prevMs || Date.now() - prevMs > 5 * 60 * 1000) {
        tokenUser.last_active_at = nowIso;
        const ua = String(req.headers['x-device-info'] || req.headers['user-agent'] || '').slice(0, 70);
        if (ua) tokenUser.last_device_info = ua;
      }
    }
  }

  try {
    // 1. Health
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        data: {
          status: 'online',
          service: 'KormiShakti Core API Gateway',
          version: '3.0.0',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Global Strict JWT Auth Gate for all protected /api/* endpoints
    const isPublicRoute =
      pathname === '/api/auth/login' ||
      pathname === '/api/auth/register' ||
      pathname === '/api/auth/otp' ||
      pathname === '/api/auth/social' ||
      pathname === '/api/auth/google' ||
      pathname === '/api/auth/facebook' ||
      (pathname === '/api/app-config' && method === 'GET') ||
      (pathname === '/api/app-version' && method === 'GET') ||
      (pathname === '/api/public/memorial-summary' && method === 'GET') ||
      (pathname === '/api/cadres/verify-qr' && method === 'GET') ||
      ((pathname === '/api/divisions' || pathname === '/api/districts') && method === 'GET') ||
      (pathname.startsWith('/api/shared/') && method === 'GET');

    if (pathname.startsWith('/api/') && !isPublicRoute && !authToken) {
      return sendJson(res, 401, {
        success: false,
        error: 'অননুমোদিত অ্যাক্সেস! অনুগ্রহ করে লগইন করুন।'
      });
    }

    // 1B. Public Sanitized Memorial & Detention Summary (for Landing Page)
    if (pathname === '/api/public/memorial-summary' && method === 'GET') {
      const all = dbStore.getDetentionRecords();
      const sanitizePublic = (r: any) => ({
        id: r.id,
        full_name: r.full_name,
        designation_bn: r.designation_bn,
        wing: r.wing,
        district_name_bn: r.district_name_bn,
        upazila_name_bn: r.upazila_name_bn,
        unit_name_bn: r.unit_name_bn,
        current_status: r.current_status,
        current_jail_bn: r.current_jail_bn,
        photo_url: r.photo_url,
        news_url: r.news_url,
        father_name_bn: r.father_name_bn,
        age_label: r.age_label,
        date: r.episodes?.[0]?.arrested_at || r.created_at,
        location: r.episodes?.[0]?.arrest_location_bn || r.unit_name_bn,
        notes: r.episodes?.[0]?.notes_bn || '',
      });
      const martyrs = all.filter((r) => r.current_status === 'MARTYR_DECEASED').map(sanitizePublic);
      const detained = all
        .filter((r) => r.current_status !== 'MARTYR_DECEASED' && r.current_status !== 'BAIL_GRANTED_RELEASED')
        .map(sanitizePublic);
      const districts = new Set([
        ...martyrs.map((m) => m.district_name_bn).filter(Boolean),
        ...detained.map((d) => d.district_name_bn).filter(Boolean),
      ]);
      return sendJson(res, 200, {
        success: true,
        data: {
          stats: {
            total_martyrs: martyrs.length,
            total_detained: detained.length,
            districts_count: districts.size,
          },
          martyrs,
          detained,
        },
      });
    }

    // 2. Executive Overview KPIs
    if (pathname === '/api/analytics/kpis' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        data: dbStore.getKPIs()
      });
    }

    // 3. Geographic Divisions
    if (pathname === '/api/geo/divisions' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        data: dbStore.getDivisions()
      });
    }

    // 4. Geographic Districts (100% Live Computed Counts!)
    if (pathname === '/api/geo/districts' && method === 'GET') {
      const divisionId = urlObj.searchParams.get('divisionId') || undefined;
      return sendJson(res, 200, {
        success: true,
        data: dbStore.getDistrictsByDivision(divisionId)
      });
    }

    // 5. Geographic Upazilas
    if (pathname === '/api/geo/upazilas' && method === 'GET') {
      const districtId = urlObj.searchParams.get('districtId');
      if (districtId) {
        return sendJson(res, 200, {
          success: true,
          data: dbStore.getUpazilasByDistrict(districtId)
        });
      }
      return sendJson(res, 200, {
        success: true,
        data: dbStore.upazilas
      });
    }

    // 6. Cadres List & Search (Paginated + Wing Filter + Strict Jurisdictional Scoping & PII Masking)
    if (pathname === '/api/cadres' && method === 'GET') {
      const role = urlObj.searchParams.get('role') || undefined;
      const query = urlObj.searchParams.get('query') || undefined;
      const unitId = urlObj.searchParams.get('unitId') || undefined;
      const approvalStatus = urlObj.searchParams.get('approvalStatus') || undefined;
      const wing = urlObj.searchParams.get('wing') || undefined;
      const requesterId = urlObj.searchParams.get('requesterId') || (authToken && (ROLE_RANK[authToken.role] ?? 0) < 8 ? authToken.sub : undefined);
      let cadres = dbStore.getUsers({ role, query, unitId });
      if (approvalStatus && approvalStatus !== 'ALL') {
        cadres = cadres.filter((c) => (c.approval_status || 'APPROVED') === approvalStatus);
      }
      if (wing && wing !== 'ALL') {
        cadres = cadres.filter((c) => (c.wing || 'AWAMI_LEAGUE') === wing);
      }
      if (requesterId) {
        const viewer = dbStore.getUserById(requesterId);
        if (viewer && !isTopCommand(viewer.role)) {
          cadres = cadres
            .filter((c) => {
              if (c.id === viewer.id) return true;
              if ((c.approval_status || 'APPROVED') === 'PENDING') {
                if (c.requested_leader_id === viewer.id) return true;
                if (matchesLeaderJurisdiction(viewer, c)) return true;
              }
              return canCommunicate(viewer, c).allowed;
            })
            .map((c) => maskCadreForViewer(viewer, c));
        }
      }
      return sendList(res, cadres, urlObj);
    }

    // 6B. Hierarchy, Online Count & Leader/Cadre Performance Analytics
    if (pathname === '/api/hierarchy/stats' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || 'user-001';
      const viewer = dbStore.getUserById(requesterId);
      if (!viewer) {
        return sendJson(res, 404, { success: false, error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      }
      // Refresh viewer's own online heartbeat
      viewer.last_active_at = new Date().toISOString();

      const viewerRank = ROLE_RANK[viewer.role] ?? 0;
      const nowMs = Date.now();
      const isOnlineUser = (u: CadreUser): boolean => {
        if (!u.last_active_at) return false;
        const ms = Date.parse(u.last_active_at);
        return Number.isFinite(ms) && nowMs - ms <= 10 * 60 * 1000;
      };

      const ROLE_LABELS: Record<UserRole, string> = {
        PRIME_MINISTER: 'মাননীয় প্রধানমন্ত্রী / দলীয় প্রধান',
        CENTRAL_PRESIDIUM: 'প্রেসিডিয়াম সদস্য / মন্ত্রী-প্রতিমন্ত্রী',
        HIGH_COMMAND_CENTRAL: 'কেন্দ্রীয় হাই-কমান্ড',
        LEADER_DIVISION: 'বিভাগীয় নেতা / সমন্বয়ক',
        LEADER_METROPOLITAN: 'মহানগর / সিটি কর্পোরেশন নেতা',
        LEADER_DISTRICT: 'জেলা নেতা',
        MP_CONSTITUENCY: 'সংসদ সদস্য (MP / আসন প্রধান)',
        LEADER_UPAZILA: 'উপজেলা সর্বোচ্চ নেতা',
        LEADER_THANA: 'মেট্রো থানা নেতা (সিটি)',
        LEADER_POURASHAVA: 'পৌরসভা নেতা',
        LEADER_UNION: 'ইউনিয়ন নেতা',
        LEADER_WARD: 'ওয়ার্ড নেতা (ইউনিয়ন/পৌর/সিটি)',
        PAGE_PRAMUKH: 'পেইজ প্রমুখ / বুথ প্রধান',
        POLLING_AGENT: 'ভোটকেন্দ্র / পোলিং এজেন্ট',
        CADRE_VILLAGE: 'গ্রাম / মহল্লা / সিটি কর্মী',
        PUBLIC_CITIZEN: 'সাধারণ সমর্থক'
      };

      const allUsers = dbStore.getUsers();
      const subordinates = allUsers.filter((u) => {
        if (u.id === viewer.id || u.is_active === false) return false;
        const uRank = ROLE_RANK[u.role] ?? 0;
        if (uRank >= viewerRank) return false;
        if (viewerRank >= 9) return true;
        if (viewerRank >= 3) return matchesLeaderJurisdiction(viewer, u);
        return false;
      });

      const approvedSubs = subordinates.filter((u) => (u.approval_status || 'APPROVED') === 'APPROVED');
      const pendingSubs = subordinates.filter((u) => (u.approval_status || 'APPROVED') === 'PENDING');
      const onlineSubs = approvedSubs.filter(isOnlineUser);

      // Count tasks & referrals/approvals per user
      const allTasks = dbStore.fieldTasks;
      const tasksCountByUser = new Map<string, number>();
      for (const t of allTasks) {
        tasksCountByUser.set(t.cadre_id, (tasksCountByUser.get(t.cadre_id) || 0) + 1);
      }

      const approvedByLeader = new Map<string, number>();
      const addedByUser = new Map<string, number>();
      const onlineUnderLeader = new Map<string, number>();
      const refCodeToUserId = new Map<string, string>();
      for (const u of allUsers) {
        if (u.referral_code) refCodeToUserId.set(u.referral_code, u.id);
      }
      for (const u of allUsers) {
        if (u.approved_by_id) {
          approvedByLeader.set(u.approved_by_id, (approvedByLeader.get(u.approved_by_id) || 0) + 1);
        }
        if (u.referred_by_code && refCodeToUserId.has(u.referred_by_code)) {
          const referrerId = refCodeToUserId.get(u.referred_by_code)!;
          addedByUser.set(referrerId, (addedByUser.get(referrerId) || 0) + 1);
        }
        if (u.supervisor_id) {
          addedByUser.set(u.supervisor_id, (addedByUser.get(u.supervisor_id) || 0) + 1);
        }
      }

      for (const leader of [viewer, ...approvedSubs]) {
        const lRank = ROLE_RANK[leader.role] ?? 0;
        if (lRank < 3) continue;
        const cnt = approvedSubs.filter((s) => {
          const sRank = ROLE_RANK[s.role] ?? 0;
          return sRank < lRank && isOnlineUser(s) && (lRank >= 8 || matchesLeaderJurisdiction(leader, s));
        }).length;
        onlineUnderLeader.set(leader.id, cnt);
      }

      // Location Breakdown (next tier below viewer)
      const areaMap = new Map<string, { area_name: string; total_cadres: number; online_cadres: number; pending_count: number; total_points: number }>();
      const getNextTierLabel = (u: CadreUser): string => {
        if (viewerRank >= 9) return u.division_name_bn || 'অনির্ধারিত বিভাগ';
        if (viewerRank === 8) return u.city_corporation_bn || u.district_name_bn || 'অনির্ধারিত জেলা/মহানগর';
        if (viewerRank === 7 || viewerRank === 6) return u.upazila_name_bn || 'অনির্ধারিত উপজেলা/থানা';
        if (viewerRank === 5) return u.union_name_bn || u.ward_name_bn || 'অনির্ধারিত ইউনিয়ন/ওয়ার্ড';
        if (viewerRank === 4) return u.ward_name_bn || u.village_name_bn || 'অনির্ধারিত ওয়ার্ড/গ্রাম';
        return u.village_name_bn || u.ward_name_bn || u.union_name_bn || 'অনির্ধারিত মহল্লা/গ্রাম';
      };

      for (const s of subordinates) {
        const areaName = getNextTierLabel(s);
        const cur = areaMap.get(areaName) || {
          area_name: areaName,
          total_cadres: 0,
          online_cadres: 0,
          pending_count: 0,
          total_points: 0
        };
        if ((s.approval_status || 'APPROVED') === 'PENDING') {
          cur.pending_count += 1;
        } else {
          cur.total_cadres += 1;
          if (isOnlineUser(s)) cur.online_cadres += 1;
          cur.total_points += s.loyalty_points || 0;
        }
        areaMap.set(areaName, cur);
      }

      const formatLoc = (u: CadreUser) =>
        [u.village_name_bn, u.union_name_bn, u.upazila_name_bn, u.district_name_bn, u.division_name_bn]
          .filter(Boolean)
          .join(' • ') || u.unit_name_bn || 'বাংলাদেশ';

      const topPerformers = approvedSubs
        .map((u) => {
          const tasksCnt = tasksCountByUser.get(u.id) || 0;
          const addedCnt = (addedByUser.get(u.id) || 0) + (u.referrals_count || 0);
          const approvedCnt = approvedByLeader.get(u.id) || 0;
          const pts = u.loyalty_points || 0;
          const score = pts + tasksCnt * 15 + addedCnt * 25 + approvedCnt * 10;
          return {
            id: u.id,
            full_name: u.full_name,
            role: u.role,
            role_label_bn: ROLE_LABELS[u.role],
            designation_bn: u.designation_bn || ROLE_LABELS[u.role],
            avatar_url: u.avatar_url,
            location_label_bn: formatLoc(u),
            is_online: isOnlineUser(u),
            loyalty_points: pts,
            tasks_count: tasksCnt,
            added_cadres_count: addedCnt,
            approved_cadres_count: approvedCnt,
            performance_score: score
          };
        })
        .sort((a, b) => b.performance_score - a.performance_score)
        .slice(0, 15);

      const leaderRecruitment = [viewer, ...approvedSubs]
        .filter((u) => (ROLE_RANK[u.role] ?? 0) >= 2)
        .map((u) => ({
          id: u.id,
          full_name: u.full_name,
          role: u.role,
          role_label_bn: ROLE_LABELS[u.role],
          location_label_bn: formatLoc(u),
          is_online: isOnlineUser(u),
          added_count: (addedByUser.get(u.id) || 0) + (u.referrals_count || 0),
          approved_count: approvedByLeader.get(u.id) || 0,
          online_under_them: onlineUnderLeader.get(u.id) || 0
        }))
        .sort((a, b) => b.added_count + b.approved_count - (a.added_count + a.approved_count))
        .slice(0, 15);

      const subIds = new Set(subordinates.map((s) => s.id));
      const reportsUnderMe =
        dbStore.getDossiers().filter((d) => viewerRank >= 9 || matchesLeaderJurisdiction(viewer, d)).length +
        allTasks.filter((t) => viewerRank >= 9 || subIds.has(t.cadre_id) || t.cadre_id === viewer.id).length;

      const onlineUsersList = onlineSubs.slice(0, 50).map((u) => ({
        id: u.id,
        full_name: u.full_name,
        role: u.role,
        role_label_bn: ROLE_LABELS[u.role],
        location_label_bn: formatLoc(u),
        phone: viewerRank >= 4 || !u.hide_phone ? u.phone : '🔒 গোপন',
        last_active_at: u.last_active_at
      }));

      const pendingApprovalsList =
        viewerRank >= 3
          ? pendingSubs.slice(0, 30).map((u) => ({
              id: u.id,
              full_name: u.full_name,
              phone: u.phone,
              role: u.role,
              role_label_bn: ROLE_LABELS[u.role],
              designation_bn: u.designation_bn || ROLE_LABELS[u.role],
              location_label_bn: formatLoc(u),
              joined_at: u.joined_at
            }))
          : [];

      return sendJson(res, 200, {
        success: true,
        data: {
          viewer: {
            id: viewer.id,
            full_name: viewer.full_name,
            role: viewer.role,
            role_label_bn: ROLE_LABELS[viewer.role],
            rank: viewerRank,
            location_label_bn: formatLoc(viewer)
          },
          summary: {
            subordinates_total: approvedSubs.length,
            subordinates_online: onlineSubs.length,
            pending_approvals: pendingSubs.length,
            reports_under_me: reportsUnderMe
          },
          location_breakdown: Array.from(areaMap.values()).sort((a, b) => b.total_cadres - a.total_cadres),
          top_performers: topPerformers,
          leader_recruitment: leaderRecruitment,
          online_users_list: onlineUsersList,
          pending_approvals_list: pendingApprovalsList
        }
      });
    }

    // 6C. Role Promotion & MP Constituency Assignment (Strict RBAC + Jurisdiction Check)
    if (pathname.startsWith('/api/cadres/') && pathname.endsWith('/role') && (method === 'POST' || method === 'PATCH')) {
      const targetId = pathname.split('/')[3];
      const target = dbStore.getUserById(targetId);
      if (!target) {
        return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      }
      const body = await parseJsonBody(req);
      const actorId = authToken?.sub || body.actor_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      if (!actor) {
        return sendJson(res, 403, { success: false, error: 'অনুমোদনকারী নেতার পরিচয় পাওয়া যায়নি।' });
      }
      const newRole = body.role as UserRole;
      if (!newRole || !(newRole in ROLE_RANK)) {
        return sendJson(res, 400, { success: false, error: 'সঠিক সাংগঠনিক রোল নির্বাচন করুন।' });
      }
      const actorRank = ROLE_RANK[actor.role] ?? 0;
      const targetRank = ROLE_RANK[target.role] ?? 0;
      const nextRank = ROLE_RANK[newRole] ?? 0;
      if (!isTopCommand(actor.role)) {
        if (actorRank < 4) {
          return sendJson(res, 403, { success: false, error: 'শুধুমাত্র উপজেলা/এমপি/জেলা/বিভাগ/কেন্দ্রীয় নেতৃত্ব পদোন্নতি দিতে পারবেন।' });
        }
        if (actor.id === target.id || targetRank >= actorRank || nextRank >= actorRank) {
          return sendJson(res, 403, { success: false, error: 'আপনার নিজ পদমর্যাদার সমান বা উপরের রোল প্রদান করা যাবে না।' });
        }
        if (!matchesLeaderJurisdiction(actor, target)) {
          return sendJson(res, 403, { success: false, error: '🔒 শুধুমাত্র আপনার নিজ এলাকার অধীনস্থ কর্মীদের পদোন্নতি দিতে পারবেন।' });
        }
      }

      const ROLE_LABELS: Record<string, string> = {
        PRIME_MINISTER: 'মাননীয় প্রধানমন্ত্রী / দলীয় প্রধান',
        CENTRAL_PRESIDIUM: 'প্রেসিডিয়াম সদস্য / মন্ত্রী-প্রতিমন্ত্রী',
        HIGH_COMMAND_CENTRAL: 'কেন্দ্রীয় হাই-কমান্ড',
        LEADER_DIVISION: 'বিভাগীয় নেতা / সমন্বয়ক',
        LEADER_METROPOLITAN: 'মহানগর / সিটি কর্পোরেশন নেতা',
        LEADER_DISTRICT: 'জেলা নেতা',
        MP_CONSTITUENCY: 'সংসদ সদস্য (MP / আসন প্রধান)',
        LEADER_UPAZILA: 'উপজেলা সর্বোচ্চ নেতা',
        LEADER_THANA: 'মেট্রো থানা নেতা (সিটি)',
        LEADER_POURASHAVA: 'পৌরসভা নেতা',
        LEADER_UNION: 'ইউনিয়ন নেতা',
        LEADER_WARD: 'ওয়ার্ড নেতা',
        PAGE_PRAMUKH: 'পেইজ প্রমুখ / বুথ প্রধান',
        POLLING_AGENT: 'ভোটকেন্দ্র / পোলিং এজেন্ট',
        CADRE_VILLAGE: 'গ্রাম / মহল্লা / সিটি কর্মী',
        PUBLIC_CITIZEN: 'সাধারণ সমর্থক',
      };
      const prevRole = target.role;
      const prevDesig = target.designation_bn || ROLE_LABELS[prevRole] || prevRole;
      const todayIso = new Date().toISOString().split('T')[0];

      // Automatic "প্রাক্তন নেতা" (Former Leader) transition when stepping down or role reduced
      if (body.end_tenure === true || (targetRank >= 2 && nextRank < targetRank)) {
        target.is_former_leader = true;
        target.tenure_end_date = todayIso;
        target.former_designation_bn = prevDesig;
        if (!Array.isArray(target.tenure_history)) target.tenure_history = [];
        const openItem = target.tenure_history.find((h) => h.is_current);
        if (openItem) {
          openItem.is_current = false;
          openItem.end_date = todayIso;
        } else {
          target.tenure_history.push({
            role: prevRole,
            designation_bn: prevDesig,
            unit_name_bn: target.unit_name_bn || `${target.upazila_name_bn || ''} • ${target.district_name_bn || ''}`,
            start_date: target.tenure_start_date || target.joined_at || '2022-01-01',
            end_date: todayIso,
            is_current: false,
          });
        }
      } else if (nextRank >= 2 && nextRank !== targetRank) {
        target.tenure_start_date = todayIso;
        if (!Array.isArray(target.tenure_history)) target.tenure_history = [];
        target.tenure_history.forEach((h) => {
          if (h.is_current) {
            h.is_current = false;
            h.end_date = todayIso;
          }
        });
        target.tenure_history.push({
          role: newRole,
          designation_bn: body.designation_bn ? String(body.designation_bn).trim() : ROLE_LABELS[newRole],
          unit_name_bn: target.unit_name_bn || `${target.upazila_name_bn || ''} • ${target.district_name_bn || ''}`,
          start_date: todayIso,
          is_current: true,
        });
      }

      target.role = newRole;
      if (body.designation_bn) target.designation_bn = String(body.designation_bn).trim();
      if (newRole === 'MP_CONSTITUENCY') {
        if (body.constituency_name_bn !== undefined) target.constituency_name_bn = String(body.constituency_name_bn).trim();
        if (Array.isArray(body.constituency_upazilas)) {
          target.constituency_upazilas = body.constituency_upazilas.map((s: any) => String(s).trim()).filter(Boolean);
        }
      }
      saveCadresToDisk();
      dbStore.addNotification({
        target_user_id: target.id,
        title_bn: '🎖️ আপনার সাংগঠনিক দায়িত্ব আপডেট হয়েছে!',
        body_bn: `নতুন রোল: ${body.designation_bn || newRole} (আপডেটকারী: ${actor.full_name})`,
        category: 'APPROVAL',
        sender_id: actor.id,
        sender_name: actor.full_name,
        link_tab: 'profile'
      });
      saveNotificationsToDisk();
      return sendJson(res, 200, {
        success: true,
        message: `${target.full_name}-এর রোল সফলভাবে আপডেট করা হয়েছে।`,
        data: target
      });
    }

    // 6D. Daily Morning Briefing for Leaders & Administration (Scoped by Role & Location)
    if (pathname === '/api/briefing/daily' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || 'user-001';
      const viewer = dbStore.getUserById(requesterId);
      if (!viewer) {
        return sendJson(res, 404, { success: false, error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      }
      const viewerRank = ROLE_RANK[viewer.role] ?? 0;
      const nowMs = Date.now();
      const dayAgoMs = nowMs - 24 * 60 * 60 * 1000;
      const tenMinMs = nowMs - 10 * 60 * 1000;

      const scopedCadres = dbStore.getUsers().filter((u) => {
        if (u.id === viewer.id || u.is_active === false) return false;
        if ((ROLE_RANK[u.role] ?? 0) >= viewerRank) return false;
        return viewerRank >= 9 || matchesLeaderJurisdiction(viewer, u);
      });
      const newCadres24h = scopedCadres.filter((u) => {
        const ms = u.joined_at ? Date.parse(u.joined_at) : 0;
        return ms >= dayAgoMs;
      }).length;
      const onlineNow = scopedCadres.filter((u) => {
        const ms = u.last_active_at ? Date.parse(u.last_active_at) : 0;
        return ms >= tenMinMs;
      }).length;
      const pendingApprovals = scopedCadres.filter((u) => (u.approval_status || 'APPROVED') === 'PENDING').length;

      const scopedDossiers = dbStore.getDossiers().filter((d) => viewerRank >= 9 || matchesLeaderJurisdiction(viewer, d));
      const newDossiers24h = scopedDossiers.filter((d) => {
        const ms = d.created_at ? Date.parse(d.created_at) : 0;
        return ms >= dayAgoMs;
      }).length;

      const subIds = new Set(scopedCadres.map((s) => s.id));
      const scopedTasks = dbStore.fieldTasks.filter((t) => viewerRank >= 9 || subIds.has(t.cadre_id));
      const newTasks24h = scopedTasks.filter((t) => {
        const ms = t.timestamp ? Date.parse(t.timestamp) : 0;
        return ms >= dayAgoMs;
      }).length;

      const areaCounts = new Map<string, number>();
      for (const d of scopedDossiers) {
        const area = d.union_name_bn || d.upazila_name_bn || d.district_name_bn || 'অনির্ধারিত';
        areaCounts.set(area, (areaCounts.get(area) || 0) + 1);
      }
      const topAlertArea = Array.from(areaCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'কোনো জরুরি এলাকা নেই';

      const topPerformer = [...scopedCadres]
        .filter((u) => (u.approval_status || 'APPROVED') === 'APPROVED')
        .sort((a, b) => (b.loyalty_points || 0) - (a.loyalty_points || 0))[0];

      const areaLabel =
        viewerRank >= 9
          ? 'সারা বাংলাদেশ'
          : [viewer.ward_name_bn, viewer.union_name_bn, viewer.upazila_name_bn, viewer.city_corporation_bn || viewer.district_name_bn, viewer.division_name_bn]
              .filter(Boolean)
              .join(' • ') || viewer.unit_name_bn;

      return sendJson(res, 200, {
        success: true,
        data: {
          area_label_bn: areaLabel,
          total_cadres: scopedCadres.filter((u) => (u.approval_status || 'APPROVED') === 'APPROVED').length,
          new_cadres_24h: newCadres24h,
          online_now: onlineNow,
          pending_approvals: pendingApprovals,
          total_dossiers: scopedDossiers.length,
          new_dossiers_24h: newDossiers24h,
          new_tasks_24h: newTasks24h,
          top_alert_area: topAlertArea,
          top_performer: topPerformer
            ? { full_name: topPerformer.full_name, loyalty_points: topPerformer.loyalty_points }
            : null
        }
      });
    }

    // 6E. Instant QR / Token / Phone Verification
    if (pathname === '/api/cadres/verify-qr' && method === 'GET') {
      const q = (urlObj.searchParams.get('token') || '').trim();
      if (!q) {
        return sendJson(res, 400, { success: false, error: 'QR টোকেন বা মোবাইল নম্বর দিন।' });
      }
      const qLower = q.toLowerCase();
      const found = dbStore.getUsers().find(
        (u) =>
          (u.qr_code_token && u.qr_code_token.toLowerCase() === qLower) ||
          u.phone === q ||
          u.id.toLowerCase() === qLower
      );
      if (!found) {
        return sendJson(res, 200, {
          success: true,
          data: {
            valid: false,
            status_code: 'NOT_FOUND',
            status_bn: '❌ কোনো নিবন্ধিত কর্মী পাওয়া যায়নি (ভুয়া বা অকার্যকর QR)।'
          }
        });
      }
      const acct = found.account_status || (found.is_active ? 'ACTIVE' : 'EXPELLED');
      const appr = found.approval_status || 'APPROVED';
      let status_code = 'VALID';
      let status_bn = '✅ আসল ও অনুমোদিত কর্মী';
      let valid = true;
      if (acct === 'EXPELLED' || found.is_active === false) {
        status_code = 'EXPELLED';
        status_bn = '🚫 সতর্কতা: এই কর্মী দল থেকে বহিষ্কৃত!';
        valid = false;
      } else if (acct === 'DISABLED') {
        status_code = 'DISABLED';
        status_bn = '⛔ সতর্কতা: এই একাউন্ট সাময়িকভাবে নিষ্ক্রিয়!';
        valid = false;
      } else if (appr === 'PENDING') {
        status_code = 'PENDING';
        status_bn = '⏳ আবেদন এখনো অনুমোদনের অপেক্ষায়';
        valid = false;
      } else if (appr === 'REJECTED') {
        status_code = 'REJECTED';
        status_bn = '✕ নিবন্ধন আবেদন বাতিলকৃত';
        valid = false;
      }

      return sendJson(res, 200, {
        success: true,
        data: {
          valid,
          status_code,
          status_bn,
          cadre: {
            id: found.id,
            full_name: found.full_name,
            phone: found.phone,
            role: found.role,
            designation_bn: found.designation_bn,
            wing: found.wing || 'AWAMI_LEAGUE',
            avatar_url: found.avatar_url,
            qr_code_token: found.qr_code_token,
            loyalty_points: found.loyalty_points,
            location_label_bn: [found.village_name_bn, found.ward_name_bn, found.union_name_bn, found.upazila_name_bn, found.city_corporation_bn || found.district_name_bn, found.division_name_bn]
              .filter(Boolean)
              .join(' • ') || found.unit_name_bn
          }
        }
      });
    }

    // 7C. Printable Digital Appointment Letter & Smart ID (for Mobile & Web 1-Tap PDF)
    if (pathname.startsWith('/api/cadres/') && pathname.endsWith('/appointment-letter') && method === 'GET') {
      const id = pathname.split('/')[3];
      const u = dbStore.getUserById(id);
      if (!u) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h3>কর্মী পাওয়া যায়নি।</h3>');
        return;
      }
      const esc = (s: any) =>
        String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      const fullLoc =
        [u.village_name_bn, u.ward_name_bn, u.union_name_bn, u.upazila_name_bn, u.city_corporation_bn || u.district_name_bn, u.division_name_bn]
          .filter(Boolean)
          .join(' • ') || u.unit_name_bn || 'বাংলাদেশ';
      const statusText =
        u.is_active === false || u.account_status === 'EXPELLED'
          ? '🚫 বহিষ্কৃত (বাতিল)'
          : u.account_status === 'DISABLED'
            ? '⛔ নিষ্ক্রিয়'
            : (u.approval_status || 'APPROVED') === 'PENDING'
              ? '⏳ অনুমোদন অপেক্ষমাণ'
              : '✅ সক্রিয় ও অনুমোদিত';
      const html = `<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><title>দায়িত্বপত্র — ${esc(u.full_name)}</title>
        <style>
          body{font-family:'Noto Sans Bengali',Arial,sans-serif;background:#f1f5f9;margin:0;padding:24px;color:#0f172a}
          .sheet{max-width:740px;margin:0 auto;background:#fff;border:2px solid #006A4E;border-radius:16px;padding:28px;box-shadow:0 10px 30px rgba(0,0,0,.08)}
          .hdr{text-align:center;border-bottom:3px solid #F42A41;padding-bottom:14px;margin-bottom:18px}
          .hdr h1{margin:0;font-size:20px;color:#006A4E}
          .hdr p{margin:4px 0 0;font-size:12px;color:#475569}
          .badge{display:inline-block;margin-top:8px;padding:4px 12px;border-radius:99px;background:#ecfdf5;border:1px solid #10b981;color:#047857;font-size:12px;font-weight:700}
          .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:13px;margin:16px 0}
          .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px}
          .lbl{font-size:11px;color:#64748b;font-weight:700}
          .val{font-size:13px;font-weight:700;margin-top:3px}
          .note{background:#f0fdf4;border-left:4px solid #006A4E;padding:12px;font-size:13px;line-height:1.6;margin:16px 0}
          .sig{display:flex;justify-content:space-between;margin-top:28px;padding-top:14px;border-top:1px dashed #cbd5e1;font-size:12px}
          .btn{display:block;margin:0 auto 16px;background:#006A4E;color:#fff;border:none;padding:10px 22px;border-radius:10px;font-weight:700;cursor:pointer}
          @media print{.btn{display:none}body{background:#fff;padding:0}.sheet{box-shadow:none}}
        </style></head><body>
        <button class="btn" onclick="window.print()">🖨️ PDF সেভ / প্রিন্ট করুন</button>
        <div class="sheet">
          <div class="hdr">
            <h1>বাংলাদেশ আওয়ামী লীগ — ডিজিটাল নিযুক্তি ও দায়িত্বপত্র</h1>
            <p>অফিশিয়াল সাংগঠনিক পরিচয় ও দায়িত্ব সনদ (KormiShakti OS)</p>
            <div class="badge">${statusText}</div>
          </div>
          <div class="grid">
            <div class="box"><div class="lbl">নাম</div><div class="val">${esc(u.full_name)}</div></div>
            <div class="box"><div class="lbl">মোবাইল ও রক্তের গ্রুপ</div><div class="val">${esc(u.phone)} • ${esc(u.blood_group || 'O+')}</div></div>
            <div class="box"><div class="lbl">সাংগঠনিক পদবি ও রোল</div><div class="val">${esc(u.designation_bn || u.role)} (${esc(u.role)})</div></div>
            <div class="box"><div class="lbl">QR আইডি টোকেন</div><div class="val" style="font-family:monospace;color:#006A4E">${esc(u.qr_code_token || u.id)}</div></div>
            <div class="box" style="grid-column:1/-1"><div class="lbl">দায়িত্বপ্রাপ্ত এলাকা (৫-স্তর)</div><div class="val">${esc(fullLoc)}</div></div>
          </div>
          <div class="note">
            এতদ্বারা প্রত্যয়ন করা যাচ্ছে যে, <strong>${esc(u.full_name)}</strong>-কে বাংলাদেশ আওয়ামী লীগের সাংগঠনিক নিয়ম অনুযায়ী <strong>${esc(fullLoc)}</strong> এলাকায় <strong>${esc(u.designation_bn || u.role)}</strong> হিসেবে দায়িত্ব প্রদান করা হলো। এই ডিজিটাল দায়িত্বপত্রটি কেন্দ্রীয় ডাটাবেজ ও QR কোডের মাধ্যমে যাচাইযোগ্য।
          </div>
          <div class="sig">
            <div><div><strong>অনুমোদনকারী:</strong> ${esc(u.approved_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন')}</div><div>${esc(u.approved_by_role || 'হাই-কমান্ড')}</div></div>
            <div style="text-align:right"><div><strong>অনুমোদনের তারিখ:</strong> ${esc(u.approved_at || u.joined_at || new Date().toISOString().split('T')[0])}</div><div>অবদান পয়েন্ট: ${u.loyalty_points || 0}</div></div>
          </div>
        </div></body></html>`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    // 7. Cadre Single
    if (pathname.startsWith('/api/cadres/') && !pathname.endsWith('/profile') && !pathname.endsWith('/approval') && !pathname.endsWith('/role') && !pathname.endsWith('/appointment-letter') && method === 'GET') {
      const id = pathname.replace('/api/cadres/', '');
      const cadre = dbStore.getUserById(id);
      if (!cadre) {
        return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      }
      return sendJson(res, 200, { success: true, data: cadre });
    }

    // 7B. Self-Service Cadre Profile & Photo Update (Strict Whitelist — Zero Privilege Escalation!)
    if (pathname.startsWith('/api/cadres/') && pathname.endsWith('/profile') && (method === 'PUT' || method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const existing = dbStore.getUserById(id);
      if (!existing) {
        return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      }
      // If Bearer token present, verify caller is the owner OR a superior admin (rank >= 4)
      if (authToken && authToken.sub !== id && (ROLE_RANK[authToken.role] ?? 0) < 4) {
        return sendJson(res, 403, { success: false, error: 'অন্য কর্মীর প্রোফাইল পরিবর্তন করার অনুমতি নেই।' });
      }
      const body = await parseJsonBody(req);
      if (body.avatar_url && !isValidImageUrl(body.avatar_url)) {
        return sendJson(res, 400, { success: false, error: 'অবৈধ ছবির ফরম্যাট বা সাইজ ২.৫ এমবি-র বেশি।' });
      }
      if (body.phone && body.phone.trim() !== existing.phone) {
        if (!/^01[3-9]\d{8}$/.test(body.phone.trim())) {
          return sendJson(res, 400, { success: false, error: 'সঠিক ১১-সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন।' });
        }
        const conflict = dbStore.users.find((u) => u.id !== id && u.phone === body.phone.trim());
        if (conflict) {
          return sendJson(res, 409, { success: false, error: 'এই মোবাইল নম্বরটি অন্য একজন কর্মীর আইডিতে ব্যবহৃত হয়েছে।' });
        }
      }
      if (body.email && body.email.trim().toLowerCase() !== (existing.email || '').toLowerCase()) {
        const cleanEmail = body.email.trim().toLowerCase();
        if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
          return sendJson(res, 400, { success: false, error: 'সঠিক ইমেইল ঠিকানা দিন।' });
        }
        const conflictEmail = dbStore.users.find((u) => u.id !== id && u.email?.toLowerCase() === cleanEmail);
        if (conflictEmail) {
          return sendJson(res, 409, { success: false, error: 'এই ইমেইল ঠিকানাটি অন্য একটি আইডিতে ব্যবহৃত হয়েছে।' });
        }
      }

      // Strictly whitelist ONLY editable user profile fields (NEVER role, approval_status, loyalty_points, is_active!)
      const updated = dbStore.updateUserProfile(id, {
        full_name: body.full_name,
        phone: body.phone,
        email: body.email,
        nid_number: body.nid_number,
        blood_group: body.blood_group,
        designation_bn: body.designation_bn,
        bio_bn: body.bio_bn,
        avatar_url: body.avatar_url,
        wing: sanitizeOptionalWing(body.wing),
        division_name_bn: body.division_name_bn,
        district_name_bn: body.district_name_bn,
        upazila_name_bn: body.upazila_name_bn,
        union_name_bn: body.union_name_bn,
        village_name_bn: body.village_name_bn
      });
      saveCadresToDisk();
      return sendJson(res, 200, {
        success: true,
        message: 'আপনার প্রোফাইল ও ছবি সফলভাবে আপডেট হয়েছে এবং ড্যাশবোর্ডে সিঙ্ক হয়েছে!',
        data: updated
      });
    }

    // 8A. Cadre Approval / Rejection by Leader or Administration (RBAC + Anti-Self-Approval + Audit Trail)
    if (pathname.startsWith('/api/cadres/') && pathname.endsWith('/approval') && (method === 'POST' || method === 'PATCH')) {
      const id = pathname.split('/')[3];
      const applicant = dbStore.getUserById(id);
      if (!applicant) {
        return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      }
      const body = await parseJsonBody(req);
      const effectiveApproverId = authToken?.sub || body.approver_id || 'user-001';
      if (effectiveApproverId === id) {
        return sendJson(res, 403, { success: false, error: 'নিজের আবেদন নিজে অনুমোদন করা নিষিদ্ধ (নিরাপত্তা নীতি)।' });
      }
      const approverUser = dbStore.getUserById(effectiveApproverId);
      if (approverUser) {
        const approverRank = ROLE_RANK[approverUser.role] ?? 0;
        const applicantRank = ROLE_RANK[applicant.role] ?? 1;
        if (!isTopCommand(approverUser.role) && approverRank <= applicantRank) {
          return sendJson(res, 403, {
            success: false,
            error: 'শুধুমাত্র ঊর্ধ্বতন পর্যায়ের নেতা অথবা কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন এই আবেদন অনুমোদন করতে পারবেন।'
          });
        }
        if (!isTopCommand(approverUser.role) && !matchesLeaderJurisdiction(approverUser, applicant)) {
          return sendJson(res, 403, {
            success: false,
            error: '🔒 আপনি শুধুমাত্র আপনার নিজ এলাকা (গ্রাম/ইউনিয়ন/উপজেলা/আসন/জেলা/বিভাগ)-এর অধীনস্থ কর্মীদের আবেদন অনুমোদন করতে পারবেন।'
          });
        }
      }
      const updated = dbStore.approveOrRejectUser(id, {
        status: body.status === 'REJECTED' ? 'REJECTED' : 'APPROVED',
        approver_id: effectiveApproverId,
        approver_name: approverUser?.full_name || body.approver_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন',
        approver_role: approverUser?.designation_bn || body.approver_role || 'অ্যাডমিনিস্ট্রেশন',
        approver_unit: approverUser?.unit_name_bn || body.approver_unit || 'কেন্দ্রীয় হাই-কমান্ড',
        approval_note: body.approval_note
      });
      saveCadresToDisk();
      const notiTitle =
        updated?.approval_status === 'APPROVED'
          ? '✅ আপনার কর্মী আইডি অনুমোদিত হয়েছে!'
          : '⛔ আপনার নিবন্ধন আবেদন বাতিল হয়েছে';
      const notiBody =
        updated?.approval_status === 'APPROVED'
          ? `অনুমোদনকারী: ${updated.approved_by_name} (${updated.approved_by_role})। জয় বাংলা! এখন অ্যাপে প্রবেশ করুন।`
          : `কারণ: ${updated?.approval_note || 'তথ্য অসঙ্গতি'}`;
      dbStore.addNotification({
        target_user_id: id,
        title_bn: notiTitle,
        body_bn: notiBody,
        category: 'APPROVAL',
        sender_id: body.approver_id,
        sender_name: body.approver_name || 'নেতা/অ্যাডমিন',
        link_tab: 'profile'
      });
      saveNotificationsToDisk();
      sendExpoPush(id, notiTitle, notiBody);
      return sendJson(res, 200, {
        success: true,
        message: updated?.approval_status === 'APPROVED' ? 'কর্মী সফলভাবে অনুমোদিত হয়েছে।' : 'আবেদন বাতিল করা হয়েছে।',
        data: updated
      });
    }

    // 8. Cadre Status Update / Expel / Promote (Admin-Only RBAC Guard)
    if (pathname.startsWith('/api/cadres/') && !pathname.endsWith('/privacy') && (method === 'PATCH' || method === 'PUT')) {
      if (authToken && (ROLE_RANK[authToken.role] ?? 0) < 4) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র অ্যাডমিনিস্ট্রেশন কর্মীর স্ট্যাটাস পরিবর্তন করতে পারবেন।' });
      }
      const id = pathname.replace('/api/cadres/', '');
      const body = await parseJsonBody(req);
      const patchPayload: Partial<CadreUser> = { ...body };
      if (body.account_status === 'DISABLED' || body.account_status === 'EXPELLED') {
        patchPayload.is_active = false;
        patchPayload.session_revoked_at = Date.now();
      } else if (body.account_status === 'ACTIVE' || body.is_active === true) {
        patchPayload.account_status = 'ACTIVE';
        patchPayload.is_active = true;
      } else if (body.is_active === false && !body.account_status) {
        patchPayload.account_status = 'EXPELLED';
        patchPayload.session_revoked_at = Date.now();
      }
      const updated = dbStore.updateUserStatus(id, patchPayload);
      if (!updated) {
        return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      }
      saveCadresToDisk();
      const actor = authToken ? dbStore.getUserById(authToken.sub) : undefined;
      dbStore.addAuditLog({
        actor_id: actor?.id || 'user-001',
        actor_name: actor?.full_name || 'কেন্দ্রীয় অ্যাডমিন',
        actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
        action: updated.is_active ? 'PRIVACY_UPDATED' : 'UNAUTHORIZED_BLOCKED',
        target_id: updated.id,
        target_label_bn: `${updated.full_name} (${updated.phone}) → ${updated.account_status || (updated.is_active ? 'ACTIVE' : 'EXPELLED')}`,
        ip_address: ip,
        severity: updated.is_active ? 'INFO' : 'WARNING'
      });
      saveAuditLogsToDisk();
      return sendJson(res, 200, {
        success: true,
        message:
          updated.account_status === 'DISABLED'
            ? '⛔ কর্মীর অ্যাকাউন্ট নিষ্ক্রিয় (Disabled) করা হয়েছে — সব তথ্য সংরক্ষিত থাকবে, তবে আর লগইন করতে পারবে না।'
            : !updated.is_active
              ? '🚫 কর্মীকে বহিষ্কার / ব্লক করা হয়েছে।'
              : '✅ কর্মীর অ্যাকাউন্ট সক্রিয় করা হয়েছে।',
        data: updated
      });
    }

    // 9. Social Feed Posts (Paginated)
    if (pathname === '/api/posts' && method === 'GET') {
      const scope = urlObj.searchParams.get('scope') || undefined;
      const posts = dbStore.getPosts(scope);
      return sendList(res, posts, urlObj);
    }

    // 10. Create Social Post
    if (pathname === '/api/posts' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.caption) {
        return sendJson(res, 400, { success: false, error: 'পোস্টের বিবরণ আবশ্যক।' });
      }
      const newPost = dbStore.createPost({
        author_id: body.author_id || 'user-006',
        author_name: body.author_name || 'আব্দুর রহমান নোমান',
        author_role: body.author_role || 'তৃণমূল মাঠ কর্মী',
        author_avatar: body.author_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        author_unit_bn: body.author_unit_bn || '১৪ নং মিরপুর ওয়ার্ড ইউনিট',
        caption: body.caption,
        media_urls: body.media_urls || [],
        scope: body.scope || 'UNION',
        latitude: body.latitude,
        longitude: body.longitude,
        location_name: body.location_name || 'মিরপুর, ঢাকা'
      });
      saveCadresToDisk();
      savePointsToDisk();
      savePostsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'সোশ্যাল পোস্ট সফলভাবে প্রকাশিত হয়েছে।',
        data: newPost
      });
    }

    // 11. React to Social Post (Facebook-style Bell Notification to Post Author!)
    if (pathname.startsWith('/api/posts/') && pathname.endsWith('/react') && method === 'POST') {
      const postId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const reaction: ReactionType = body.reaction || 'SALUTE';
      const updatedPost = dbStore.reactToPost(postId, reaction);
      if (!updatedPost) {
        return sendJson(res, 404, { success: false, error: 'পোস্ট পাওয়া যায়নি।' });
      }
      savePostsToDisk();
      const reactorId = authToken?.sub || body.user_id;
      const reactor = reactorId ? dbStore.getUserById(reactorId) : undefined;
      if (updatedPost.author_id && updatedPost.author_id !== reactorId) {
        const reactEmoji =
          reaction === 'SALUTE' ? '🫡 স্যালুট' : reaction === 'LOVE' ? '❤️ ভালোবাসা' : reaction === 'FIRE' ? '🔥 উদ্দীপনা' : '👍 লাইক';
        dbStore.addNotification({
          target_user_id: updatedPost.author_id,
          title_bn: `${reactEmoji} — আপনার পোস্টে নতুন রিঅ্যাকশন`,
          body_bn: `${reactor?.full_name || body.user_name || 'একজন সহযোদ্ধা'} আপনার পোস্টে রিঅ্যাক্ট করেছেন: "${updatedPost.caption.slice(0, 60)}"`,
          category: 'POST_REACTION',
          sender_id: reactorId,
          sender_name: reactor?.full_name || body.user_name || 'সহযোদ্ধা',
          link_tab: 'social_feed',
          link_id: updatedPost.id
        });
        saveNotificationsToDisk();
      }
      return sendJson(res, 200, {
        success: true,
        data: updatedPost
      });
    }

    // 11B. Single Post Full Details (Full Caption + Comments)
    if (pathname.startsWith('/api/posts/') && method === 'GET' && pathname.split('/').length === 4) {
      const postId = pathname.split('/')[3];
      const post = dbStore.getPostById(postId);
      if (!post) return sendJson(res, 404, { success: false, error: 'পোস্ট পাওয়া যায়নি।' });
      return sendJson(res, 200, { success: true, data: post });
    }

    // 11C. Add Comment to Social Post + Facebook-Style Bell Notification
    if (pathname.startsWith('/api/posts/') && pathname.endsWith('/comment') && method === 'POST') {
      const postId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const commentText = (body.comment || '').trim();
      if (!commentText) {
        return sendJson(res, 400, { success: false, error: 'কমেন্ট লিখুন।' });
      }
      const userId = authToken?.sub || body.user_id || 'user-007';
      const commenter = dbStore.getUserById(userId);
      const result = dbStore.addPostComment(postId, {
        user_id: userId,
        user_name: commenter?.full_name || body.user_name || 'কর্মী',
        user_role: commenter?.designation_bn || body.user_role || 'মাঠ কর্মী',
        user_avatar: commenter?.avatar_url || body.user_avatar,
        comment: commentText
      });
      if (!result) {
        return sendJson(res, 404, { success: false, error: 'পোস্ট পাওয়া যায়নি।' });
      }
      savePostsToDisk();
      if (result.post.author_id && result.post.author_id !== userId) {
        dbStore.addNotification({
          target_user_id: result.post.author_id,
          title_bn: `💬 ${result.comment.user_name} আপনার পোস্টে কমেন্ট করেছেন`,
          body_bn: `"${commentText.slice(0, 90)}"`,
          category: 'POST_REACTION',
          sender_id: userId,
          sender_name: result.comment.user_name,
          sender_avatar: result.comment.user_avatar,
          link_tab: 'social_feed',
          link_id: postId
        });
        saveNotificationsToDisk();
        sendExpoPush(
          result.post.author_id,
          `💬 ${result.comment.user_name} কমেন্ট করেছেন`,
          commentText.slice(0, 90)
        );
      }
      return sendJson(res, 201, { success: true, data: result });
    }

    // 12B. Person Duplicate / Prior Report Check (Scoped to Requester Jurisdiction)
    if (pathname === '/api/dossiers/person-summary' && method === 'GET') {
      const nameQuery = (urlObj.searchParams.get('name') || '').trim().toLowerCase();
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      if (!nameQuery || nameQuery.length < 2) {
        return sendJson(res, 200, { success: true, data: { count: 0 } });
      }
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      const viewerRank = viewer ? (ROLE_RANK[viewer.role] ?? 0) : 0;
      const matched = dbStore.getDossiers().filter((d) => {
        const accused = (d.accused_person_name || '').trim().toLowerCase();
        if (!accused.includes(nameQuery) && !nameQuery.includes(accused)) return false;
        if (!viewer) return false;
        if (isTopCommand(viewer.role)) return true;
        if (viewerRank >= 3) return matchesLeaderJurisdiction(viewer, d);
        return (
          d.reporter_id === viewer.id ||
          (d as any).submitted_by_owner_id === viewer.id ||
          (Boolean(viewer.union_name_bn) && areaMatches(viewer.union_name_bn, d.union_name_bn))
        );
      });
      return sendJson(res, 200, {
        success: true,
        data: {
          count: matched.length,
          latest_date: matched[0]?.incident_date || null
        }
      });
    }

    // 12. Adverse Dossiers (Paginated + Strict Role/Area Isolation!)
    if (pathname === '/api/dossiers' && method === 'GET') {
      const status = urlObj.searchParams.get('status') || undefined;
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      let dossiers = dbStore.getDossiers(status);
      if (requesterId) {
        const viewer = dbStore.getUserById(requesterId);
        if (viewer && !isTopCommand(viewer.role)) {
          dossiers = dossiers.filter((d) => {
            if (d.reporter_id === viewer.id || (d as any).submitted_by_owner_id === viewer.id) return true;
            return matchesLeaderJurisdiction(viewer, d);
          });
        }
      }
      const reportedById =
        urlObj.searchParams.get('reportedById') ||
        (urlObj.searchParams.get('mineOnly') === 'true' ? requesterId : undefined);
      if (reportedById) {
        dossiers = dossiers.filter(
          (d) => d.reporter_id === reportedById || (d as any).submitted_by_owner_id === reportedById
        );
      }
      const sanitizedDossiers = dossiers.map((d) => {
        const { submitted_by_owner_id: _omit, ...rest } = d as any;
        return rest;
      });
      return sendList(res, sanitizedDossiers, urlObj);
    }

    // 13. Create Adverse Dossier (Village/Union Oppression, False Case & Anti-Party Report)
    if (pathname === '/api/dossiers' && method === 'POST') {
      const body = await parseJsonBody(req);
      const safeVoice = isSafeAudioOrDocDataUrl(body.voice_note_data_url) ? body.voice_note_data_url : undefined;
      const descText = String(body.description || '').trim() || (safeVoice ? '🎙️ ভয়েস অডিও বিবরণ সংযুক্ত' : '');
      if (!body.accused_person_name || !descText) {
        return sendJson(res, 400, { success: false, error: 'অভিযুক্তের নাম ও ঘটনার বিবরণ (অথবা ভয়েস নোট) আবশ্যক।' });
      }
      const newDossier = dbStore.createDossier({
        complaint_category: body.complaint_category || 'ANTI_PARTY_SABOTAGE',
        unit_id: body.unit_id || 'dist-dhaka',
        unit_name_bn: body.unit_name_bn || 'কেন্দ্রীয় মনিটরিং সেল',
        division_name_bn: body.division_name_bn,
        district_name_bn: body.district_name_bn,
        upazila_name_bn: body.upazila_name_bn,
        union_name_bn: body.union_name_bn,
        village_name_bn: body.village_name_bn,
        victim_name: body.victim_name,
        fir_or_gd_number: body.fir_or_gd_number,
        perpetrator_identity: body.perpetrator_identity,
        accused_person_name: body.accused_person_name,
        accused_person_role: body.accused_person_role || 'অজ্ঞাত',
        accused_identifier: body.accused_identifier ? String(body.accused_identifier).trim() : undefined,
        accused_home_address: body.accused_home_address ? String(body.accused_home_address).trim() : undefined,
        accused_union_ward: body.accused_union_ward ? String(body.accused_union_ward).trim() : undefined,
        accused_phone: body.accused_phone ? String(body.accused_phone).trim() : undefined,
        social_profile_or_link: body.social_profile_or_link ? String(body.social_profile_or_link).trim() : undefined,
        exact_statement_or_action: body.exact_statement_or_action ? String(body.exact_statement_or_action).trim() : undefined,
        who_knows_about_this: body.who_knows_about_this ? String(body.who_knows_about_this).trim() : undefined,
        incident_type: body.incident_type || 'শৃঙ্খলাভঙ্গ',
        incident_location: body.incident_location || 'অজ্ঞাত স্থান',
        incident_date: body.incident_date || new Date().toISOString().split('T')[0],
        description: descText,
        evidence_urls: body.evidence_urls || [],
        evidence_types: safeVoice ? Array.from(new Set([...(body.evidence_types || ['image']), 'audio'])) : (body.evidence_types || ['image']),
        evidence_files: body.evidence_files || [],
        voice_note_data_url: safeVoice,
        voice_note_duration_sec: safeVoice ? Number(body.voice_note_duration_sec) || 0 : undefined,
        witness_info: body.witness_info || '',
        severity: body.severity || 'HIGH',
        is_anonymous: body.is_anonymous ?? true,
        reporter_hash: body.is_anonymous ? `HASH-SHA256-${Date.now().toString(16).toUpperCase()}` : undefined,
        reporter_id: body.is_anonymous ? undefined : (authToken?.sub || body.reporter_id),
        reporter_name: body.is_anonymous ? undefined : body.reporter_name,
        internal_notes: body.internal_notes || 'তৃণমূল থেকে এনক্রিপ্টেড বাইপাস প্রোটোকলে সরাসরি ইনজেস্ট করা হয়েছে।'
      });
      (newDossier as any).submitted_by_owner_id = authToken?.sub || body.reporter_id || undefined;
      saveDossiersToDisk();
      saveCadresToDisk();
      savePointsToDisk();
      const notifiedTargets = new Set<string>(['user-001']);
      for (const u of dbStore.getUsers()) {
        if ((u.approval_status || 'APPROVED') !== 'APPROVED' || u.is_active === false) continue;
        const r = ROLE_RANK[u.role] ?? 0;
        if (r >= 8 || (r >= 3 && matchesLeaderJurisdiction(u, newDossier))) {
          notifiedTargets.add(u.id);
        }
      }
      notifiedTargets.forEach((targetId) => {
        dbStore.addNotification({
          target_user_id: targetId,
          title_bn: `🚨 নতুন অভিযোগ / ব্যক্তি-তথ্য (#${newDossier.case_number})`,
          body_bn: `${newDossier.accused_person_name} — ${newDossier.incident_location} (${newDossier.severity})`,
          category: 'EMERGENCY',
          sender_id: body.is_anonymous ? undefined : body.reporter_id,
          sender_name: body.is_anonymous ? 'গোপন তথ্যদাতা' : (body.reporter_name || 'মাঠ কর্মী'),
          link_tab: 'dossiers',
          link_id: newDossier.id
        });
      });
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'অভিযোগ ও প্রমাণ সফলভাবে কেন্দ্রীয় কমান্ডে জমা হয়েছে।',
        data: newDossier
      });
    }

    // 14. Update Dossier Status (Kanban status drag & drop)
    if (pathname.startsWith('/api/dossiers/') && pathname.endsWith('/status') && (method === 'PATCH' || method === 'POST')) {
      const dossierId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const status: AdverseDossier['status'] = body.status;
      const updated = dbStore.updateDossierStatus(dossierId, status, body.internal_notes);
      if (!updated) {
        return sendJson(res, 404, { success: false, error: 'ডসিয়ার কেস পাওয়া যায়নি।' });
      }
      saveDossiersToDisk();
      return sendJson(res, 200, {
        success: true,
        message: `কেস #${updated.case_number} এর স্ট্যাটাস '${status}' এ পরিবর্তিত হয়েছে।`,
        data: updated
      });
    }

    // 15. Field Task Reports (GET + Real Persistent POST with GPS & +25 Points)
    if (pathname === '/api/field-tasks' && method === 'GET') {
      return sendList(res, dbStore.fieldTasks, urlObj);
    }

    if (pathname === '/api/field-tasks' && method === 'POST') {
      const body = await parseJsonBody(req);
      const safeVoice = isSafeAudioOrDocDataUrl(body.voice_note_data_url) ? body.voice_note_data_url : undefined;
      const notes = (body.notes || '').trim() || (safeVoice ? '🎙️ ভয়েস অডিও মাঠ রিপোর্ট সংযুক্ত' : '');
      if (!notes) {
        return sendJson(res, 400, { success: false, error: 'মাঠের কার্যক্রমের বিবরণ (অথবা ভয়েস নোট) আবশ্যক।' });
      }
      const cadreId = authToken?.sub || body.cadre_id || 'user-007';
      const cadre = dbStore.getUserById(cadreId);
      const created = dbStore.createFieldTask({
        task_type: body.task_type || 'MEETING_UTTHAN',
        cadre_id: cadreId,
        cadre_name: cadre?.full_name || body.cadre_name || 'মাঠ কর্মী',
        unit_id: cadre?.unit_id || body.unit_id || 'unit-field',
        unit_name_bn: cadre?.unit_name_bn || body.unit_name_bn || 'তৃণমূল ইউনিট',
        attendees_count: Math.max(0, Number(body.attendees_count) || 0),
        notes,
        photo_url: body.photo_url || '',
        voice_note_data_url: safeVoice,
        voice_note_duration_sec: safeVoice ? Number(body.voice_note_duration_sec) || 0 : undefined,
        latitude: Number(body.latitude) || 23.8103,
        longitude: Number(body.longitude) || 90.4125
      });
      saveFieldTasksToDisk();
      saveCadresToDisk();
      savePointsToDisk();
      const targetLeader = cadre?.supervisor_id || 'user-001';
      dbStore.addNotification({
        target_user_id: targetLeader,
        title_bn: `📋 নতুন মাঠ রিপোর্ট — ${created.cadre_name}`,
        body_bn: `${created.unit_name_bn} (উপস্থিতি: ${created.attendees_count} জন): ${created.notes.slice(0, 75)}`,
        category: 'MISSION',
        sender_id: cadreId,
        sender_name: created.cadre_name,
        link_tab: 'social_feed',
        link_id: created.id
      });
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'মাঠের কার্যক্রম রিপোর্ট GPS লোকেশনসহ সফলভাবে জমা হয়েছে (+২৫ পয়েন্ট)!',
        data: created
      });
    }

    // 15B. Election E-10 Center Result Tallies (GET + Real Persistent POST)
    if (pathname === '/api/e10-tallies' && method === 'GET') {
      return sendList(res, dbStore.getE10Tallies(), urlObj);
    }

    if (pathname === '/api/e10-tallies' && method === 'POST') {
      const body = await parseJsonBody(req);
      const centerName = (body.center_name_bn || '').trim();
      if (!centerName) {
        return sendJson(res, 400, { success: false, error: 'ভোটকেন্দ্রের নাম আবশ্যক।' });
      }
      const cadreId = authToken?.sub || body.cadre_id || 'user-007';
      const cadre = dbStore.getUserById(cadreId);
      const created = dbStore.addE10Tally({
        center_name_bn: centerName,
        center_code: body.center_code || '',
        boat_votes: Number(body.boat_votes) || 0,
        opponent_votes: Number(body.opponent_votes) || 0,
        rejected_votes: Number(body.rejected_votes) || 0,
        cadre_id: cadreId,
        cadre_name: cadre?.full_name || body.cadre_name || 'বুথ এজেন্ট',
        unit_name_bn: cadre?.unit_name_bn || body.unit_name_bn || 'মাঠ ইউনিট',
        district_name_bn: cadre?.district_name_bn || body.district_name_bn,
        upazila_name_bn: cadre?.upazila_name_bn || body.upazila_name_bn,
        union_name_bn: cadre?.union_name_bn || body.union_name_bn,
        latitude: body.latitude ? Number(body.latitude) : undefined,
        longitude: body.longitude ? Number(body.longitude) : undefined
      });
      saveE10ToDisk();
      saveCadresToDisk();
      savePointsToDisk();
      dbStore.addNotification({
        target_user_id: 'user-001',
        title_bn: `🗳️ E-10 কেন্দ্র ফলাফল জমা — ${created.center_name_bn}`,
        body_bn: `নৌকা: ${created.boat_votes} • প্রতিদ্বন্দ্বী: ${created.opponent_votes} • বাতিল: ${created.rejected_votes} (প্রেরক: ${created.cadre_name})`,
        category: 'GENERAL',
        sender_id: cadreId,
        sender_name: created.cadre_name,
        link_tab: 'e10',
        link_id: created.id
      });
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'কেন্দ্রের E-10 ফলাফল সফলভাবে কেন্দ্রীয় কমান্ডে সংরক্ষিত হয়েছে (+৩০ পয়েন্ট)!',
        data: created
      });
    }

    // 15C. Real Voter Slip & Electoral Roll Search + Add (GET + POST)
    if (pathname === '/api/voters' && method === 'GET') {
      const q = urlObj.searchParams.get('query') || undefined;
      const district = urlObj.searchParams.get('district') || undefined;
      const upazila = urlObj.searchParams.get('upazila') || undefined;
      const list = dbStore.searchVoters(q, { district, upazila });
      return sendList(res, list, urlObj);
    }

    if (pathname === '/api/voters' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.name_bn || !body.nid || !body.booth_bn) {
        return sendJson(res, 400, { success: false, error: 'ভোটারের নাম, এনআইডি এবং ভোটকেন্দ্র আবশ্যক।' });
      }
      const cadreId = authToken?.sub || body.added_by_id || 'user-007';
      const cadre = dbStore.getUserById(cadreId);
      const created = dbStore.addVoter({
        nid: String(body.nid).trim(),
        voter_no: (body.voter_no || `VOT-${Math.floor(10000 + Math.random() * 90000)}`).trim(),
        name_bn: String(body.name_bn).trim(),
        father_or_husband_bn: body.father_or_husband_bn || '',
        booth_bn: String(body.booth_bn).trim(),
        ward_bn: body.ward_bn || cadre?.union_name_bn || 'ওয়ার্ড ইউনিট',
        union_name_bn: body.union_name_bn || cadre?.union_name_bn,
        upazila_name_bn: body.upazila_name_bn || cadre?.upazila_name_bn,
        district_name_bn: body.district_name_bn || cadre?.district_name_bn,
        status_bn: body.status_bn || 'নিবন্ধিত সক্রিয় ভোটার',
        phone: body.phone || '',
        added_by_id: cadreId
      });
      saveVotersToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'নতুন ভোটার তথ্য সফলভাবে ভোটার তালিকায় যুক্ত হয়েছে।',
        data: created
      });
    }

    // 15D. Real GPS Emergency SOS Panic Alerts (GET + POST -> Alerts Superior Leader + Central Admin!)
    if (pathname === '/api/sos' && method === 'GET') {
      return sendList(res, dbStore.getSosAlerts(), urlObj);
    }

    if (pathname === '/api/sos' && method === 'POST') {
      const body = await parseJsonBody(req);
      const cadreId = authToken?.sub || body.cadre_id || 'user-007';
      const cadre = dbStore.getUserById(cadreId);
      const created = dbStore.addSosAlert({
        cadre_id: cadreId,
        cadre_name: cadre?.full_name || body.cadre_name || 'মাঠ কর্মী',
        cadre_phone: cadre?.phone || body.cadre_phone || '',
        unit_name_bn: cadre?.unit_name_bn || body.unit_name_bn || 'মাঠ ইউনিট',
        district_name_bn: cadre?.district_name_bn || body.district_name_bn,
        upazila_name_bn: cadre?.upazila_name_bn || body.upazila_name_bn,
        union_name_bn: cadre?.union_name_bn || body.union_name_bn,
        message_bn: body.message_bn || 'জরুরি নিরাপত্তা সহায়তা প্রয়োজন!',
        latitude: Number(body.latitude) || 23.8103,
        longitude: Number(body.longitude) || 90.4125
      });
      saveSosToDisk();
      const sosTargets = Array.from(new Set([cadre?.supervisor_id, 'user-001'].filter(Boolean))) as string[];
      for (const tid of sosTargets) {
        dbStore.addNotification({
          target_user_id: tid,
          title_bn: `🆘 জরুরি রেড অ্যালার্ট (SOS) — ${created.cadre_name}`,
          body_bn: `${created.unit_name_bn} • মোবাইল: ${created.cadre_phone} • GPS: ${created.latitude.toFixed(4)}, ${created.longitude.toFixed(4)} — ${created.message_bn}`,
          category: 'EMERGENCY',
          sender_id: cadreId,
          sender_name: created.cadre_name,
          link_tab: 'walkie',
          link_id: created.id
        });
        sendExpoPush(tid, `🆘 জরুরি SOS: ${created.cadre_name}`, `${created.unit_name_bn} — ${created.message_bn}`);
      }
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'জরুরি SOS রেড অ্যালার্ট GPS লোকেশনসহ আপনার উর্ধ্বতন নেতা ও কেন্দ্রীয় কমান্ডে পাঠানো হয়েছে!',
        data: created
      });
    }

    if (pathname.startsWith('/api/sos/') && (method === 'PATCH' || method === 'POST')) {
      const sosId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const alert = dbStore.getSosAlerts().find((a) => a.id === sosId);
      if (!alert) {
        return sendJson(res, 404, { success: false, error: 'SOS অ্যালার্ট পাওয়া যায়নি।' });
      }
      const nextStatus: 'ACTIVE' | 'RESPONDED' | 'RESOLVED' =
        body.status === 'RESPONDED' || body.status === 'RESOLVED' || body.status === 'ACTIVE'
          ? body.status
          : 'RESOLVED';
      alert.status = nextStatus;
      saveSosToDisk();
      return sendJson(res, 200, {
        success: true,
        message: nextStatus === 'RESOLVED' ? '✅ SOS সমাধান হিসেবে চিহ্নিত হয়েছে।' : '📞 SOS রেসপন্স আপডেট হয়েছে।',
        data: alert
      });
    }

    // 16. Auth Mock (OTP Request)
    if (pathname === '/api/auth/otp' && method === 'POST') {
      const body = await parseJsonBody(req);
      const phone = body.phone || '01711000001';
      return sendJson(res, 200, {
        success: true,
        message: '৬-সংখ্যার গোপন ওটিপি কোড পাঠানো হয়েছে (পরীক্ষামূলক ওটিপি: ১২৩৪৫৬)',
        data: {
          phone,
          otp: '123456',
          expires_in: 300
        }
      });
    }

    // 17. Auth Login
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await parseJsonBody(req);
      const rawId = (body.identifier || body.phone || '').trim();
      const digitsOnly = rawId.replace(/[\s-]/g, '');
      const normalizedPhone = digitsOnly.startsWith('+880')
        ? `0${digitsOnly.slice(4)}`
        : digitsOnly.startsWith('880')
        ? `0${digitsOnly.slice(3)}`
        : digitsOnly;
      const identifier = /^01[3-9]\d{8}$/.test(normalizedPhone) ? normalizedPhone : rawId;
      const lowerId = identifier.toLowerCase();
      const users = dbStore.getUsers();
      const user = users.find(
        (u) =>
          u.phone === identifier ||
          (u.email && u.email.toLowerCase() === lowerId) ||
          (u.nid_number && u.nid_number === identifier) ||
          u.id === identifier
      );

      if (!user) {
        return sendJson(res, 401, {
          success: false,
          error: 'কর্মী পাওয়া যায়নি। সঠিক মোবাইল নম্বর দিন অথবা রেজিস্ট্রেশন করুন।'
        });
      }

      const blockReason = getUserBlockReason(user);
      if (blockReason) {
        return sendJson(res, 403, {
          success: false,
          error: blockReason
        });
      }

      const storedPinHash = (user as any).login_pin_hash as string | undefined;
      const providedPin = String(body.pin || body.password || '').trim();
      if (storedPinHash) {
        const providedHash = nodeCrypto.createHash('sha256').update(`kormi-pin:${providedPin}`).digest('hex');
        if (!providedPin || providedHash !== storedPinHash) {
          return sendJson(res, 401, {
            success: false,
            pin_required: true,
            error: '🔐 ভুল গোপন পিন / পাসওয়ার্ড! অনুগ্রহ করে আপনার সঠিক ৪–৬ সংখ্যার পিন দিন।'
          } as any);
        }
      } else {
        // Enforce default security PIN/password for legacy/seeded accounts without a custom PIN
        if (!providedPin || (providedPin !== '1234' && providedPin !== 'kormi123')) {
          return sendJson(res, 401, {
            success: false,
            pin_required: true,
            error: '🔐 নিরাপত্তার জন্য মোবাইল নম্বরের সাথে ৪–৬ সংখ্যার পিন / পাসওয়ার্ড দিন (টেস্ট অ্যাকাউন্টের ডিফল্ট পিন: 1234)।'
          } as any);
        }
      }

      user.last_active_at = new Date().toISOString();
      const prevDevice = user.last_device_info;
      const loginUa = String(req.headers['x-device-info'] || req.headers['user-agent'] || '').slice(0, 70);
      if (loginUa && prevDevice && prevDevice !== loginUa) {
        dbStore.addNotification({
          target_user_id: user.id,
          title_bn: '🛡️ নতুন ডিভাইস থেকে লগইন সতর্কতা',
          body_bn: `আপনার অ্যাকাউন্টে নতুন ডিভাইস (${loginUa}) থেকে লগইন করা হয়েছে। আপনি না হলে দ্রুত পিন পরিবর্তন করুন।`,
          category: 'EMERGENCY',
          sender_id: 'system',
          sender_name: 'সিকিউরিটি গার্ড'
        });
        saveNotificationsToDisk();
        broadcastSseEvent('LOGIN_ALERT', { user_id: user.id, device: loginUa, at: user.last_active_at });
      }
      if (loginUa) user.last_device_info = loginUa;
      saveCadresToDisk();

      return sendJson(
        res,
        200,
        {
          success: true,
          message: 'লগইন সফল হয়েছে।',
          data: {
            user,
            token: signAuthToken(user.id, user.role)
          }
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    if (pathname === '/api/auth/heartbeat' && method === 'POST') {
      const body = await parseJsonBody(req);
      const uid = authToken?.sub || body.user_id;
      if (!uid) return sendJson(res, 400, { success: false, error: 'user_id missing' });
      const u = dbStore.getUserById(uid);
      const loginAtMs = Number(body.login_at_ms) || 0;
      const isDisabledOrExpelled = Boolean(
        u && (u.is_active === false || u.account_status === 'DISABLED' || u.account_status === 'EXPELLED')
      );
      const isSessionRevoked = Boolean(u?.session_revoked_at && loginAtMs && u.session_revoked_at > loginAtMs);
      const revoked = isDisabledOrExpelled || isSessionRevoked;
      if (u && !revoked) {
        u.last_active_at = new Date().toISOString();
        const ua = String(req.headers['x-device-info'] || req.headers['user-agent'] || '').slice(0, 70);
        if (ua) u.last_device_info = ua;
      }
      return sendJson(res, 200, {
        success: true,
        data: {
          online: !revoked,
          revoked,
          reason_bn: isDisabledOrExpelled
            ? 'আপনার একাউন্ট অ্যাডমিন কর্তৃক নিষ্ক্রিয় বা বহিষ্কৃত করা হয়েছে।'
            : isSessionRevoked
              ? 'অ্যাডমিনিস্ট্রেশন থেকে আপনার ডিভাইসের সেশন বাতিল করা হয়েছে।'
              : undefined,
          last_active_at: u?.last_active_at,
          session_revoked_at: u?.session_revoked_at
        }
      });
    }

    if (pathname === '/api/auth/set-pin' && method === 'POST') {
      const body = await parseJsonBody(req);
      const userId = authToken?.sub || body.user_id;
      const user = userId ? dbStore.getUserById(userId) : undefined;
      if (!user) {
        return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      }
      const newPin = String(body.pin || '').trim();
      if (!/^\d{4,6}$/.test(newPin)) {
        return sendJson(res, 400, { success: false, error: 'পিন অবশ্যই ৪ থেকে ৬ ডিজিটের সংখ্যা হতে হবে।' });
      }
      const existingHash = (user as any).login_pin_hash as string | undefined;
      if (existingHash) {
        const curHash = nodeCrypto.createHash('sha256').update(`kormi-pin:${String(body.current_pin || '').trim()}`).digest('hex');
        if (curHash !== existingHash) {
          return sendJson(res, 401, { success: false, error: 'বর্তমান পিনটি সঠিক নয়।' });
        }
      }
      (user as any).login_pin_hash = nodeCrypto.createHash('sha256').update(`kormi-pin:${newPin}`).digest('hex');
      (user as any).has_login_pin = true;
      saveCadresToDisk();
      return sendJson(res, 200, {
        success: true,
        message: '🔐 আপনার ৪–৬ সংখ্যার লগইন পিন নিরাপদে সংরক্ষণ করা হয়েছে।'
      });
    }

    // 18. Auth Register
    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await parseJsonBody(req);
      const cleanName = String(body.full_name || '').trim();
      const rawPhone = String(body.phone || '').replace(/[\s-]/g, '').trim();
      const cleanPhone = rawPhone.startsWith('+880')
        ? `0${rawPhone.slice(4)}`
        : rawPhone.startsWith('880')
        ? `0${rawPhone.slice(3)}`
        : rawPhone;
      const cleanNid = String(body.nid_number || '').trim();
      const cleanEmail = body.email ? String(body.email).trim().toLowerCase() : '';
      const cleanPin = String(body.password || body.pin || '').trim();

      if (cleanName.length < 2 || !cleanPhone || !cleanNid) {
        return sendJson(res, 400, {
          success: false,
          error: 'সঠিক নাম, মোবাইল নম্বর এবং জাতীয় পরিচয়পত্র আবশ্যক।'
        });
      }
      if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
        return sendJson(res, 400, {
          success: false,
          error: 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
        });
      }
      if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return sendJson(res, 400, {
          success: false,
          error: 'সঠিক ইমেইল ঠিকানা দিন।'
        });
      }
      if (!cleanPin || cleanPin.length < 4) {
        return sendJson(res, 400, {
          success: false,
          error: 'নিরাপত্তার জন্য কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড / পিন আবশ্যক।'
        });
      }

      const usersList = dbStore.getUsers();
      const normalizeExisting = (p?: string) => {
        const d = String(p || '').replace(/[\s-]/g, '').trim();
        return d.startsWith('+880') ? `0${d.slice(4)}` : d.startsWith('880') ? `0${d.slice(3)}` : d;
      };
      if (usersList.some((u) => normalizeExisting(u.phone) === cleanPhone)) {
        return sendJson(res, 409, {
          success: false,
          error: 'এই মোবাইল নম্বর দিয়ে ইতিমধ্যে একজন কর্মী নিবন্ধিত আছেন। অনুগ্রহ করে লগইন করুন।'
        });
      }
      if (cleanEmail && usersList.some((u) => (u.email || '').trim().toLowerCase() === cleanEmail)) {
        return sendJson(res, 409, {
          success: false,
          error: 'এই ইমেইল দিয়ে ইতিমধ্যে একজন কর্মী নিবন্ধিত আছেন। অনুগ্রহ করে লগইন করুন।'
        });
      }
      if (usersList.some((u) => (u.nid_number || '').trim() === cleanNid)) {
        return sendJson(res, 409, {
          success: false,
          error: 'এই জাতীয় পরিচয়পত্র (NID) দিয়ে ইতিমধ্যে একজন কর্মী নিবন্ধিত আছেন।'
        });
      }

      const config = dbStore.getAppConfig();
      const needsApproval = Boolean(config.require_admin_approval_for_new_users);
      const randomDigits = Math.floor(10000 + Math.random() * 90000);
      const applicantRole: UserRole = body.role || 'CADRE_VILLAGE';
      const autoLeader = findAreaSuperiorLeader({
        role: applicantRole,
        division_name_bn: body.division_name_bn,
        district_name_bn: body.district_name_bn,
        upazila_name_bn: body.upazila_name_bn,
        union_name_bn: body.union_name_bn
      });
      const fullAddressUnit = [
        body.village_name_bn?.trim(),
        body.union_name_bn?.trim(),
        body.upazila_name_bn?.trim(),
        body.district_name_bn?.trim()
      ]
        .filter(Boolean)
        .join(' • ');

      const newCadre = {
        id: `user-${Date.now()}`,
        full_name: cleanName,
        phone: cleanPhone,
        email: cleanEmail || undefined,
        nid_number: cleanNid,
        blood_group: body.blood_group || 'O+',
        role: applicantRole,
        wing: sanitizeWing(body.wing),
        designation_bn: body.designation_bn || 'তৃণমূল মাঠ কর্মী',
        unit_id: body.unit_id || `unit-${Date.now()}`,
        unit_name_bn: fullAddressUnit || body.unit_name_bn || `${body.district_name_bn || 'ঢাকা'} ইউনিট`,
        division_name_bn: body.division_name_bn?.trim() || 'ঢাকা',
        district_name_bn: body.district_name_bn?.trim() || 'ঢাকা',
        upazila_name_bn: body.upazila_name_bn?.trim() || '',
        union_name_bn: body.union_name_bn?.trim() || '',
        village_name_bn: body.village_name_bn?.trim() || '',
        requested_leader_id: body.requested_leader_id || autoLeader.id,
        requested_leader_name: body.requested_leader_name || autoLeader.name,
        supervisor_id: needsApproval ? undefined : (body.requested_leader_id || autoLeader.id),
        auth_provider: body.auth_provider || 'phone',
        approval_status: needsApproval ? 'PENDING' : 'APPROVED',
        approved_by_name: needsApproval ? undefined : 'অটো-অনুমোদিত',
        avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        is_verified: !needsApproval,
        is_active: !needsApproval,
        account_status: 'ACTIVE',
        ...(body.password || body.pin
          ? {
              login_pin_hash: nodeCrypto
                .createHash('sha256')
                .update(`kormi-pin:${String(body.password || body.pin).trim()}`)
                .digest('hex'),
              has_login_pin: true
            }
          : {}),
        loyalty_points: 100,
        qr_code_token: `QR-KS-${randomDigits}-REG`,
        joined_at: new Date().toISOString().split('T')[0]
      };

      dbStore.users.unshift(newCadre as any);
      if (body.referred_by_code) {
        dbStore.applyReferralCode(body.referred_by_code, newCadre.full_name);
        savePointsToDisk();
        saveNotificationsToDisk();
      }
      saveCadresToDisk();

      // Notify area superior leader & central admin on their Bell icon!
      if (needsApproval) {
        const leaderTargets = Array.from(new Set([newCadre.requested_leader_id, 'user-001'].filter(Boolean)));
        for (const lid of leaderTargets) {
          dbStore.addNotification({
            target_user_id: lid as string,
            title_bn: `🆕 নতুন কর্মী অনুমোদন আবেদন — ${newCadre.full_name}`,
            body_bn: `${newCadre.unit_name_bn} • মোবাইল: ${newCadre.phone} — অনুমোদনের অপেক্ষায়`,
            category: 'APPROVAL',
            sender_id: newCadre.id,
            sender_name: newCadre.full_name,
            link_tab: 'cadres',
            link_id: newCadre.id
          });
          sendExpoPush(lid as string, `🆕 নতুন কর্মী আবেদন: ${newCadre.full_name}`, newCadre.unit_name_bn);
        }
        saveNotificationsToDisk();
      }

      return sendJson(
        res,
        201,
        {
          success: true,
          message: 'কর্মী সফলভাবে নিবন্ধিত হয়েছে।',
          data: {
            user: newCadre,
            token: signAuthToken(newCadre.id, newCadre.role as UserRole)
          }
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    // 19. Team Messages — Facebook Messenger-style Inbox, Thread Read & Real-Time Bell Trigger!
    if (pathname === '/api/messages/inbox' && method === 'GET') {
      const userId = urlObj.searchParams.get('userId') || authToken?.sub || '';
      if (!userId) {
        return sendJson(res, 400, { success: false, error: 'userId আবশ্যক।' });
      }
      const inbox = dbStore.getMessageInboxForUser(userId);
      return sendJson(res, 200, {
        success: true,
        data: inbox
      });
    }

    if (pathname === '/api/messages/read' && method === 'POST') {
      const body = await parseJsonBody(req);
      const userId = authToken?.sub || body.user_id;
      const peerId = body.peer_id || 'GROUP_ALL';
      if (!userId) {
        return sendJson(res, 400, { success: false, error: 'user_id আবশ্যক।' });
      }
      const count = dbStore.markThreadRead(userId, peerId);
      // Also mark matching MESSAGE notifications from this peer as read
      for (const n of dbStore.notifications) {
        if (
          n.category === 'MESSAGE' &&
          (n.target_user_id === userId || n.target_user_id === 'ALL') &&
          (peerId === 'GROUP_ALL' ? n.link_id === 'GROUP_ALL' : n.sender_id === peerId)
        ) {
          dbStore.markNotificationRead(n.id, userId);
        }
      }
      saveMessagesToDisk();
      saveNotificationsToDisk();
      return sendJson(res, 200, { success: true, data: { marked_read: count } });
    }

    if (pathname === '/api/messages' && method === 'GET') {
      const now = Date.now();
      // Auto-prune expired disappearing messages!
      const beforeLen = dbStore.teamMessages.length;
      dbStore.teamMessages = dbStore.teamMessages.filter((m) => !m.expires_at || m.expires_at > now);
      if (dbStore.teamMessages.length !== beforeLen) saveMessagesToDisk();

      const requesterId = urlObj.searchParams.get('userId') || authToken?.sub || undefined;
      let msgs = dbStore.getTeamMessages();
      if (requesterId) {
        const viewer = dbStore.getUserById(requesterId);
        // Never leak other people's private 1-to-1 DMs!
        if (!viewer || !isTopCommand(viewer.role)) {
          msgs = msgs.filter(
            (m) =>
              m.is_broadcast ||
              m.receiver_id === 'GROUP_ALL' ||
              m.sender_id === requesterId ||
              m.receiver_id === requesterId
          );
        }
      }
      return sendList(res, msgs, urlObj);
    }

    if (pathname === '/api/messages' && method === 'POST') {
      const body = await parseJsonBody(req);
      const senderId = authToken?.sub || body.sender_id;
      if (!senderId || (!body.text && !body.image_data_url && !body.audio_data_url)) {
        return sendJson(res, 400, { success: false, error: 'মেসেজ বা মিডিয়া আবশ্যক।' });
      }
      const isBroadcast = Boolean(body.is_broadcast || body.receiver_id === 'GROUP_ALL');
      const receiverId = isBroadcast ? 'GROUP_ALL' : (body.receiver_id || 'GROUP_ALL');
      const senderUser = dbStore.getUserById(senderId);

      // Strict Jurisdictional & Role Security on Messaging!
      if (senderUser) {
        const senderRank = ROLE_RANK[senderUser.role] ?? 0;
        if (isBroadcast && senderRank < 3) {
          return sendJson(res, 403, {
            success: false,
            error: '🔒 নিরাপত্তা নীতি: সাধারণ কর্মী সার্বজনীন টিম ব্রডকাস্ট পাঠাতে পারবেন না। শুধুমাত্র ইউনিয়ন পর্যায় বা তদূর্ধ্ব নেতৃবৃন্দ ব্রডকাস্ট করতে পারবেন।'
          });
        }
        if (!isBroadcast && receiverId !== 'GROUP_ALL') {
          const receiverUser = dbStore.getUserById(receiverId);
          if (!receiverUser) {
            return sendJson(res, 404, { success: false, error: 'প্রাপক পাওয়া যায়নি।' });
          }
          const check = canCommunicate(senderUser, receiverUser);
          if (!check.allowed) {
            return sendJson(res, 403, { success: false, error: check.reason });
          }
        }
      }

      const disappearHrs = Number(body.disappearing_hours ?? senderUser?.disappearing_msg_hours ?? 0);
      const expiresAt = disappearHrs > 0 ? Date.now() + disappearHrs * 3600 * 1000 : undefined;

      const created = dbStore.addTeamMessage({
        sender_id: senderId,
        sender_name: senderUser?.full_name || body.sender_name || 'নেতাকর্মী',
        sender_role: senderUser?.designation_bn || body.sender_role || 'কর্মী',
        sender_avatar: senderUser?.avatar_url || body.sender_avatar,
        receiver_id: receiverId,
        receiver_name: body.receiver_name,
        is_broadcast: isBroadcast,
        text: body.text || '',
        image_data_url: body.image_data_url,
        audio_data_url: body.audio_data_url,
        audio_duration_sec: body.audio_duration_sec,
        read_count: body.read_count || 1,
        expires_at: expiresAt
      });
      saveMessagesToDisk();

      // Facebook-style Bell Notification + Expo Push to the message recipient(s)!
      const msgPreview = created.text
        ? created.text.slice(0, 95)
        : created.audio_data_url
          ? '🎙️ একটি ভয়েস মেসেজ পাঠিয়েছেন'
          : '📷 একটি ছবি পাঠিয়েছেন';
      const notiTitle = isBroadcast
        ? `📢 টিম ব্রডকাস্ট — ${created.sender_name}`
        : `💬 ${created.sender_name} আপনাকে মেসেজ পাঠিয়েছেন`;
      dbStore.addNotification({
        target_user_id: isBroadcast ? 'ALL' : receiverId,
        title_bn: notiTitle,
        body_bn: msgPreview,
        category: 'MESSAGE',
        sender_id: created.sender_id,
        sender_name: created.sender_name,
        sender_avatar: created.sender_avatar,
        link_tab: 'comms',
        link_id: isBroadcast ? 'GROUP_ALL' : created.sender_id
      });
      saveNotificationsToDisk();
      sendExpoPush(isBroadcast ? 'ALL' : receiverId, notiTitle, msgPreview);

      return sendJson(res, 201, { success: true, data: created });
    }

    // 20. Voice & Conference Call Logs (Strictly Scoped to Caller/Callee!)
    if (pathname === '/api/calls' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('userId') || authToken?.sub || undefined;
      let logs = dbStore.getCallLogs();
      if (requesterId) {
        const viewer = dbStore.getUserById(requesterId);
        if (!viewer || !isTopCommand(viewer.role)) {
          logs = logs.filter(
            (l) => l.caller_id === requesterId || (Array.isArray(l.target_ids) && l.target_ids.includes(requesterId))
          );
        }
      }
      return sendJson(res, 200, {
        success: true,
        data: logs
      });
    }

    if (pathname === '/api/calls' && method === 'POST') {
      const body = await parseJsonBody(req);
      const callerId = authToken?.sub || body.caller_id || 'user-001';
      const caller = dbStore.getUserById(callerId);
      const targetIds: string[] = Array.isArray(body.target_ids) ? body.target_ids : [];
      if (caller && targetIds.length > 0) {
        for (const tid of targetIds) {
          const target = dbStore.getUserById(tid);
          if (target) {
            const check = canCommunicate(caller, target);
            if (!check.allowed) {
              return sendJson(res, 403, { success: false, error: check.reason });
            }
          }
        }
      }
      const created = dbStore.addCallLog({
        caller_id: callerId,
        caller_name: caller?.full_name || body.caller_name || 'নেতা',
        target_ids: targetIds,
        target_names: body.target_names || [],
        call_type: body.call_type || 'DIRECT_VOICE',
        duration_seconds: Number(body.duration_seconds) || 0,
        status: body.status || 'COMPLETED',
        started_at: body.started_at || 'এইমাত্র'
      });
      saveCommunityToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }

    // 21. Mobile App Remote Config & Role Permissions (Controlled from Web Admin)
    if (pathname === '/api/app-config' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        data: dbStore.getAppConfig()
      });
    }

    if (pathname === '/api/app-config' && (method === 'PUT' || method === 'POST' || method === 'PATCH')) {
      if (authToken && (ROLE_RANK[authToken.role] ?? 0) < 4) {
        return sendJson(res, 403, { success: false, error: 'অ্যাপ সেটিংস ও পারমিশন পরিবর্তনের অনুমতি শুধুমাত্র অ্যাডমিনিস্ট্রেশনের।' });
      }
      const body = await parseJsonBody(req);
      const updated = dbStore.updateAppConfig(body);
      saveConfigToDisk();
      return sendJson(res, 200, {
        success: true,
        message: 'রোল পারমিশন এবং মোবাইল অ্যাপ সেটিংস সফলভাবে আপডেট হয়েছে।',
        data: updated
      });
    }

    // 22A. Check if Social Email already exists (for 1-Tap Returning Social Login & 2-Step Onboarding)
    if (pathname === '/api/auth/social-check' && method === 'POST') {
      const body = await parseJsonBody(req);
      const email = (body.email || '').trim().toLowerCase();
      if (!email) {
        return sendJson(res, 400, { success: false, error: 'সঠিক ইমেইল দিন।' });
      }
      const config = dbStore.getAppConfig();
      const existing = dbStore.getUsers().find((u) => (u.email || '').trim().toLowerCase() === email);
      const existingBlock = getUserBlockReason(existing);
      if (existingBlock) {
        return sendJson(res, 403, {
          success: false,
          error: existingBlock
        });
      }
      return sendJson(
        res,
        200,
        {
          success: true,
          data: {
            exists: Boolean(existing),
            user: existing || null,
            token: existing ? signAuthToken(existing.id, existing.role) : null,
            permissions: existing ? config.role_permissions[existing.role] : null
          }
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    // 22. Social Media Login / Registration (Google & Facebook) with Mandatory Area Info
    if (pathname === '/api/auth/social' && method === 'POST') {
      const body = await parseJsonBody(req);
      const provider: 'google' | 'facebook' = body.provider === 'facebook' ? 'facebook' : 'google';
      const config = dbStore.getAppConfig();

      if (provider === 'google' && !config.allow_google_login) {
        return sendJson(res, 403, {
          success: false,
          error: 'অ্যাডমিন প্যানেল থেকে বর্তমানে Google লগইন সাময়িকভাবে বন্ধ রাখা হয়েছে।'
        });
      }
      if (provider === 'facebook' && !config.allow_facebook_login) {
        return sendJson(res, 403, {
          success: false,
          error: 'অ্যাডমিন প্যানেল থেকে বর্তমানে Facebook লগইন সাময়িকভাবে বন্ধ রাখা হয়েছে।'
        });
      }

      const email = (body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, {
          success: false,
          error: 'অনুগ্রহ করে আপনার সঠিক Google/Facebook ইমেইল প্রদান করুন।'
        });
      }

      const existingByEmail = dbStore.getUsers().find(
        (u) => email && u.email?.toLowerCase() === email
      );

      if (existingByEmail) {
        const blockReason = getUserBlockReason(existingByEmail);
        if (blockReason) {
          return sendJson(res, 403, {
            success: false,
            error: blockReason
          });
        }
        return sendJson(
          res,
          200,
          {
            success: true,
            message: `${provider === 'google' ? 'Google' : 'Facebook'} একাউন্টে লগইন সফল হয়েছে।`,
            data: {
              user: existingByEmail,
              token: signAuthToken(existingByEmail.id, existingByEmail.role),
              permissions: config.role_permissions[existingByEmail.role]
            }
          },
          { 'Cache-Control': 'no-store' }
        );
      }

      if (body.phone?.trim()) {
        const rawSoc = String(body.phone).replace(/[\s-]/g, '').trim();
        const socPhone = rawSoc.startsWith('+880')
          ? `0${rawSoc.slice(4)}`
          : rawSoc.startsWith('880')
          ? `0${rawSoc.slice(3)}`
          : rawSoc;
        if (!/^01[3-9]\d{8}$/.test(socPhone)) {
          return sendJson(res, 400, {
            success: false,
            error: 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
          });
        }
        const existingByPhone = dbStore.getUsers().find((u) => {
          const d = String(u.phone || '').replace(/[\s-]/g, '').trim();
          const n = d.startsWith('+880') ? `0${d.slice(4)}` : d.startsWith('880') ? `0${d.slice(3)}` : d;
          return n === socPhone;
        });
        if (existingByPhone) {
          return sendJson(res, 409, {
            success: false,
            error: 'এই মোবাইল নম্বরটি ইতিমধ্যে অন্য একটি একাউন্টে ব্যবহৃত হয়েছে। অনুগ্রহ করে মোবাইল নম্বর দিয়ে লগইন করুন অথবা নতুন নম্বর দিন।'
          });
        }
      }

      // Enforce area & role info for brand new social users!
      if (!body.district_name_bn || !body.upazila_name_bn) {
        return sendJson(res, 400, {
          success: false,
          error: 'নতুন নিবন্ধনের জন্য আপনার পর্যায় এবং সম্পূর্ণ ঠিকানা (বিভাগ, জেলা, থানা/উপজেলা, ইউনিয়ন, গ্রাম) আবশ্যক।'
        });
      }

      const needsApproval = Boolean(config.require_admin_approval_for_new_users);
      const randomDigits = Math.floor(10000 + Math.random() * 90000);
      const applicantRole: UserRole = body.role || 'CADRE_VILLAGE';
      const autoLeader = findAreaSuperiorLeader({
        role: applicantRole,
        division_name_bn: body.division_name_bn,
        district_name_bn: body.district_name_bn,
        upazila_name_bn: body.upazila_name_bn,
        union_name_bn: body.union_name_bn
      });
      const fullAddressUnit = [
        body.village_name_bn?.trim(),
        body.union_name_bn?.trim(),
        body.upazila_name_bn?.trim(),
        body.district_name_bn?.trim()
      ]
        .filter(Boolean)
        .join(' • ');

      const newSocialCadre: any = {
        id: `user-${provider}-${Date.now()}`,
        full_name: body.full_name?.trim() || email.split('@')[0],
        phone: body.phone?.trim() || `017${Math.floor(10000000 + Math.random() * 89999999)}`,
        email: email,
        nid_number: body.nid_number?.trim() || `1996${randomDigits}0001`,
        blood_group: body.blood_group || 'O+',
        role: applicantRole,
        wing: sanitizeWing(body.wing),
        designation_bn: body.designation_bn || 'তৃণমূল মাঠ কর্মী',
        unit_id: `unit-${Date.now()}`,
        unit_name_bn: fullAddressUnit || `${body.district_name_bn} ইউনিট`,
        division_name_bn: body.division_name_bn?.trim() || 'ঢাকা',
        district_name_bn: body.district_name_bn?.trim(),
        upazila_name_bn: body.upazila_name_bn?.trim(),
        union_name_bn: body.union_name_bn?.trim() || '',
        village_name_bn: body.village_name_bn?.trim() || '',
        requested_leader_id: body.requested_leader_id || autoLeader.id,
        requested_leader_name: body.requested_leader_name || autoLeader.name,
        supervisor_id: needsApproval ? undefined : (body.requested_leader_id || autoLeader.id),
        auth_provider: provider,
        approval_status: needsApproval ? 'PENDING' : 'APPROVED',
        avatar_url: body.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        is_verified: !needsApproval,
        is_active: !needsApproval,
        account_status: 'ACTIVE',
        ...(body.password || body.pin
          ? {
              login_pin_hash: nodeCrypto
                .createHash('sha256')
                .update(`kormi-pin:${String(body.password || body.pin).trim()}`)
                .digest('hex'),
              has_login_pin: true
            }
          : {}),
        loyalty_points: 100,
        qr_code_token: `QR-KS-${randomDigits}-${provider.toUpperCase()}`,
        joined_at: new Date().toISOString().split('T')[0]
      };

      dbStore.users.unshift(newSocialCadre);
      if (body.referred_by_code) {
        dbStore.applyReferralCode(body.referred_by_code, newSocialCadre.full_name);
        savePointsToDisk();
        saveNotificationsToDisk();
      }
      saveCadresToDisk();

      if (needsApproval) {
        const leaderTargets = Array.from(new Set([newSocialCadre.requested_leader_id, 'user-001'].filter(Boolean)));
        for (const lid of leaderTargets) {
          dbStore.addNotification({
            target_user_id: lid as string,
            title_bn: `🆕 নতুন সোশ্যাল আবেদন — ${newSocialCadre.full_name}`,
            body_bn: `${newSocialCadre.unit_name_bn} • ${provider.toUpperCase()} দিয়ে আবেদন`,
            category: 'APPROVAL',
            sender_id: newSocialCadre.id,
            sender_name: newSocialCadre.full_name,
            link_tab: 'cadres',
            link_id: newSocialCadre.id
          });
          sendExpoPush(lid as string, `🆕 নতুন কর্মী আবেদন: ${newSocialCadre.full_name}`, newSocialCadre.unit_name_bn);
        }
        saveNotificationsToDisk();
      }

      return sendJson(
        res,
        201,
        {
          success: true,
          message: `${provider === 'google' ? 'Google' : 'Facebook'} দিয়ে নতুন কর্মী প্রোফাইল তৈরি ও লগইন সফল হয়েছে।`,
          data: {
            user: newSocialCadre,
            token: signAuthToken(newSocialCadre.id, newSocialCadre.role as UserRole),
            permissions: config.role_permissions[newSocialCadre.role as keyof typeof config.role_permissions]
          }
        },
        { 'Cache-Control': 'no-store' }
      );
    }

    // 23. Party Fund & Welfare Ledger (Paginated)
    if (pathname === '/api/funds' && method === 'GET') {
      return sendList(res, dbStore.getFunds(), urlObj);
    }
    if (pathname === '/api/funds' && method === 'POST') {
      const body = await parseJsonBody(req);
      const created = dbStore.addFund({
        cadre_id: body.cadre_id || 'user-007',
        cadre_name: body.cadre_name || 'কর্মী',
        unit_name_bn: body.unit_name_bn || 'মাঠ ইউনিট',
        tx_type: body.tx_type || 'MONTHLY_FEE',
        payment_method: body.payment_method || 'BKASH',
        trx_id: body.trx_id || `TRX-${Date.now()}`,
        amount_bdt: Number(body.amount_bdt) || 500,
        purpose_bn: body.purpose_bn || 'মাসিক দলীয় চাঁদা',
        screenshot_url: body.screenshot_url,
        status: body.status || 'PENDING'
      });
      saveCadresToDisk();
      savePointsToDisk();
      savePostsToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/funds/') && (method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.updateFundStatus(id, body.status || 'VERIFIED');
      if (!updated) return sendJson(res, 404, { success: false, error: 'রশিদ পাওয়া যায়নি।' });
      return sendJson(res, 200, { success: true, data: updated });
    }

    // 24. Emergency Blood SOS & Medical Cell (Paginated)
    if (pathname === '/api/blood' && method === 'GET') {
      return sendList(res, dbStore.getBloodRequests(), urlObj);
    }
    if (pathname === '/api/blood' && method === 'POST') {
      const body = await parseJsonBody(req);
      const created = dbStore.addBloodRequest({
        patient_name: body.patient_name || 'দলীয় কর্মী',
        blood_group: body.blood_group || 'O+',
        bags_needed: Number(body.bags_needed) || 1,
        hospital_name: body.hospital_name || 'সদর হাসপাতাল',
        district_bn: body.district_bn || 'ঢাকা',
        union_bn: body.union_bn,
        contact_phone: body.contact_phone || '01711000001',
        requester_name: body.requester_name || 'মাঠ কর্মী',
        urgency: body.urgency || 'CRITICAL',
        is_injured_cadre: Boolean(body.is_injured_cadre),
        injury_note: body.injury_note
      });
      if (body.requester_id) {
        dbStore.awardPoints({
          cadre_id: body.requester_id,
          cadre_name: body.requester_name,
          action_type: 'BLOOD_SOS',
          description_bn: `জরুরি ${created.blood_group} রক্ত সহায়তা অ্যালার্ট (${created.hospital_name})`,
          reference_id: created.id,
          verified_by: 'মেডিকেল সেল'
        });
        saveCadresToDisk();
        savePointsToDisk();
      }
      dbStore.addNotification({
        target_user_id: 'ALL',
        title_bn: `🩸 জরুরি ${created.blood_group} রক্তের প্রয়োজন!`,
        body_bn: `${created.patient_name} — ${created.hospital_name}, ${created.district_bn} (${created.contact_phone})`,
        category: 'EMERGENCY',
        sender_id: body.requester_id,
        sender_name: created.requester_name,
        link_tab: 'party_ops',
        link_id: created.id
      });
      saveNotificationsToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/blood/') && (method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.updateBloodStatus(id, body.status || 'FULFILLED');
      if (!updated) return sendJson(res, 404, { success: false, error: 'রিকোয়েস্ট পাওয়া যায়নি।' });
      return sendJson(res, 200, { success: true, data: updated });
    }

    // 25. QR Event Attendance & Merit Leaderboard (with Optional GPS Geofencing!)
    if (pathname === '/api/events' && method === 'GET') {
      return sendList(res, dbStore.getPartyEvents(), urlObj);
    }
    if (pathname === '/api/events' && method === 'POST') {
      const body = await parseJsonBody(req);
      const radiusM = body.geofence_radius_m ? Number(body.geofence_radius_m) : 0;
      const created = dbStore.createPartyEvent({
        title_bn: body.title_bn || 'সাংগঠনিক প্রস্তুতি সভা',
        event_type: body.event_type || 'MEETING',
        unit_name_bn: body.unit_name_bn || 'কেন্দ্রীয় ইউনিট',
        organizer_name: body.organizer_name || 'নেতা',
        scheduled_at: body.scheduled_at || 'আজ বিকাল ৪:০০',
        latitude: body.latitude !== undefined ? Number(body.latitude) : undefined,
        longitude: body.longitude !== undefined ? Number(body.longitude) : undefined,
        geofence_radius_m: radiusM > 0 ? radiusM : undefined,
        points_reward: Number(body.points_reward) || 50
      });
      saveEventsToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname === '/api/events/checkin' && method === 'POST') {
      const body = await parseJsonBody(req);
      const codeOrId = String(body.event_code || body.event_id || '').trim();
      const targetEvt = dbStore
        .getPartyEvents()
        .find((e) => e.id === codeOrId || e.event_code.toUpperCase() === codeOrId.toUpperCase());
      if (!targetEvt) {
        return sendJson(res, 404, { success: false, error: 'সঠিক ইভেন্ট QR কোড পাওয়া যায়নি।' });
      }

      let distMeters: number | undefined;
      if (
        targetEvt.geofence_radius_m &&
        targetEvt.geofence_radius_m > 0 &&
        typeof targetEvt.latitude === 'number' &&
        typeof targetEvt.longitude === 'number'
      ) {
        const lat = Number(body.latitude);
        const lng = Number(body.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || body.gps_verified === false) {
          return sendJson(res, 403, {
            success: false,
            error: `📍 জিওফেন্সিং সক্রিয় (${targetEvt.geofence_radius_m} মিটার): এই কর্মসূচিতে হাজিরা দিতে আপনার ফোনের লাইভ GPS লোকেশন চালু থাকতে হবে।`
          });
        }
        distMeters = Math.round(haversineMeters(targetEvt.latitude, targetEvt.longitude, lat, lng));
        if (distMeters > targetEvt.geofence_radius_m) {
          return sendJson(res, 403, {
            success: false,
            error: `🚫 আপনি কর্মসূচির নির্ধারিত স্থান থেকে ${distMeters} মিটার দূরে আছেন (অনুমোদিত সীমা: ${targetEvt.geofence_radius_m} মিটার)। অনুগ্রহ করে সরাসরি মিটিং/সমাবেশের স্থানে গিয়ে হাজিরা দিন।`
          });
        }
      }

      const updated = dbStore.checkInEvent(codeOrId, {
        cadre_id: body.cadre_id || 'user-007',
        cadre_name: body.cadre_name || 'কর্মী',
        unit_name_bn: body.unit_name_bn || 'মাঠ ইউনিট',
        gps_verified: body.gps_verified ?? true,
        distance_meters: distMeters
      });
      if (!updated) return sendJson(res, 404, { success: false, error: 'সঠিক ইভেন্ট QR কোড পাওয়া যায়নি।' });
      saveEventsToDisk();
      saveCadresToDisk();
      savePointsToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    // 26. Campaign Poster Templates (Controlled by Web Admin)
    if (pathname === '/api/posters' && method === 'GET') {
      return sendList(res, dbStore.getPosterTemplates(), urlObj);
    }
    if (pathname === '/api/posters' && method === 'POST') {
      const body = await parseJsonBody(req);
      const created = dbStore.addPosterTemplate({
        title_bn: body.title_bn || 'দলীয় প্রচারণা পোস্টার',
        category: body.category || 'ELECTION',
        slogan_bn: body.slogan_bn || 'পরিবর্তনের পক্ষে ঐক্যবদ্ধ হোন!',
        leader_line_bn: body.leader_line_bn || 'কেন্দ্রীয় প্রচার সেল',
        accent_color: body.accent_color || '#10b981',
        bg_color: body.bg_color || '#064e3b',
        is_active: true
      });
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/posters/') && pathname.endsWith('/toggle') && method === 'POST') {
      const id = pathname.split('/')[3];
      const updated = dbStore.togglePosterTemplate(id);
      if (!updated) return sendJson(res, 404, { success: false, error: 'টেমপ্লেট পাওয়া যায়নি।' });
      return sendJson(res, 200, { success: true, data: updated });
    }

    // 27. Door-to-Door Public Opinion & Swing Voter Survey (Paginated)
    if (pathname === '/api/surveys' && method === 'GET') {
      return sendList(res, dbStore.getVoterSurveys(), urlObj);
    }
    if (pathname === '/api/surveys' && method === 'POST') {
      const body = await parseJsonBody(req);
      const created = dbStore.addVoterSurvey({
        surveyor_id: body.surveyor_id || 'user-007',
        surveyor_name: body.surveyor_name || 'মাঠ কর্মী',
        district_bn: body.district_bn || 'ঢাকা',
        upazila_bn: body.upazila_bn || 'সাভার',
        union_bn: body.union_bn || 'তেঁতুলঝোড়া ইউনিয়ন',
        village_bn: body.village_bn || 'পূর্বপাড়া',
        voter_age_group: body.voter_age_group || '18-30',
        sentiment: body.sentiment || 'STRONG_SUPPORTER',
        top_issue_bn: body.top_issue_bn || 'দ্রব্যমূল্য ও কর্মসংস্থান',
        notes: body.notes
      });
      saveCadresToDisk();
      savePointsToDisk();
      savePostsToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }

    // 28. Party Contribution & Points Activity Ledger (Paginated + Single-Pass Stats Map — Zero N+1!)
    if (pathname === '/api/points' && method === 'GET') {
      const cadreId = urlObj.searchParams.get('cadreId') || undefined;
      const list = dbStore.getPointActivities(cadreId);
      const statsMap = dbStore.getPointStatsByCadreMap();
      return sendList(res, list, urlObj, { statsMap });
    }

    if (pathname === '/api/points/award' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.cadre_id || !body.description_bn) {
        return sendJson(res, 400, { success: false, error: 'কর্মী আইডি ও কাজের বিবরণ আবশ্যক।' });
      }
      const actionType = body.action_type || 'ADMIN_BONUS';
      // Admin bonus requires rank >= 3 if Bearer token is present
      if (actionType === 'ADMIN_BONUS' && authToken && (ROLE_RANK[authToken.role] ?? 0) < 3) {
        return sendJson(res, 403, { success: false, error: 'বিশেষ পয়েন্ট প্রদানের অনুমতি শুধুমাত্র নেতা ও অ্যাডমিনিস্ট্রেশনের।' });
      }
      const safePts = Math.max(-500, Math.min(500, Number(body.points) || 25));
      const entry = dbStore.awardPoints({
        cadre_id: body.cadre_id,
        cadre_name: body.cadre_name,
        action_type: actionType,
        points: safePts,
        title_bn: body.title_bn,
        description_bn: body.description_bn,
        reference_id: body.reference_id,
        verified_by: body.verified_by || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'
      });
      if (!entry) {
        return sendJson(res, 400, { success: false, error: 'পয়েন্ট যুক্ত করা যায়নি।' });
      }
      saveCadresToDisk();
      savePointsToDisk();
      dbStore.addNotification({
        target_user_id: body.cadre_id,
        title_bn: `🏅 আপনি +${entry.points} দলীয় পয়েন্ট পেয়েছেন!`,
        body_bn: `${entry.description_bn} (যাচাইকারী: ${entry.verified_by || 'অ্যাডমিন'})`,
        category: 'POINTS',
        link_tab: 'profile',
        link_id: entry.id
      });
      saveNotificationsToDisk();
      sendExpoPush(body.cadre_id, `🏅 +${entry.points} পয়েন্ট অর্জিত!`, entry.description_bn);
      const updatedUser = dbStore.getUserById(body.cadre_id);
      return sendJson(res, 201, {
        success: true,
        message: `${entry.points} পয়েন্ট সফলভাবে যুক্ত হয়েছে!`,
        data: { entry, user: updatedUser }
      });
    }

    // =========================================================================
    // 29. DAILY CADRE MISSIONS (Paginated + Auto Points + Push)
    // =========================================================================
    if (pathname === '/api/missions' && method === 'GET') {
      const wing = urlObj.searchParams.get('wing') || undefined;
      let list = dbStore.getDailyMissions();
      if (wing && wing !== 'ALL') {
        list = list.filter((m) => m.target_wing === 'ALL' || m.target_wing === wing);
      }
      return sendList(res, list, urlObj);
    }
    if (pathname === '/api/missions' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn) return sendJson(res, 400, { success: false, error: 'মিশনের শিরোনাম আবশ্যক।' });
      const created = dbStore.createDailyMission({
        title_bn: body.title_bn,
        description_bn: body.description_bn || body.title_bn,
        target_wing: body.target_wing || 'ALL',
        target_district: body.target_district,
        points_reward: Number(body.points_reward) || 35,
        deadline_bn: body.deadline_bn || 'আজ রাত ১০:০০',
        created_by_name: body.created_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'
      });
      saveNotificationsToDisk();
      sendExpoPush('ALL', `🎯 নতুন মিশন (+${created.points_reward} পয়েন্ট)`, created.title_bn);
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/missions/') && pathname.endsWith('/complete') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.completeDailyMission(
        id,
        authToken?.sub || body.cadre_id || 'user-007',
        body.cadre_name,
        body.proof_note
      );
      if (!updated) return sendJson(res, 404, { success: false, error: 'মিশন পাওয়া যায়নি।' });
      saveCadresToDisk();
      savePointsToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    // =========================================================================
    // 30. RAPID FACT-CHECK & RUMOR-BUSTER FEED (Paginated)
    // =========================================================================
    if (pathname === '/api/fact-checks' && method === 'GET') {
      return sendList(res, dbStore.getFactChecks(), urlObj);
    }
    if (pathname === '/api/fact-checks' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.rumor_claim_bn) return sendJson(res, 400, { success: false, error: 'গুজবের বিবরণ আবশ্যক।' });
      const created = dbStore.addFactCheck({
        rumor_claim_bn: body.rumor_claim_bn,
        verdict: body.verdict || 'FALSE_RUMOR',
        truth_explanation_bn: body.truth_explanation_bn || 'কেন্দ্রীয় মিডিয়া সেল এটি যাচাই করছে।',
        share_reply_bn: body.share_reply_bn || `⚠️ গুজব সতর্কতা: "${body.rumor_claim_bn}" — এটি যাচাইবিহীন গুজব। জয় বাংলা!`,
        source_proof_bn: body.source_proof_bn || 'বাংলাদেশ আওয়ামী লীগ মিডিয়া সেল',
        reported_by_name: body.reported_by_name
      });
      saveNotificationsToDisk();
      sendExpoPush('ALL', '🔍 গুজব সতর্কতা (সত্য জানুন)', created.rumor_claim_bn.slice(0, 80));
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/fact-checks/') && pathname.endsWith('/share') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.recordFactCheckShare(id, authToken?.sub || body.cadre_id, body.cadre_name);
      if (!updated) return sendJson(res, 404, { success: false, error: 'ফ্যাক্ট-চেক পাওয়া যায়নি।' });
      saveCadresToDisk();
      savePointsToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    // =========================================================================
    // 31. 1-MINUTE MICRO-LEARNING & QUIZ ACADEMY
    // =========================================================================
    if (pathname === '/api/learning' && method === 'GET') {
      return sendList(res, dbStore.getLearningModules(), urlObj);
    }
    if (pathname === '/api/learning' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn || !body.summary_bn || !body.quiz_question_bn) {
        return sendJson(res, 400, { success: false, error: 'শিরোনাম, সারসংক্ষেপ ও কুইজ প্রশ্ন আবশ্যক।' });
      }
      const newMod = {
        id: `learn-${Date.now()}`,
        title_bn: String(body.title_bn).trim(),
        category_bn: String(body.category_bn || 'দলীয় প্রশিক্ষণ').trim(),
        duration_bn: String(body.duration_bn || '৫ মিনিট').trim(),
        summary_bn: String(body.summary_bn).trim(),
        key_points_bn: Array.isArray(body.key_points_bn)
          ? body.key_points_bn.map((x: any) => String(x).trim()).filter(Boolean)
          : String(body.key_points_bn || '').split('\n').map((x) => x.trim()).filter(Boolean),
        quiz_question_bn: String(body.quiz_question_bn).trim(),
        quiz_options_bn: Array.isArray(body.quiz_options_bn)
          ? body.quiz_options_bn.map((x: any) => String(x).trim()).filter(Boolean)
          : ['সঠিক', 'ভুল'],
        correct_option_idx: Number(body.correct_option_idx) || 0,
        points_reward: Number(body.points_reward) || 30,
        completed_by_ids: []
      };
      dbStore.learningModules.unshift(newMod);
      saveLearningToDisk();
      return sendJson(res, 201, { success: true, data: newMod });
    }
    if (pathname.startsWith('/api/learning/') && !pathname.endsWith('/quiz') && method === 'DELETE') {
      const modId = pathname.split('/')[3];
      const before = dbStore.learningModules.length;
      dbStore.learningModules = dbStore.learningModules.filter((m) => m.id !== modId);
      if (dbStore.learningModules.length === before) {
        return sendJson(res, 404, { success: false, error: 'মডিউল পাওয়া যায়নি।' });
      }
      saveLearningToDisk();
      return sendJson(res, 200, { success: true, message: 'প্রশিক্ষণ মডিউল মুছে ফেলা হয়েছে।' });
    }
    if (pathname.startsWith('/api/learning/') && pathname.endsWith('/quiz') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const resQuiz = dbStore.completeLearningQuiz(
        id,
        authToken?.sub || body.cadre_id || 'user-007',
        body.cadre_name,
        Number(body.selected_idx)
      );
      if (!resQuiz.module) return sendJson(res, 404, { success: false, error: 'প্রশিক্ষণ মডিউল পাওয়া যায়নি।' });
      if (resQuiz.passed) {
        saveCadresToDisk();
        savePointsToDisk();
      }
      return sendJson(res, 200, { success: true, data: resQuiz });
    }

    // =========================================================================
    // 32. DETAINED / INJURED CADRE FAMILY WELFARE & COURT REMINDERS
    // =========================================================================
    if (pathname === '/api/welfare' && method === 'GET') {
      return sendList(res, dbStore.getWelfareCases(), urlObj);
    }
    if (pathname === '/api/welfare' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.cadre_name) return sendJson(res, 400, { success: false, error: 'কর্মীর নাম আবশ্যক।' });
      const created = dbStore.addWelfareCase({
        cadre_name: body.cadre_name,
        wing: sanitizeWing(body.wing),
        unit_name_bn: body.unit_name_bn || 'মাঠ ইউনিট',
        case_type: body.case_type || 'JAILED_POLITICAL',
        fir_case_no: body.fir_case_no,
        next_court_date: body.next_court_date,
        assigned_lawyer_bn: body.assigned_lawyer_bn,
        lawyer_phone: body.lawyer_phone,
        monthly_stipend_bdt: Number(body.monthly_stipend_bdt) || 10000,
        family_contact_phone: body.family_contact_phone || '01711000001',
        status: body.status || 'URGENT_COURT',
        notes_bn: body.notes_bn
      });
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/welfare/') && (method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.updateWelfareStatus(id, body.status || 'RESOLVED');
      if (!updated) return sendJson(res, 404, { success: false, error: 'কল্যাণ কেস পাওয়া যায়নি।' });
      return sendJson(res, 200, { success: true, data: updated });
    }

    // =========================================================================
    // 33. ELECTION DAY BOOTH FAMILY VOTER TURNOUT CHECKLIST
    // =========================================================================
    if (pathname === '/api/booth-families' && method === 'GET') {
      const cadreId = urlObj.searchParams.get('cadreId') || undefined;
      return sendList(res, dbStore.getBoothFamilies(cadreId), urlObj);
    }
    if (pathname === '/api/booth-families' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.head_name) return sendJson(res, 400, { success: false, error: 'পরিবারের প্রধানের নাম আবশ্যক।' });
      const created = dbStore.addBoothFamily({
        head_name: body.head_name,
        phone: body.phone || '01700000000',
        ward_village_bn: body.ward_village_bn || 'ওয়ার্ড ইউনিট',
        booth_name_bn: body.booth_name_bn || 'নির্ধারিত ভোটকেন্দ্র',
        voter_count: Number(body.voter_count) || 4,
        voted_status: body.voted_status || 'NOT_YET',
        assigned_cadre_id: authToken?.sub || body.assigned_cadre_id || 'user-007'
      });
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/booth-families/') && (method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.updateBoothFamilyStatus(id, body.voted_status || 'VOTED');
      if (!updated) return sendJson(res, 404, { success: false, error: 'পরিবার পাওয়া যায়নি।' });
      return sendJson(res, 200, { success: true, data: updated });
    }

    // =========================================================================
    // 34. REAL-TIME FACEBOOK-STYLE NOTIFICATION INBOX & EXPO PUSH REGISTRATION
    // =========================================================================
    if (pathname === '/api/notifications' && method === 'GET') {
      const userId = urlObj.searchParams.get('userId') || authToken?.sub || undefined;
      const list = dbStore.getNotificationsForUser(userId);
      const unreadCount = list.filter((n) => !n.is_read).length;
      return sendList(res, list, urlObj, { unread_count: unreadCount });
    }
    if (pathname === '/api/notifications/read' && method === 'POST') {
      const body = await parseJsonBody(req);
      const uid = authToken?.sub || body.user_id || undefined;
      if (body.id) {
        dbStore.markNotificationRead(body.id, uid);
        saveNotificationsToDisk();
      }
      return sendJson(res, 200, { success: true });
    }
    if (pathname === '/api/notifications/read-all' && method === 'POST') {
      const body = await parseJsonBody(req);
      const uid = authToken?.sub || body.user_id;
      if (uid) {
        const count = dbStore.markAllNotificationsRead(uid);
        saveNotificationsToDisk();
        return sendJson(res, 200, { success: true, data: { marked_read: count } });
      }
      return sendJson(res, 400, { success: false, error: 'user_id আবশ্যক।' });
    }
    if (pathname === '/api/push-token' && method === 'POST') {
      const body = await parseJsonBody(req);
      const uid = authToken?.sub || body.user_id;
      if (uid && body.expo_push_token) {
        dbStore.pushTokens[uid] = body.expo_push_token;
      }
      return sendJson(res, 200, { success: true });
    }

    // =========================================================================
    // 35. WEBRTC LIVE VOICE CALL SIGNALING RELAY (STRICT UNION/UPAZILA SECURITY!)
    // =========================================================================
    if (pathname === '/api/rtc/signal' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.to_user_id || !body.signal) {
        return sendJson(res, 400, { success: false, error: 'Invalid RTC signal' });
      }
      const fromId = authToken?.sub || body.from_user_id;
      const fromUser = fromId ? dbStore.getUserById(fromId) : undefined;
      const toUser = dbStore.getUserById(body.to_user_id);
      if (fromUser && toUser) {
        const sigType = body.signal?.type;
        const forward = canCommunicate(fromUser, toUser);
        const reverse = canCommunicate(toUser, fromUser);
        // Initiating a call (CALL_INVITE) requires caller -> callee permission;
        // Answering / ending an incoming call from a superior is allowed if reverse is permitted.
        if (sigType === 'CALL_INVITE' || !sigType) {
          if (!forward.allowed) {
            return sendJson(res, 403, { success: false, error: forward.reason });
          }
        } else if (!forward.allowed && !reverse.allowed) {
          return sendJson(res, 403, { success: false, error: forward.reason });
        }
      }
      const list = rtcSignalInbox.get(body.to_user_id) || [];
      const fromName = fromUser?.full_name || body.from_name || 'নেতা';
      list.push({
        from_user_id: fromId,
        from_name: fromName,
        from_phone: fromUser?.phone || body.from_phone || '',
        call_type: body.call_type || 'DIRECT',
        signal: body.signal,
        at: Date.now()
      });
      rtcSignalInbox.set(body.to_user_id, list.slice(-20));
      if (body.signal?.type === 'CALL_INVITE') {
        const callLabel = body.call_type === 'GROUP' ? 'গ্রুপ কনফারেন্স কল' : 'ভয়েস কল';
        dbStore.addNotification({
          target_user_id: body.to_user_id,
          title_bn: `📞 ${fromName} আপনাকে ${callLabel} করেছেন`,
          body_bn: 'কল রিসিভ করতে বা ফিরতি কল করতে এখানে ট্যাপ করুন।',
          category: 'MESSAGE',
          sender_id: fromId,
          sender_name: fromName,
          link_tab: 'comms',
          link_id: fromId
        });
        saveNotificationsToDisk();
        sendExpoPush(body.to_user_id, `📞 ইনকামিং ${callLabel}`, `${fromName} আপনাকে কল করছেন`);
      }
      return sendJson(res, 200, { success: true });
    }
    if (pathname === '/api/rtc/signal' && method === 'GET') {
      const uid = urlObj.searchParams.get('userId') || authToken?.sub || '';
      const msgs = rtcSignalInbox.get(uid) || [];
      rtcSignalInbox.set(uid, []);
      return sendJson(res, 200, { success: true, data: msgs });
    }

    // =========================================================================
    // 36. OFFICIAL v1.0.0 EVERYDAY COMMUNITY, POLLS, NOTICES, AID, CALENDAR, JOBS, LEADERBOARD, WISHES
    // =========================================================================
    if (pathname === '/api/polls' && method === 'GET') {
      return sendList(res, dbStore.getPolls(), urlObj);
    }
    if (pathname === '/api/polls' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.question_bn || !Array.isArray(body.options_bn) || body.options_bn.length < 2) {
        return sendJson(res, 400, { success: false, error: 'পোলের প্রশ্ন ও কমপক্ষে ২টি অপশন আবশ্যক।' });
      }
      const created = dbStore.createPoll({
        question_bn: body.question_bn,
        scope_bn: body.scope_bn || 'সারাদেশ • সকল কর্মী',
        options_bn: body.options_bn.map((o: any) => String(o).trim()).filter(Boolean),
        created_by_name: body.created_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'
      });
      saveNotificationsToDisk();
      saveCommunityToDisk();
      sendExpoPush('ALL', '🗳️ নতুন দলীয় মতামত পোল', created.question_bn.slice(0, 80));
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/polls/') && pathname.endsWith('/vote') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.votePoll(
        id,
        authToken?.sub || body.user_id || 'user-007',
        body.user_name,
        Number(body.option_idx)
      );
      if (!updated) return sendJson(res, 404, { success: false, error: 'পোল পাওয়া যায়নি।' });
      saveCadresToDisk();
      savePointsToDisk();
      saveCommunityToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    if (pathname === '/api/notices' && method === 'GET') {
      return sendList(res, dbStore.getNotices(), urlObj);
    }
    if (pathname === '/api/notices' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn || !body.full_body_bn) {
        return sendJson(res, 400, { success: false, error: 'শিরোনাম ও বিস্তারিত বিবরণ আবশ্যক।' });
      }
      const created = dbStore.addNotice({
        title_bn: body.title_bn,
        category: body.category || 'PRESS_RELEASE',
        summary_bn: body.summary_bn || body.full_body_bn.slice(0, 100),
        full_body_bn: body.full_body_bn,
        issued_by_bn: body.issued_by_bn || 'কেন্দ্রীয় দপ্তর সেল'
      });
      saveNotificationsToDisk();
      saveCommunityToDisk();
      sendExpoPush('ALL', `📚 নতুন বিজ্ঞপ্তি`, created.title_bn.slice(0, 80));
      return sendJson(res, 201, { success: true, data: created });
    }

    if (pathname === '/api/aid' && method === 'GET') {
      return sendList(res, dbStore.getAidRequests(), urlObj);
    }
    if (pathname === '/api/aid' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.description_bn) {
        return sendJson(res, 400, { success: false, error: 'সহায়তার বিবরণ আবশ্যক।' });
      }
      const created = dbStore.addAidRequest({
        applicant_id: authToken?.sub || body.applicant_id || 'user-007',
        applicant_name: body.applicant_name || 'মাঠ কর্মী',
        applicant_phone: body.applicant_phone || '01711000007',
        unit_name_bn: body.unit_name_bn || 'মাঠ ইউনিট',
        aid_type: body.aid_type || 'MEDICAL_EMERGENCY',
        amount_needed_bdt: Number(body.amount_needed_bdt) || 5000,
        description_bn: body.description_bn
      });
      saveNotificationsToDisk();
      saveCommunityToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/aid/') && (method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.updateAidStatus(id, body.status || 'APPROVED');
      if (!updated) return sendJson(res, 404, { success: false, error: 'আবেদন পাওয়া যায়নি।' });
      saveNotificationsToDisk();
      saveCommunityToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    if (pathname === '/api/calendar' && method === 'GET') {
      return sendList(res, dbStore.getCalendarEvents(), urlObj);
    }
    if (pathname === '/api/calendar' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn || !body.date_bn) {
        return sendJson(res, 400, { success: false, error: 'কর্মসূচির নাম ও তারিখ আবশ্যক।' });
      }
      const created = dbStore.addCalendarEvent({
        title_bn: body.title_bn,
        date_bn: body.date_bn,
        time_bn: body.time_bn || 'সকাল ১০:০০',
        location_bn: body.location_bn || 'সকল ওয়ার্ড ও ইউনিয়ন কার্যালয়',
        event_kind: body.event_kind || 'PARTY_MEETING',
        description_bn: body.description_bn || body.title_bn
      });
      saveNotificationsToDisk();
      saveCommunityToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }
    if (pathname.startsWith('/api/calendar/') && pathname.endsWith('/rsvp') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.toggleCalendarRsvp(
        id,
        authToken?.sub || body.user_id || 'user-007',
        body.user_name
      );
      if (!updated) return sendJson(res, 404, { success: false, error: 'ইভেন্ট পাওয়া যায়নি।' });
      saveCadresToDisk();
      savePointsToDisk();
      saveCommunityToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    if (pathname === '/api/opportunities' && method === 'GET') {
      return sendList(res, dbStore.getYouthOpportunities(), urlObj);
    }
    if (pathname === '/api/opportunities' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn) return sendJson(res, 400, { success: false, error: 'শিরোনাম আবশ্যক।' });
      const created = dbStore.addYouthOpportunity({
        title_bn: body.title_bn,
        category: body.category || 'IT_SKILL_TRAINING',
        organization_bn: body.organization_bn || 'যুব ও ছাত্রলীগ সহায়তা সেল',
        deadline_bn: body.deadline_bn || 'চলমান',
        details_bn: body.details_bn || body.title_bn,
        contact_or_link: body.contact_or_link || '01711000001'
      });
      saveCommunityToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }

    if (pathname === '/api/leaderboard' && method === 'GET') {
      const district = urlObj.searchParams.get('district') || undefined;
      return sendJson(res, 200, {
        success: true,
        data: dbStore.getLeaderboard(district)
      });
    }

    if (pathname === '/api/citizen-hub' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        data: {
          directory: dbStore.getLocalDirectory(),
          guides: dbStore.getCitizenGuides()
        }
      });
    }

    if (pathname === '/api/wishes' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.target_user_id) {
        return sendJson(res, 400, { success: false, error: 'প্রাপক আবশ্যক।' });
      }
      const fromId = authToken?.sub || body.from_user_id || 'user-007';
      const fromName = body.from_name || 'সহযোদ্ধা';
      const isMemorial = body.wish_type === 'MEMORIAL';
      const title = isMemorial
        ? `🤲 দোয়া ও শোকবার্তা — ${fromName}`
        : `🎂 জন্মদিনের শুভেচ্ছা — ${fromName}`;
      const msg =
        body.message_bn ||
        (isMemorial
          ? 'প্রয়াত নেতার রুহের মাগফিরাত কামনা করছি ও পরিবারের প্রতি গভীর সমবেদনা।'
          : 'শুভ জন্মদিন সহযোদ্ধা! আপনার সুস্থতা, দীর্ঘায়ু ও সাংগঠনিক সাফল্য কামনা করছি। জয় বাংলা!');
      const noti = dbStore.addNotification({
        target_user_id: body.target_user_id,
        title_bn: title,
        body_bn: msg,
        category: 'GENERAL',
        sender_id: fromId,
        sender_name: fromName,
        link_tab: 'comms',
        link_id: fromId
      });
      saveNotificationsToDisk();
      sendExpoPush(body.target_user_id, title, msg);
      return sendJson(res, 201, { success: true, data: noti });
    }

    // =========================================================================
    // 37. ZERO-TRUST PRIVACY SETTINGS, REMOTE KILL-SWITCH WIPE, DURESS PIN & AUDIT LOGS
    // =========================================================================
    if (pathname.startsWith('/api/cadres/') && pathname.endsWith('/privacy') && (method === 'PUT' || method === 'POST' || method === 'PATCH')) {
      const id = pathname.split('/')[3];
      const user = dbStore.getUserById(id);
      if (!user) return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      if (authToken && authToken.sub !== id && (ROLE_RANK[authToken.role] ?? 0) < 4) {
        return sendJson(res, 403, { success: false, error: 'অন্যের প্রাইভেসি সেটিংস পরিবর্তনের অনুমতি নেই।' });
      }
      const body = await parseJsonBody(req);
      if (typeof body.hide_phone === 'boolean') user.hide_phone = body.hide_phone;
      if (body.disappearing_msg_hours === 0 || body.disappearing_msg_hours === 24 || body.disappearing_msg_hours === 168) {
        user.disappearing_msg_hours = body.disappearing_msg_hours;
      }
      saveCadresToDisk();
      dbStore.addAuditLog({
        actor_id: authToken?.sub || id,
        actor_name: user.full_name,
        actor_role: user.role,
        action: 'PRIVACY_UPDATED',
        target_id: id,
        target_label_bn: `ফোন গোপন: ${user.hide_phone ? 'চালু' : 'বন্ধ'} • অটো-ডিলিট: ${user.disappearing_msg_hours || 0} ঘণ্টা`,
        ip_address: ip,
        severity: 'INFO'
      });
      saveAuditLogsToDisk();
      return sendJson(res, 200, { success: true, data: user });
    }

    if (pathname === '/api/security/session-status' && method === 'GET') {
      // Note: Revoked tokens were already caught above and returned 401 { wiped: true }!
      if (!authToken) {
        return sendJson(res, 200, { success: true, data: { active: true, wiped: false, authenticated: false } });
      }
      return sendJson(res, 200, {
        success: true,
        data: { active: true, wiped: false, authenticated: true, user_id: authToken.sub }
      });
    }

    if (pathname === '/api/security/revoke-device' && method === 'POST') {
      const body = await parseJsonBody(req);
      const targetId = body.target_user_id;
      const actorId = authToken?.sub || body.actor_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const target = targetId ? dbStore.getUserById(targetId) : undefined;
      if (!target) return sendJson(res, 404, { success: false, error: 'কর্মী পাওয়া যায়নি।' });
      if (actor && actor.id !== target.id && (ROLE_RANK[actor.role] ?? 0) < 4) {
        return sendJson(res, 403, { success: false, error: 'রিমোট ডিভাইস ওয়াইপ করার অনুমতি শুধুমাত্র উপজেলা/জেলা/কেন্দ্রীয় অ্যাডমিনের।' });
      }
      const revokedAt = dbStore.revokeUserSessions(target.id);
      saveRevokedToDisk();
      saveCadresToDisk();
      dbStore.addAuditLog({
        actor_id: actor?.id || actorId,
        actor_name: actor?.full_name || 'অ্যাডমিন',
        actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
        action: 'REMOTE_DEVICE_WIPE',
        target_id: target.id,
        target_label_bn: `${target.full_name} (${target.unit_name_bn || ''}) — কারণ: ${body.reason_bn || 'জরুরি নিরাপত্তা লক/ফোন জব্দ'}`,
        ip_address: ip,
        severity: 'CRITICAL'
      });
      saveAuditLogsToDisk();
      dbStore.addNotification({
        target_user_id: 'user-001',
        title_bn: `🔴 রিমোট ডিভাইস ওয়াইপ সক্রিয় — ${target.full_name}`,
        body_bn: `${actor?.full_name || 'অ্যাডমিন'} রিমোটলি এই কর্মীর সকল ডিভাইস সেশন বাতিল করেছেন। কারণ: ${body.reason_bn || 'জরুরি নিরাপত্তা'}`,
        category: 'EMERGENCY',
        sender_id: actor?.id,
        sender_name: actor?.full_name || 'অ্যাডমিন',
        link_tab: 'security_audit'
      });
      saveNotificationsToDisk();
      return sendJson(res, 200, {
        success: true,
        message: `${target.full_name}-এর সকল ডিভাইস সেশন রিমোটলি বাতিল ও ওয়াইপ কমান্ড জারি হয়েছে!`,
        data: { target_user_id: target.id, revoked_at: revokedAt }
      });
    }

    if (pathname === '/api/security/duress-alert' && method === 'POST') {
      const body = await parseJsonBody(req);
      const userId = authToken?.sub || body.user_id || 'user-007';
      const user = dbStore.getUserById(userId);
      // Immediately revoke the compromised phone's token too!
      if (user) {
        dbStore.revokeUserSessions(user.id);
        saveRevokedToDisk();
        saveCadresToDisk();
      }
      const lat = Number(body.latitude) || 23.8103;
      const lng = Number(body.longitude) || 90.4125;
      const sos = dbStore.addSosAlert({
        cadre_id: userId,
        cadre_name: user?.full_name || body.user_name || 'মাঠ কর্মী',
        cadre_phone: user?.phone || '',
        unit_name_bn: user?.unit_name_bn || 'মাঠ ইউনিট',
        district_name_bn: user?.district_name_bn,
        upazila_name_bn: user?.upazila_name_bn,
        union_name_bn: user?.union_name_bn,
        message_bn: '⚠️ ডিকয়/ডুরেস পিন ব্যবহার করা হয়েছে — ফোন জব্দ বা জোরপূর্বক আনলকের আশঙ্কা! লোকাল ডেটা ওয়াইপ করা হয়েছে।',
        latitude: lat,
        longitude: lng
      });
      saveSosToDisk();
      dbStore.addAuditLog({
        actor_id: userId,
        actor_name: user?.full_name || body.user_name || 'মাঠ কর্মী',
        actor_role: user?.role || 'CADRE_VILLAGE',
        action: 'DURESS_PIN_TRIGGERED',
        target_id: userId,
        target_label_bn: `জরুরি ডিকয় পিন অ্যালার্ট • GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        ip_address: ip,
        severity: 'CRITICAL'
      });
      saveAuditLogsToDisk();
      const targets = Array.from(new Set([user?.supervisor_id, 'user-001'].filter(Boolean))) as string[];
      for (const tid of targets) {
        dbStore.addNotification({
          target_user_id: tid,
          title_bn: `🚨 গোপন ডুরেস পিন অ্যালার্ট — ${user?.full_name || 'কর্মী'}`,
          body_bn: `ফোন জব্দ বা চাপে ডিকয় পিন দেওয়া হয়েছে! সেশন ওয়াইপ করা হয়েছে • GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          category: 'EMERGENCY',
          sender_id: userId,
          sender_name: user?.full_name || 'কর্মী',
          link_tab: 'security_audit',
          link_id: sos.id
        });
        sendExpoPush(tid, `🚨 ডুরেস পিন SOS: ${user?.full_name || 'কর্মী'}`, 'ফোন জব্দ/বিপদের আশঙ্কা — অবিলম্বে খোঁজ নিন!');
      }
      saveNotificationsToDisk();
      return sendJson(res, 200, { success: true, data: { wiped: true, sos_id: sos.id } });
    }

    if (pathname === '/api/security/audit-logs' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      if (requesterId) {
        const viewer = dbStore.getUserById(requesterId);
        if (viewer && (ROLE_RANK[viewer.role] ?? 0) < 5) {
          return sendJson(res, 403, {
            success: false,
            error: '🔒 সিকিউরিটি অডিট লগ দেখার অনুমতি শুধুমাত্র জেলা, বিভাগীয় ও কেন্দ্রীয় অ্যাডমিনের।'
          });
        }
      }
      return sendList(res, dbStore.getAuditLogs(), urlObj);
    }

    // =========================================================================
    // 38. DETENTION, JAIL, REMAND & REPEAT-ARREST REGISTRY (STRICT ROLE SCOPING!)
    // =========================================================================
    if (pathname === '/api/detentions' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      let list = dbStore.getDetentionRecords();

      if (viewer) {
        list = list
          .filter((rec) => canViewDetentionRecord(viewer, rec))
          .map((rec) => sanitizeDetentionForViewer(viewer, rec));
      }

      const status = urlObj.searchParams.get('status') || undefined;
      const repeatOnly = urlObj.searchParams.get('repeatOnly') === 'true';
      const mineOnly = urlObj.searchParams.get('mineOnly') === 'true';
      const reportedById = urlObj.searchParams.get('reportedById') || (mineOnly ? requesterId : undefined);
      const upcomingHearing = urlObj.searchParams.get('upcomingHearing') === 'true';
      const district = urlObj.searchParams.get('district') || undefined;
      const upazila = urlObj.searchParams.get('upazila') || undefined;
      const query = (urlObj.searchParams.get('query') || '').trim().toLowerCase();

      // Compute summary KPIs on the viewer's authorized scope BEFORE sub-filtering
      const todayMs = Date.now();
      const sevenDaysMs = todayMs + 7 * 86400 * 1000;
      const summary = {
        total_records: list.length,
        my_submissions: viewer
          ? list.filter((r) => r.reported_by_id === viewer.id || r.cadre_id === viewer.id).length
          : 0,
        currently_in_jail: list.filter((r) => r.current_status === 'IN_JAIL' || r.current_status === 'RE_ARRESTED_AT_GATE' || r.current_status === 'IN_CUSTODY_THANA').length,
        on_remand: list.filter((r) => r.current_status === 'ON_REMAND').length,
        repeat_detainees: list.filter((r) => (r.arrest_count || 1) >= 2).length,
        re_arrested_at_gate: list.filter((r) => r.current_status === 'RE_ARRESTED_AT_GATE').length,
        released_on_bail: list.filter((r) => r.current_status === 'BAIL_GRANTED_RELEASED').length,
        martyrs_count: list.filter((r) => r.current_status === 'MARTYR_DECEASED').length,
        injured_count: list.filter((r) => r.current_status === 'INJURED_MOVEMENT').length,
        upcoming_hearings_7d: list.filter((r) => {
          if (!r.next_hearing_date) return false;
          const t = Date.parse(r.next_hearing_date);
          return !Number.isNaN(t) && t >= todayMs - 86400 * 1000 && t <= sevenDaysMs;
        }).length,
        total_legal_fund_bdt: list.reduce((sum, r) => sum + (Number(r.legal_fund_disbursed_bdt) || 0), 0)
      };

      if (reportedById) {
        list = list.filter((r) => r.reported_by_id === reportedById || r.cadre_id === reportedById);
      }
      if (status && status !== 'ALL') {
        if (status === 'ALL_IN_JAIL') {
          list = list.filter((r) => r.current_status === 'IN_JAIL' || r.current_status === 'RE_ARRESTED_AT_GATE' || r.current_status === 'IN_CUSTODY_THANA');
        } else {
          list = list.filter((r) => r.current_status === status);
        }
      }
      if (repeatOnly) {
        list = list.filter((r) => (r.arrest_count || 1) >= 2);
      }
      if (upcomingHearing) {
        list = list.filter((r) => {
          if (!r.next_hearing_date) return false;
          const t = Date.parse(r.next_hearing_date);
          return !Number.isNaN(t) && t >= todayMs - 86400 * 1000 && t <= sevenDaysMs;
        });
      }
      if (district && district !== 'ALL') {
        list = list.filter((r) => areaMatches(r.district_name_bn, district));
      }
      if (upazila && upazila !== 'ALL') {
        list = list.filter((r) => areaMatches(r.upazila_name_bn, upazila));
      }
      if (query) {
        list = list.filter(
          (r) =>
            r.full_name.toLowerCase().includes(query) ||
            r.unit_name_bn.toLowerCase().includes(query) ||
            (r.current_jail_bn || '').toLowerCase().includes(query) ||
            r.episodes.some((ep) => ep.case_fir_no.toLowerCase().includes(query) || ep.thana_or_agency_bn.toLowerCase().includes(query))
        );
      }

      const kormi_leaderboard = computeKormiLeaderboard(viewer);
      return sendList(res, list, urlObj, {
        summary,
        ...(kormi_leaderboard ? { kormi_leaderboard } : {}),
      });
    }

    if (pathname === '/api/detentions' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.full_name || !body.district_name_bn || !body.thana_or_agency_bn) {
        return sendJson(res, 400, { success: false, error: 'ভুক্তভোগী কর্মীর নাম, জেলা এবং থানা/সংস্থার নাম আবশ্যক।' });
      }
      const reporterId = authToken?.sub || body.reported_by_id || 'user-007';
      const reporter = dbStore.getUserById(reporterId);
      const unitComposed = [body.union_name_bn, body.upazila_name_bn, body.district_name_bn].filter(Boolean).join(' • ');
      const created = dbStore.createDetentionRecord({
        cadre_id: body.cadre_id,
        full_name: String(body.full_name).trim(),
        designation_bn: body.designation_bn || 'দলীয় কর্মী',
        wing: sanitizeWing(body.wing),
        division_name_bn: body.division_name_bn || 'ঢাকা',
        district_name_bn: body.district_name_bn,
        upazila_name_bn: body.upazila_name_bn || '',
        union_name_bn: body.union_name_bn || '',
        village_name_bn: body.village_name_bn || '',
        unit_name_bn: body.unit_name_bn || unitComposed || body.district_name_bn,
        current_status: body.current_status || 'IN_JAIL',
        current_jail_bn: body.jail_name_bn || body.current_jail_bn || '',
        next_hearing_date: body.next_hearing_date || undefined,
        assigned_lawyer_bn: body.assigned_lawyer_bn || '',
        lawyer_phone: body.lawyer_phone || '',
        family_contact_name: body.family_contact_name || '',
        family_contact_phone: body.family_contact_phone || '',
        legal_fund_disbursed_bdt: Number(body.legal_fund_disbursed_bdt) || 0,
        monthly_family_support_bdt: Number(body.monthly_family_support_bdt) || 0,
        photo_url: body.photo_url || undefined,
        news_url: body.news_url || undefined,
        father_name_bn: body.father_name_bn || undefined,
        age_label: body.age_label || undefined,
        reported_by_id: reporterId,
        reported_by_name: reporter?.full_name || body.reported_by_name || 'মাঠ কর্মী',
        episodes: [
          {
            episode_no: 1,
            arrested_at: body.arrested_at || new Date().toISOString().split('T')[0],
            arrest_location_bn: body.arrest_location_bn || unitComposed || body.district_name_bn,
            thana_or_agency_bn: body.thana_or_agency_bn,
            case_fir_no: body.case_fir_no || 'মামলা নং অপেক্ষমাণ',
            sections_bn: body.sections_bn || '',
            jail_name_bn: body.jail_name_bn || '',
            court_name_bn: body.court_name_bn || '',
            next_hearing_date: body.next_hearing_date || undefined,
            bail_status: body.bail_status || 'LOWER_COURT_PENDING',
            remand_days: body.remand_days ? Number(body.remand_days) : undefined,
            was_jailgate_rearrest: Boolean(body.was_jailgate_rearrest),
            medical_note_bn: body.medical_note_bn || '',
            notes_bn: body.notes_bn || ''
          }
        ]
      });
      saveDetentionsToDisk();
      dbStore.addAuditLog({
        actor_id: reporterId,
        actor_name: created.reported_by_name,
        actor_role: reporter?.role || 'CADRE_VILLAGE',
        action: 'DETENTION_CREATED',
        target_id: created.id,
        target_label_bn: `${created.full_name} (${created.unit_name_bn}) — ${created.current_status}`,
        ip_address: ip,
        severity: created.current_status === 'ON_REMAND' ? 'CRITICAL' : 'WARNING'
      });
      saveAuditLogsToDisk();
      const alertTargets = Array.from(new Set([reporter?.supervisor_id, 'user-001'].filter(Boolean))) as string[];
      for (const tid of alertTargets) {
        dbStore.addNotification({
          target_user_id: tid,
          title_bn: `🏛️ নতুন গ্রেপ্তার/কারাবন্দি রিপোর্ট — ${created.full_name}`,
          body_bn: `${created.unit_name_bn} • ${body.thana_or_agency_bn} • মামলা: ${body.case_fir_no || 'অপেক্ষমাণ'}`,
          category: 'WELFARE',
          sender_id: reporterId,
          sender_name: created.reported_by_name,
          link_tab: 'detention',
          link_id: created.id
        });
        sendExpoPush(tid, `🏛️ গ্রেপ্তার রিপোর্ট: ${created.full_name}`, `${created.unit_name_bn} • ${body.thana_or_agency_bn}`);
      }
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: 'কারাবন্দি/গ্রেপ্তার তথ্য নিরাপদে কেন্দ্রীয় লিগ্যাল সেলে নথিভুক্ত হয়েছে।',
        data: created
      });
    }

    // 38B. 1-Click "+ পুনঃগ্রেপ্তার যোগ করুন" (Add Repeat-Arrest Episode #2, #3, #4...)
    if (pathname.startsWith('/api/detentions/') && pathname.endsWith('/episode') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      if (!body.thana_or_agency_bn) {
        return sendJson(res, 400, { success: false, error: 'থানা বা সংস্থার নাম আবশ্যক।' });
      }
      const actorId = authToken?.sub || body.actor_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const nextStatus = body.current_status || (body.was_jailgate_rearrest ? 'RE_ARRESTED_AT_GATE' : 'IN_JAIL');
      const updated = dbStore.addDetentionEpisode(
        id,
        {
          arrested_at: body.arrested_at || new Date().toISOString().split('T')[0],
          arrest_location_bn: body.arrest_location_bn || 'অজ্ঞাত স্থান',
          thana_or_agency_bn: body.thana_or_agency_bn,
          case_fir_no: body.case_fir_no || 'নতুন মামলা / শ্যোন অ্যারেস্ট',
          sections_bn: body.sections_bn || '',
          jail_name_bn: body.jail_name_bn || '',
          court_name_bn: body.court_name_bn || '',
          next_hearing_date: body.next_hearing_date || undefined,
          bail_status: body.bail_status || 'LOWER_COURT_PENDING',
          remand_days: body.remand_days ? Number(body.remand_days) : undefined,
          was_jailgate_rearrest: Boolean(body.was_jailgate_rearrest),
          medical_note_bn: body.medical_note_bn || '',
          notes_bn: body.notes_bn || ''
        },
        nextStatus
      );
      if (!updated) return sendJson(res, 404, { success: false, error: 'কারাবন্দি রেকর্ড পাওয়া যায়নি।' });
      saveDetentionsToDisk();
      dbStore.addAuditLog({
        actor_id: actorId,
        actor_name: actor?.full_name || 'নেতা/অ্যাডমিন',
        actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
        action: 'DETENTION_REARREST_ADDED',
        target_id: updated.id,
        target_label_bn: `🔴 ${updated.full_name} — ${updated.arrest_count}ম বার পুনঃগ্রেপ্তার (${body.thana_or_agency_bn})`,
        ip_address: ip,
        severity: 'CRITICAL'
      });
      saveAuditLogsToDisk();
      dbStore.addNotification({
        target_user_id: 'user-001',
        title_bn: `🚨 পুনঃগ্রেপ্তার (${updated.arrest_count} বার!) — ${updated.full_name}`,
        body_bn: `${updated.unit_name_bn} • ${body.thana_or_agency_bn} • ${body.was_jailgate_rearrest ? 'জেলগেট থেকে পুনঃগ্রেপ্তার!' : body.case_fir_no || ''}`,
        category: 'EMERGENCY',
        sender_id: actorId,
        sender_name: actor?.full_name || 'লিগ্যাল সেল',
        link_tab: 'detention',
        link_id: updated.id
      });
      saveNotificationsToDisk();
      sendExpoPush('user-001', `🚨 ${updated.arrest_count}ম বার পুনঃগ্রেপ্তার: ${updated.full_name}`, body.thana_or_agency_bn);
      return sendJson(res, 200, {
        success: true,
        message: `${updated.full_name}-এর ${updated.arrest_count}ম বারের গ্রেপ্তার টাইমলাইনে যুক্ত হয়েছে!`,
        data: updated
      });
    }

    // 38C. Update Bail Status, Court Date, Jail, Lawyer & Legal Fund
    if (pathname.startsWith('/api/detentions/') && !pathname.endsWith('/episode') && (method === 'PATCH' || method === 'PUT')) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const actorId = authToken?.sub || body.actor_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const existing = dbStore.detentionRecords.find((r) => r.id === id);
      if (!existing) return sendJson(res, 404, { success: false, error: 'রেকর্ড পাওয়া যায়নি।' });
      if (actor && (ROLE_RANK[actor.role] ?? 0) < 3 && existing.reported_by_id !== actor.id) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র ইউনিয়ন/উর্ধ্বতন নেতা বা লিগ্যাল সেল এই তথ্য আপডেট করতে পারবেন।' });
      }
      const updated = dbStore.updateDetentionRecord(id, {
        full_name: body.full_name,
        designation_bn: body.designation_bn,
        wing: body.wing ? sanitizeWing(body.wing) : undefined,
        division_name_bn: body.division_name_bn,
        district_name_bn: body.district_name_bn,
        upazila_name_bn: body.upazila_name_bn,
        union_name_bn: body.union_name_bn,
        village_name_bn: body.village_name_bn,
        unit_name_bn: body.unit_name_bn,
        family_contact_name: body.family_contact_name,
        family_contact_phone: body.family_contact_phone,
        photo_url: body.photo_url,
        news_url: body.news_url,
        father_name_bn: body.father_name_bn,
        age_label: body.age_label,
        current_status: body.current_status,
        current_jail_bn: body.current_jail_bn,
        next_hearing_date: body.next_hearing_date,
        assigned_lawyer_bn: body.assigned_lawyer_bn,
        lawyer_phone: body.lawyer_phone,
        legal_fund_disbursed_bdt: body.legal_fund_disbursed_bdt !== undefined ? Number(body.legal_fund_disbursed_bdt) : undefined,
        monthly_family_support_bdt: body.monthly_family_support_bdt !== undefined ? Number(body.monthly_family_support_bdt) : undefined,
        latest_released_at: body.latest_released_at,
        latest_bail_status: body.latest_bail_status,
        latest_arrested_at: body.latest_arrested_at,
        latest_location_bn: body.latest_location_bn,
        latest_notes_bn: body.latest_notes_bn
      });
      saveDetentionsToDisk();
      dbStore.addAuditLog({
        actor_id: actorId,
        actor_name: actor?.full_name || 'নেতা/অ্যাডমিন',
        actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
        action: 'DETENTION_UPDATED',
        target_id: id,
        target_label_bn: `${existing.full_name} — স্ট্যাটাস: ${updated?.current_status || ''}`,
        ip_address: ip,
        severity: 'INFO'
      });
      saveAuditLogsToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    // 38D. Delete Detention / Martyr Record (Admin only)
    if (pathname.startsWith('/api/detentions/') && !pathname.includes('/documents') && !pathname.endsWith('/episode') && method === 'DELETE') {
      const id = pathname.split('/')[3];
      const actorId = authToken?.sub || 'user-001';
      const actor = dbStore.getUserById(actorId);
      if (actor && (ROLE_RANK[actor.role] ?? 0) < 7) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন রেকর্ড মুছতে পারবেন।' });
      }
      const existing = dbStore.detentionRecords.find((r) => r.id === id);
      if (!existing) return sendJson(res, 404, { success: false, error: 'রেকর্ড পাওয়া যায়নি।' });
      dbStore.deleteDetentionRecord(id);
      saveDetentionsToDisk();
      deleteRowFromSupabase('detention_records', id);
      return sendJson(res, 200, { success: true, message: 'রেকর্ড সফলভাবে মুছে ফেলা হয়েছে।' });
    }

    // 38E. Universal Admin Delete Routes for Dossiers, Posts, SOS Alerts & Voters
    if (pathname.startsWith('/api/dossiers/') && !pathname.includes('/notes') && !pathname.includes('/evidence') && method === 'DELETE') {
      const id = pathname.split('/')[3];
      const actor = authToken?.sub ? dbStore.getUserById(authToken.sub) : undefined;
      if (actor && (ROLE_RANK[actor.role] ?? 0) < 7) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র অ্যাডমিনিস্ট্রেশন মুছতে পারবেন।' });
      }
      dbStore.dossiers = dbStore.dossiers.filter((d) => d.id !== id);
      saveDossiersToDisk();
      deleteRowFromSupabase('adverse_dossiers', id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname.startsWith('/api/posts/') && method === 'DELETE') {
      const id = pathname.split('/')[3];
      const actor = authToken?.sub ? dbStore.getUserById(authToken.sub) : undefined;
      if (actor && (ROLE_RANK[actor.role] ?? 0) < 7) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র অ্যাডমিনিস্ট্রেশন মুছতে পারবেন।' });
      }
      dbStore.posts = dbStore.posts.filter((p) => p.id !== id);
      savePostsToDisk();
      return sendJson(res, 200, { success: true });
    }

    if (pathname.startsWith('/api/sos/') && !pathname.endsWith('/status') && method === 'DELETE') {
      const id = pathname.split('/')[3];
      const actor = authToken?.sub ? dbStore.getUserById(authToken.sub) : undefined;
      if (actor && (ROLE_RANK[actor.role] ?? 0) < 7) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র অ্যাডমিনিস্ট্রেশন মুছতে পারবেন।' });
      }
      dbStore.sosAlerts = dbStore.sosAlerts.filter((s) => s.id !== id);
      saveSosToDisk();
      deleteRowFromSupabase('sos_alerts', id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname.startsWith('/api/voters/') && method === 'DELETE') {
      const id = pathname.split('/')[3];
      const actor = authToken?.sub ? dbStore.getUserById(authToken.sub) : undefined;
      if (actor && (ROLE_RANK[actor.role] ?? 0) < 7) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র অ্যাডমিনিস্ট্রেশন মুছতে পারবেন।' });
      }
      dbStore.voters = dbStore.voters.filter((v) => v.id !== id);
      saveVotersToDisk();
      return sendJson(res, 200, { success: true });
    }

    // =========================================================================
    // 39. DAY-WISE PUBLIC SOCIAL MEDIA MONITOR, WATCHLIST, API v3 & OPENGRAPH
    // =========================================================================
    if (pathname === '/api/media-monitor' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      const viewerRank = viewer ? (ROLE_RANK[viewer.role] ?? 0) : 7;

      const dateFilter = urlObj.searchParams.get('date') || '';
      const platformFilter = urlObj.searchParams.get('platform') || 'ALL';
      const sentimentFilter = urlObj.searchParams.get('sentiment') || 'ALL';
      const sectorFilter = urlObj.searchParams.get('sector') || 'ALL';
      const topicFilter = (urlObj.searchParams.get('topic') || '').trim();
      const q = (urlObj.searchParams.get('query') || '').trim().toLowerCase();

      let allItems = dbStore.getSocialMonitorEntries();
      if (viewer && viewerRank <= 1) {
        allItems = allItems.filter((i) => i.logged_by_id === viewer.id);
      }
      const daySummary: Record<string, { total: number; critical: number; disinfo: number; neutral: number; supportive: number }> = {};
      const platformSummary: Record<string, number> = {};
      const sectorSummary: Record<string, number> = {};
      const districtSectorSummary: Record<string, { total: number; police: number; bgb: number; army: number; govt: number }> = {};
      const topicSummary: Record<string, number> = {};

      for (const item of allItems) {
        const d = item.date_iso || new Date().toISOString().split('T')[0];
        if (!daySummary[d]) daySummary[d] = { total: 0, critical: 0, disinfo: 0, neutral: 0, supportive: 0 };
        daySummary[d].total += 1;
        if (item.sentiment === 'CRITICAL_OPPOSITION') daySummary[d].critical += 1;
        else if (item.sentiment === 'DISINFO_RUMOR') daySummary[d].disinfo += 1;
        else if (item.sentiment === 'SUPPORTIVE') daySummary[d].supportive += 1;
        else daySummary[d].neutral += 1;
        platformSummary[item.platform] = (platformSummary[item.platform] || 0) + 1;
        const secKey = item.sector_category || 'CIVILIAN_POLITICAL';
        sectorSummary[secKey] = (sectorSummary[secKey] || 0) + 1;
        const dist = (item.district_name_bn || 'অনির্ধারিত').trim();
        if (!districtSectorSummary[dist]) {
          districtSectorSummary[dist] = { total: 0, police: 0, bgb: 0, army: 0, govt: 0 };
        }
        districtSectorSummary[dist].total += 1;
        if (secKey === 'POLICE') districtSectorSummary[dist].police += 1;
        else if (secKey === 'BGB') districtSectorSummary[dist].bgb += 1;
        else if (secKey === 'ARMY') districtSectorSummary[dist].army += 1;
        else if (secKey === 'GOVT_ADMIN' || secKey === 'RAB_DB_INTEL') districtSectorSummary[dist].govt += 1;

        const topics = item.top_topics && item.top_topics.length > 0 ? item.top_topics : extractNarrativeTopics(item.title_or_excerpt);
        for (const t of topics) {
          topicSummary[t] = (topicSummary[t] || 0) + 1;
        }
      }

      const dailySeries = Object.keys(daySummary)
        .sort()
        .slice(-14)
        .map((date) => ({
          date,
          ...daySummary[date]
        }));

      let filtered = allItems;
      if (dateFilter && dateFilter !== 'ALL') {
        filtered = filtered.filter((i) => i.date_iso === dateFilter);
      }
      if (platformFilter && platformFilter !== 'ALL') {
        filtered = filtered.filter((i) => i.platform === platformFilter);
      }
      if (sentimentFilter && sentimentFilter !== 'ALL') {
        filtered = filtered.filter((i) => i.sentiment === sentimentFilter);
      }
      if (sectorFilter && sectorFilter !== 'ALL') {
        filtered = filtered.filter((i) => (i.sector_category || 'CIVILIAN_POLITICAL') === sectorFilter);
      }
      if (topicFilter && topicFilter !== 'ALL') {
        filtered = filtered.filter((i) => {
          const topics = i.top_topics && i.top_topics.length > 0 ? i.top_topics : extractNarrativeTopics(i.title_or_excerpt);
          return topics.includes(topicFilter);
        });
      }
      if (q) {
        filtered = filtered.filter(
          (i) =>
            i.title_or_excerpt.toLowerCase().includes(q) ||
            i.source_name.toLowerCase().includes(q) ||
            i.post_url.toLowerCase().includes(q)
        );
      }

      const kormi_leaderboard = computeKormiLeaderboard(viewer);
      return sendList(res, filtered, urlObj, {
        day_summary: daySummary,
        platform_summary: platformSummary,
        sector_summary: sectorSummary,
        district_sector_summary: districtSectorSummary,
        topic_summary: topicSummary,
        daily_series: dailySeries,
        ...(kormi_leaderboard ? { kormi_leaderboard } : {}),
      });
    }

    if (pathname === '/api/media-monitor' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_or_excerpt || !body.source_name) {
        return sendJson(res, 400, { success: false, error: 'পেজ/চ্যানেলের নাম ও পোস্টের বিবরণ আবশ্যক।' });
      }
      const actorId = authToken?.sub || body.logged_by_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const excerpt = String(body.title_or_excerpt).trim();
      const postUrl = String(body.post_url || '').trim();
      const platform = (body.platform || detectSocialPlatform(postUrl, String(body.source_name))) as SocialPlatform;
      const created = dbStore.addSocialMonitorEntry({
        date_iso: (body.date_iso || new Date().toISOString().split('T')[0]).slice(0, 10),
        platform,
        source_name: String(body.source_name).trim(),
        speaker_name: body.speaker_name ? String(body.speaker_name).trim() : undefined,
        speaker_identity_bn: body.speaker_identity_bn ? String(body.speaker_identity_bn).trim() : undefined,
        speaker_photo_url: body.speaker_photo_url ? String(body.speaker_photo_url).trim() : undefined,
        sector_category: body.sector_category ? String(body.sector_category).trim() as any : 'CIVILIAN_POLITICAL',
        posting_unit_bn: body.posting_unit_bn ? String(body.posting_unit_bn).trim() : undefined,
        post_url: postUrl,
        title_or_excerpt: excerpt,
        thumbnail_url: body.thumbnail_url ? String(body.thumbnail_url).trim() : undefined,
        screenshot_data_url: body.screenshot_data_url ? String(body.screenshot_data_url) : undefined,
        division_name_bn: body.division_name_bn ? String(body.division_name_bn).trim() : actor?.division_name_bn,
        district_name_bn: body.district_name_bn ? String(body.district_name_bn).trim() : actor?.district_name_bn,
        upazila_name_bn: body.upazila_name_bn ? String(body.upazila_name_bn).trim() : actor?.upazila_name_bn,
        union_name_bn: body.union_name_bn ? String(body.union_name_bn).trim() : undefined,
        village_name_bn: body.village_name_bn ? String(body.village_name_bn).trim() : undefined,
        evidences: [
          {
            id: `ev-${Date.now()}`,
            date_iso: (body.date_iso || new Date().toISOString().split('T')[0]).slice(0, 10),
            platform,
            post_url: postUrl || undefined,
            excerpt,
            screenshot_data_url: body.screenshot_data_url ? String(body.screenshot_data_url) : undefined,
            added_by_id: actorId,
            added_by_name: actor?.full_name || body.logged_by_name || 'মিডিয়া সেল',
            added_at: new Date().toISOString()
          }
        ],
        sentiment: (body.sentiment || classifyNarrativeSentiment(excerpt)) as MonitorSentiment,
        keywords_matched: Array.isArray(body.keywords_matched) ? body.keywords_matched : ['আওয়ামী লীগ'],
        top_topics: Array.isArray(body.top_topics) && body.top_topics.length > 0 ? body.top_topics : extractNarrativeTopics(excerpt),
        source_type: 'MEDIA_CELL_LOG',
        response_status: 'PENDING_REVIEW',
        verification_status: 'PENDING',
        logged_by_id: actorId,
        logged_by_name: actor?.full_name || body.logged_by_name || 'মিডিয়া সেল'
      });
      saveMediaMonitorToDisk();
      return sendJson(res, 201, { success: true, data: created });
    }

    // Append additional screenshot / post / text evidence to an existing person's dossier
    if (pathname.startsWith('/api/media-monitor/') && pathname.endsWith('/evidence') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const excerpt = String(body.excerpt || '').trim();
      if (!excerpt && !body.screenshot_data_url) {
        return sendJson(res, 400, { success: false, error: 'অতিরিক্ত বক্তব্য অথবা স্ক্রিনশট আবশ্যক।' });
      }
      const actorId = authToken?.sub || body.added_by_id || 'user-007';
      const actor = dbStore.getUserById(actorId);
      const entry = dbStore.getSocialMonitorEntries().find((e) => e.id === id);
      if (!entry) {
        return sendJson(res, 404, { success: false, error: 'ডসিয়ার পাওয়া যায়নি।' });
      }
      const nextItem = {
        id: `ev-${Date.now()}`,
        date_iso: (body.date_iso || new Date().toISOString().split('T')[0]).slice(0, 10),
        platform: (body.platform || entry.platform) as SocialPlatform,
        post_url: body.post_url ? String(body.post_url).trim() : undefined,
        excerpt: excerpt || 'অতিরিক্ত স্ক্রিনশট প্রমাণ সংযুক্ত',
        screenshot_data_url: body.screenshot_data_url ? String(body.screenshot_data_url) : undefined,
        added_by_id: actorId,
        added_by_name: actor?.full_name || body.added_by_name || 'কর্মী',
        added_at: new Date().toISOString()
      };
      if (!Array.isArray(entry.evidences)) {
        entry.evidences = [
          {
            id: `ev-init-${entry.id}`,
            date_iso: entry.date_iso,
            platform: entry.platform,
            post_url: entry.post_url,
            excerpt: entry.title_or_excerpt,
            screenshot_data_url: entry.screenshot_data_url || entry.thumbnail_url,
            added_by_id: entry.logged_by_id,
            added_by_name: entry.logged_by_name,
            added_at: entry.created_at
          }
        ];
      }
      entry.evidences.push(nextItem);
      saveMediaMonitorToDisk();
      return sendJson(res, 201, { success: true, data: entry });
    }

    // Merge duplicate dossiers into one primary person profile
    if (pathname === '/api/media-monitor/merge' && method === 'POST') {
      const body = await parseJsonBody(req);
      const primaryId = String(body.primary_id || '');
      const duplicateIds: string[] = Array.isArray(body.duplicate_ids)
        ? body.duplicate_ids.map(String).filter((id: string) => id && id !== primaryId)
        : [];
      if (!primaryId || duplicateIds.length === 0) {
        return sendJson(res, 400, { success: false, error: 'প্রাথমিক প্রোফাইল ও কমপক্ষে ১টি ডুপ্লিকেট আইডি প্রয়োজন।' });
      }
      const entries = dbStore.getSocialMonitorEntries();
      const primary = entries.find((e) => e.id === primaryId);
      if (!primary) return sendJson(res, 404, { success: false, error: 'প্রাথমিক প্রোফাইল পাওয়া যায়নি।' });

      if (!Array.isArray(primary.evidences)) {
        primary.evidences = [
          {
            id: `ev-init-${primary.id}`,
            date_iso: primary.date_iso,
            platform: primary.platform,
            post_url: primary.post_url,
            excerpt: primary.title_or_excerpt,
            screenshot_data_url: primary.screenshot_data_url || primary.thumbnail_url,
            added_by_id: primary.logged_by_id,
            added_by_name: primary.logged_by_name,
            added_at: primary.created_at
          }
        ];
      }

      for (const dupId of duplicateIds) {
        const idx = entries.findIndex((e) => e.id === dupId);
        if (idx === -1) continue;
        const dup = entries[idx];
        const dupEvs =
          Array.isArray(dup.evidences) && dup.evidences.length > 0
            ? dup.evidences
            : [
                {
                  id: `ev-dup-${dup.id}`,
                  date_iso: dup.date_iso,
                  platform: dup.platform,
                  post_url: dup.post_url,
                  excerpt: dup.title_or_excerpt,
                  screenshot_data_url: dup.screenshot_data_url || dup.thumbnail_url,
                  added_by_id: dup.logged_by_id,
                  added_by_name: dup.logged_by_name,
                  added_at: dup.created_at
                }
              ];
        primary.evidences.push(...dupEvs);
        entries.splice(idx, 1);
      }
      saveMediaMonitorToDisk();
      return sendJson(res, 200, { success: true, data: primary });
    }

    if (pathname === '/api/media-monitor/config' && method === 'GET') {
      const cfg = dbStore.getMediaMonitorConfig();
      const maskSecret = (val?: string) => (val && val.length > 6 ? `${val.slice(0, 4)}••••••••${val.slice(-4)}` : val ? '••••••••' : '');
      return sendJson(res, 200, {
        success: true,
        data: {
          ...cfg,
          youtube_api_key: maskSecret(cfg.youtube_api_key),
          meta_access_token: maskSecret(cfg.meta_access_token),
          has_youtube_key: Boolean(cfg.youtube_api_key),
          has_meta_token: Boolean(cfg.meta_access_token)
        }
      });
    }

    if (pathname === '/api/media-monitor/config' && (method === 'PUT' || method === 'POST')) {
      const body = await parseJsonBody(req);
      const current = dbStore.getMediaMonitorConfig();
      const nextPatch: any = {};

      // Only overwrite secrets if a real non-masked new value is sent, or if explicitly cleared
      if (typeof body.youtube_api_key === 'string') {
        const trimmed = body.youtube_api_key.trim();
        if (trimmed === '') nextPatch.youtube_api_key = '';
        else if (!trimmed.includes('••••')) nextPatch.youtube_api_key = trimmed;
      }
      if (typeof body.meta_page_id === 'string') {
        nextPatch.meta_page_id = body.meta_page_id.trim();
      }
      if (typeof body.meta_access_token === 'string') {
        const trimmed = body.meta_access_token.trim();
        if (trimmed === '') nextPatch.meta_access_token = '';
        else if (!trimmed.includes('••••')) nextPatch.meta_access_token = trimmed;
      }
      if (typeof body.auto_scan_enabled === 'boolean') {
        nextPatch.auto_scan_enabled = body.auto_scan_enabled;
      }
      if (body.auto_scan_interval_min !== undefined) {
        const mins = Math.max(15, Math.min(1440, Number(body.auto_scan_interval_min) || 180));
        nextPatch.auto_scan_interval_min = mins;
      }
      if (Array.isArray(body.keywords)) {
        const cleaned = body.keywords.map((k: any) => String(k).trim()).filter(Boolean);
        if (cleaned.length > 0) nextPatch.keywords = cleaned;
      }

      const updated = dbStore.updateMediaMonitorConfig(nextPatch);
      saveMediaConfigToDisk();
      const maskSecret = (val?: string) => (val && val.length > 6 ? `${val.slice(0, 4)}••••••••${val.slice(-4)}` : val ? '••••••••' : '');
      return sendJson(res, 200, {
        success: true,
        message: 'সোশ্যাল মনিটরিং কনফিগারেশন নিরাপদে (AES-256 এনক্রিপ্টেড) সংরক্ষিত হয়েছে।',
        data: {
          ...updated,
          youtube_api_key: maskSecret(updated.youtube_api_key),
          meta_access_token: maskSecret(updated.meta_access_token),
          has_youtube_key: Boolean(updated.youtube_api_key),
          has_meta_token: Boolean(updated.meta_access_token),
          previous_auto_scan: current.auto_scan_enabled
        }
      });
    }

    if (pathname === '/api/media-monitor/watchlist' && method === 'POST') {
      const body = await parseJsonBody(req);
      const label = String(body.label || '').trim();
      let feedUrl = String(body.feed_url || '').trim();
      if (!label || !feedUrl) {
        return sendJson(res, 400, { success: false, error: 'চ্যানেল/সোর্সের নাম এবং পাবলিক ফিড বা YouTube চ্যানেল URL দিন।' });
      }
      // Auto-convert YouTube Channel URL -> Official Public Atom Feed!
      const ytChannelMatch = feedUrl.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]+)/i);
      let platform: SocialPlatform = (body.platform || 'NEWS_PORTAL') as SocialPlatform;
      if (ytChannelMatch) {
        feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${ytChannelMatch[1]}`;
        platform = 'YOUTUBE';
      } else if (feedUrl.includes('youtube.com/feeds/videos.xml')) {
        platform = 'YOUTUBE';
      }
      if (!isSafePublicHttpUrl(feedUrl)) {
        return sendJson(res, 400, { success: false, error: 'নিরাপত্তা নীতি: শুধুমাত্র বৈধ পাবলিক HTTP/HTTPS ফিড URL অনুমোদিত।' });
      }
      const feed = dbStore.addWatchlistFeed({ label, platform, feed_url: feedUrl, enabled: true });
      saveMediaConfigToDisk();
      return sendJson(res, 201, { success: true, data: feed });
    }

    if (pathname.startsWith('/api/media-monitor/watchlist/') && method === 'DELETE') {
      const id = pathname.split('/')[4];
      const ok = dbStore.removeWatchlistFeed(id);
      if (!ok) return sendJson(res, 404, { success: false, error: 'ওয়াচলিস্ট ফিড পাওয়া যায়নি।' });
      saveMediaConfigToDisk();
      return sendJson(res, 200, { success: true, data: { deleted_id: id } });
    }

    if (pathname === '/api/media-monitor/fetch-url' && method === 'POST') {
      const body = await parseJsonBody(req);
      const targetUrl = String(body.url || '').trim();
      if (!targetUrl || !isSafePublicHttpUrl(targetUrl)) {
        return sendJson(res, 400, {
          success: false,
          error: 'অবৈধ বা অননুমোদিত URL। শুধুমাত্র বৈধ পাবলিক http/https লিংক দিন।'
        });
      }
      try {
        // Fast-path: Official free YouTube oEmbed API (always returns exact title, channel name & thumbnail)
        if (detectSocialPlatform(targetUrl) === 'YOUTUBE') {
          try {
            const oeCtrl = new AbortController();
            const oeTimer = setTimeout(() => oeCtrl.abort(), 5000);
            const oeResp = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`, {
              signal: oeCtrl.signal
            });
            clearTimeout(oeTimer);
            if (oeResp.ok) {
              const oe: any = await oeResp.json();
              if (oe?.title) {
                const title = stripXmlHtml(String(oe.title));
                return sendJson(res, 200, {
                  success: true,
                  data: {
                    post_url: targetUrl,
                    platform: 'YOUTUBE' as SocialPlatform,
                    source_name: stripXmlHtml(String(oe.author_name || 'YouTube Channel')),
                    title_or_excerpt: title,
                    thumbnail_url: oe.thumbnail_url && isSafePublicHttpUrl(oe.thumbnail_url) ? oe.thumbnail_url : undefined,
                    sentiment: classifyNarrativeSentiment(title),
                    top_topics: extractNarrativeTopics(title)
                  }
                });
              }
            }
          } catch { }
        }

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6500);
        const resp = await fetch(targetUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'bn,en;q=0.9'
          },
          redirect: 'follow',
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!resp.ok) {
          return sendJson(res, 502, { success: false, error: `লিংকটি লোড করা যায়নি (HTTP ${resp.status})। ম্যানুয়ালি বিবরণ লিখুন।` });
        }
        const html = (await resp.text()).slice(0, 220000);
        const getMeta = (prop: string): string => {
          const r1 = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i');
          const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i');
          const m = html.match(r1) || html.match(r2);
          return m ? stripXmlHtml(m[1]) : '';
        };
        const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const ogTitle = getMeta('og:title') || getMeta('twitter:title') || (titleTag ? stripXmlHtml(titleTag[1]) : '');
        const ogDesc = getMeta('og:description') || getMeta('description') || getMeta('twitter:description');
        const ogImage = getMeta('og:image') || getMeta('twitter:image');
        const ogSite = getMeta('og:site_name') || new URL(targetUrl).hostname.replace(/^www\./, '');
        const excerpt = [ogTitle, ogDesc && ogDesc !== ogTitle ? ogDesc : ''].filter(Boolean).join(' — ').slice(0, 320);
        const platform = detectSocialPlatform(targetUrl, ogSite);
        const sentiment = classifyNarrativeSentiment(excerpt || ogTitle);
        const topTopics = extractNarrativeTopics(excerpt || ogTitle);

        return sendJson(res, 200, {
          success: true,
          data: {
            post_url: targetUrl,
            platform,
            source_name: ogSite || 'পাবলিক সোর্স',
            title_or_excerpt: excerpt || ogTitle || targetUrl,
            thumbnail_url: ogImage && isSafePublicHttpUrl(ogImage) ? ogImage : undefined,
            sentiment,
            top_topics: topTopics
          }
        });
      } catch {
        return sendJson(res, 502, {
          success: false,
          error: 'সাইটটি প্রিভিউ ব্লক করেছে বা টাইমআউট হয়েছে। অনুগ্রহ করে পেজের নাম ও পোস্টের সারাংশ ম্যানুয়ালি দিন।'
        });
      }
    }

    if (pathname.startsWith('/api/media-monitor/live-scan') && method === 'POST') {
      const body = await parseJsonBody(req);
      const keyword = body.keyword ? String(body.keyword).trim() : undefined;
      const platformScope = String(body.platform || 'ALL').toUpperCase();
      const result = await runFullSocialListeningScan(keyword, platformScope);
      return sendJson(res, 200, {
        success: true,
        message: `লাইভ স্ক্যান সম্পন্ন (${result.sources_used.length}টি পাবলিক সোর্স): ${result.scanned_count}টি পোস্ট যাচাই করে ${result.added_count}টি নতুন পোস্ট তারিখ অনুযায়ী যুক্ত হয়েছে।`,
        data: result
      });
    }

    if (
      pathname.startsWith('/api/media-monitor/') &&
      !pathname.endsWith('/live-scan') &&
      !pathname.endsWith('/config') &&
      !pathname.endsWith('/fetch-url') &&
      !pathname.startsWith('/api/media-monitor/watchlist') &&
      (method === 'PATCH' || method === 'PUT')
    ) {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const updated = dbStore.updateSocialMonitorEntry(id, {
        response_status: body.response_status,
        counter_response_bn: body.counter_response_bn,
        sentiment: body.sentiment,
        ...(body.verification_status ? { verification_status: body.verification_status } : {}),
        ...(body.verified_by_name ? { verified_by_name: body.verified_by_name } : {})
      });
      if (!updated) return sendJson(res, 404, { success: false, error: 'এন্ট্রি পাওয়া যায়নি।' });
      if (body.publish_fact_check && body.counter_response_bn) {
        dbStore.addFactCheck({
          rumor_claim_bn: `[${updated.platform}] ${updated.source_name}: ${updated.title_or_excerpt}`,
          verdict: updated.sentiment === 'DISINFO_RUMOR' ? 'FALSE_RUMOR' : 'MISLEADING',
          truth_explanation_bn: body.counter_response_bn,
          share_reply_bn: `🔍 সত্যতা যাচাই: ${body.counter_response_bn} — বাংলাদেশ আওয়ামী লীগ মিডিয়া সেল।`,
          source_proof_bn: updated.post_url || updated.source_name,
          reported_by_name: 'কেন্দ্রীয় মিডিয়া মনিটরিং সেল'
        });
        saveNotificationsToDisk();
      }
      saveMediaMonitorToDisk();
      return sendJson(res, 200, { success: true, data: updated });
    }

    // =========================================================================
    // 40. COURT HEARING REMINDERS, ENCRYPTED DOC VAULT & SAFETY CHECK-IN ROLL-CALL
    // =========================================================================
    if (pathname === '/api/detentions/upcoming-hearings' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      const daysWindow = Math.max(1, Math.min(90, Number(urlObj.searchParams.get('days')) || 14));
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let list = dbStore.getDetentionRecords();
      if (viewer) list = list.filter((r) => canViewDetentionRecord(viewer, r));

      const upcoming = list
        .filter((r) => r.current_status !== 'BAIL_GRANTED_RELEASED' && Boolean(r.next_hearing_date))
        .map((r) => {
          const hd = new Date(r.next_hearing_date!);
          hd.setHours(0, 0, 0, 0);
          const daysLeft = Number.isNaN(hd.getTime())
            ? 999
            : Math.round((hd.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
          return { ...sanitizeDetentionForViewer(viewer, r), days_left: daysLeft };
        })
        .filter((r) => r.days_left >= 0 && r.days_left <= daysWindow)
        .sort((a, b) => a.days_left - b.days_left);

      return sendJson(res, 200, { success: true, data: upcoming });
    }

    if (pathname === '/api/detentions/trigger-reminders' && method === 'POST') {
      const result = runCourtHearingReminderCheck();
      return sendJson(res, 200, {
        success: true,
        message: `কোর্ট হাজিরা রিমাইন্ডার যাচাই সম্পন্ন: আগামী ১৪ দিনে ${result.upcoming.length}টি হাজিরা, নতুন ${result.reminders_sent}টি জরুরি রিমাইন্ডার পাঠানো হয়েছে।`,
        data: result
      });
    }

    if (pathname.startsWith('/api/detentions/') && pathname.endsWith('/documents') && method === 'POST') {
      const recordId = pathname.split('/')[3];
      const existing = dbStore.getDetentionRecords().find((r) => r.id === recordId);
      if (!existing) return sendJson(res, 404, { success: false, error: 'কারাবন্দি রেকর্ড পাওয়া যায়নি।' });
      const body = await parseJsonBody(req);
      if (!body.title_bn || !isSafeAudioOrDocDataUrl(body.file_data_url)) {
        return sendJson(res, 400, {
          success: false,
          error: 'ডকুমেন্টের শিরোনাম এবং বৈধ ছবি/PDF (সর্বোচ্চ ৩.৫ MB) আবশ্যক।'
        });
      }
      const actorId = authToken?.sub || body.uploaded_by_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const doc = dbStore.addDetentionDocument(recordId, {
        title_bn: String(body.title_bn).trim(),
        doc_type: (['FIR', 'BAIL_ORDER', 'CHARGESHEET', 'MEDICAL', 'OTHER'].includes(body.doc_type)
          ? body.doc_type
          : 'FIR') as any,
        file_data_url: body.file_data_url,
        mime_type: String(body.mime_type || (body.file_data_url.startsWith('data:application/pdf') ? 'application/pdf' : 'image/jpeg')),
        uploaded_by_name: actor?.full_name || body.uploaded_by_name || 'লিগ্যাল সেল'
      });
      saveDetentionsToDisk();
      dbStore.addAuditLog({
        actor_id: actorId,
        actor_name: actor?.full_name || 'লিগ্যাল সেল',
        actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
        action: 'DETENTION_UPDATED',
        target_id: recordId,
        target_label_bn: `📁 ভল্ট ডকুমেন্ট: ${existing.full_name} — ${doc?.title_bn || ''}`,
        ip_address: ip,
        severity: 'INFO'
      });
      saveAuditLogsToDisk();
      return sendJson(res, 201, { success: true, data: doc });
    }

    if (pathname.startsWith('/api/detentions/') && pathname.includes('/documents/') && method === 'DELETE') {
      const parts = pathname.split('/');
      const recordId = parts[3];
      const docId = parts[5];
      const ok = dbStore.removeDetentionDocument(recordId, docId);
      if (!ok) return sendJson(res, 404, { success: false, error: 'ডকুমেন্ট পাওয়া যায়নি।' });
      saveDetentionsToDisk();
      return sendJson(res, 200, { success: true, data: { deleted_id: docId } });
    }

    if (pathname === '/api/safety-checkins' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      const allUsers = dbStore.getUsers().filter((u) => (u.approval_status || 'APPROVED') === 'APPROVED');

      const matchesScope = (u: CadreUser, c: any) => {
        if (c.scope_union_bn && !areaMatches(u.union_name_bn, c.scope_union_bn)) return false;
        if (c.scope_upazila_bn && !areaMatches(u.upazila_name_bn, c.scope_upazila_bn)) return false;
        if (c.scope_district_bn && !areaMatches(u.district_name_bn, c.scope_district_bn)) return false;
        if (c.scope_division_bn && !areaMatches(u.division_name_bn, c.scope_division_bn)) return false;
        return true;
      };

      let list = dbStore.getSafetyCheckIns();
      if (viewer && viewer.role !== 'HIGH_COMMAND_CENTRAL') {
        list = list.filter((c) => c.created_by_id === viewer.id || matchesScope(viewer, c));
      }

      const enriched = list.map((c) => {
        const targetCadres = allUsers.filter((u) => matchesScope(u, c));
        const respondedIds = new Set(c.responses.map((r) => r.cadre_id));
        const unresponded = targetCadres
          .filter((u) => !respondedIds.has(u.id))
          .map((u) => ({
            id: u.id,
            full_name: u.full_name,
            designation_bn: u.designation_bn,
            unit_name_bn: u.unit_name_bn,
            phone: viewer && (ROLE_RANK[viewer.role] ?? 0) < 4 && u.hide_phone ? '🔒 গোপন' : u.phone
          }));
        return {
          ...c,
          target_cadres_count: targetCadres.length,
          safe_count: c.responses.filter((r) => r.status === 'SAFE').length,
          need_help_count: c.responses.filter((r) => r.status === 'NEED_HELP').length,
          unresponded_count: unresponded.length,
          unresponded_cadres: unresponded
        };
      });

      return sendList(res, enriched, urlObj);
    }

    if (pathname === '/api/safety-checkins' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn) {
        return sendJson(res, 400, { success: false, error: 'সেফটি চেক-ইনের শিরোনাম আবশ্যক।' });
      }
      const actorId = authToken?.sub || body.created_by_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const created = dbStore.createSafetyCheckIn({
        title_bn: String(body.title_bn).trim(),
        message_bn: String(body.message_bn || 'জরুরি নিরাপত্তা রোল-কল: আপনি নিরাপদ আছেন কি না ১ ট্যাপে জানান।').trim(),
        scope_division_bn: body.scope_division_bn?.trim() || undefined,
        scope_district_bn: body.scope_district_bn?.trim() || undefined,
        scope_upazila_bn: body.scope_upazila_bn?.trim() || undefined,
        scope_union_bn: body.scope_union_bn?.trim() || undefined,
        created_by_id: actorId,
        created_by_name: actor?.full_name || body.created_by_name || 'নেতৃত্ব'
      });
      saveSafetyCheckInsToDisk();

      // Notify all matching approved cadres immediately!
      const targets = dbStore.getUsers().filter((u) => {
        if ((u.approval_status || 'APPROVED') !== 'APPROVED') return false;
        if (created.scope_union_bn && !areaMatches(u.union_name_bn, created.scope_union_bn)) return false;
        if (created.scope_upazila_bn && !areaMatches(u.upazila_name_bn, created.scope_upazila_bn)) return false;
        if (created.scope_district_bn && !areaMatches(u.district_name_bn, created.scope_district_bn)) return false;
        if (created.scope_division_bn && !areaMatches(u.division_name_bn, created.scope_division_bn)) return false;
        return true;
      });
      for (const u of targets) {
        dbStore.addNotification({
          target_user_id: u.id,
          title_bn: `🛡️ সেফটি চেক-ইন: ${created.title_bn}`,
          body_bn: `${created.created_by_name}: ${created.message_bn}`,
          category: 'EMERGENCY',
          sender_id: actorId,
          sender_name: created.created_by_name,
          link_tab: 'home',
          link_id: created.id
        });
        sendExpoPush(u.id, `🛡️ সেফটি চেক-ইন: ${created.title_bn}`, created.message_bn);
      }
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: `সেফটি চেক-ইন চালু হয়েছে — ${targets.length} জন কর্মীকে জরুরি অ্যালার্ট পাঠানো হয়েছে!`,
        data: created
      });
    }

    if (pathname.startsWith('/api/safety-checkins/') && pathname.endsWith('/respond') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const cadreId = authToken?.sub || body.cadre_id || 'user-007';
      const cadre = dbStore.getUserById(cadreId);
      const status: 'SAFE' | 'NEED_HELP' = body.status === 'NEED_HELP' ? 'NEED_HELP' : 'SAFE';
      const updated = dbStore.respondSafetyCheckIn(id, {
        cadre_id: cadreId,
        cadre_name: cadre?.full_name || body.cadre_name || 'কর্মী',
        designation_bn: cadre?.designation_bn || 'দলীয় কর্মী',
        unit_name_bn: cadre?.unit_name_bn || 'মাঠ ইউনিট',
        phone: cadre?.phone || body.phone,
        status,
        note_bn: body.note_bn ? String(body.note_bn).trim() : undefined,
        latitude: body.latitude !== undefined ? Number(body.latitude) : undefined,
        longitude: body.longitude !== undefined ? Number(body.longitude) : undefined
      });
      if (!updated) return sendJson(res, 404, { success: false, error: 'সেফটি চেক-ইন পাওয়া যায়নি।' });
      saveSafetyCheckInsToDisk();

      // If NEED_HELP -> auto-fire live Emergency SOS Alert + Critical Bell Notification!
      if (status === 'NEED_HELP') {
        const sos = dbStore.addSosAlert({
          cadre_id: cadreId,
          cadre_name: cadre?.full_name || body.cadre_name || 'কর্মী',
          cadre_phone: cadre?.phone || '',
          unit_name_bn: cadre?.unit_name_bn || 'মাঠ ইউনিট',
          district_name_bn: cadre?.district_name_bn,
          upazila_name_bn: cadre?.upazila_name_bn,
          union_name_bn: cadre?.union_name_bn,
          message_bn: `🆘 সেফটি চেক-ইন ("${updated.title_bn}")-এ জরুরি সাহায্য চেয়েছেন! ${body.note_bn || ''}`.trim(),
          latitude: Number(body.latitude) || 23.8103,
          longitude: Number(body.longitude) || 90.4125
        });
        saveSosToDisk();
        for (const tid of Array.from(new Set([updated.created_by_id, cadre?.supervisor_id, 'user-001'].filter(Boolean))) as string[]) {
          dbStore.addNotification({
            target_user_id: tid,
            title_bn: `🆘 সাহায্য প্রয়োজন! — ${sos.cadre_name}`,
            body_bn: `${sos.unit_name_bn} • ${sos.message_bn}`,
            category: 'EMERGENCY',
            sender_id: cadreId,
            sender_name: sos.cadre_name,
            link_tab: 'radio',
            link_id: sos.id
          });
          sendExpoPush(tid, `🆘 সাহায্য প্রয়োজন: ${sos.cadre_name}`, sos.message_bn || '');
        }
        saveNotificationsToDisk();
      }
      return sendJson(res, 200, { success: true, data: updated });
    }

    if (pathname.startsWith('/api/safety-checkins/') && pathname.endsWith('/close') && (method === 'PATCH' || method === 'POST')) {
      const id = pathname.split('/')[3];
      const closed = dbStore.closeSafetyCheckIn(id);
      if (!closed) return sendJson(res, 404, { success: false, error: 'সেফটি চেক-ইন পাওয়া যায়নি।' });
      saveSafetyCheckInsToDisk();
      return sendJson(res, 200, { success: true, data: closed });
    }

    // =========================================================================
    // 41. HIERARCHICAL SCOPED DIRECTIVES (GLOBAL / DIVISION / DISTRICT / UPAZILA / UNION)
    // =========================================================================
    if (pathname === '/api/directives' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || undefined;
      const filter = (urlObj.searchParams.get('filter') || 'ALL').toUpperCase();
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      let list = dbStore.getDirectives();

      if (viewer && !isTopCommand(viewer.role)) {
        list = list.filter((d) => d.sender_id === viewer.id || doesCadreMatchDirective(viewer, d));
      }
      if (filter === 'GLOBAL') {
        list = list.filter((d) => d.scope === 'GLOBAL');
      } else if (filter === 'LOCAL') {
        list = list.filter((d) => d.scope !== 'GLOBAL');
      }

      const enriched = list.map((d) => ({
        ...d,
        acknowledged_count: (d.acknowledged_by_ids || []).length,
        acknowledged_by_me: viewer ? (d.acknowledged_by_ids || []).includes(viewer.id) : false
      }));
      return sendList(res, enriched, urlObj);
    }

    if (pathname === '/api/directives' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn || !body.body_bn) {
        return sendJson(res, 400, { success: false, error: 'নির্দেশনার শিরোনাম ও বিস্তারিত বিবরণ আবশ্যক।' });
      }
      const senderId = authToken?.sub || body.sender_id || 'user-001';
      const sender = dbStore.getUserById(senderId);
      if (!sender) {
        return sendJson(res, 404, { success: false, error: 'প্রেরক নেতা পাওয়া যায়নি।' });
      }

      const validScopes: DirectiveScope[] = ['GLOBAL', 'DIVISION', 'DISTRICT', 'UPAZILA', 'UNION'];
      const scope: DirectiveScope = validScopes.includes(body.scope) ? body.scope : 'UNION';
      const validPriorities: DirectivePriority[] = ['NORMAL', 'URGENT', 'CRITICAL'];
      const priority: DirectivePriority = validPriorities.includes(body.priority) ? body.priority : 'NORMAL';

      // Auto-fill area defaults from sender's own unit when scoped below GLOBAL
      const targetDiv = scope === 'GLOBAL' ? undefined : (body.target_division_bn?.trim() || sender.division_name_bn);
      const targetDist =
        scope === 'GLOBAL' || scope === 'DIVISION'
          ? undefined
          : (body.target_district_bn?.trim() || sender.district_name_bn);
      const targetUpz =
        scope === 'GLOBAL' || scope === 'DIVISION' || scope === 'DISTRICT'
          ? undefined
          : (body.target_upazila_bn?.trim() || sender.upazila_name_bn);
      const targetUni =
        scope === 'UNION'
          ? (body.target_union_bn?.trim() || sender.union_name_bn)
          : undefined;

      const authCheck = canIssueDirectiveScope(sender, scope, {
        div: targetDiv,
        dist: targetDist,
        upz: targetUpz,
        uni: targetUni
      });
      if (!authCheck.allowed) {
        return sendJson(res, 403, { success: false, error: authCheck.reason || 'অনুমতি নেই।' });
      }

      const targetWing: PartyWing | 'ALL' =
        body.target_wing && body.target_wing !== 'ALL' ? sanitizeWing(body.target_wing) : 'ALL';

      const draftForMatch: PartyDirectiveItem = {
        id: 'tmp',
        title_bn: String(body.title_bn).trim(),
        body_bn: String(body.body_bn).trim(),
        scope,
        priority,
        target_wing: targetWing,
        target_division_bn: targetDiv,
        target_district_bn: targetDist,
        target_upazila_bn: targetUpz,
        target_union_bn: targetUni,
        sender_id: sender.id,
        sender_name: sender.full_name,
        sender_role: sender.role,
        sender_designation_bn: sender.designation_bn,
        sender_unit_bn: sender.unit_name_bn,
        recipient_count: 0,
        acknowledged_by_ids: [],
        created_at: ''
      };

      const targets = dbStore.getUsers().filter(
        (u) => (u.approval_status || 'APPROVED') === 'APPROVED' && doesCadreMatchDirective(u, draftForMatch)
      );

      const created = dbStore.addDirective({
        title_bn: draftForMatch.title_bn,
        body_bn: draftForMatch.body_bn,
        scope,
        priority,
        target_wing: targetWing,
        target_division_bn: targetDiv,
        target_district_bn: targetDist,
        target_upazila_bn: targetUpz,
        target_union_bn: targetUni,
        sender_id: sender.id,
        sender_name: sender.full_name,
        sender_role: sender.role,
        sender_designation_bn: sender.designation_bn,
        sender_unit_bn: sender.unit_name_bn,
        recipient_count: targets.length
      });
      saveDirectivesToDisk();

      const scopeTag =
        scope === 'GLOBAL'
          ? '🌐 গ্লোবাল নির্দেশনা'
          : scope === 'UNION'
            ? `📍 ${targetUni || 'ইউনিয়ন'} নির্দেশনা`
            : scope === 'UPAZILA'
              ? `📍 ${targetUpz || 'উপজেলা'} নির্দেশনা`
              : scope === 'DISTRICT'
                ? `📍 ${targetDist || 'জেলা'} নির্দেশনা`
                : `📍 ${targetDiv || 'বিভাগ'} নির্দেশনা`;

      const priEmoji = priority === 'CRITICAL' ? '🚨' : priority === 'URGENT' ? '⚡' : '📢';
      for (const u of targets) {
        if (u.id === sender.id) continue;
        dbStore.addNotification({
          target_user_id: u.id,
          title_bn: `${priEmoji} ${scopeTag}: ${created.title_bn}`,
          body_bn: `${sender.full_name} (${sender.designation_bn || sender.role}): ${created.body_bn.slice(0, 120)}`,
          category: priority === 'CRITICAL' ? 'EMERGENCY' : 'GENERAL',
          sender_id: sender.id,
          sender_name: sender.full_name,
          link_tab: 'directives',
          link_id: created.id
        });
        sendExpoPush(u.id, `${priEmoji} ${scopeTag}: ${created.title_bn}`, `${sender.full_name}: ${created.body_bn.slice(0, 90)}`);
      }
      saveNotificationsToDisk();

      return sendJson(res, 201, {
        success: true,
        message: `${scopeTag} সফলভাবে ${targets.length} জন নেতাকর্মীর কাছে নোটিফিকেশনসহ পাঠানো হয়েছে!`,
        data: { ...created, acknowledged_count: 1, acknowledged_by_me: true }
      });
    }

    if (pathname.startsWith('/api/directives/') && pathname.endsWith('/ack') && method === 'POST') {
      const id = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const cadreId = authToken?.sub || body.cadre_id || 'user-007';
      const updated = dbStore.acknowledgeDirective(id, cadreId);
      if (!updated) return sendJson(res, 404, { success: false, error: 'নির্দেশনা পাওয়া যায়নি।' });
      saveDirectivesToDisk();
      return sendJson(res, 200, {
        success: true,
        data: {
          ...updated,
          acknowledged_count: updated.acknowledged_by_ids.length,
          acknowledged_by_me: updated.acknowledged_by_ids.includes(cadreId)
        }
      });
    }

    // =========================================================================
    // 42. AUTOMATED DAILY AES-256-GCM ENCRYPTED BACKUP & RESTORE
    // =========================================================================
    if (pathname === '/api/security/backups' && method === 'GET') {
      if (!fs.existsSync(BACKUPS_DIR)) fs.mkdirSync(BACKUPS_DIR, { recursive: true });
      const items = fs
        .readdirSync(BACKUPS_DIR)
        .filter((f) => f.endsWith('.kormi.enc.json'))
        .sort()
        .reverse()
        .map((f) => {
          const st = fs.statSync(path.join(BACKUPS_DIR, f));
          return {
            filename: f,
            size_kb: Math.max(1, Math.round(st.size / 1024)),
            created_at: new Date(st.mtimeMs).toLocaleString('bn-BD'),
            encrypted: true
          };
        });
      return sendJson(res, 200, { success: true, data: items });
    }

    if (pathname === '/api/security/backups/create' && method === 'POST') {
      const meta = createEncryptedBackup('manual');
      const actorId = authToken?.sub || 'user-001';
      const actor = dbStore.getUserById(actorId);
      dbStore.addAuditLog({
        actor_id: actorId,
        actor_name: actor?.full_name || 'কেন্দ্রীয় অ্যাডমিন',
        actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
        action: 'PRIVACY_UPDATED',
        target_id: meta.filename,
        target_label_bn: `💾 এনক্রিপ্টেড ব্যাকআপ তৈরি: ${meta.filename} (${meta.size_kb} KB)`,
        ip_address: ip,
        severity: 'INFO'
      });
      saveAuditLogsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: `AES-256-GCM এনক্রিপ্টেড ব্যাকআপ তৈরি হয়েছে: ${meta.filename}`,
        data: meta
      });
    }

    if (pathname === '/api/security/backups/download' && method === 'GET') {
      const rawName = path.basename(urlObj.searchParams.get('file') || '');
      if (!rawName || !/^kormi-backup-[a-zA-Z0-9_-]+\.kormi\.enc\.json$/.test(rawName)) {
        return sendJson(res, 400, { success: false, error: 'অবৈধ ব্যাকআপ ফাইল নাম।' });
      }
      const fullPath = path.join(BACKUPS_DIR, rawName);
      if (!fs.existsSync(fullPath)) {
        return sendJson(res, 404, { success: false, error: 'ব্যাকআপ ফাইল পাওয়া যায়নি।' });
      }
      const raw = fs.readFileSync(fullPath, 'utf8');
      return sendJson(res, 200, { success: true, data: { filename: rawName, encrypted_payload: raw } });
    }

    if (pathname === '/api/security/backups/restore' && method === 'POST') {
      const body = await parseJsonBody(req);
      let rawPayload = typeof body.encrypted_payload === 'string' ? body.encrypted_payload : '';
      if (!rawPayload && body.filename) {
        const cleanName = path.basename(String(body.filename));
        if (/^kormi-backup-[a-zA-Z0-9_-]+\.kormi\.enc\.json$/.test(cleanName)) {
          const p = path.join(BACKUPS_DIR, cleanName);
          if (fs.existsSync(p)) rawPayload = fs.readFileSync(p, 'utf8');
        }
      }
      if (!rawPayload) {
        return sendJson(res, 400, { success: false, error: 'বৈধ এনক্রিপ্টেড ব্যাকআপ ফাইল বা পেলোড দিন।' });
      }
      try {
        const parsed = decryptJsonAtRest<any>(rawPayload);
        const d = parsed?.data;
        if (!d || !Array.isArray(d.users)) {
          return sendJson(res, 400, { success: false, error: 'ব্যাকআপ ডিক্রিপ্ট করা যায়নি অথবা ফরম্যাট সঠিক নয়।' });
        }
        if (Array.isArray(d.users)) dbStore.users = d.users;
        if (Array.isArray(d.detentionRecords)) dbStore.detentionRecords = d.detentionRecords;
        if (Array.isArray(d.dossiers)) dbStore.dossiers = d.dossiers;
        if (Array.isArray(d.partyDirectives)) dbStore.partyDirectives = d.partyDirectives;
        if (Array.isArray(d.safetyCheckIns)) dbStore.safetyCheckIns = d.safetyCheckIns;
        if (Array.isArray(d.fieldTasks)) dbStore.fieldTasks = d.fieldTasks;
        if (Array.isArray(d.e10Tallies)) dbStore.e10Tallies = d.e10Tallies;
        if (Array.isArray(d.voters)) dbStore.voters = d.voters;
        if (Array.isArray(d.partyEvents)) dbStore.partyEvents = d.partyEvents;
        if (Array.isArray(d.teamMessages)) dbStore.teamMessages = d.teamMessages;
        if (Array.isArray(d.notifications)) dbStore.notifications = d.notifications;
        if (Array.isArray(d.pointActivities)) dbStore.pointActivities = d.pointActivities;
        if (Array.isArray(d.socialMonitorEntries)) dbStore.socialMonitorEntries = d.socialMonitorEntries;
        if (d.appConfig) dbStore.updateAppConfig(d.appConfig);

        saveCadresToDisk();
        saveDetentionsToDisk();
        saveDossiersToDisk();
        saveDirectivesToDisk();
        saveSafetyCheckInsToDisk();
        saveFieldTasksToDisk();
        saveE10ToDisk();
        saveVotersToDisk();
        saveEventsToDisk();
        saveMessagesToDisk();
        saveNotificationsToDisk();
        savePointsToDisk();
        saveConfigToDisk();

        const actorId = authToken?.sub || 'user-001';
        const actor = dbStore.getUserById(actorId);
        dbStore.addAuditLog({
          actor_id: actorId,
          actor_name: actor?.full_name || 'কেন্দ্রীয় অ্যাডমিন',
          actor_role: actor?.role || 'HIGH_COMMAND_CENTRAL',
          action: 'PRIVACY_UPDATED',
          target_id: body.filename || 'uploaded-backup',
          target_label_bn: `♻️ এনক্রিপ্টেড ব্যাকআপ রিস্টোর সম্পন্ন (${d.users.length} জন কর্মী)`,
          ip_address: ip,
          severity: 'WARNING'
        });
        saveAuditLogsToDisk();

        return sendJson(res, 200, {
          success: true,
          message: `✅ ব্যাকআপ সফলভাবে রিস্টোর সম্পন্ন হয়েছে (${d.users.length} জন কর্মী, ${d.detentionRecords?.length || 0}টি কারাবন্দি রেকর্ড)!`
        });
      } catch {
        return sendJson(res, 400, { success: false, error: 'ব্যাকআপ ডিক্রিপশন ব্যর্থ হয়েছে — সঠিক এনক্রিপ্টেড ফাইল দিন।' });
      }
    }

    // =========================================================================
    // 41. DAILY ENGAGEMENT HUB (Briefing + 1-Tap Polls + Awami League Banners)
    // =========================================================================
    if (pathname === '/api/daily-hub' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || '';
      const pollsWithMine = dailyHubState.polls.map((p) => {
        const totalVotes = p.options.reduce((sum, o) => sum + (Number(o.votes) || 0), 0);
        return {
          id: p.id,
          question_bn: p.question_bn,
          created_at: p.created_at,
          options: p.options,
          total_votes: totalVotes,
          my_vote_option_id: requesterId ? p.votes_by_user?.[requesterId] || null : null
        };
      });
      const themeMap: Record<string, DailyBannerTemplate['theme_id']> = {
        emerald: 'victory_green',
        crimson: 'struggle_red',
        gold: 'royal_gold',
        obsidian: 'briefing_white'
      };
      const adminPosterTemplates: DailyBannerTemplate[] = dbStore
        .getPosterTemplates()
        .filter((p) => p.is_active !== false)
        .map((p) => ({
          id: p.id,
          title_bn: `📌 ${p.title_bn}`,
          headline_bn: p.title_bn,
          subline_bn: p.slogan_bn,
          theme_id: themeMap[(p as any).theme_color] || 'victory_green'
        }));
      return sendJson(res, 200, {
        success: true,
        data: {
          briefing: dailyHubState.briefing,
          polls: pollsWithMine,
          banner_templates: [...adminPosterTemplates, ...dailyHubState.banner_templates]
        }
      });
    }

    if (pathname === '/api/daily-hub/briefing' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn || !body.summary_bn) {
        return sendJson(res, 400, { success: false, error: 'ব্রিফিংয়ের শিরোনাম ও মূল বার্তা আবশ্যক।' });
      }
      dailyHubState.briefing = {
        id: `brief-${Date.now()}`,
        title_bn: String(body.title_bn).trim(),
        summary_bn: String(body.summary_bn).trim(),
        banner_slogan_bn: String(body.banner_slogan_bn || dailyHubState.briefing.banner_slogan_bn).trim(),
        issued_by_bn: String(body.issued_by_bn || 'কেন্দ্রীয় সমন্বয় সেল • বাংলাদেশ আওয়ামী লীগ').trim(),
        published_at: new Date().toISOString().split('T')[0]
      };
      saveDailyHubToDisk();
      sendExpoPush('ALL', `📰 আজকের ব্রিফিং: ${dailyHubState.briefing.title_bn}`, dailyHubState.briefing.summary_bn.slice(0, 100));
      return sendJson(res, 201, { success: true, data: dailyHubState.briefing });
    }

    if (pathname === '/api/daily-hub/polls' && method === 'POST') {
      const body = await parseJsonBody(req);
      const opts = Array.isArray(body.options) ? body.options.filter((x: any) => String(x || '').trim()) : [];
      if (!body.question_bn || opts.length < 2) {
        return sendJson(res, 400, { success: false, error: 'প্রশ্ন এবং কমপক্ষে ২টি অপশন দিন।' });
      }
      const newPoll: DailyPollItem = {
        id: `poll-${Date.now()}`,
        question_bn: String(body.question_bn).trim(),
        created_at: new Date().toISOString().split('T')[0],
        options: opts.slice(0, 4).map((lbl: string, idx: number) => ({
          id: `opt-${Date.now()}-${idx}`,
          label_bn: String(lbl).trim(),
          votes: 0
        })),
        votes_by_user: {}
      };
      dailyHubState.polls.unshift(newPoll);
      dailyHubState.polls = dailyHubState.polls.slice(0, 10);
      saveDailyHubToDisk();
      return sendJson(res, 201, { success: true, data: newPoll });
    }

    if (pathname.startsWith('/api/daily-hub/polls/') && pathname.endsWith('/vote') && method === 'POST') {
      const pollId = pathname.split('/')[4];
      const body = await parseJsonBody(req);
      const userId = authToken?.sub || body.user_id || 'user-007';
      const optionId = String(body.option_id || '');
      const poll = dailyHubState.polls.find((p) => p.id === pollId);
      if (!poll) {
        return sendJson(res, 404, { success: false, error: 'পোল পাওয়া যায়নি।' });
      }
      const targetOpt = poll.options.find((o) => o.id === optionId);
      if (!targetOpt) {
        return sendJson(res, 400, { success: false, error: 'সঠিক অপশন নির্বাচন করুন।' });
      }
      const prevOptId = poll.votes_by_user[userId];
      let pointsAwarded = 0;
      if (prevOptId && prevOptId !== optionId) {
        const prevOpt = poll.options.find((o) => o.id === prevOptId);
        if (prevOpt && prevOpt.votes > 0) prevOpt.votes -= 1;
        targetOpt.votes += 1;
      } else if (!prevOptId) {
        targetOpt.votes += 1;
        pointsAwarded = 5;
        const voterUser = dbStore.getUserById(userId);
        dbStore.awardPoints({
          cadre_id: userId,
          cadre_name: voterUser?.full_name || 'কর্মী',
          action_type: 'DAILY_MISSION',
          points: 5,
          title_bn: '🗳️ দৈনিক জনমত পোলে ১-ট্যাপ ভোট',
          description_bn: poll.question_bn
        });
        saveCadresToDisk();
        savePointsToDisk();
      }
      poll.votes_by_user[userId] = optionId;
      saveDailyHubToDisk();
      const totalVotes = poll.options.reduce((sum, o) => sum + (Number(o.votes) || 0), 0);
      return sendJson(res, 200, {
        success: true,
        data: {
          id: poll.id,
          question_bn: poll.question_bn,
          created_at: poll.created_at,
          options: poll.options,
          total_votes: totalVotes,
          my_vote_option_id: optionId,
          points_awarded: pointsAwarded
        }
      });
    }

    if (pathname === '/api/daily-hub/banner-shared' && method === 'POST') {
      const body = await parseJsonBody(req);
      const userId = authToken?.sub || body.user_id || 'user-007';
      const bannerUser = dbStore.getUserById(userId);
      dbStore.awardPoints({
        cadre_id: userId,
        cadre_name: bannerUser?.full_name || 'কর্মী',
        action_type: 'POSTER_CAMPAIGN',
        points: 10,
        title_bn: '🎨 নিজস্ব ছবি-নামসহ দলীয় ব্যানার তৈরি ও শেয়ার',
        description_bn: 'নিজস্ব ছবি ও নামসহ আওয়ামী লীগ ব্যানার তৈরি ও শেয়ার'
      });
      saveCadresToDisk();
      savePointsToDisk();
      return sendJson(res, 200, { success: true, data: { points_awarded: 10 } });
    }

    // 42. TARGETED PUSH NOTIFICATION BROADCAST (District / Division / Wing)
    if (pathname === '/api/notifications/broadcast' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.title_bn || !body.body_bn) {
        return sendJson(res, 400, { success: false, error: 'শিরোনাম ও মূল বার্তা আবশ্যক।' });
      }
      const targetDiv = body.target_division_bn && body.target_division_bn !== 'ALL' ? String(body.target_division_bn) : '';
      const targetDist = body.target_district_bn && body.target_district_bn !== 'ALL' ? String(body.target_district_bn) : '';
      const targetWing = body.target_wing && body.target_wing !== 'ALL' ? String(body.target_wing) : '';
      const sender = authToken ? dbStore.getUserById(authToken.sub) : undefined;

      const recipients = dbStore.getUsers().filter((u) => {
        if (!u.is_active || u.account_status === 'DISABLED' || u.account_status === 'EXPELLED') return false;
        if (targetDiv && !areaMatches(u.division_name_bn, targetDiv)) return false;
        if (targetDist && !areaMatches(u.district_name_bn, targetDist)) return false;
        if (targetWing && (u.wing || 'AWAMI_LEAGUE') !== targetWing) return false;
        return true;
      });

      for (const u of recipients) {
        dbStore.addNotification({
          target_user_id: u.id,
          title_bn: String(body.title_bn).trim(),
          body_bn: String(body.body_bn).trim(),
          category: 'GENERAL',
          sender_id: sender?.id || 'user-001',
          sender_name: sender?.full_name || 'কেন্দ্রীয় কমান্ড',
          link_tab: 'home'
        });
        sendExpoPush(u.id, String(body.title_bn).trim(), String(body.body_bn).trim());
      }
      saveNotificationsToDisk();
      return sendJson(res, 201, {
        success: true,
        message: `✅ মোট ${recipients.length} জন কর্মীর ফোনে টার্গেটেড নোটিফিকেশন পাঠানো হয়েছে।`,
        data: { sent_count: recipients.length }
      });
    }

    // =========================================================================
    // 43. FACEBOOK-STYLE PARTY GROUPS & GROUP DISCUSSION (Admin + Leader CRUD)
    // =========================================================================
    if (pathname === '/api/groups' && method === 'GET') {
      const requesterId = urlObj.searchParams.get('requesterId') || authToken?.sub || '';
      const viewer = requesterId ? dbStore.getUserById(requesterId) : undefined;
      const isCentral = isTopCommand(viewer?.role);
      const list = groupsStore.groups.filter((g) => {
        if (isCentral || !requesterId) return true;
        return (
          g.is_active &&
          (g.member_ids.includes(requesterId) || g.admin_ids.includes(requesterId) || g.created_by_id === requesterId)
        );
      });
      return sendJson(res, 200, { success: true, data: list });
    }

    if (pathname === '/api/groups' && method === 'POST') {
      const body = await parseJsonBody(req);
      const creatorId = authToken?.sub || body.created_by_id || 'user-001';
      const creator = dbStore.getUserById(creatorId);
      const creatorRank = creator ? (ROLE_RANK[creator.role] ?? 0) : 7;
      if (creator && creatorRank < 2) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র নেতা ও অ্যাডমিনিস্ট্রেশন নতুন গ্রুপ তৈরি করতে পারবেন।' });
      }
      if (!body.name_bn || !String(body.name_bn).trim()) {
        return sendJson(res, 400, { success: false, error: 'গ্রুপের নাম আবশ্যক।' });
      }
      const initialMembers = Array.isArray(body.member_ids) ? body.member_ids.map(String) : [];
      const memberSet = Array.from(new Set([creatorId, ...initialMembers]));
      const newGroup: CommunityGroupRecord = {
        id: `grp-${Date.now()}`,
        name_bn: String(body.name_bn).trim(),
        description_bn: String(body.description_bn || 'দলীয় সমন্বয় ও আলোচনা গ্রুপ').trim(),
        wing: body.wing || creator?.wing || 'AWAMI_LEAGUE',
        division_name_bn: body.division_name_bn || creator?.division_name_bn,
        district_name_bn: body.district_name_bn || creator?.district_name_bn,
        upazila_name_bn: body.upazila_name_bn || creator?.upazila_name_bn,
        union_name_bn: body.union_name_bn || creator?.union_name_bn,
        created_by_id: creatorId,
        created_by_name: creator?.full_name || body.created_by_name || 'নেতা',
        admin_ids: [creatorId],
        member_ids: memberSet,
        is_active: true,
        created_at: new Date().toISOString().split('T')[0]
      };
      groupsStore.groups.unshift(newGroup);
      saveGroupsToDisk();
      for (const mid of memberSet) {
        if (mid === creatorId) continue;
        dbStore.addNotification({
          target_user_id: mid,
          title_bn: `👥 নতুন গ্রুপে যুক্ত হয়েছেন: ${newGroup.name_bn}`,
          body_bn: `${newGroup.created_by_name} আপনাকে এই গ্রুপে যুক্ত করেছেন।`,
          category: 'MESSAGE',
          sender_id: creatorId,
          sender_name: newGroup.created_by_name,
          link_tab: 'comms'
        });
        sendExpoPush(mid, `👥 নতুন গ্রুপ: ${newGroup.name_bn}`, `${newGroup.created_by_name} আপনাকে যুক্ত করেছেন।`);
      }
      saveNotificationsToDisk();
      return sendJson(res, 201, { success: true, data: newGroup });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/members') && method === 'POST') {
      const groupId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const actorId = authToken?.sub || body.actor_id || 'user-001';
      const actor = dbStore.getUserById(actorId);
      const grp = groupsStore.groups.find((g) => g.id === groupId);
      if (!grp) return sendJson(res, 404, { success: false, error: 'গ্রুপ পাওয়া যায়নি।' });
      const canManage =
        !actor ||
        actor.role === 'HIGH_COMMAND_CENTRAL' ||
        (ROLE_RANK[actor.role] ?? 0) >= 5 ||
        grp.admin_ids.includes(actorId) ||
        grp.created_by_id === actorId;
      if (!canManage) {
        return sendJson(res, 403, { success: false, error: 'শুধুমাত্র গ্রুপের নেতা বা অ্যাডমিন সদস্য যোগ/বাদ দিতে পারবেন।' });
      }
      const toAdd: string[] = Array.isArray(body.add_member_ids) ? body.add_member_ids.map(String) : [];
      const toRemove: string = body.remove_member_id ? String(body.remove_member_id) : '';
      const newlyAdded: string[] = [];
      for (const mid of toAdd) {
        if (!grp.member_ids.includes(mid)) {
          grp.member_ids.push(mid);
          newlyAdded.push(mid);
        }
      }
      if (toRemove && toRemove !== grp.created_by_id) {
        grp.member_ids = grp.member_ids.filter((id) => id !== toRemove);
      }
      saveGroupsToDisk();
      for (const mid of newlyAdded) {
        dbStore.addNotification({
          target_user_id: mid,
          title_bn: `👥 গ্রুপে যুক্ত হয়েছেন: ${grp.name_bn}`,
          body_bn: `${actor?.full_name || 'নেতা'} আপনাকে গ্রুপে যোগ করেছেন।`,
          category: 'MESSAGE',
          sender_id: actorId,
          sender_name: actor?.full_name || 'নেতা',
          link_tab: 'comms'
        });
      }
      if (newlyAdded.length > 0) saveNotificationsToDisk();
      return sendJson(res, 200, { success: true, data: grp });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/messages') && method === 'GET') {
      const groupId = pathname.split('/')[3];
      const msgs = groupsStore.messages.filter((m) => m.group_id === groupId);
      return sendJson(res, 200, { success: true, data: msgs });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/messages') && method === 'POST') {
      const groupId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const grp = groupsStore.groups.find((g) => g.id === groupId);
      if (!grp) return sendJson(res, 404, { success: false, error: 'গ্রুপ পাওয়া যায়নি।' });
      if (!grp.is_active) {
        return sendJson(res, 403, { success: false, error: 'এই গ্রুপটি অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ রাখা হয়েছে।' });
      }
      const senderId = authToken?.sub || body.sender_id || 'user-007';
      const sender = dbStore.getUserById(senderId);
      const content = String(body.content_bn || body.content || '').trim();
      if (!content) return sendJson(res, 400, { success: false, error: 'বার্তা লিখুন।' });
      const msg: GroupMessageRecord = {
        id: `gmsg-${Date.now()}`,
        group_id: groupId,
        sender_id: senderId,
        sender_name: sender?.full_name || body.sender_name || 'কর্মী',
        sender_role_bn: sender?.designation_bn || '',
        content_bn: content,
        created_at: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })
      };
      groupsStore.messages.push(msg);
      if (groupsStore.messages.length > 1000) {
        groupsStore.messages = groupsStore.messages.slice(-1000);
      }
      saveGroupsToDisk();
      return sendJson(res, 201, { success: true, data: msg });
    }

    if (pathname.startsWith('/api/groups/') && !pathname.endsWith('/members') && !pathname.endsWith('/messages')) {
      const groupId = pathname.split('/')[3];
      if (method === 'PATCH') {
        const body = await parseJsonBody(req);
        const grp = groupsStore.groups.find((g) => g.id === groupId);
        if (!grp) return sendJson(res, 404, { success: false, error: 'গ্রুপ পাওয়া যায়নি।' });
        if (typeof body.is_active === 'boolean') grp.is_active = body.is_active;
        if (body.name_bn) grp.name_bn = String(body.name_bn).trim();
        saveGroupsToDisk();
        return sendJson(res, 200, { success: true, data: grp });
      }
      if (method === 'DELETE') {
        groupsStore.groups = groupsStore.groups.filter((g) => g.id !== groupId);
        groupsStore.messages = groupsStore.messages.filter((m) => m.group_id !== groupId);
        saveGroupsToDisk();
        return sendJson(res, 200, { success: true, message: 'গ্রুপ মুছে ফেলা হয়েছে।' });
      }
    }

    // 25. Notice Read-Receipt Confirmation (Leader -> Kormi Read-Receipt)
    if (pathname.startsWith('/api/notices/') && pathname.endsWith('/ack') && (method === 'POST' || method === 'PATCH')) {
      const noticeId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const userId = authToken?.sub || body.user_id || 'user-007';
      const user = dbStore.getUserById(userId);
      const notice = dbStore.getNotices().find((n: any) => n.id === noticeId) as any;
      if (!notice) {
        return sendJson(res, 404, { success: false, error: 'নোটিশ পাওয়া যায়নি।' });
      }
      if (!Array.isArray(notice.read_by)) notice.read_by = [];
      if (!notice.read_by.some((r: any) => r.user_id === userId)) {
        notice.read_by.push({
          user_id: userId,
          user_name: user?.full_name || body.user_name || 'কর্মী',
          unit_name_bn: user?.unit_name_bn || '',
          read_at: new Date().toISOString()
        });
        saveCommunityToDisk();
      }
      return sendJson(res, 200, { success: true, message: '✅ নোটিশ পড়া নিশ্চিত হয়েছে।', data: notice });
    }

    // 26. Field Task / Rally GPS Check-in
    if (pathname.startsWith('/api/field-tasks/') && pathname.endsWith('/checkin') && method === 'POST') {
      const taskId = pathname.split('/')[3];
      const body = await parseJsonBody(req);
      const task = dbStore.fieldTasks.find((t: any) => t.id === taskId) as any;
      if (!task) {
        return sendJson(res, 404, { success: false, error: 'টাস্ক পাওয়া যায়নি।' });
      }
      const cadreId = authToken?.sub || body.cadre_id || 'user-007';
      const cadre = dbStore.getUserById(cadreId);
      if (!Array.isArray(task.checkins)) task.checkins = [];
      if (!task.checkins.some((c: any) => c.cadre_id === cadreId)) {
        task.checkins.push({
          cadre_id: cadreId,
          cadre_name: cadre?.full_name || body.cadre_name || 'কর্মী',
          unit_name_bn: cadre?.unit_name_bn || '',
          latitude: Number(body.latitude) || 23.8103,
          longitude: Number(body.longitude) || 90.4125,
          note: String(body.note || 'GPS উপস্থিতি নিশ্চিত').trim(),
          checked_in_at: new Date().toISOString()
        });
        task.attendees_count = Math.max(Number(task.attendees_count) || 0, task.checkins.length);
        if (cadre) {
          cadre.loyalty_points = (cadre.loyalty_points || 0) + 15;
          saveCadresToDisk();
        }
        saveFieldTasksToDisk();
      }
      return sendJson(res, 200, {
        success: true,
        message: '📍 উপস্থিতি (GPS Check-in) সফল হয়েছে (+১৫ পয়েন্ট)!',
        data: task
      });
    }

    // 27. Central Command Summary Analytics (District Heatmap, Sector Breakdown, Smart Dedup)
    if (pathname === '/api/analytics/command-summary' && method === 'GET') {
      const detentions = dbStore.getDetentionRecords();
      const media = dbStore.getSocialMonitorEntries();
      const sosAlerts = dbStore.getSosAlerts();
      const aidRequests = dbStore.getAidRequests();
      const users = dbStore.getUsers();

      const districtMap = new Map<string, {
        district_bn: string;
        detentions: number;
        martyrs: number;
        injured: number;
        media_dossiers: number;
        active_sos: number;
        total_incidents: number;
      }>();

      const getBucket = (raw?: string) => {
        const key = (raw || 'অনির্ধারিত').trim();
        let b = districtMap.get(key);
        if (!b) {
          b = { district_bn: key, detentions: 0, martyrs: 0, injured: 0, media_dossiers: 0, active_sos: 0, total_incidents: 0 };
          districtMap.set(key, b);
        }
        return b;
      };

      const nowMs = Date.now();
      const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
      let totalMartyrs = 0;
      let totalInjured = 0;
      let upcomingHearings3d = 0;

      const detNameCount = new Map<string, { count: number; ids: string[]; label: string }>();
      for (const d of detentions as any[]) {
        const b = getBucket(d.district_name_bn || d.unit_name_bn?.split('•')?.pop());
        if (d.incident_type === 'MARTYR' || d.status === 'MARTYR') {
          b.martyrs += 1;
          totalMartyrs += 1;
        } else if (d.incident_type === 'INJURED' || d.status === 'INJURED') {
          b.injured += 1;
          totalInjured += 1;
        } else {
          b.detentions += 1;
        }
        b.total_incidents += 1;
        if (d.next_hearing_date) {
          const hMs = Date.parse(d.next_hearing_date);
          if (Number.isFinite(hMs) && hMs >= nowMs - 86400000 && hMs <= nowMs + threeDaysMs) {
            upcomingHearings3d += 1;
          }
        }
        const normName = String(d.full_name || '').trim().toLowerCase();
        if (normName) {
          const prev = detNameCount.get(normName) || { count: 0, ids: [] as string[], label: d.full_name };
          prev.count += 1;
          prev.ids.push(d.id);
          detNameCount.set(normName, prev);
        }
      }

      const sectorCount = new Map<string, number>();
      const mediaNameCount = new Map<string, { count: number; ids: string[]; label: string }>();
      for (const m of media as any[]) {
        const b = getBucket(m.district_name_bn || 'জাতীয় / অনলাইন');
        b.media_dossiers += 1;
        b.total_incidents += 1;
        const sec = m.sector_category || 'OTHER';
        sectorCount.set(sec, (sectorCount.get(sec) || 0) + 1);
        const speaker = String(m.speaker_name || '').trim().toLowerCase();
        if (speaker && speaker.length > 2) {
          const prev = mediaNameCount.get(speaker) || { count: 0, ids: [] as string[], label: m.speaker_name };
          prev.count += 1;
          prev.ids.push(m.id);
          mediaNameCount.set(speaker, prev);
        }
      }

      let activeSos = 0;
      for (const s of sosAlerts) {
        if (s.status === 'ACTIVE') {
          activeSos += 1;
          const b = getBucket(s.district_name_bn || s.unit_name_bn?.split('•')?.pop());
          b.active_sos += 1;
          b.total_incidents += 1;
        }
      }

      const duplicateAlerts: { type: 'DETENTION' | 'MEDIA'; key: string; label: string; count: number; ids: string[] }[] = [];
      for (const [key, val] of detNameCount.entries()) {
        if (val.count >= 2) duplicateAlerts.push({ type: 'DETENTION', key, label: val.label, count: val.count, ids: val.ids });
      }
      for (const [key, val] of mediaNameCount.entries()) {
        if (val.count >= 2) duplicateAlerts.push({ type: 'MEDIA', key, label: val.label, count: val.count, ids: val.ids });
      }

      const pendingAidBdt = aidRequests
        .filter((a: any) => a.status === 'PENDING' || a.status === 'APPROVED')
        .reduce((acc: number, a: any) => acc + (Number(a.amount_needed_bdt) || 0), 0);

      return sendJson(res, 200, {
        success: true,
        data: {
          totals: {
            active_sos: activeSos,
            total_detentions: detentions.length,
            total_martyrs: totalMartyrs,
            total_injured: totalInjured,
            upcoming_hearings_3d: upcomingHearings3d,
            pending_aid_bdt: pendingAidBdt,
            total_media_dossiers: media.length,
            total_cadres: users.length
          },
          district_heatmap: Array.from(districtMap.values()).sort((a, b) => b.total_incidents - a.total_incidents).slice(0, 20),
          sector_breakdown: Array.from(sectorCount.entries()).map(([sector, count]) => ({ sector, count })).sort((a, b) => b.count - a.count),
          duplicate_alerts: duplicateAlerts.slice(0, 25)
        }
      });
    }

    // 28. Password-Protected Expiring Dossier Share Links (24h TTL)
    if (pathname === '/api/dossiers/share' && method === 'POST') {
      const body = await parseJsonBody(req);
      const kind = body.kind === 'MEDIA' ? 'MEDIA' : 'DETENTION';
      const targetId = String(body.target_id || '').trim();
      const password = String(body.password || '').trim();
      if (!targetId || password.length < 4) {
        return sendJson(res, 400, { success: false, error: 'টার্গেট আইডি এবং কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড আবশ্যক।' });
      }
      const record =
        kind === 'MEDIA'
          ? dbStore.getSocialMonitorEntries().find((m) => m.id === targetId)
          : dbStore.getDetentionRecords().find((d) => d.id === targetId);
      if (!record) {
        return sendJson(res, 404, { success: false, error: 'রেকর্ড পাওয়া যায়নি।' });
      }
      const shareToken = nodeCrypto.randomBytes(12).toString('hex');
      const passHash = nodeCrypto.createHash('sha256').update(`share:${password}`).digest('hex');
      const ttlHours = Math.min(72, Math.max(1, Number(body.ttl_hours) || 24));
      (globalThis as any).__kormiShareLinks = (globalThis as any).__kormiShareLinks || new Map();
      (globalThis as any).__kormiShareLinks.set(shareToken, {
        kind,
        targetId,
        passHash,
        createdBy: authToken?.sub || 'user-001',
        expiresAt: Date.now() + ttlHours * 3600 * 1000
      });
      void saveStateBlob('share_links', Array.from((globalThis as any).__kormiShareLinks.entries()));
      return sendJson(res, 201, {
        success: true,
        data: {
          token: shareToken,
          expires_in_hours: ttlHours,
          share_path: `/api/shared/${shareToken}`
        }
      });
    }

    if (pathname.startsWith('/api/shared/') && method === 'GET') {
      const shareToken = pathname.split('/')[3];
      const password = String(urlObj.searchParams.get('password') || '').trim();
      const store: Map<string, any> = (globalThis as any).__kormiShareLinks || new Map();
      const entry = store.get(shareToken);
      if (!entry || Date.now() > entry.expiresAt) {
        return sendJson(res, 404, { success: false, error: 'শেয়ার লিংকটির মেয়াদ শেষ অথবা পাওয়া যায়নি।' });
      }
      const passHash = nodeCrypto.createHash('sha256').update(`share:${password}`).digest('hex');
      if (passHash !== entry.passHash) {
        return sendJson(res, 401, { success: false, error: 'সঠিক পাসওয়ার্ড দিন।' });
      }
      const record =
        entry.kind === 'MEDIA'
          ? dbStore.getSocialMonitorEntries().find((m) => m.id === entry.targetId)
          : dbStore.getDetentionRecords().find((d) => d.id === entry.targetId);
      if (!record) {
        return sendJson(res, 404, { success: false, error: 'মূল রেকর্ডটি পাওয়া যায়নি।' });
      }
      return sendJson(res, 200, {
        success: true,
        data: {
          kind: entry.kind,
          expires_at: new Date(entry.expiresAt).toISOString(),
          record
        }
      });
    }

    // 29. Cadre Unit Transfer Requests & Approval (Preserves Loyalty Points & Tenure History)
    if (pathname === '/api/transfers' && method === 'GET') {
      const list: any[] = (globalThis as any).__kormiTransfers || [];
      return sendList(res, list, urlObj);
    }

    if (pathname === '/api/transfers' && method === 'POST') {
      const body = await parseJsonBody(req);
      const cadreId = authToken?.sub || body.cadre_id;
      const cadre = dbStore.getUserById(cadreId);
      if (!cadre || !body.to_unit_name_bn) {
        return sendJson(res, 400, { success: false, error: 'কর্মী এবং নতুন ইউনিটের নাম আবশ্যক।' });
      }
      const list: any[] = ((globalThis as any).__kormiTransfers = (globalThis as any).__kormiTransfers || []);
      const item = {
        id: `trf-${Date.now()}`,
        cadre_id: cadre.id,
        cadre_name: cadre.full_name,
        from_unit_name_bn: cadre.unit_name_bn,
        to_unit_name_bn: String(body.to_unit_name_bn).trim(),
        to_division_name_bn: body.to_division_name_bn ? String(body.to_division_name_bn).trim() : cadre.division_name_bn,
        to_district_name_bn: body.to_district_name_bn ? String(body.to_district_name_bn).trim() : cadre.district_name_bn,
        to_upazila_name_bn: body.to_upazila_name_bn ? String(body.to_upazila_name_bn).trim() : cadre.upazila_name_bn,
        reason_bn: String(body.reason_bn || 'সাংগঠনিক বদলি').trim(),
        status: 'PENDING',
        created_at: new Date().toISOString()
      };
      list.unshift(item);
      void saveStateBlob('transfers', list);
      return sendJson(res, 201, { success: true, data: item });
    }

    if (pathname.startsWith('/api/transfers/') && pathname.endsWith('/approve') && method === 'POST') {
      const trfId = pathname.split('/')[3];
      const list: any[] = (globalThis as any).__kormiTransfers || [];
      const item = list.find((t) => t.id === trfId);
      if (!item) return sendJson(res, 404, { success: false, error: 'ট্রান্সফার আবেদন পাওয়া যায়নি।' });
      const cadre = dbStore.getUserById(item.cadre_id);
      if (cadre) {
        cadre.unit_name_bn = item.to_unit_name_bn;
        cadre.division_name_bn = item.to_division_name_bn;
        cadre.district_name_bn = item.to_district_name_bn;
        cadre.upazila_name_bn = item.to_upazila_name_bn;
        saveCadresToDisk();
      }
      item.status = 'APPROVED';
      item.approved_by = authToken?.sub || 'user-001';
      void saveStateBlob('transfers', list);
      return sendJson(res, 200, { success: true, message: '✅ ইউনিট ট্রান্সফার অনুমোদিত হয়েছে (পয়েন্ট ও ইতিহাস অক্ষুণ্ণ আছে)।', data: item });
    }

    // 30. App Version & Auto-Update Notifier (Public)
    if (pathname === '/api/app-version' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        data: {
          latest_version: '1.1.0',
          min_supported_version: '1.0.0',
          apk_url: 'https://github.com/raihancsegit/kormi-management/releases/download/v1.0.0-latest/AwamiLeague-Kormi-App-v1.0.0.apk',
          release_notes_bn: 'নতুন আপডেট: বাধ্যতামূলক পিন সুরক্ষা, ফুল Light Mode, ১৩টি সংগঠনের উইং ফিল্টার, নেতা কমান্ড সেটিংস ও Deep Link Google/Facebook OAuth।'
        }
      });
    }

    // 31. Real-Time SSE Live Event Stream
    if (pathname === '/api/events/stream' && method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': resolveCorsOrigin(req),
      });
      res.write(`event: CONNECTED\ndata: ${JSON.stringify({ ok: true, at: new Date().toISOString() })}\n\n`);
      sseClients.add(res);
      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    // 32. Supabase Storage Cloud Media Upload (Replaces heavy Base64 strings with CDN URLs)
    if (pathname === '/api/media/upload' && method === 'POST') {
      const body = await parseJsonBody(req);
      const dataUrl = String(body.data_url || '').trim();
      const folder = String(body.folder || 'evidence').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!dataUrl.startsWith('data:')) {
        return sendJson(res, 400, { success: false, error: 'বৈধ Base64 মিডিয়া ডেটা আবশ্যক।' });
      }
      const publicUrl = await uploadBase64ToSupabaseStorage(dataUrl, folder);
      return sendJson(res, 200, {
        success: true,
        data: {
          url: publicUrl || dataUrl,
          stored_in_cloud: Boolean(publicUrl)
        }
      });
    }

    // 33. Interactive Org-Chart Tree (Division -> District -> Upazila/MP -> Wing Breakdown)
    if (pathname === '/api/org-tree' && method === 'GET') {
      const users = dbStore.getUsers().filter((u) => (u.approval_status || 'APPROVED') === 'APPROVED');
      const divMap = new Map<string, {
        division_bn: string;
        total: number;
        leaders: number;
        former_leaders: number;
        wings: Record<string, number>;
        districts: Map<string, { district_bn: string; total: number; leaders: number; sample_leaders: { id: string; full_name: string; role: string; designation_bn?: string }[] }>;
      }>();

      for (const u of users) {
        const div = (u.division_name_bn || 'ঢাকা').trim();
        const dist = (u.district_name_bn || 'ঢাকা').trim();
        let dNode = divMap.get(div);
        if (!dNode) {
          dNode = { division_bn: div, total: 0, leaders: 0, former_leaders: 0, wings: {}, districts: new Map() };
          divMap.set(div, dNode);
        }
        dNode.total += 1;
        const isLdr = (ROLE_RANK[u.role] ?? 0) >= 2;
        if (isLdr) dNode.leaders += 1;
        if (u.is_former_leader) dNode.former_leaders += 1;
        const w = u.wing || 'AWAMI_LEAGUE';
        dNode.wings[w] = (dNode.wings[w] || 0) + 1;

        let distNode = dNode.districts.get(dist);
        if (!distNode) {
          distNode = { district_bn: dist, total: 0, leaders: 0, sample_leaders: [] };
          dNode.districts.set(dist, distNode);
        }
        distNode.total += 1;
        if (isLdr) {
          distNode.leaders += 1;
          if (distNode.sample_leaders.length < 4) {
            distNode.sample_leaders.push({ id: u.id, full_name: u.full_name, role: u.role, designation_bn: u.designation_bn });
          }
        }
      }

      const tree = Array.from(divMap.values()).map((d) => ({
        ...d,
        districts: Array.from(d.districts.values()).sort((a, b) => b.total - a.total)
      })).sort((a, b) => b.total - a.total);

      return sendJson(res, 200, { success: true, data: tree });
    }

    // 34. Smart Counter-Narrative & Fact-Check Draft Generator
    if (pathname === '/api/ai/counter-draft' && method === 'POST') {
      const body = await parseJsonBody(req);
      const excerpt = String(body.excerpt || '').trim();
      const sector = String(body.sector || 'POLITICAL').trim();
      const platform = String(body.platform || 'FACEBOOK').trim();
      if (excerpt.length < 5) {
        return sendJson(res, 400, { success: false, error: 'বিশ্লেষণের জন্য কমপক্ষে ৫ অক্ষরের তথ্য দিন।' });
      }
      const sectorLabelMap: Record<string, string> = {
        POLICE: 'আইনশৃঙ্খলা / পুলিশ',
        BGB: 'সীমান্তরক্ষী / বিজিবি',
        ARMY: 'সশস্ত্র বাহিনী',
        RAB: 'র‍্যাব',
        ADMIN: 'প্রশাসন',
        MEDIA: 'সংবাদমাধ্যম',
        POLITICAL: 'রাজনৈতিক প্রতিপক্ষ'
      };
      const secBn = sectorLabelMap[sector] || 'অন্যান্য';
      const draftBn = [
        `📌 বিষয় সারসংক্ষেপ (${platform} • সেক্টর: ${secBn}): "${excerpt.slice(0, 120)}${excerpt.length > 120 ? '...' : ''}"`,
        `✅ ১. তথ্য-ভিত্তিক অবস্থান: এই বক্তব্য/প্রচারণার কোনো প্রমাণিত নথি বা আদালতের রায় নেই; এটি উদ্দেশ্যপ্রণোদিত গুজব ও দলীয় ভাবমূর্তি ক্ষুণ্ণ করার অপচেষ্টা।`,
        `✅ ২. সাংগঠনিক পাল্টা বক্তব্য: বাংলাদেশ আওয়ামী লীগের তৃণমূল থেকে কেন্দ্রীয় পর্যায়ের সকল ইউনিট শান্তিপূর্ণ, সাংবিধানিক ও জনগণের অধিকার রক্ষার আন্দোলনে ঐক্যবদ্ধ।`,
        `✅ ৩. করণীয়: মূল পোস্টের লিংক ও স্ক্রিনশট ডসিয়ারে সংরক্ষণ করুন, আইনি সেলের সাথে সমন্বয় করুন এবং আমাদের অফিসিয়াল পেজ থেকে এই সত্য তথ্য শেয়ার করুন।`
      ].join('\n\n');

      return sendJson(res, 200, {
        success: true,
        data: {
          sector_bn: secBn,
          recommended_status: 'NEEDS_COUNTER_RESPONSE',
          draft_bn: draftBn
        }
      });
    }

    // Fallthrough 404
    return sendJson(res, 404, {
      success: false,
      error: `রুট পাওয়া যায়নি: ${method} ${pathname}`
    });

  } catch (err: any) {
    console.error('API Error:', err);
    const code = Number(err.statusCode) || 500;
    return sendJson(res, code, {
      success: false,
      error: err.message || 'Internal Server Error'
    });
  }
});

server.listen(PORT, () => {
  console.log(`[KormiShakti Backend API] Running on http://localhost:${PORT}`);
  void initSupabaseSync(dbStore, {
    onLoadedBlobs: (blobs) => {
      if (Array.isArray(blobs.posts)) dbStore.posts = blobs.posts;
      if (Array.isArray(blobs.e10_tallies)) dbStore.e10Tallies = blobs.e10_tallies;
      if (Array.isArray(blobs.voters)) dbStore.voters = blobs.voters;
      if (blobs.community) {
        if (Array.isArray(blobs.community.partyPolls)) dbStore.partyPolls = blobs.community.partyPolls;
        if (Array.isArray(blobs.community.partyNotices)) dbStore.partyNotices = blobs.community.partyNotices;
        if (Array.isArray(blobs.community.aidRequests)) dbStore.aidRequests = blobs.community.aidRequests;
        if (Array.isArray(blobs.community.calendarEvents)) dbStore.calendarEvents = blobs.community.calendarEvents;
        if (Array.isArray(blobs.community.youthOpportunities)) dbStore.youthOpportunities = blobs.community.youthOpportunities;
        if (Array.isArray(blobs.community.callLogs)) dbStore.callLogs = blobs.community.callLogs;
      }
      if (Array.isArray(blobs.transfers)) (globalThis as any).__kormiTransfers = blobs.transfers;
      if (Array.isArray(blobs.notifications)) dbStore.notifications = blobs.notifications;
      if (blobs.groups && Array.isArray(blobs.groups.groups)) {
        groupsStore.groups = blobs.groups.groups;
        if (Array.isArray(blobs.groups.messages)) groupsStore.messages = blobs.groups.messages;
      }
      if (Array.isArray(blobs.share_links)) {
        const map = new Map<string, any>();
        for (const [k, v] of blobs.share_links) map.set(k, v);
        (globalThis as any).__kormiShareLinks = map;
      }
    }
  });
});
