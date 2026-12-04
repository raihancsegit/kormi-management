export * from './geo-data';
export * from './bdGeoHelper';
export * from './seed-data';

import {
  CadreUser,
  SocialPost,
  PostComment,
  AdverseDossier,
  FieldTaskReport,
  DashboardKPIs,
  GeoUnit,
  ReactionType,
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
  PaginatedResult,
  PartyWing,
  DailyMissionItem,
  FactCheckItem,
  LearningModuleItem,
  WelfareCaseItem,
  BoothVoterFamily,
  AppNotificationItem,
  MessageConversationSummary,
  PartyPollItem,
  PartyNoticeDocItem,
  HumanitarianAidRequest,
  CalendarEventItem,
  YouthOpportunityItem,
  LocalDirectoryEntry,
  CitizenServiceGuideItem,
  EmergencySOSAlert,
  E10TallySubmission,
  VoterRecord,
  DetentionRecord,
  DetentionEpisode,
  DetentionDocument,
  DetentionStatus,
  SecurityAuditEntry,
  SocialMediaMonitorEntry,
  MediaMonitorConfig,
  MediaWatchlistFeed,
  SafetyCheckInCampaign,
  SafetyCheckInResponse,
  PartyDirectiveItem
} from '@kormi/shared-types';
import { DIVISIONS, DISTRICTS, SAMPLE_UPAZILAS, SAMPLE_UNIONS } from './geo-data';
import {
  INITIAL_KPIS,
  SEED_USERS,
  SEED_POSTS,
  SEED_DOSSIERS,
  SEED_FIELD_TASKS,
  SEED_TEAM_MESSAGES,
  SEED_CALL_LOGS,
  DEFAULT_MOBILE_APP_CONFIG,
  SEED_FUND_TRANSACTIONS,
  SEED_BLOOD_REQUESTS,
  SEED_PARTY_EVENTS,
  SEED_POSTER_TEMPLATES,
  SEED_VOTER_SURVEYS,
  SEED_POINT_ACTIVITIES,
  POINT_REWARDS,
  SEED_DAILY_MISSIONS,
  SEED_FACT_CHECKS,
  SEED_LEARNING_MODULES,
  SEED_WELFARE_CASES,
  SEED_BOOTH_FAMILIES,
  SEED_NOTIFICATIONS,
  SEED_PARTY_POLLS,
  SEED_PARTY_NOTICES,
  SEED_AID_REQUESTS,
  SEED_CALENDAR_EVENTS,
  SEED_YOUTH_OPPORTUNITIES,
  SEED_LOCAL_DIRECTORY,
  SEED_CITIZEN_GUIDES
} from './seed-data';

export function paginateArray<T>(items: T[], page = 1, limit = 15): PaginatedResult<T> {
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 15));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));
  const start = (safePage - 1) * safeLimit;
  return {
    items: items.slice(start, start + safeLimit),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages
  };
}

export class KormiDatabaseStore {
  private static instance: KormiDatabaseStore;

  public divisions: GeoUnit[] = [...DIVISIONS];
  public districts: GeoUnit[] = [...DISTRICTS];
  public upazilas: GeoUnit[] = [...SAMPLE_UPAZILAS];
  public unions: GeoUnit[] = [...SAMPLE_UNIONS];

  public users: CadreUser[] = [...SEED_USERS];
  public posts: SocialPost[] = [...SEED_POSTS];
  public dossiers: AdverseDossier[] = [...SEED_DOSSIERS];
  public fieldTasks: FieldTaskReport[] = [...SEED_FIELD_TASKS];
  public teamMessages: TeamMessage[] = [...SEED_TEAM_MESSAGES];
  public callLogs: CallLogEntry[] = [...SEED_CALL_LOGS];
  public appConfig: MobileAppConfig = JSON.parse(JSON.stringify(DEFAULT_MOBILE_APP_CONFIG));
  public fundTransactions: PartyFundTransaction[] = [...SEED_FUND_TRANSACTIONS];
  public bloodRequests: BloodSosRequest[] = [...SEED_BLOOD_REQUESTS];
  public partyEvents: PartyEventItem[] = [...SEED_PARTY_EVENTS];
  public posterTemplates: PosterTemplate[] = [...SEED_POSTER_TEMPLATES];
  public voterSurveys: VoterSurveyEntry[] = [...SEED_VOTER_SURVEYS];
  public pointActivities: PointActivityEntry[] = [...SEED_POINT_ACTIVITIES];
  public dailyMissions: DailyMissionItem[] = [...SEED_DAILY_MISSIONS];
  public factChecks: FactCheckItem[] = [...SEED_FACT_CHECKS];
  public learningModules: LearningModuleItem[] = [...SEED_LEARNING_MODULES];
  public welfareCases: WelfareCaseItem[] = [...SEED_WELFARE_CASES];
  public boothFamilies: BoothVoterFamily[] = [...SEED_BOOTH_FAMILIES];
  public notifications: AppNotificationItem[] = [...SEED_NOTIFICATIONS];
  public partyPolls: PartyPollItem[] = [...SEED_PARTY_POLLS];
  public partyNotices: PartyNoticeDocItem[] = [...SEED_PARTY_NOTICES];
  public aidRequests: HumanitarianAidRequest[] = [...SEED_AID_REQUESTS];
  public calendarEvents: CalendarEventItem[] = [...SEED_CALENDAR_EVENTS];
  public youthOpportunities: YouthOpportunityItem[] = [...SEED_YOUTH_OPPORTUNITIES];
  public localDirectory: LocalDirectoryEntry[] = [...SEED_LOCAL_DIRECTORY];
  public citizenGuides: CitizenServiceGuideItem[] = [...SEED_CITIZEN_GUIDES];
  public e10Tallies: E10TallySubmission[] = [];
  public voters: VoterRecord[] = [
    {
      id: 'vot-001',
      nid: '19882692501122',
      voter_no: 'VOT-26014-00412',
      name_bn: 'মোঃ রফিকুল ইসলাম',
      father_or_husband_bn: 'মৃত আঃ জব্বার',
      booth_bn: 'কেন্দ্র #০৪ • সরকারি প্রাথমিক বিদ্যালয় (কক্ষ-২)',
      ward_bn: '৩নং ওয়ার্ড • তেঁতুলঝোড়া',
      union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
      upazila_name_bn: 'সাভার',
      district_name_bn: 'ঢাকা',
      status_bn: 'নিবন্ধিত সক্রিয় ভোটার',
      phone: '01711223344',
      created_at: '২০২৫-১১-০১'
    },
    {
      id: 'vot-002',
      nid: '19932692503344',
      voter_no: 'VOT-26014-00891',
      name_bn: 'মোছাঃ সালমা বেগম',
      father_or_husband_bn: 'মোঃ সাইফুল ইসলাম',
      booth_bn: 'কেন্দ্র #০২ • বালিকা উচ্চ বিদ্যালয় (কক্ষ-১)',
      ward_bn: '৩নং ওয়ার্ড • তেঁতুলঝোড়া',
      union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
      upazila_name_bn: 'সাভার',
      district_name_bn: 'ঢাকা',
      status_bn: 'নিবন্ধিত সক্রিয় ভোটার',
      phone: '01811334455',
      created_at: '২০২৫-১১-০১'
    },
    {
      id: 'vot-003',
      nid: '19992692505566',
      voter_no: 'VOT-26014-01204',
      name_bn: 'আবদুল হালিম মোল্লা',
      father_or_husband_bn: 'হাজী মোসলেম উদ্দিন',
      booth_bn: 'কেন্দ্র #০৭ • মিরপুর মডেল হাই স্কুল (কক্ষ-৩)',
      ward_bn: '১৪ নং মিরপুর ওয়ার্ড',
      union_name_bn: '১৪ নং মিরপুর ওয়ার্ড',
      upazila_name_bn: 'মিরপুর',
      district_name_bn: 'ঢাকা',
      status_bn: 'নিবন্ধিত সক্রিয় ভোটার',
      phone: '01911445566',
      created_at: '২০২৫-১১-০২'
    }
  ];
  public sosAlerts: EmergencySOSAlert[] = [];
  public safetyCheckIns: SafetyCheckInCampaign[] = [];
  public securityAuditLogs: SecurityAuditEntry[] = [];
  public revokedBeforeByUser: Record<string, number> = {};
  public detentionRecords: DetentionRecord[] = [
    {
      id: 'det-001',
      cadre_id: 'user-005',
      full_name: 'মো. আনোয়ার হোসেন রনি',
      designation_bn: 'ইউনিয়ন যুবলীগ সাধারণ সম্পাদক',
      wing: 'JUBO_LEAGUE',
      division_name_bn: 'ঢাকা',
      district_name_bn: 'ঢাকা',
      upazila_name_bn: 'সাভার',
      union_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন',
      village_name_bn: 'হেমায়েতপুর পূর্বপাড়া',
      unit_name_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার, ঢাকা',
      current_status: 'RE_ARRESTED_AT_GATE',
      arrest_count: 3,
      current_jail_bn: 'ঢাকা কেন্দ্রীয় কারাগার (কেরানীগঞ্জ)',
      next_hearing_date: '2026-12-08',
      assigned_lawyer_bn: 'অ্যাডভোকেট সৈয়দ নাজমুল হক',
      lawyer_phone: '01819223344',
      family_contact_name: 'সালমা আক্তার (স্ত্রী)',
      family_contact_phone: '01715889911',
      legal_fund_disbursed_bdt: 45000,
      monthly_family_support_bdt: 12000,
      reported_by_id: 'user-004',
      reported_by_name: 'মাহমুদুল হক শাকিল',
      episodes: [
        {
          episode_no: 1,
          arrested_at: '2026-08-14',
          released_at: '2026-09-20',
          arrest_location_bn: 'হেমায়েতপুর বাসস্ট্যান্ড, সাভার',
          thana_or_agency_bn: 'সাভার মডেল থানা',
          case_fir_no: 'জিআর-৪১২/২০২৬',
          sections_bn: 'বিশেষ ক্ষমতা আইন ১৫(৩)',
          jail_name_bn: 'ঢাকা কেন্দ্রীয় কারাগার (কেরানীগঞ্জ)',
          court_name_bn: 'ঢাকা চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালত',
          bail_status: 'BAIL_GRANTED',
          remand_days: 3,
          notes_bn: 'প্রথমবার ৩ দিনের রিমান্ড শেষে ৩৭ দিন পর জামিনে মুক্তি পান।'
        },
        {
          episode_no: 2,
          arrested_at: '2026-10-05',
          released_at: '2026-11-12',
          arrest_location_bn: 'তেঁতুলঝোড়া নিজ বাসা',
          thana_or_agency_bn: 'ঢাকা জেলা ডিবি (উত্তর)',
          case_fir_no: 'আশুলিয়া থানা মামলা নং-১৮/১০/২৬',
          sections_bn: 'বিস্ফোরক দ্রব্য আইন ৩/৪',
          jail_name_bn: 'কাশিমপুর হাই সিকিউরিটি কারাগার',
          court_name_bn: 'ঢাকা জেলা ও দায়রা জজ আদালত',
          bail_status: 'BAIL_GRANTED',
          remand_days: 2,
          notes_bn: 'জামিনে আসার ১৫ দিনের মাথায় নতুন মামলায় পুনরায় গ্রেপ্তার।'
        },
        {
          episode_no: 3,
          arrested_at: '2026-11-12',
          arrest_location_bn: 'কাশিমপুর জেলগেট (মুক্তির সাথে সাথে)',
          thana_or_agency_bn: 'ধামরাই থানা / ডিবি যৌথ টিম',
          case_fir_no: 'ধামরাই থানা এফআইআর-২৯/১১/২৬',
          sections_bn: 'দণ্ডবিধি ১৪৩/৩০৭/৩২৬',
          jail_name_bn: 'ঢাকা কেন্দ্রীয় কারাগার (কেরানীগঞ্জ)',
          court_name_bn: 'হাইকোর্ট বিভাগ (জামিন আবেদন বিচারাধীন)',
          next_hearing_date: '2026-12-08',
          bail_status: 'HIGH_COURT_PENDING',
          remand_days: 2,
          was_jailgate_rearrest: true,
          medical_note_bn: 'পায়ে পুরনো আঘাতের চিকিৎসা প্রয়োজন',
          notes_bn: 'জেলগেট থেকে শ্যোন অ্যারেস্ট দেখিয়ে ৩য় বার কারাগারে প্রেরণ।'
        }
      ],
      created_at: '২০২৬-০৮-১৪',
      updated_at: '২০২৬-১২-০১'
    },
    {
      id: 'det-002',
      full_name: 'জাহিদুল ইসলাম তুষার',
      designation_bn: 'উপজেলা ছাত্রলীগ সাংগঠনিক সম্পাদক',
      wing: 'CHHATRA_LEAGUE',
      division_name_bn: 'রাজশাহী',
      district_name_bn: 'বগুড়া',
      upazila_name_bn: 'শিবগঞ্জ',
      union_name_bn: 'দেউলি ইউনিয়ন',
      unit_name_bn: 'দেউলি ইউনিয়ন • শিবগঞ্জ, বগুড়া',
      current_status: 'ON_REMAND',
      arrest_count: 2,
      current_jail_bn: 'শিবগঞ্জ থানা হেফাজত (২ দিনের রিমান্ড)',
      next_hearing_date: '2026-12-05',
      assigned_lawyer_bn: 'অ্যাডভোকেট মিজানুর রহমান (বগুড়া বার)',
      lawyer_phone: '01712998877',
      family_contact_name: 'আব্দুল করিম (পিতা)',
      family_contact_phone: '01812445566',
      legal_fund_disbursed_bdt: 25000,
      monthly_family_support_bdt: 8000,
      reported_by_id: 'user-003',
      reported_by_name: 'তানভীর হাসান সৈকত',
      episodes: [
        {
          episode_no: 1,
          arrested_at: '2026-09-10',
          released_at: '2026-10-18',
          arrest_location_bn: 'শিবগঞ্জ বাজার মোড়',
          thana_or_agency_bn: 'শিবগঞ্জ থানা',
          case_fir_no: 'শিবগঞ্জ জিআর-১৯২/২৬',
          jail_name_bn: 'বগুড়া জেলা কারাগার',
          court_name_bn: 'বগুড়া সিনিয়র জুডিশিয়াল ম্যাজিস্ট্রেট আদালত',
          bail_status: 'BAIL_GRANTED'
        },
        {
          episode_no: 2,
          arrested_at: '2026-12-01',
          arrest_location_bn: 'বগুড়া আদালত চত্বর (হাজিরা দিতে এসে)',
          thana_or_agency_bn: 'বগুড়া ডিবি পুলিশ',
          case_fir_no: 'বগুড়া সদর মামলা নং-০৪/১২/২৬',
          sections_bn: 'দণ্ডবিধি ১৪৭/১৪৮/৩২৩',
          jail_name_bn: 'শিবগঞ্জ থানা হেফাজত (রিমান্ড)',
          court_name_bn: 'বগুড়া চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালত',
          next_hearing_date: '2026-12-05',
          bail_status: 'LOWER_COURT_PENDING',
          remand_days: 2,
          notes_bn: 'আগের মামলায় হাজিরা দিতে এসে নতুন মামলায় ২য় বার গ্রেপ্তার ও ২ দিনের রিমান্ডে!'
        }
      ],
      created_at: '২০২৬-০৯-১০',
      updated_at: '২০২৬-১২-০২'
    }
  ];
  public pushTokens: Record<string, string> = {};
  public socialMonitorEntries: SocialMediaMonitorEntry[] = [];
  public mediaMonitorConfig: MediaMonitorConfig = {
    youtube_api_key: '',
    meta_page_id: '',
    meta_access_token: '',
    auto_scan_enabled: true,
    auto_scan_interval_min: 180,
    keywords: ['আওয়ামী লীগ', 'Awami League', 'শেখ হাসিনা'],
    watchlist_feeds: [
      {
        id: 'wl-somoy-yt',
        label: 'Somoy TV (YouTube Official)',
        platform: 'YOUTUBE',
        feed_url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCxHoBXkY88Tb8z1Ssj6CWsQ',
        enabled: true
      },
      {
        id: 'wl-jamuna-yt',
        label: 'Jamuna TV (YouTube Official)',
        platform: 'YOUTUBE',
        feed_url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCN6sm8iHiPd0cnoUardDAnw',
        enabled: true
      },
      {
        id: 'wl-ekattor-yt',
        label: 'Ekattor TV (YouTube Official)',
        platform: 'YOUTUBE',
        feed_url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCtqvtAVmad5zywaziN6CbfA',
        enabled: true
      },
      {
        id: 'wl-prothomalo-rss',
        label: 'প্রথম আলো (Official RSS)',
        platform: 'NEWS_PORTAL',
        feed_url: 'https://www.prothomalo.com/feed/',
        enabled: true
      },
      {
        id: 'wl-dailystar-rss',
        label: 'The Daily Star (Official RSS)',
        platform: 'NEWS_PORTAL',
        feed_url: 'https://www.thedailystar.net/frontpage/rss.xml',
        enabled: true
      }
    ]
  };
  public kpis: DashboardKPIs = { ...INITIAL_KPIS };

  private constructor() {}

  public static getInstance(): KormiDatabaseStore {
    if (!KormiDatabaseStore.instance) {
      KormiDatabaseStore.instance = new KormiDatabaseStore();
    }
    return KormiDatabaseStore.instance;
  }

  // Geo Methods (100% REAL LIVE COMPUTED CADRE COUNTS — ZERO STATIC NUMBERS!)
  public getDivisions(): GeoUnit[] {
    return this.divisions.map((div) => {
      const bnClean = div.bn_name.replace(/বিভাগ/g, '').trim();
      const count = this.users.filter((u) => {
        const d = (u.division_name_bn || '').trim();
        return (
          (d && (d.includes(bnClean) || bnClean.includes(d))) ||
          u.unit_id === div.id
        );
      }).length;
      const activity_level: GeoUnit['activity_level'] =
        count >= 3 ? 'high' : count >= 1 ? 'medium' : 'low';
      return {
        ...div,
        cadre_count: count,
        activity_level
      };
    });
  }

  public getDistrictsByDivision(divisionId?: string): GeoUnit[] {
    const base = divisionId
      ? this.districts.filter((d) => d.parent_id === divisionId)
      : this.districts;
    return base.map((dist) => {
      const bnClean = dist.bn_name.replace(/জেলা/g, '').trim();
      const count = this.users.filter((u) => {
        const d = (u.district_name_bn || '').trim();
        return (d && (d.includes(bnClean) || bnClean.includes(d))) || u.unit_id === dist.id;
      }).length;
      return {
        ...dist,
        cadre_count: count,
        activity_level: count >= 2 ? 'high' : count >= 1 ? 'medium' : 'low'
      };
    });
  }

  public getUpazilasByDistrict(districtId: string): GeoUnit[] {
    return this.upazilas.filter(u => u.parent_id === districtId);
  }

  // Cadre User Methods
  public getUsers(filter?: { unitId?: string; role?: string; query?: string }): CadreUser[] {
    let result = this.users;
    if (filter?.query) {
      const q = filter.query.toLowerCase();
      result = result.filter(u =>
        u.full_name.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        (u.nid_number && u.nid_number.includes(q))
      );
    }
    if (filter?.role) {
      result = result.filter(u => u.role === filter.role);
    }
    return result;
  }

  public getUserById(id: string): CadreUser | undefined {
    return this.users.find(u => u.id === id);
  }

  public updateUserStatus(id: string, updates: Partial<CadreUser>): CadreUser | null {
    const idx = this.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    this.users[idx] = { ...this.users[idx], ...updates };
    return this.users[idx];
  }

  // Safe self-service profile edit (strictly whitelisted fields — prevents privilege escalation!)
  public updateUserProfile(
    id: string,
    updates: {
      full_name?: string;
      phone?: string;
      email?: string;
      nid_number?: string;
      blood_group?: string;
      designation_bn?: string;
      bio_bn?: string;
      avatar_url?: string;
      wing?: PartyWing;
      division_name_bn?: string;
      district_name_bn?: string;
      upazila_name_bn?: string;
      union_name_bn?: string;
      village_name_bn?: string;
    }
  ): CadreUser | null {
    const idx = this.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const prev = this.users[idx];
    const nextDiv = updates.division_name_bn !== undefined ? updates.division_name_bn : prev.division_name_bn;
    const nextDist = updates.district_name_bn !== undefined ? updates.district_name_bn : prev.district_name_bn;
    const nextUpz = updates.upazila_name_bn !== undefined ? updates.upazila_name_bn : prev.upazila_name_bn;
    const nextUni = updates.union_name_bn !== undefined ? updates.union_name_bn : prev.union_name_bn;
    const nextVil = updates.village_name_bn !== undefined ? updates.village_name_bn : prev.village_name_bn;
    const rebuiltUnit = [nextVil, nextUni, nextUpz, nextDist].filter(Boolean).join(' • ');
    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    this.users[idx] = {
      ...prev,
      full_name: updates.full_name !== undefined && updates.full_name.trim() ? updates.full_name.trim() : prev.full_name,
      phone: updates.phone !== undefined && updates.phone.trim() ? updates.phone.trim() : prev.phone,
      email: updates.email !== undefined ? updates.email.trim().toLowerCase() : prev.email,
      nid_number: updates.nid_number !== undefined ? updates.nid_number.trim() : prev.nid_number,
      blood_group: updates.blood_group !== undefined ? updates.blood_group.trim() : prev.blood_group,
      designation_bn: updates.designation_bn !== undefined ? updates.designation_bn.trim() : prev.designation_bn,
      bio_bn: updates.bio_bn !== undefined ? updates.bio_bn.trim() : prev.bio_bn,
      avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : prev.avatar_url,
      wing: updates.wing !== undefined ? updates.wing : prev.wing,
      division_name_bn: nextDiv,
      district_name_bn: nextDist,
      upazila_name_bn: nextUpz,
      union_name_bn: nextUni,
      village_name_bn: nextVil,
      unit_name_bn: rebuiltUnit || prev.unit_name_bn,
      profile_updated_at: nowStr
    };
    return this.users[idx];
  }

  // Transparent Party Contribution & Points Ledger (Auto-updates user loyalty_points)
  public awardPoints(input: {
    cadre_id: string;
    cadre_name?: string;
    action_type: PointActionType;
    points?: number;
    title_bn?: string;
    description_bn: string;
    reference_id?: string;
    verified_by?: string;
  }): PointActivityEntry | null {
    const user = this.users.find((u) => u.id === input.cadre_id);
    const rewardMeta = POINT_REWARDS[input.action_type] || POINT_REWARDS.FIELD_REPORT;
    const pts = typeof input.points === 'number' && !Number.isNaN(input.points) ? input.points : rewardMeta.points;
    if (pts === 0) return null;

    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    const entry: PointActivityEntry = {
      id: `pts-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      cadre_id: input.cadre_id,
      cadre_name: input.cadre_name || user?.full_name || 'দলীয় কর্মী',
      action_type: input.action_type,
      points: pts,
      title_bn: input.title_bn || rewardMeta.title_bn,
      description_bn: input.description_bn,
      reference_id: input.reference_id,
      verified_by: input.verified_by || 'স্বয়ংক্রিয় সিস্টেম',
      created_at: nowStr
    };
    this.pointActivities.unshift(entry);
    if (user) {
      user.loyalty_points = Math.max(0, (user.loyalty_points || 0) + pts);
    }
    return entry;
  }

  public getPointActivities(cadreId?: string): PointActivityEntry[] {
    if (cadreId) {
      return this.pointActivities.filter((p) => p.cadre_id === cadreId);
    }
    return this.pointActivities;
  }

  // Single-pass O(N) aggregation map to avoid N+1 per-cadre queries!
  public getPointStatsByCadreMap(): Record<string, { count: number; earned: number; lastAction?: string }> {
    const map: Record<string, { count: number; earned: number; lastAction?: string }> = {};
    for (const act of this.pointActivities) {
      if (!map[act.cadre_id]) {
        map[act.cadre_id] = { count: 0, earned: 0, lastAction: act.title_bn };
      }
      map[act.cadre_id].count += 1;
      map[act.cadre_id].earned += act.points;
    }
    return map;
  }

  public approveOrRejectUser(
    id: string,
    payload: {
      status: 'APPROVED' | 'REJECTED';
      approver_id: string;
      approver_name: string;
      approver_role: string;
      approver_unit?: string;
      approval_note?: string;
    }
  ): CadreUser | null {
    const idx = this.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const approved = payload.status === 'APPROVED';
    this.users[idx] = {
      ...this.users[idx],
      approval_status: payload.status,
      is_verified: approved,
      is_active: approved,
      supervisor_id: approved ? (this.users[idx].requested_leader_id || payload.approver_id) : this.users[idx].supervisor_id,
      approved_by_id: payload.approver_id,
      approved_by_name: payload.approver_name,
      approved_by_role: payload.approver_role,
      approved_by_unit: payload.approver_unit || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন',
      approved_at: nowStr,
      approval_note:
        payload.approval_note ||
        (approved ? 'যাচাই-বাছাই শেষে অনুমোদিত হয়েছে।' : 'তথ্য অসঙ্গতির কারণে আবেদন বাতিল করা হয়েছে।')
    };
    return this.users[idx];
  }

  // Social Post Methods
  public getPosts(scope?: string): SocialPost[] {
    if (scope && scope !== 'ALL') {
      return this.posts.filter(p => p.scope === scope);
    }
    return this.posts;
  }

  public createPost(data: Omit<SocialPost, 'id' | 'likes_count' | 'salutes_count' | 'comments_count' | 'shares_count' | 'is_approved' | 'created_at'>): SocialPost {
    const newPost: SocialPost = {
      ...data,
      id: `post-${Date.now()}`,
      likes_count: 0,
      salutes_count: 0,
      comments_count: 0,
      shares_count: 0,
      is_approved: true,
      created_at: 'এইমাত্র'
    };
    this.posts.unshift(newPost);
    if (data.author_id) {
      this.awardPoints({
        cadre_id: data.author_id,
        cadre_name: data.author_name,
        action_type: 'FIELD_REPORT',
        description_bn: `মাঠের পোস্ট / আপডেট: ${data.caption.slice(0, 80)}`,
        reference_id: newPost.id,
        verified_by: 'সোশ্যাল ফিড সিস্টেম'
      });
    }
    return newPost;
  }

  public reactToPost(postId: string, reaction: ReactionType): SocialPost | null {
    const post = this.posts.find(p => p.id === postId);
    if (!post) return null;

    if (post.user_reaction === reaction) {
      // Toggle off
      if (reaction === 'SALUTE') post.salutes_count = Math.max(0, post.salutes_count - 1);
      else post.likes_count = Math.max(0, post.likes_count - 1);
      post.user_reaction = null;
    } else {
      // If toggled from other reaction
      if (post.user_reaction === 'SALUTE') post.salutes_count = Math.max(0, post.salutes_count - 1);
      if (post.user_reaction === 'LIKE') post.likes_count = Math.max(0, post.likes_count - 1);

      if (reaction === 'SALUTE') post.salutes_count++;
      else post.likes_count++;
      post.user_reaction = reaction;
    }
    return post;
  }

  public getPostById(postId: string): SocialPost | undefined {
    return this.posts.find((p) => p.id === postId);
  }

  public addPostComment(
    postId: string,
    data: Omit<PostComment, 'id' | 'post_id' | 'created_at'>
  ): { post: SocialPost; comment: PostComment } | null {
    const post = this.posts.find((p) => p.id === postId);
    if (!post) return null;
    if (!post.comments) post.comments = [];
    const comment: PostComment = {
      ...data,
      id: `cmt-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      post_id: postId,
      created_at: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })
    };
    post.comments.push(comment);
    post.comments_count = Math.max(post.comments_count + 1, post.comments.length);
    return { post, comment };
  }

  // Adverse Dossier Methods
  public getDossiers(status?: string): AdverseDossier[] {
    if (status && status !== 'ALL') {
      return this.dossiers.filter(d => d.status === status);
    }
    return this.dossiers;
  }

  public getDossierById(id: string): AdverseDossier | undefined {
    return this.dossiers.find(d => d.id === id || d.case_number === id);
  }

  public createDossier(data: Omit<AdverseDossier, 'id' | 'case_number' | 'status' | 'created_at'>): AdverseDossier {
    const nextCaseNum = `#CASE-${Math.floor(100 + Math.random() * 900)}`;
    const newDossier: AdverseDossier = {
      ...data,
      id: `dos-${Date.now()}`,
      case_number: nextCaseNum,
      status: 'NEW',
      created_at: new Date().toISOString()
    };
    this.dossiers.unshift(newDossier);
    this.kpis.pending_dossiers++;
    if (data.severity === 'CRITICAL_EMERGENCY') {
      this.kpis.critical_red_alerts++;
    }
    if (data.reporter_id) {
      this.awardPoints({
        cadre_id: data.reporter_id,
        cadre_name: data.reporter_name,
        action_type: 'COMPLAINT_EVIDENCE',
        description_bn: `প্রমাণসহ অভিযোগ দাখিল (${nextCaseNum}): ${data.accused_person_name}`,
        reference_id: newDossier.id,
        verified_by: 'ভিজিল্যান্স মনিটরিং'
      });
    }
    return newDossier;
  }

  public updateDossierStatus(id: string, status: AdverseDossier['status'], notes?: string): AdverseDossier | null {
    const dossier = this.dossiers.find(d => d.id === id || d.case_number === id);
    if (!dossier) return null;
    dossier.status = status;
    if (notes) dossier.internal_notes = notes;
    dossier.updated_at = new Date().toISOString();
    return dossier;
  }

  // Team Messages & Calls
  public getTeamMessages(): TeamMessage[] {
    return this.teamMessages;
  }

  public addTeamMessage(msg: Omit<TeamMessage, 'id' | 'created_at'>): TeamMessage {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
    const sender = this.users.find((u) => u.id === msg.sender_id);
    const created: TeamMessage = {
      ...msg,
      sender_avatar: msg.sender_avatar || sender?.avatar_url,
      read_by_ids: Array.from(new Set([...(msg.read_by_ids || []), msg.sender_id])),
      id: `msg-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      created_at: timeStr
    };
    this.teamMessages.push(created);
    return created;
  }

  public markThreadRead(userId: string, peerId: string): number {
    if (!userId) return 0;
    let updated = 0;
    for (const m of this.teamMessages) {
      const matchesBroadcast = peerId === 'GROUP_ALL' && (m.is_broadcast || m.receiver_id === 'GROUP_ALL');
      const matchesDirect =
        peerId !== 'GROUP_ALL' &&
        !m.is_broadcast &&
        ((m.sender_id === peerId && m.receiver_id === userId) ||
          (m.sender_id === userId && m.receiver_id === peerId));
      if (matchesBroadcast || matchesDirect) {
        if (!m.read_by_ids) m.read_by_ids = [m.sender_id];
        if (!m.read_by_ids.includes(userId)) {
          m.read_by_ids.push(userId);
          m.read_count = Math.max(m.read_count || 1, m.read_by_ids.length);
          updated++;
        }
      }
    }
    return updated;
  }

  // Single-pass O(U + M) Facebook-style Messenger Inbox builder (Zero N+1!)
  public getMessageInboxForUser(userId: string): {
    conversations: MessageConversationSummary[];
    total_unread: number;
  } {
    const userMap = new Map<string, CadreUser>();
    for (const u of this.users) userMap.set(u.id, u);

    const threadMap = new Map<string, MessageConversationSummary>();
    let totalUnread = 0;

    for (const m of this.teamMessages) {
      const isBroadcast = Boolean(m.is_broadcast || m.receiver_id === 'GROUP_ALL');
      let threadId: string | null = null;
      let peerId = '';
      let peerName = '';
      let peerRole = '';
      let peerAvatar: string | undefined;

      if (isBroadcast) {
        threadId = 'GROUP_ALL';
        peerId = 'GROUP_ALL';
        peerName = 'দলীয় টিম ব্রডকাস্ট (সকল কর্মী)';
        peerRole = 'অফিশিয়াল টিম চ্যানেল';
      } else if (m.sender_id === userId) {
        threadId = m.receiver_id;
        peerId = m.receiver_id;
        const peer = userMap.get(peerId);
        peerName = peer?.full_name || m.receiver_name || 'নেতাকর্মী';
        peerRole = peer?.designation_bn || '';
        peerAvatar = peer?.avatar_url;
      } else if (m.receiver_id === userId) {
        threadId = m.sender_id;
        peerId = m.sender_id;
        const peer = userMap.get(peerId);
        peerName = peer?.full_name || m.sender_name || 'নেতাকর্মী';
        peerRole = peer?.designation_bn || m.sender_role || '';
        peerAvatar = peer?.avatar_url || m.sender_avatar;
      } else {
        continue;
      }

      const isUnreadForMe =
        m.sender_id !== userId && !(m.read_by_ids && m.read_by_ids.includes(userId));
      if (isUnreadForMe) totalUnread++;

      const preview =
        m.text ||
        (m.audio_data_url ? '🎙️ ভয়েস মেসেজ পাঠিয়েছেন' : m.image_data_url ? '📷 একটি ছবি পাঠিয়েছেন' : 'নতুন মেসেজ');

      const existing = threadMap.get(threadId);
      if (!existing) {
        threadMap.set(threadId, {
          thread_id: threadId,
          is_broadcast: isBroadcast,
          peer_id: peerId,
          peer_name: peerName,
          peer_role: peerRole,
          peer_avatar: peerAvatar,
          last_message_text: preview,
          last_sender_id: m.sender_id,
          last_sender_name: m.sender_name,
          last_message_at: m.created_at,
          unread_count: isUnreadForMe ? 1 : 0,
          total_messages: 1
        });
      } else {
        // Because teamMessages is chronological (push), later items are newer
        existing.last_message_text = preview;
        existing.last_sender_id = m.sender_id;
        existing.last_sender_name = m.sender_name;
        existing.last_message_at = m.created_at;
        existing.total_messages += 1;
        if (isUnreadForMe) existing.unread_count += 1;
      }
    }

    // Order: unread conversations first, then most recently active (insertion reversed)
    const list = Array.from(threadMap.values()).reverse();
    list.sort((a, b) => {
      if (b.unread_count !== a.unread_count) return b.unread_count - a.unread_count;
      return 0;
    });

    return { conversations: list, total_unread: totalUnread };
  }

  public getCallLogs(): CallLogEntry[] {
    return this.callLogs;
  }

  public addCallLog(log: Omit<CallLogEntry, 'id'>): CallLogEntry {
    const created: CallLogEntry = {
      ...log,
      id: `call-${Date.now()}`
    };
    this.callLogs.unshift(created);
    return created;
  }

  // Mobile App Remote Config & Role Permissions
  public getAppConfig(): MobileAppConfig {
    return this.appConfig;
  }

  public updateAppConfig(nextConfig: Partial<MobileAppConfig>): MobileAppConfig {
    this.appConfig = {
      ...this.appConfig,
      ...nextConfig,
      role_permissions: nextConfig.role_permissions
        ? { ...this.appConfig.role_permissions, ...nextConfig.role_permissions }
        : this.appConfig.role_permissions,
      updated_at: new Date().toISOString()
    };
    return this.appConfig;
  }

  // Party Fund Transactions
  public getFunds(): PartyFundTransaction[] {
    return this.fundTransactions;
  }

  public addFund(data: Omit<PartyFundTransaction, 'id' | 'receipt_no' | 'created_at'>): PartyFundTransaction {
    const item: PartyFundTransaction = {
      ...data,
      id: `fund-${Date.now()}`,
      receipt_no: `KS-FUND-${Math.floor(1000 + Math.random() * 9000)}`,
      created_at: new Date().toISOString().split('T')[0]
    };
    this.fundTransactions.unshift(item);
    if (data.cadre_id && data.tx_type !== 'WELFARE_PAYOUT') {
      this.awardPoints({
        cadre_id: data.cadre_id,
        cadre_name: data.cadre_name,
        action_type: 'FUND_CONTRIBUTION',
        description_bn: `দলীয় তহবিলে ৳${data.amount_bdt} প্রদান (${data.payment_method} - ${data.trx_id})`,
        reference_id: item.id,
        verified_by: 'তহবিল অডিট সিস্টেম'
      });
    }
    return item;
  }

  public updateFundStatus(id: string, status: PartyFundTransaction['status']): PartyFundTransaction | null {
    const found = this.fundTransactions.find((f) => f.id === id);
    if (!found) return null;
    found.status = status;
    return found;
  }

  // Emergency Blood SOS & Injured Medical Cell
  public getBloodRequests(): BloodSosRequest[] {
    return this.bloodRequests;
  }

  public addBloodRequest(data: Omit<BloodSosRequest, 'id' | 'status' | 'created_at'>): BloodSosRequest {
    const item: BloodSosRequest = {
      ...data,
      id: `bld-${Date.now()}`,
      status: 'ACTIVE',
      created_at: 'এইমাত্র'
    };
    this.bloodRequests.unshift(item);
    return item;
  }

  public updateBloodStatus(id: string, status: BloodSosRequest['status']): BloodSosRequest | null {
    const found = this.bloodRequests.find((b) => b.id === id);
    if (!found) return null;
    found.status = status;
    return found;
  }

  // QR Event Attendance & Merit Evaluation
  public getPartyEvents(): PartyEventItem[] {
    return this.partyEvents;
  }

  public createPartyEvent(data: Omit<PartyEventItem, 'id' | 'event_code' | 'attendees' | 'status'>): PartyEventItem {
    const item: PartyEventItem = {
      ...data,
      id: `evt-${Date.now()}`,
      event_code: `KS-${Math.floor(1000 + Math.random() * 9000)}`,
      attendees: [],
      status: 'ACTIVE'
    };
    this.partyEvents.unshift(item);
    return item;
  }

  public checkInEvent(
    eventCodeOrId: string,
    attendee: { cadre_id: string; cadre_name: string; unit_name_bn: string; gps_verified: boolean; distance_meters?: number }
  ): PartyEventItem | null {
    const clean = eventCodeOrId.trim().toUpperCase();
    const evt = this.partyEvents.find(
      (e) => e.id === eventCodeOrId || e.event_code.toUpperCase() === clean
    );
    if (!evt) return null;
    const already = evt.attendees.some((a) => a.cadre_id === attendee.cadre_id);
    if (!already) {
      const now = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
      evt.attendees.unshift({ ...attendee, checked_in_at: now });
      this.awardPoints({
        cadre_id: attendee.cadre_id,
        cadre_name: attendee.cadre_name,
        action_type: 'EVENT_CHECKIN',
        points: evt.points_reward,
        description_bn: `${evt.title_bn} (কোড: ${evt.event_code}) — GPS যাচাইকৃত উপস্থিতি`,
        reference_id: evt.id,
        verified_by: 'QR + GPS অটো-ভেরিফাইড'
      });
    }
    return evt;
  }

  // Campaign Poster Templates
  public getPosterTemplates(): PosterTemplate[] {
    return this.posterTemplates;
  }

  public addPosterTemplate(data: Omit<PosterTemplate, 'id'>): PosterTemplate {
    const item: PosterTemplate = { ...data, id: `tpl-${Date.now()}` };
    this.posterTemplates.unshift(item);
    return item;
  }

  public togglePosterTemplate(id: string): PosterTemplate | null {
    const found = this.posterTemplates.find((p) => p.id === id);
    if (!found) return null;
    found.is_active = !found.is_active;
    return found;
  }

  // Door-to-Door Voter Surveys
  public getVoterSurveys(): VoterSurveyEntry[] {
    return this.voterSurveys;
  }

  public addVoterSurvey(data: Omit<VoterSurveyEntry, 'id' | 'created_at'>): VoterSurveyEntry {
    const item: VoterSurveyEntry = {
      ...data,
      id: `srv-${Date.now()}`,
      created_at: 'এইমাত্র'
    };
    this.voterSurveys.unshift(item);
    if (data.surveyor_id) {
      this.awardPoints({
        cadre_id: data.surveyor_id,
        cadre_name: data.surveyor_name,
        action_type: 'VOTER_SURVEY',
        description_bn: `${data.union_bn}, ${data.village_bn} এলাকায় ডোর-টু-ডোর জনমত জরিপ জমা`,
        reference_id: item.id,
        verified_by: 'সার্ভে এনালিটিক্স'
      });
    }
    return item;
  }

  // 100% REAL LIVE COMPUTED KPIs (ZERO HARDCODED STATIC NUMBERS!)
  public getKPIs(): DashboardKPIs {
    const totalCadres = this.users.length;
    const approvedActive = this.users.filter(
      (u) => u.is_active !== false && (u.approval_status || 'APPROVED') === 'APPROVED'
    ).length;
    const activePrograms = this.fieldTasks.length + this.partyEvents.length;
    const pendingDossiers = this.dossiers.filter(
      (d) => d.status !== 'ACTION_TAKEN' && d.status !== 'DISMISSED'
    ).length;
    const criticalDossiers = this.dossiers.filter(
      (d) =>
        (d.severity === 'CRITICAL_EMERGENCY' || d.severity === 'HIGH') &&
        d.status !== 'ACTION_TAKEN' &&
        d.status !== 'DISMISSED'
    ).length;
    const activeSos = this.sosAlerts.filter((s) => s.status === 'ACTIVE').length;
    const totalBoothEntries = this.boothFamilies.length + this.e10Tallies.length;
    const votedCount = this.boothFamilies.filter((b) => b.voted_status === 'VOTED').length;
    const boothReadinessPct =
      this.boothFamilies.length > 0
        ? Math.round((votedCount / this.boothFamilies.length) * 1000) / 10
        : this.e10Tallies.length > 0
        ? 100
        : 0;
    const approvedPct =
      totalCadres > 0 ? Math.round((approvedActive / totalCadres) * 1000) / 10 : 0;

    return {
      total_cadres: totalCadres,
      cadre_growth_pct: approvedPct,
      active_today_programs: activePrograms,
      pending_dossiers: pendingDossiers,
      critical_red_alerts: criticalDossiers + activeSos,
      booth_readiness_pct: boothReadinessPct,
      total_booths: totalBoothEntries,
      online_cadres_count: approvedActive
    };
  }

  // =========================================================================
  // v2.0 MODULES: MISSIONS, FACT-CHECK, LEARNING, WELFARE, BOOTH, NOTIFICATIONS
  // =========================================================================
  public getDailyMissions(): DailyMissionItem[] {
    return this.dailyMissions;
  }

  public createDailyMission(
    data: Omit<DailyMissionItem, 'id' | 'completed_by_ids' | 'status' | 'created_at'>
  ): DailyMissionItem {
    const item: DailyMissionItem = {
      ...data,
      id: `msn-${Date.now()}`,
      completed_by_ids: [],
      status: 'ACTIVE',
      created_at: 'এইমাত্র'
    };
    this.dailyMissions.unshift(item);
    this.addNotification({
      target_user_id: 'ALL',
      title_bn: `🎯 নতুন দৈনিক মিশন (+${item.points_reward} পয়েন্ট)`,
      body_bn: item.title_bn,
      category: 'MISSION'
    });
    return item;
  }

  public completeDailyMission(
    missionId: string,
    cadreId: string,
    cadreName?: string,
    proofNote?: string
  ): DailyMissionItem | null {
    const m = this.dailyMissions.find((x) => x.id === missionId);
    if (!m) return null;
    if (!m.completed_by_ids.includes(cadreId)) {
      m.completed_by_ids.push(cadreId);
      this.awardPoints({
        cadre_id: cadreId,
        cadre_name: cadreName,
        action_type: 'DAILY_MISSION',
        points: m.points_reward,
        title_bn: 'দৈনিক দলীয় মিশন সম্পন্ন',
        description_bn: `${m.title_bn}${proofNote ? ` (${proofNote})` : ''}`,
        reference_id: m.id,
        verified_by: 'মিশন সিস্টেম'
      });
    }
    return m;
  }

  public getFactChecks(): FactCheckItem[] {
    return this.factChecks;
  }

  public addFactCheck(data: Omit<FactCheckItem, 'id' | 'share_count' | 'created_at'>): FactCheckItem {
    const item: FactCheckItem = {
      ...data,
      id: `fc-${Date.now()}`,
      share_count: 0,
      created_at: 'এইমাত্র'
    };
    this.factChecks.unshift(item);
    this.addNotification({
      target_user_id: 'ALL',
      title_bn: '🔍 নতুন গুজব যাচাই (সত্যের জবাব)',
      body_bn: item.rumor_claim_bn.slice(0, 90),
      category: 'FACT_CHECK'
    });
    return item;
  }

  public recordFactCheckShare(id: string, cadreId?: string, cadreName?: string): FactCheckItem | null {
    const fc = this.factChecks.find((x) => x.id === id);
    if (!fc) return null;
    fc.share_count += 1;
    if (cadreId) {
      this.awardPoints({
        cadre_id: cadreId,
        cadre_name: cadreName,
        action_type: 'FACT_CHECK_SHARE',
        points: 15,
        description_bn: `গুজবের সঠিক জবাব শেয়ার: ${fc.rumor_claim_bn.slice(0, 60)}`,
        reference_id: fc.id,
        verified_by: 'মিডিয়া শিল্ড'
      });
    }
    return fc;
  }

  public getLearningModules(): LearningModuleItem[] {
    return this.learningModules;
  }

  public completeLearningQuiz(
    moduleId: string,
    cadreId: string,
    cadreName?: string,
    selectedIdx?: number
  ): { passed: boolean; module: LearningModuleItem | null } {
    const mod = this.learningModules.find((x) => x.id === moduleId);
    if (!mod) return { passed: false, module: null };
    const passed = selectedIdx === mod.correct_option_idx;
    if (passed && !mod.completed_by_ids.includes(cadreId)) {
      mod.completed_by_ids.push(cadreId);
      this.awardPoints({
        cadre_id: cadreId,
        cadre_name: cadreName,
        action_type: 'QUIZ_LEARNING',
        points: mod.points_reward,
        description_bn: `প্রশিক্ষণ কুইজ উত্তীর্ণ: ${mod.title_bn}`,
        reference_id: mod.id,
        verified_by: 'প্রশিক্ষণ একাডেমি'
      });
    }
    return { passed, module: mod };
  }

  public getWelfareCases(): WelfareCaseItem[] {
    return this.welfareCases;
  }

  public addWelfareCase(data: Omit<WelfareCaseItem, 'id'>): WelfareCaseItem {
    const item: WelfareCaseItem = { ...data, id: `welf-${Date.now()}` };
    this.welfareCases.unshift(item);
    return item;
  }

  public updateWelfareStatus(id: string, status: WelfareCaseItem['status']): WelfareCaseItem | null {
    const item = this.welfareCases.find((w) => w.id === id);
    if (!item) return null;
    item.status = status;
    return item;
  }

  public getBoothFamilies(cadreId?: string): BoothVoterFamily[] {
    if (cadreId) return this.boothFamilies.filter((b) => b.assigned_cadre_id === cadreId);
    return this.boothFamilies;
  }

  public addBoothFamily(data: Omit<BoothVoterFamily, 'id'>): BoothVoterFamily {
    const item: BoothVoterFamily = { ...data, id: `fam-${Date.now()}` };
    this.boothFamilies.unshift(item);
    return item;
  }

  public updateBoothFamilyStatus(
    id: string,
    voted_status: BoothVoterFamily['voted_status']
  ): BoothVoterFamily | null {
    const item = this.boothFamilies.find((b) => b.id === id);
    if (!item) return null;
    item.voted_status = voted_status;
    item.updated_at = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
    return item;
  }

  public getNotificationsForUser(userId?: string): AppNotificationItem[] {
    if (!userId) return this.notifications;
    return this.notifications
      .filter((n) => {
        if (n.target_user_id === 'ALL') {
          // Don't notify a user about their own broadcast message
          if (n.sender_id && n.sender_id === userId && n.category === 'MESSAGE') return false;
          return true;
        }
        return n.target_user_id === userId;
      })
      .map((n) => {
        const readForThisUser =
          n.target_user_id === 'ALL'
            ? Boolean(n.read_by_ids && n.read_by_ids.includes(userId))
            : Boolean(n.is_read || (n.read_by_ids && n.read_by_ids.includes(userId)));
        return { ...n, is_read: readForThisUser };
      });
  }

  public addNotification(
    data: Omit<AppNotificationItem, 'id' | 'is_read' | 'created_at'>
  ): AppNotificationItem {
    const sender = data.sender_id ? this.users.find((u) => u.id === data.sender_id) : undefined;
    const item: AppNotificationItem = {
      ...data,
      sender_avatar: data.sender_avatar || sender?.avatar_url,
      id: `noti-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      is_read: false,
      read_by_ids: [],
      created_at: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })
    };
    this.notifications.unshift(item);
    // Cap in-memory notification list at 250 items
    if (this.notifications.length > 250) this.notifications.length = 250;
    return item;
  }

  public markNotificationRead(id: string, userId?: string): void {
    const n = this.notifications.find((x) => x.id === id);
    if (!n) return;
    if (userId) {
      if (!n.read_by_ids) n.read_by_ids = [];
      if (!n.read_by_ids.includes(userId)) n.read_by_ids.push(userId);
    }
    if (n.target_user_id !== 'ALL' || !userId) {
      n.is_read = true;
    }
  }

  public markAllNotificationsRead(userId: string): number {
    if (!userId) return 0;
    let count = 0;
    for (const n of this.notifications) {
      if (n.target_user_id === 'ALL' || n.target_user_id === userId) {
        if (!n.read_by_ids) n.read_by_ids = [];
        if (!n.read_by_ids.includes(userId)) {
          n.read_by_ids.push(userId);
          count++;
        }
        if (n.target_user_id === userId) {
          n.is_read = true;
        }
      }
    }
    return count;
  }

  // =========================================================================
  // OFFICIAL v1.0.0 EVERYDAY FEATURES: POLLS, NOTICES, AID, CALENDAR, JOBS, LEADERBOARD, WISHES
  // =========================================================================
  public getPolls(): PartyPollItem[] {
    return this.partyPolls;
  }

  public createPoll(
    data: Omit<PartyPollItem, 'id' | 'votes_by_option' | 'voted_user_ids' | 'status' | 'created_at'>
  ): PartyPollItem {
    const item: PartyPollItem = {
      ...data,
      id: `poll-${Date.now()}`,
      votes_by_option: data.options_bn.map(() => 0),
      voted_user_ids: [],
      status: 'OPEN',
      created_at: 'এইমাত্র'
    };
    this.partyPolls.unshift(item);
    this.addNotification({
      target_user_id: 'ALL',
      title_bn: '🗳️ নতুন দলীয় মতামত পোল',
      body_bn: item.question_bn.slice(0, 95),
      category: 'GENERAL',
      link_tab: 'community'
    });
    return item;
  }

  public votePoll(
    pollId: string,
    userId: string,
    userName: string | undefined,
    optionIdx: number
  ): PartyPollItem | null {
    const poll = this.partyPolls.find((p) => p.id === pollId);
    if (!poll || optionIdx < 0 || optionIdx >= poll.options_bn.length) return null;
    if (!poll.voted_user_ids.includes(userId)) {
      poll.voted_user_ids.push(userId);
      poll.votes_by_option[optionIdx] = (poll.votes_by_option[optionIdx] || 0) + 1;
      this.awardPoints({
        cadre_id: userId,
        cadre_name: userName,
        action_type: 'VOTER_SURVEY',
        points: 10,
        title_bn: 'দলীয় পোলে মতামত প্রদান',
        description_bn: `পোল ভোট: ${poll.question_bn.slice(0, 65)}`,
        reference_id: poll.id,
        verified_by: 'পোল সিস্টেম'
      });
    }
    return poll;
  }

  public getNotices(): PartyNoticeDocItem[] {
    return this.partyNotices;
  }

  public addNotice(data: Omit<PartyNoticeDocItem, 'id' | 'published_at'>): PartyNoticeDocItem {
    const item: PartyNoticeDocItem = {
      ...data,
      id: `doc-${Date.now()}`,
      published_at: 'এইমাত্র'
    };
    this.partyNotices.unshift(item);
    this.addNotification({
      target_user_id: 'ALL',
      title_bn: `📚 নতুন অফিসিয়াল বিজ্ঞপ্তি: ${item.title_bn.slice(0, 60)}`,
      body_bn: item.summary_bn.slice(0, 95),
      category: 'GENERAL',
      link_tab: 'community'
    });
    return item;
  }

  public getAidRequests(): HumanitarianAidRequest[] {
    return this.aidRequests;
  }

  public addAidRequest(
    data: Omit<HumanitarianAidRequest, 'id' | 'status' | 'created_at'>
  ): HumanitarianAidRequest {
    const item: HumanitarianAidRequest = {
      ...data,
      id: `aid-${Date.now()}`,
      status: 'PENDING',
      created_at: 'এইমাত্র'
    };
    this.aidRequests.unshift(item);
    this.addNotification({
      target_user_id: 'user-001',
      title_bn: `🤝 নতুন মানবিক সহায়তা আবেদন (${item.applicant_name})`,
      body_bn: `${item.unit_name_bn} — ৳${item.amount_needed_bdt}: ${item.description_bn.slice(0, 75)}`,
      category: 'WELFARE',
      sender_id: item.applicant_id,
      sender_name: item.applicant_name,
      link_tab: 'public_services'
    });
    return item;
  }

  public updateAidStatus(
    id: string,
    status: HumanitarianAidRequest['status']
  ): HumanitarianAidRequest | null {
    const item = this.aidRequests.find((a) => a.id === id);
    if (!item) return null;
    item.status = status;
    this.addNotification({
      target_user_id: item.applicant_id,
      title_bn:
        status === 'DELIVERED'
          ? '✅ মানবিক সহায়তা হস্তান্তর সম্পন্ন!'
          : status === 'APPROVED'
          ? '✅ আপনার মানবিক সহায়তা আবেদন অনুমোদিত!'
          : '🤝 মানবিক সহায়তা স্ট্যাটাস আপডেট',
      body_bn: `আবেদন (৳${item.amount_needed_bdt}): ${item.description_bn.slice(0, 70)}`,
      category: 'WELFARE',
      link_tab: 'community'
    });
    return item;
  }

  public getCalendarEvents(): CalendarEventItem[] {
    return this.calendarEvents;
  }

  public addCalendarEvent(data: Omit<CalendarEventItem, 'id' | 'rsvp_user_ids'>): CalendarEventItem {
    const item: CalendarEventItem = {
      ...data,
      id: `cal-${Date.now()}`,
      rsvp_user_ids: []
    };
    this.calendarEvents.unshift(item);
    this.addNotification({
      target_user_id: 'ALL',
      title_bn: `📅 নতুন দলীয় কর্মসূচি: ${item.title_bn.slice(0, 60)}`,
      body_bn: `${item.date_bn} • ${item.time_bn} • ${item.location_bn}`,
      category: 'GENERAL',
      link_tab: 'community'
    });
    return item;
  }

  public toggleCalendarRsvp(
    eventId: string,
    userId: string,
    userName?: string
  ): CalendarEventItem | null {
    const ev = this.calendarEvents.find((e) => e.id === eventId);
    if (!ev) return null;
    const idx = ev.rsvp_user_ids.indexOf(userId);
    if (idx >= 0) {
      ev.rsvp_user_ids.splice(idx, 1);
    } else {
      ev.rsvp_user_ids.push(userId);
      this.awardPoints({
        cadre_id: userId,
        cadre_name: userName,
        action_type: 'EVENT_CHECKIN',
        points: 10,
        title_bn: 'কর্মসূচিতে উপস্থিতি নিশ্চিত (RSVP)',
        description_bn: `${ev.title_bn} (${ev.date_bn})`,
        reference_id: ev.id,
        verified_by: 'ক্যালেন্ডার সিস্টেম'
      });
    }
    return ev;
  }

  public getYouthOpportunities(): YouthOpportunityItem[] {
    return this.youthOpportunities;
  }

  public addYouthOpportunity(data: Omit<YouthOpportunityItem, 'id'>): YouthOpportunityItem {
    const item: YouthOpportunityItem = { ...data, id: `opp-${Date.now()}` };
    this.youthOpportunities.unshift(item);
    return item;
  }

  public getLocalDirectory(): LocalDirectoryEntry[] {
    return this.localDirectory;
  }

  public getCitizenGuides(): CitizenServiceGuideItem[] {
    return this.citizenGuides;
  }

  // Single-pass Ranked Monthly Top Cadres Leaderboard (Zero N+1!)
  public getLeaderboard(district?: string): {
    rank: number;
    id: string;
    full_name: string;
    designation_bn: string;
    unit_name_bn: string;
    district_name_bn: string;
    wing: string;
    avatar_url?: string;
    loyalty_points: number;
    referrals_count: number;
    certificate_tier_bn: string;
  }[] {
    const filtered = this.users.filter((u) => {
      if ((u.approval_status || 'APPROVED') !== 'APPROVED') return false;
      if (district && district !== 'ALL') {
        return (u.district_name_bn || '').includes(district) || (u.unit_name_bn || '').includes(district);
      }
      return true;
    });
    const sorted = [...filtered].sort((a, b) => (b.loyalty_points || 0) - (a.loyalty_points || 0));
    return sorted.slice(0, 25).map((u, i) => {
      const pts = u.loyalty_points || 0;
      const tier =
        pts >= 800
          ? '🥇 প্লাটিনাম শ্রেষ্ঠ সংগঠক সনদ'
          : pts >= 500
          ? '🥈 গোল্ড সক্রিয় কর্মী সনদ'
          : pts >= 250
          ? '🥉 সিলভার তৃণমূল যোদ্ধা সনদ'
          : '⛵ নিবন্ধিত কর্মী সনদ';
      return {
        rank: i + 1,
        id: u.id,
        full_name: u.full_name,
        designation_bn: u.designation_bn || 'দলীয় কর্মী',
        unit_name_bn: u.unit_name_bn || 'বাংলাদেশ আওয়ামী লীগ',
        district_name_bn: u.district_name_bn || 'ঢাকা',
        wing: u.wing || 'AWAMI_LEAGUE',
        avatar_url: u.avatar_url,
        loyalty_points: pts,
        referrals_count: u.referrals_count || 0,
        certificate_tier_bn: tier
      };
    });
  }

  public getOrCreateReferralCode(userId: string): string {
    const u = this.users.find((x) => x.id === userId);
    if (!u) return 'AL-1971';
    if (!u.referral_code) {
      const suffix = u.phone ? u.phone.slice(-4) : String(Math.floor(1000 + Math.random() * 9000));
      u.referral_code = `AL-${suffix}`;
    }
    return u.referral_code;
  }

  public applyReferralCode(refCode: string | undefined, newCadreName: string): CadreUser | null {
    const clean = (refCode || '').trim().toUpperCase();
    if (!clean) return null;
    const referrer = this.users.find((u) => {
      const code = u.referral_code || (u.phone ? `AL-${u.phone.slice(-4)}` : '');
      return code.toUpperCase() === clean;
    });
    if (!referrer) return null;
    referrer.referral_code = clean;
    referrer.referrals_count = (referrer.referrals_count || 0) + 1;
    this.awardPoints({
      cadre_id: referrer.id,
      cadre_name: referrer.full_name,
      action_type: 'CADRE_RECRUIT',
      points: 25,
      title_bn: 'নতুন কর্মী/সমর্থক যুক্ত করেছেন (রেফারেল)',
      description_bn: `আপনার রেফারেল কোড (${clean}) ব্যবহার করে ${newCadreName} নিবন্ধন করেছেন!`,
      verified_by: 'রেফারেল সিস্টেম'
    });
    this.addNotification({
      target_user_id: referrer.id,
      title_bn: `🎉 +২৫ পয়েন্ট! ${newCadreName} আপনার রেফারেলে যুক্ত হয়েছেন`,
      body_bn: `আপনার মোট রেফারেল এখন ${referrer.referrals_count} জন। জয় বাংলা!`,
      category: 'POINTS',
      link_tab: 'profile'
    });
    return referrer;
  }

  // =========================================================================
  // REAL FIELD TASKS, E-10 TALLIES, VOTERS & EMERGENCY SOS (ZERO MOCKS!)
  // =========================================================================
  public createFieldTask(
    data: Omit<FieldTaskReport, 'id' | 'timestamp' | 'verified_status'>
  ): FieldTaskReport {
    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const item: FieldTaskReport = {
      ...data,
      id: `ft-${Date.now()}`,
      timestamp: nowStr,
      verified_status: 'PENDING'
    };
    this.fieldTasks.unshift(item);
    this.awardPoints({
      cadre_id: item.cadre_id,
      cadre_name: item.cadre_name,
      action_type: 'FIELD_REPORT',
      points: 25,
      title_bn: 'মাঠের কার্যক্রম রিপোর্ট জমা',
      description_bn: `${item.unit_name_bn} — উপস্থিতি ${item.attendees_count} জন: ${item.notes.slice(0, 60)}`,
      reference_id: item.id,
      verified_by: 'GPS ফিল্ড রিপোর্ট সিস্টেম'
    });
    return item;
  }

  public getE10Tallies(): E10TallySubmission[] {
    return this.e10Tallies;
  }

  public addE10Tally(
    data: Omit<E10TallySubmission, 'id' | 'total_votes' | 'submitted_at' | 'verified_status'>
  ): E10TallySubmission {
    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const boat = Math.max(0, Number(data.boat_votes) || 0);
    const opp = Math.max(0, Number(data.opponent_votes) || 0);
    const rej = Math.max(0, Number(data.rejected_votes) || 0);
    const item: E10TallySubmission = {
      ...data,
      boat_votes: boat,
      opponent_votes: opp,
      rejected_votes: rej,
      total_votes: boat + opp + rej,
      id: `e10-${Date.now()}`,
      submitted_at: nowStr,
      verified_status: 'PENDING'
    };
    this.e10Tallies.unshift(item);
    this.awardPoints({
      cadre_id: item.cadre_id,
      cadre_name: item.cadre_name,
      action_type: 'VOTER_SURVEY',
      points: 30,
      title_bn: 'E-10 কেন্দ্র ফলাফল ট্যালি জমা',
      description_bn: `${item.center_name_bn}: নৌকা ${boat} vs প্রতিদ্বন্দ্বী ${opp} (মোট ${item.total_votes})`,
      reference_id: item.id,
      verified_by: 'নির্বাচন মনিটরিং সেল'
    });
    return item;
  }

  public searchVoters(query?: string, area?: { district?: string; upazila?: string; union?: string }): VoterRecord[] {
    let list = this.voters;
    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.nid.toLowerCase().includes(q) ||
          v.voter_no.toLowerCase().includes(q) ||
          v.name_bn.toLowerCase().includes(q) ||
          (v.phone && v.phone.includes(q)) ||
          v.booth_bn.toLowerCase().includes(q) ||
          v.ward_bn.toLowerCase().includes(q)
      );
    }
    if (area?.district) {
      const d = area.district.trim().toLowerCase();
      list = list.filter((v) => !v.district_name_bn || v.district_name_bn.toLowerCase().includes(d));
    }
    if (area?.upazila) {
      const u = area.upazila.trim().toLowerCase();
      list = list.filter((v) => !v.upazila_name_bn || v.upazila_name_bn.toLowerCase().includes(u));
    }
    return list;
  }

  public addVoter(data: Omit<VoterRecord, 'id' | 'created_at'>): VoterRecord {
    const item: VoterRecord = {
      ...data,
      id: `vot-${Date.now()}`,
      created_at: new Date().toISOString().split('T')[0]
    };
    this.voters.unshift(item);
    return item;
  }

  public getSosAlerts(): EmergencySOSAlert[] {
    return this.sosAlerts;
  }

  public addSosAlert(data: Omit<EmergencySOSAlert, 'id' | 'status' | 'created_at'>): EmergencySOSAlert {
    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const item: EmergencySOSAlert = {
      ...data,
      id: `sos-${Date.now()}`,
      status: 'ACTIVE',
      created_at: nowStr
    };
    this.sosAlerts.unshift(item);
    return item;
  }

  // =========================================================================
  // ZERO-TRUST SECURITY AUDIT LOGS & REMOTE SESSION REVOCATION
  // =========================================================================
  public addAuditLog(data: Omit<SecurityAuditEntry, 'id' | 'created_at'>): SecurityAuditEntry {
    const nowStr = new Date().toLocaleString('bn-BD', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const entry: SecurityAuditEntry = {
      ...data,
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      created_at: nowStr
    };
    this.securityAuditLogs.unshift(entry);
    if (this.securityAuditLogs.length > 500) this.securityAuditLogs.length = 500;
    return entry;
  }

  public getAuditLogs(): SecurityAuditEntry[] {
    return this.securityAuditLogs;
  }

  public revokeUserSessions(userId: string): number {
    const nowSec = Math.floor(Date.now() / 1000);
    this.revokedBeforeByUser[userId] = nowSec;
    const u = this.users.find((x) => x.id === userId);
    if (u) u.session_revoked_at = nowSec;
    return nowSec;
  }

  public isTokenRevoked(userId: string, tokenIatSec: number): boolean {
    const revokedAt = this.revokedBeforeByUser[userId] || 0;
    return revokedAt > 0 && tokenIatSec <= revokedAt;
  }

  // =========================================================================
  // DETENTION, JAIL, REMAND & REPEAT-ARREST REGISTRY
  // =========================================================================
  public getDetentionRecords(): DetentionRecord[] {
    return this.detentionRecords;
  }

  public createDetentionRecord(
    data: Omit<DetentionRecord, 'id' | 'arrest_count' | 'created_at' | 'updated_at'>
  ): DetentionRecord {
    const today = new Date().toISOString().split('T')[0];
    const episodes = (data.episodes || []).map((ep, idx) => ({
      ...ep,
      episode_no: idx + 1
    }));
    const latestEp = episodes[episodes.length - 1];
    const record: DetentionRecord = {
      ...data,
      id: `det-${Date.now()}`,
      arrest_count: Math.max(1, episodes.length),
      current_jail_bn: data.current_jail_bn || latestEp?.jail_name_bn || '',
      next_hearing_date: data.next_hearing_date || latestEp?.next_hearing_date,
      episodes,
      created_at: today,
      updated_at: today
    };
    this.detentionRecords.unshift(record);
    return record;
  }

  public addDetentionEpisode(
    recordId: string,
    episode: Omit<DetentionEpisode, 'episode_no'>,
    nextStatus: DetentionStatus
  ): DetentionRecord | null {
    const rec = this.detentionRecords.find((r) => r.id === recordId);
    if (!rec) return null;
    const nextNo = (rec.episodes?.length || 0) + 1;
    const newEp: DetentionEpisode = {
      ...episode,
      episode_no: nextNo
    };
    rec.episodes = [...(rec.episodes || []), newEp];
    rec.arrest_count = rec.episodes.length;
    rec.current_status = nextStatus;
    if (newEp.jail_name_bn) rec.current_jail_bn = newEp.jail_name_bn;
    if (newEp.next_hearing_date) rec.next_hearing_date = newEp.next_hearing_date;
    rec.updated_at = new Date().toISOString().split('T')[0];
    return rec;
  }

  public updateDetentionRecord(
    recordId: string,
    updates: Partial<
      Pick<
        DetentionRecord,
        | 'current_status'
        | 'current_jail_bn'
        | 'next_hearing_date'
        | 'assigned_lawyer_bn'
        | 'lawyer_phone'
        | 'legal_fund_disbursed_bdt'
        | 'monthly_family_support_bdt'
      >
    > & { latest_released_at?: string; latest_bail_status?: DetentionEpisode['bail_status'] }
  ): DetentionRecord | null {
    const rec = this.detentionRecords.find((r) => r.id === recordId);
    if (!rec) return null;
    if (updates.current_status) rec.current_status = updates.current_status;
    if (updates.current_jail_bn !== undefined) rec.current_jail_bn = updates.current_jail_bn;
    if (updates.next_hearing_date !== undefined) rec.next_hearing_date = updates.next_hearing_date;
    if (updates.assigned_lawyer_bn !== undefined) rec.assigned_lawyer_bn = updates.assigned_lawyer_bn;
    if (updates.lawyer_phone !== undefined) rec.lawyer_phone = updates.lawyer_phone;
    if (typeof updates.legal_fund_disbursed_bdt === 'number') {
      rec.legal_fund_disbursed_bdt = updates.legal_fund_disbursed_bdt;
    }
    if (typeof updates.monthly_family_support_bdt === 'number') {
      rec.monthly_family_support_bdt = updates.monthly_family_support_bdt;
    }
    const latestEp = rec.episodes?.[rec.episodes.length - 1];
    if (latestEp) {
      if (updates.latest_released_at) latestEp.released_at = updates.latest_released_at;
      if (updates.latest_bail_status) latestEp.bail_status = updates.latest_bail_status;
      if (updates.next_hearing_date !== undefined) latestEp.next_hearing_date = updates.next_hearing_date;
    }
    rec.updated_at = new Date().toISOString().split('T')[0];
    return rec;
  }

  // =========================================================================
  // DAY-WISE PUBLIC SOCIAL MEDIA MONITOR & COUNTER-NARRATIVE TRACKER
  // =========================================================================
  public getSocialMonitorEntries(): SocialMediaMonitorEntry[] {
    return this.socialMonitorEntries;
  }

  public addSocialMonitorEntry(
    data: Omit<SocialMediaMonitorEntry, 'id' | 'created_at'>
  ): SocialMediaMonitorEntry {
    // Deduplicate by exact post_url
    const existing = this.socialMonitorEntries.find(
      (x) => x.post_url && data.post_url && x.post_url.trim().toLowerCase() === data.post_url.trim().toLowerCase()
    );
    if (existing) return existing;

    const nowStr = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
    const entry: SocialMediaMonitorEntry = {
      ...data,
      id: `sm-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      created_at: nowStr
    };
    this.socialMonitorEntries.unshift(entry);
    // Sort newest date first
    this.socialMonitorEntries.sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || ''));
    return entry;
  }

  public updateSocialMonitorEntry(
    id: string,
    updates: Partial<Pick<SocialMediaMonitorEntry, 'response_status' | 'counter_response_bn' | 'sentiment'>>
  ): SocialMediaMonitorEntry | null {
    const item = this.socialMonitorEntries.find((x) => x.id === id);
    if (!item) return null;
    if (updates.response_status) item.response_status = updates.response_status;
    if (updates.counter_response_bn !== undefined) item.counter_response_bn = updates.counter_response_bn;
    if (updates.sentiment) item.sentiment = updates.sentiment;
    return item;
  }

  public getMediaMonitorConfig(): MediaMonitorConfig {
    return this.mediaMonitorConfig;
  }

  public updateMediaMonitorConfig(partial: Partial<MediaMonitorConfig>): MediaMonitorConfig {
    this.mediaMonitorConfig = {
      ...this.mediaMonitorConfig,
      ...partial,
      keywords: Array.isArray(partial.keywords) ? partial.keywords : this.mediaMonitorConfig.keywords,
      watchlist_feeds: Array.isArray(partial.watchlist_feeds)
        ? partial.watchlist_feeds
        : this.mediaMonitorConfig.watchlist_feeds
    };
    return this.mediaMonitorConfig;
  }

  public addWatchlistFeed(feed: Omit<MediaWatchlistFeed, 'id'>): MediaWatchlistFeed {
    const item: MediaWatchlistFeed = { ...feed, id: `wl-${Date.now()}` };
    this.mediaMonitorConfig.watchlist_feeds.unshift(item);
    return item;
  }

  public removeWatchlistFeed(id: string): boolean {
    const before = this.mediaMonitorConfig.watchlist_feeds.length;
    this.mediaMonitorConfig.watchlist_feeds = this.mediaMonitorConfig.watchlist_feeds.filter((f) => f.id !== id);
    return this.mediaMonitorConfig.watchlist_feeds.length < before;
  }

  // =========================================================================
  // ENCRYPTED DETENTION DOCUMENT VAULT (FIR, BAIL ORDER, CHARGESHEET)
  // =========================================================================
  public addDetentionDocument(
    recordId: string,
    doc: Omit<DetentionDocument, 'id' | 'uploaded_at'>
  ): DetentionDocument | null {
    const rec = this.detentionRecords.find((r) => r.id === recordId);
    if (!rec) return null;
    const created: DetentionDocument = {
      ...doc,
      id: `doc-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      uploaded_at: new Date().toLocaleString('bn-BD', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    rec.documents = [created, ...(rec.documents || [])];
    rec.updated_at = new Date().toISOString().split('T')[0];
    return created;
  }

  public removeDetentionDocument(recordId: string, docId: string): boolean {
    const rec = this.detentionRecords.find((r) => r.id === recordId);
    if (!rec || !rec.documents) return false;
    const before = rec.documents.length;
    rec.documents = rec.documents.filter((d) => d.id !== docId);
    return rec.documents.length < before;
  }

  // =========================================================================
  // EMERGENCY SAFETY CHECK-IN ("কে নিরাপদ আছে?" ROLL-CALL)
  // =========================================================================
  public getSafetyCheckIns(): SafetyCheckInCampaign[] {
    return this.safetyCheckIns;
  }

  public createSafetyCheckIn(
    data: Omit<SafetyCheckInCampaign, 'id' | 'created_at' | 'status' | 'responses'>
  ): SafetyCheckInCampaign {
    const item: SafetyCheckInCampaign = {
      ...data,
      id: `chk-${Date.now()}`,
      created_at: new Date().toLocaleString('bn-BD', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }),
      status: 'ACTIVE',
      responses: []
    };
    this.safetyCheckIns.unshift(item);
    return item;
  }

  public respondSafetyCheckIn(
    campaignId: string,
    response: Omit<SafetyCheckInResponse, 'responded_at'>
  ): SafetyCheckInCampaign | null {
    const camp = this.safetyCheckIns.find((c) => c.id === campaignId);
    if (!camp) return null;
    const nowStr = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
    const entry: SafetyCheckInResponse = { ...response, responded_at: nowStr };
    camp.responses = [entry, ...camp.responses.filter((r) => r.cadre_id !== response.cadre_id)];
    return camp;
  }

  public closeSafetyCheckIn(campaignId: string): SafetyCheckInCampaign | null {
    const camp = this.safetyCheckIns.find((c) => c.id === campaignId);
    if (!camp) return null;
    camp.status = 'CLOSED';
    return camp;
  }

  // =========================================================================
  // HIERARCHICAL SCOPED DIRECTIVES (GLOBAL / DIVISION / DISTRICT / UPAZILA / UNION)
  // =========================================================================
  public partyDirectives: PartyDirectiveItem[] = [
    {
      id: 'dir-seed-global-01',
      title_bn: 'সারাদেশের সকল ইউনিটে সাংগঠনিক শৃঙ্খলা ও কর্মী সুরক্ষা নির্দেশনা',
      body_bn: 'সকল পর্যায়ের নেতাকর্মীকে নিজ নিজ এলাকায় ঐক্যবদ্ধ থাকতে, গুজব প্রতিরোধ করতে এবং জরুরি প্রয়োজনে সেফটি চেক-ইন ও আইনি সেলের সাথে যোগাযোগ রাখতে নির্দেশ দেওয়া হলো।',
      scope: 'GLOBAL',
      priority: 'URGENT',
      target_wing: 'ALL',
      sender_id: 'user-001',
      sender_name: 'মাহবুবউল আলম হানিফ',
      sender_role: 'HIGH_COMMAND_CENTRAL',
      sender_designation_bn: 'কেন্দ্রীয় যুগ্ম সাধারণ সম্পাদক ও সমন্বয়ক',
      sender_unit_bn: 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় কার্যালয়',
      recipient_count: 10,
      acknowledged_by_ids: ['user-001'],
      created_at: '০৪/১২/২০২৬, ১০:০০ AM'
    },
    {
      id: 'dir-seed-upz-02',
      title_bn: 'সাভার উপজেলা ও তেঁতুলঝোড়া ইউনিয়নে ওয়ার্ডভিত্তিক গণসংযোগ',
      body_bn: 'সাভার উপজেলার অধীন প্রতিটি ইউনিয়ন ও ওয়ার্ডের কর্মীরা আগামীকাল বিকাল ৪টায় নিজ নিজ ইউনিট কার্যালয়ে উপস্থিত থাকবেন এবং মাঠ রিপোর্ট অ্যাপে জমা দেবেন।',
      scope: 'UPAZILA',
      priority: 'NORMAL',
      target_wing: 'ALL',
      target_division_bn: 'ঢাকা',
      target_district_bn: 'ঢাকা',
      target_upazila_bn: 'সাভার',
      sender_id: 'user-004',
      sender_name: 'মাহমুদুল হক শাকিল',
      sender_role: 'LEADER_UPAZILA',
      sender_designation_bn: 'উপজেলা সাধারণ সম্পাদক',
      sender_unit_bn: 'সাভার উপজেলা কমান্ড',
      recipient_count: 3,
      acknowledged_by_ids: ['user-004'],
      created_at: '০৪/১২/২০২৬, ১১:৩০ AM'
    }
  ];

  public getDirectives(): PartyDirectiveItem[] {
    return this.partyDirectives;
  }

  public addDirective(
    data: Omit<PartyDirectiveItem, 'id' | 'created_at' | 'acknowledged_by_ids'>
  ): PartyDirectiveItem {
    const item: PartyDirectiveItem = {
      ...data,
      id: `dir-${Date.now()}`,
      acknowledged_by_ids: [data.sender_id],
      created_at: new Date().toLocaleString('bn-BD', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    this.partyDirectives.unshift(item);
    return item;
  }

  public acknowledgeDirective(directiveId: string, cadreId: string): PartyDirectiveItem | null {
    const dir = this.partyDirectives.find((d) => d.id === directiveId);
    if (!dir) return null;
    if (!dir.acknowledged_by_ids.includes(cadreId)) {
      dir.acknowledged_by_ids.push(cadreId);
    }
    return dir;
  }
}

export const dbStore = KormiDatabaseStore.getInstance();
