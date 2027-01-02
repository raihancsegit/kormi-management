// ==========================================
// KormiShakti OS - Shared Types & Interfaces
// ==========================================

// 1. 6-Tier Administrative Hierarchy
export type UnitLevel =
  | 'NATIONAL'
  | 'DIVISION'
  | 'DISTRICT'
  | 'UPAZILA'
  | 'UNION'
  | 'VILLAGE';

export interface GeoUnit {
  id: string;
  name: string;
  bn_name: string;
  level: UnitLevel;
  parent_id?: string | null;
  code?: string;
  cadre_count?: number;
  activity_level?: 'high' | 'medium' | 'low';
}

// 2. User Roles & Cadre Profile
export type UserRole =
  | 'PUBLIC_CITIZEN'
  | 'CADRE_VILLAGE'
  | 'PAGE_PRAMUKH'
  | 'POLLING_AGENT'
  | 'LEADER_WARD'
  | 'LEADER_UNION'
  | 'LEADER_UPAZILA'
  | 'LEADER_THANA'
  | 'LEADER_POURASHAVA'
  | 'MP_CONSTITUENCY'
  | 'LEADER_DISTRICT'
  | 'LEADER_METROPOLITAN'
  | 'LEADER_DIVISION'
  | 'HIGH_COMMAND_CENTRAL'
  | 'CENTRAL_PRESIDIUM'
  | 'PRIME_MINISTER';

export const ROLE_LABELS_BN: Record<UserRole, string> = {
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
  PUBLIC_CITIZEN: 'সাধারণ সমর্থক',
};

export const ROLE_RANK_MAP: Record<UserRole, number> = {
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

export type PartyWing =
  | 'AWAMI_LEAGUE'
  | 'JUBO_LEAGUE'
  | 'CHHATRA_LEAGUE'
  | 'SWECHCHHASEBAK_LEAGUE'
  | 'MOHILA_AWAMI_LEAGUE'
  | 'JUBO_MOHILA_LEAGUE'
  | 'KRISHAK_LEAGUE'
  | 'SRAMIK_LEAGUE'
  | 'MATSYAJIBI_LEAGUE'
  | 'TANTI_LEAGUE'
  | 'AWAMI_AINJIBI_PARISHAD'
  | 'SWADHINATA_CHIKITSAK'
  | 'PROBASHI_LEAGUE';

export const PARTY_WING_LABELS_BN: Record<PartyWing, string> = {
  AWAMI_LEAGUE: 'বাংলাদেশ আওয়ামী লীগ (মূল দল)',
  CHHATRA_LEAGUE: 'বাংলাদেশ ছাত্রলীগ',
  JUBO_LEAGUE: 'বাংলাদেশ আওয়ামী যুবলীগ',
  SWECHCHHASEBAK_LEAGUE: 'বাংলাদেশ আওয়ামী স্বেচ্ছাসেবক লীগ',
  KRISHAK_LEAGUE: 'বাংলাদেশ কৃষক লীগ',
  SRAMIK_LEAGUE: 'জাতীয় শ্রমিক লীগ',
  MOHILA_AWAMI_LEAGUE: 'বাংলাদেশ মহিলা আওয়ামী লীগ',
  JUBO_MOHILA_LEAGUE: 'বাংলাদেশ যুব মহিলা লীগ',
  MATSYAJIBI_LEAGUE: 'বাংলাদেশ আওয়ামী মৎস্যজীবী লীগ',
  TANTI_LEAGUE: 'বাংলাদেশ তাঁতী লীগ',
  AWAMI_AINJIBI_PARISHAD: 'বঙ্গবন্ধু আওয়ামী আইনজীবী পরিষদ',
  SWADHINATA_CHIKITSAK: 'স্বাধীনতা চিকিৎসক পরিষদ (স্বাচিপ)',
  PROBASHI_LEAGUE: 'প্রবাসী আওয়ামী লীগ',
};

export const PARTY_WING_SHORT_BN: Record<PartyWing, string> = {
  AWAMI_LEAGUE: 'আওয়ামী লীগ',
  CHHATRA_LEAGUE: 'ছাত্রলীগ',
  JUBO_LEAGUE: 'যুবলীগ',
  SWECHCHHASEBAK_LEAGUE: 'স্বেচ্ছাসেবক লীগ',
  KRISHAK_LEAGUE: 'কৃষক লীগ',
  SRAMIK_LEAGUE: 'শ্রমিক লীগ',
  MOHILA_AWAMI_LEAGUE: 'মহিলা আ.লীগ',
  JUBO_MOHILA_LEAGUE: 'যুব মহিলা লীগ',
  MATSYAJIBI_LEAGUE: 'মৎস্যজীবী লীগ',
  TANTI_LEAGUE: 'তাঁতী লীগ',
  AWAMI_AINJIBI_PARISHAD: 'আইনজীবী পরিষদ',
  SWADHINATA_CHIKITSAK: 'স্বাচিপ',
  PROBASHI_LEAGUE: 'প্রবাসী লীগ',
};

export const PARTY_WING_LIST: PartyWing[] = [
  'AWAMI_LEAGUE',
  'CHHATRA_LEAGUE',
  'JUBO_LEAGUE',
  'SWECHCHHASEBAK_LEAGUE',
  'KRISHAK_LEAGUE',
  'SRAMIK_LEAGUE',
  'MOHILA_AWAMI_LEAGUE',
  'JUBO_MOHILA_LEAGUE',
  'MATSYAJIBI_LEAGUE',
  'TANTI_LEAGUE',
  'AWAMI_AINJIBI_PARISHAD',
  'SWADHINATA_CHIKITSAK',
  'PROBASHI_LEAGUE',
];

// Distinct badge colors per wing (all harmonised with the official green/red logo palette)
export const PARTY_WING_COLORS: Record<PartyWing, string> = {
  AWAMI_LEAGUE: '#006A4E',
  CHHATRA_LEAGUE: '#1D4ED8',
  JUBO_LEAGUE: '#E11D48',
  SWECHCHHASEBAK_LEAGUE: '#0F766E',
  KRISHAK_LEAGUE: '#65A30D',
  SRAMIK_LEAGUE: '#B45309',
  MOHILA_AWAMI_LEAGUE: '#BE185D',
  JUBO_MOHILA_LEAGUE: '#C026D3',
  MATSYAJIBI_LEAGUE: '#0284C7',
  TANTI_LEAGUE: '#7C3AED',
  AWAMI_AINJIBI_PARISHAD: '#334155',
  SWADHINATA_CHIKITSAK: '#0891B2',
  PROBASHI_LEAGUE: '#4338CA',
};

// Official Awami League logo palette (from the party emblem)
export const AL_BRAND = {
  green: '#006A4E',
  greenDark: '#004D38',
  greenLight: '#0B8A63',
  red: '#F42A41',
  redDark: '#C8102E',
  white: '#FFFFFF',
};

export interface CadreUser {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  nid_number?: string;
  avatar_url?: string;
  blood_group?: string;
  role: UserRole;
  wing?: PartyWing;
  designation_bn?: string;
  unit_id: string;
  unit_name_bn?: string;
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  ward_name_bn?: string;
  city_corporation_bn?: string;
  village_name_bn?: string;
  constituency_name_bn?: string;
  constituency_upazilas?: string[];
  supervisor_id?: string;
  auth_provider?: 'phone' | 'google' | 'facebook';
  approval_status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  requested_leader_id?: string;
  requested_leader_name?: string;
  approved_by_id?: string;
  approved_by_name?: string;
  approved_by_role?: string;
  approved_by_unit?: string;
  approved_at?: string;
  approval_note?: string;
  is_verified: boolean;
  is_active: boolean;
  account_status?: 'ACTIVE' | 'DISABLED' | 'EXPELLED';
  loyalty_points: number;
  qr_code_token?: string;
  joined_at?: string;
  is_former_leader?: boolean;
  tenure_start_date?: string;
  tenure_end_date?: string;
  former_designation_bn?: string;
  tenure_history?: {
    role: UserRole;
    designation_bn: string;
    unit_name_bn: string;
    start_date: string;
    end_date?: string;
    is_current: boolean;
  }[];
  bio_bn?: string;
  profile_updated_at?: string;
  referral_code?: string;
  referred_by_code?: string;
  referrals_count?: number;
  birth_month_day?: string;
  hide_phone?: boolean;
  disappearing_msg_hours?: 0 | 24 | 168;
  session_revoked_at?: number;
  active_device_id?: string;
  last_active_at?: string;
  last_device_info?: string;
}

// 3. Cadre Social Feed & Engagement
export type FeedScope = 'UNION' | 'UPAZILA' | 'DISTRICT' | 'NATIONAL_FEATURED';

export type ReactionType = 'LIKE' | 'SALUTE' | 'LOVE' | 'FIRE';

export interface SocialPost {
  id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  author_avatar?: string;
  author_unit_bn: string;
  caption: string;
  media_urls: string[];
  scope: FeedScope;
  latitude?: number;
  longitude?: number;
  location_name?: string;
  likes_count: number;
  salutes_count: number;
  comments_count: number;
  shares_count: number;
  user_reaction?: ReactionType | null;
  is_approved: boolean;
  created_at: string;
  tags?: string[];
  comments?: PostComment[];
}

export interface PostReaction {
  id: string;
  post_id: string;
  user_id: string;
  type: ReactionType;
  created_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  user_avatar?: string;
  comment: string;
  created_at: string;
}

// 4. Counter-Intelligence, Oppression / False Case & Adverse Dossiers
export type AdverseSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL_EMERGENCY';

export type ComplaintCategory =
  | 'FALSE_CASE_OPPRESSION'
  | 'ANTI_PARTY_SABOTAGE'
  | 'ANTI_PARTY_SPEECH'
  | 'PERSON_ACTIVITY_LOG';

export interface EvidenceFile {
  name: string;
  type: 'image' | 'audio' | 'video' | 'document';
  dataUrl: string;
}

export type CaseStatus =
  | 'NEW'
  | 'UNDER_INVESTIGATION'
  | 'SHOW_CAUSE_ISSUED'
  | 'ACTION_TAKEN'
  | 'DISMISSED';

export interface AdverseDossier {
  id: string;
  case_number: string;
  complaint_category?: ComplaintCategory;
  reporter_id?: string;
  reporter_name?: string;
  reporter_hash?: string;
  unit_id: string;
  unit_name_bn?: string;
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  ward_name_bn?: string;
  city_corporation_bn?: string;
  village_name_bn?: string;
  victim_name?: string;
  accused_person_name: string;
  accused_person_role?: string;
  accused_identifier?: string;
  accused_home_address?: string;
  accused_union_ward?: string;
  accused_phone?: string;
  social_profile_or_link?: string;
  exact_statement_or_action?: string;
  who_knows_about_this?: string;
  perpetrator_identity?: string;
  fir_or_gd_number?: string;
  incident_type: string;
  incident_location: string;
  incident_date: string;
  description: string;
  evidence_urls: string[];
  evidence_types?: ('audio' | 'image' | 'video' | 'document')[];
  evidence_files?: EvidenceFile[];
  voice_note_data_url?: string;
  voice_note_duration_sec?: number;
  witness_info?: string;
  severity: AdverseSeverity;
  is_anonymous: boolean;
  status: CaseStatus;
  internal_notes?: string;
  resolved_by?: string;
  created_at: string;
  updated_at?: string;
}

// 5. Field Tasks & GPS Verified Reports
export type TaskType =
  | 'MEETING_UTTHAN'
  | 'RALLY_PROCESSION'
  | 'LEAFLET_DISTRIBUTION'
  | 'PUBLIC_SERVICE'
  | 'DOOR_TO_DOOR';

export interface FieldTaskReport {
  id: string;
  task_type: TaskType;
  cadre_id: string;
  cadre_name: string;
  unit_id: string;
  unit_name_bn: string;
  attendees_count: number;
  notes: string;
  photo_url: string;
  voice_note_data_url?: string;
  voice_note_duration_sec?: number;
  latitude: number;
  longitude: number;
  timestamp: string;
  verified_status: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

// 6. Real-Time Walkie-Talkie & SOS Panic Alert
export interface EmergencySOSAlert {
  id: string;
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
  status: 'ACTIVE' | 'RESPONDED' | 'RESOLVED';
  created_at: string;
}

// 6B. Election E-10 Center Result Tally Submission
export interface E10TallySubmission {
  id: string;
  center_name_bn: string;
  center_code?: string;
  boat_votes: number;
  opponent_votes: number;
  rejected_votes: number;
  total_votes: number;
  cadre_id: string;
  cadre_name: string;
  unit_name_bn: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  latitude?: number;
  longitude?: number;
  submitted_at: string;
  verified_status: 'PENDING' | 'VERIFIED';
}

// 6C. Real Voter Slip & Electoral Roll Record
export interface VoterRecord {
  id: string;
  nid: string;
  voter_no: string;
  name_bn: string;
  father_or_husband_bn?: string;
  booth_bn: string;
  ward_bn: string;
  union_name_bn?: string;
  upazila_name_bn?: string;
  district_name_bn?: string;
  status_bn: string;
  phone?: string;
  added_by_id?: string;
  created_at: string;
}

// 7. Executive Overview Dashboard Metrics
export interface DashboardKPIs {
  total_cadres: number;
  cadre_growth_pct: number;
  active_today_programs: number;
  pending_dossiers: number;
  critical_red_alerts: number;
  booth_readiness_pct: number;
  total_booths: number;
  online_cadres_count: number;
}

// 8. Leader-Subordinate Messaging & Voice Calling
export interface TeamMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  sender_avatar?: string;
  receiver_id: string; // cadre_id or 'GROUP_ALL' / 'GROUP_<unit>'
  receiver_name?: string;
  is_broadcast: boolean;
  text: string;
  image_data_url?: string;
  audio_data_url?: string;
  audio_duration_sec?: number;
  created_at: string;
  read_count?: number;
  read_by_ids?: string[];
  expires_at?: number; // Unix ms for auto-delete disappearing chats
}

export interface MessageConversationSummary {
  thread_id: string;
  is_broadcast: boolean;
  peer_id: string;
  peer_name: string;
  peer_role?: string;
  peer_avatar?: string;
  last_message_text: string;
  last_sender_id: string;
  last_sender_name: string;
  last_message_at: string;
  unread_count: number;
  total_messages: number;
}

export interface CallLogEntry {
  id: string;
  caller_id: string;
  caller_name: string;
  target_ids: string[];
  target_names: string[];
  call_type: 'DIRECT_VOICE' | 'GROUP_CONFERENCE';
  duration_seconds: number;
  status: 'COMPLETED' | 'MISSED' | 'ACTIVE';
  started_at: string;
}

// 9. Dynamic Role Permissions & Mobile App Remote Control (Managed by Web Admin)
export interface RolePermissions {
  can_post_feed: boolean;
  can_submit_field_report: boolean;
  can_submit_complaint: boolean;
  can_view_subordinates: boolean;
  can_send_direct_message: boolean;
  can_broadcast_team: boolean;
  can_voice_call: boolean;
  can_walkie_talkie: boolean;
  can_submit_e10_tally: boolean;
  can_generate_voter_slip: boolean;
  can_access_legal_cell: boolean;
  can_review_dossiers: boolean;
  can_access_web_admin: boolean;
  // Extended Grassroots Power Features
  can_access_fund?: boolean;
  can_access_blood_medical?: boolean;
  can_manage_events_qr?: boolean;
  can_create_poster?: boolean;
  can_submit_survey?: boolean;
}

export interface MobileAppConfig {
  allow_google_login: boolean;
  allow_facebook_login: boolean;
  allow_phone_otp_login: boolean;
  allow_self_registration: boolean;
  allow_anonymous_complaints: boolean;
  require_admin_approval_for_new_users: boolean;
  maintenance_mode: boolean;
  app_announcement_bn: string;
  min_app_version?: string;
  apk_download_url?: string;
  force_update_message_bn?: string;
  role_permissions: Record<UserRole, RolePermissions>;
  updated_at?: string;
}

// 10. Party Fund, Subscriptions & Welfare Ledger
export interface PartyFundTransaction {
  id: string;
  receipt_no: string;
  cadre_id: string;
  cadre_name: string;
  unit_name_bn: string;
  tx_type: 'MONTHLY_FEE' | 'ELECTION_DONATION' | 'WELFARE_PAYOUT';
  payment_method: 'BKASH' | 'NAGAD' | 'ROCKET' | 'BANK' | 'CASH';
  trx_id: string;
  amount_bdt: number;
  purpose_bn: string;
  screenshot_url?: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  created_at: string;
}

// 11. Emergency Blood SOS & Injured Cadre Medical Cell
export interface BloodSosRequest {
  id: string;
  patient_name: string;
  blood_group: string;
  bags_needed: number;
  hospital_name: string;
  district_bn: string;
  union_bn?: string;
  contact_phone: string;
  requester_name: string;
  urgency: 'CRITICAL' | 'URGENT' | 'NORMAL';
  is_injured_cadre: boolean;
  injury_note?: string;
  status: 'ACTIVE' | 'FULFILLED';
  created_at: string;
}

// 12. QR Event Attendance & Cadre Merit Evaluation
export interface PartyEventItem {
  id: string;
  event_code: string;
  title_bn: string;
  event_type: 'MEETING' | 'RALLY' | 'PROTEST' | 'TRAINING';
  unit_name_bn: string;
  organizer_name: string;
  scheduled_at: string;
  latitude?: number;
  longitude?: number;
  geofence_radius_m?: number;
  points_reward: number;
  attendees: {
    cadre_id: string;
    cadre_name: string;
    unit_name_bn: string;
    checked_in_at: string;
    gps_verified: boolean;
    distance_meters?: number;
  }[];
  status: 'ACTIVE' | 'CLOSED';
}

// 13. Central Campaign Poster Templates (Admin-controlled, Mobile-generated)
export interface PosterTemplate {
  id: string;
  title_bn: string;
  category: 'ELECTION' | 'PROTEST' | 'GREETING' | 'ANNOUNCEMENT';
  slogan_bn: string;
  leader_line_bn: string;
  accent_color: string;
  bg_color: string;
  is_active: boolean;
}

// 14. Door-to-Door Public Opinion & Swing Voter Survey
export interface VoterSurveyEntry {
  id: string;
  surveyor_id: string;
  surveyor_name: string;
  district_bn: string;
  upazila_bn: string;
  union_bn: string;
  village_bn: string;
  voter_age_group: '18-30' | '31-45' | '46-60' | '60+';
  sentiment: 'STRONG_SUPPORTER' | 'SWING_UNDECIDED' | 'OPPONENT';
  top_issue_bn: string;
  notes?: string;
  created_at: string;
}

// 15. Transparent Party Contribution & Points Ledger
export type PointActionType =
  | 'FIELD_REPORT'
  | 'COMPLAINT_EVIDENCE'
  | 'FUND_CONTRIBUTION'
  | 'BLOOD_SOS'
  | 'EVENT_CHECKIN'
  | 'VOTER_SURVEY'
  | 'POSTER_CAMPAIGN'
  | 'CADRE_RECRUIT'
  | 'DAILY_MISSION'
  | 'FACT_CHECK_SHARE'
  | 'QUIZ_LEARNING'
  | 'ADMIN_BONUS';

export interface PointActivityEntry {
  id: string;
  cadre_id: string;
  cadre_name: string;
  action_type: PointActionType;
  points: number;
  title_bn: string;
  description_bn: string;
  reference_id?: string;
  verified_by?: string;
  created_at: string;
}

// 16. Standard Pagination Envelope (Anti-N+1 / Scalable Lists)
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// 17. Daily Cadre Missions & Action Checklists
export interface DailyMissionItem {
  id: string;
  title_bn: string;
  description_bn: string;
  target_wing: PartyWing | 'ALL';
  target_district?: string;
  points_reward: number;
  deadline_bn: string;
  created_by_name: string;
  completed_by_ids: string[];
  status: 'ACTIVE' | 'CLOSED';
  created_at: string;
}

// 18. Rapid Fact-Check & Rumor-Buster Feed
export interface FactCheckItem {
  id: string;
  rumor_claim_bn: string;
  verdict: 'FALSE_RUMOR' | 'MISLEADING' | 'DEEPFAKE_AI' | 'VERIFIED_TRUE';
  truth_explanation_bn: string;
  share_reply_bn: string;
  source_proof_bn: string;
  reported_by_name?: string;
  share_count: number;
  created_at: string;
}

// 19. 1-Minute Micro-Learning & Quiz Modules
export interface LearningModuleItem {
  id: string;
  title_bn: string;
  category_bn: string;
  duration_bn: string;
  summary_bn: string;
  key_points_bn: string[];
  quiz_question_bn: string;
  quiz_options_bn: string[];
  correct_option_idx: number;
  points_reward: number;
  completed_by_ids: string[];
}

// 20. Detained / Injured Cadre Family Welfare & Court Date Tracker
export interface WelfareCaseItem {
  id: string;
  cadre_name: string;
  wing: PartyWing;
  unit_name_bn: string;
  case_type: 'JAILED_POLITICAL' | 'INJURED_MOVEMENT' | 'FAMILY_SUPPORT';
  fir_case_no?: string;
  next_court_date?: string;
  assigned_lawyer_bn?: string;
  lawyer_phone?: string;
  monthly_stipend_bdt: number;
  family_contact_phone: string;
  status: 'URGENT_COURT' | 'SUPPORT_ACTIVE' | 'RESOLVED';
  notes_bn?: string;
}

// 21. Election Day Family / Booth Turnout Checklist
export interface BoothVoterFamily {
  id: string;
  head_name: string;
  phone: string;
  ward_village_bn: string;
  booth_name_bn: string;
  voter_count: number;
  voted_status: 'NOT_YET' | 'VOTED' | 'NEEDS_TRANSPORT';
  assigned_cadre_id: string;
  updated_at?: string;
}

// 22. Real-Time Notification Inbox & Push Alert Item (Facebook-style Bell)
export interface AppNotificationItem {
  id: string;
  target_user_id: string; // 'ALL' or specific cadre_id
  title_bn: string;
  body_bn: string;
  category:
    | 'APPROVAL'
    | 'MISSION'
    | 'FACT_CHECK'
    | 'EMERGENCY'
    | 'WELFARE'
    | 'MESSAGE'
    | 'POINTS'
    | 'POST_REACTION'
    | 'GENERAL';
  sender_id?: string;
  sender_name?: string;
  sender_avatar?: string;
  link_tab?: string;
  link_id?: string;
  is_read: boolean;
  read_by_ids?: string[];
  created_at: string;
}

// 23. Live 1-Click Party Polls & Internal Opinion Voting
export interface PartyPollItem {
  id: string;
  question_bn: string;
  scope_bn: string;
  options_bn: string[];
  votes_by_option: number[];
  voted_user_ids: string[];
  created_by_name: string;
  status: 'OPEN' | 'CLOSED';
  created_at: string;
}

// 24. Official Press Releases, Notices & Party Document Library
export interface PartyNoticeDocItem {
  id: string;
  title_bn: string;
  category: 'PRESS_RELEASE' | 'CONSTITUTION' | 'MANIFESTO' | 'HISTORY' | 'DIRECTIVE';
  summary_bn: string;
  full_body_bn: string;
  issued_by_bn: string;
  published_at: string;
}

// 25. Humanitarian Relief, Medical & Distress Aid Applications
export interface HumanitarianAidRequest {
  id: string;
  applicant_id: string;
  applicant_name: string;
  applicant_phone: string;
  unit_name_bn: string;
  aid_type: 'MEDICAL_EMERGENCY' | 'FLOOD_DISASTER' | 'POOR_FAMILY_RELIEF' | 'STUDENT_SCHOLARSHIP';
  amount_needed_bdt: number;
  description_bn: string;
  status: 'PENDING' | 'APPROVED' | 'DELIVERED';
  created_at: string;
}

// 26. Party Event Calendar & National Days (with RSVP)
export interface CalendarEventItem {
  id: string;
  title_bn: string;
  date_bn: string;
  time_bn: string;
  location_bn: string;
  event_kind: 'NATIONAL_DAY' | 'PARTY_MEETING' | 'RALLY' | 'TRAINING';
  description_bn: string;
  rsvp_user_ids: string[];
}

// 27. Youth Jobs, IT Skills & Probashi Safe Migration Help Desk
export interface YouthOpportunityItem {
  id: string;
  title_bn: string;
  category: 'GOVT_JOB' | 'PRIVATE_JOB' | 'IT_SKILL_TRAINING' | 'PROBASHI_MIGRATION';
  organization_bn: string;
  deadline_bn: string;
  details_bn: string;
  contact_or_link: string;
}

// 28. Local Emergency Numbers & Leader Directory (1-Tap Call)
export interface LocalDirectoryEntry {
  id: string;
  title_bn: string;
  category: 'PARTY_LEADER' | 'POLICE_THANA' | 'FIRE_SERVICE' | 'HOSPITAL_AMBULANCE' | 'ELECTRICITY' | 'ADMIN_UNO';
  area_bn: string;
  phone: string;
  note_bn?: string;
}

// 29. Citizen Government Service Step-by-Step Bangla Guides
export interface CitizenServiceGuideItem {
  id: string;
  title_bn: string;
  icon: string;
  office_bn: string;
  summary_bn: string;
  required_docs_bn: string[];
  steps_bn: string[];
  helpline?: string;
}

// 30. Zero-Trust Security Audit Log Entry
export interface SecurityAuditEntry {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action:
    | 'REMOTE_DEVICE_WIPE'
    | 'DURESS_PIN_TRIGGERED'
    | 'DETENTION_VIEWED'
    | 'DETENTION_CREATED'
    | 'DETENTION_REARREST_ADDED'
    | 'DETENTION_UPDATED'
    | 'DOSSIER_VIEWED'
    | 'PRIVACY_UPDATED'
    | 'UNAUTHORIZED_BLOCKED';
  target_id?: string;
  target_label_bn?: string;
  ip_address?: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  created_at: string;
}

// 31. Detention, Jail, Remand & Repeat-Arrest Registry (মাল্টি-অ্যারেস্ট টাইমলাইন)
export type DetentionStatus =
  | 'IN_CUSTODY_THANA'
  | 'ON_REMAND'
  | 'IN_JAIL'
  | 'RE_ARRESTED_AT_GATE'
  | 'BAIL_GRANTED_RELEASED'
  | 'MISSING_UNTRACED'
  | 'INJURED_MOVEMENT'
  | 'MARTYR_DECEASED';

export type BailStatus =
  | 'NOT_APPLIED'
  | 'LOWER_COURT_PENDING'
  | 'HIGH_COURT_PENDING'
  | 'BAIL_REJECTED'
  | 'BAIL_GRANTED';

export interface DetentionEpisode {
  episode_no: number;
  arrested_at: string; // YYYY-MM-DD
  released_at?: string; // YYYY-MM-DD
  arrest_location_bn: string;
  thana_or_agency_bn: string;
  case_fir_no: string;
  sections_bn?: string;
  jail_name_bn?: string;
  court_name_bn?: string;
  next_hearing_date?: string; // YYYY-MM-DD
  bail_status: BailStatus;
  remand_days?: number;
  was_jailgate_rearrest?: boolean;
  medical_note_bn?: string;
  notes_bn?: string;
}

export interface DetentionDocument {
  id: string;
  title_bn: string;
  doc_type: 'FIR' | 'BAIL_ORDER' | 'CHARGESHEET' | 'MEDICAL' | 'OTHER';
  file_data_url: string;
  mime_type: string;
  uploaded_by_name: string;
  uploaded_at: string;
}

export interface DetentionRecord {
  id: string;
  cadre_id?: string;
  full_name: string;
  designation_bn: string;
  wing: PartyWing;
  division_name_bn: string;
  district_name_bn: string;
  upazila_name_bn: string;
  union_name_bn?: string;
  village_name_bn?: string;
  unit_name_bn: string;
  current_status: DetentionStatus;
  arrest_count: number; // 1, 2, 3+ (repeat detainee!)
  total_days_detained?: number;
  current_jail_bn?: string;
  next_hearing_date?: string;
  assigned_lawyer_bn?: string;
  lawyer_phone?: string;
  family_contact_name?: string;
  family_contact_phone?: string; // Strictly masked for low-rank users!
  legal_fund_disbursed_bdt: number;
  monthly_family_support_bdt: number;
  photo_url?: string;
  news_url?: string;
  father_name_bn?: string;
  age_label?: string;
  reported_by_id: string;
  reported_by_name: string;
  episodes: DetentionEpisode[];
  documents?: DetentionDocument[];
  created_at: string;
  updated_at: string;
}

// 32. Day-Wise Public Social Media & Narrative Monitoring Tracker
export type SocialPlatform =
  | 'FACEBOOK'
  | 'YOUTUBE'
  | 'INSTAGRAM'
  | 'LINKEDIN'
  | 'X_TWITTER'
  | 'TIKTOK'
  | 'NEWS_PORTAL';

export type MonitorSentiment =
  | 'CRITICAL_OPPOSITION'
  | 'DISINFO_RUMOR'
  | 'NEUTRAL_NEWS'
  | 'SUPPORTIVE';

export interface PublicCommentSample {
  text: string;
  sentiment: MonitorSentiment;
  published_at: string;
  like_count?: number;
}

export type DossierSectorCategory =
  | 'CIVILIAN_POLITICAL'
  | 'POLICE'
  | 'BGB'
  | 'ARMY'
  | 'RAB_DB_INTEL'
  | 'GOVT_ADMIN'
  | 'MEDIA_JOURNALIST'
  | 'OTHER_OFFICIAL';

export interface MediaDossierEvidenceItem {
  id: string;
  date_iso: string;
  platform: SocialPlatform;
  post_url?: string;
  excerpt: string;
  screenshot_data_url?: string;
  added_by_id?: string;
  added_by_name?: string;
  added_at: string;
}

export interface SocialMediaMonitorEntry {
  id: string;
  date_iso: string; // YYYY-MM-DD (Day-wise grouping key!)
  platform: SocialPlatform;
  source_name: string; // Public page / channel / portal name
  speaker_name?: string; // Person speaking against party
  speaker_identity_bn?: string; // Profession / Role / Political Identity
  speaker_photo_url?: string; // Person's photo (optional)
  sector_category?: DossierSectorCategory; // Police, BGB, Army, Govt Admin, Civilian, etc.
  posting_unit_bn?: string; // Posting / Thana / Battalion / Ministry / Office
  post_url: string;
  title_or_excerpt: string;
  thumbnail_url?: string;
  screenshot_data_url?: string; // Uploaded evidence screenshot
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  village_name_bn?: string;
  evidences?: MediaDossierEvidenceItem[];
  sentiment: MonitorSentiment;
  keywords_matched: string[];
  top_topics?: string[];
  comment_sample_count?: number;
  critical_comments_count?: number;
  public_comments_preview?: PublicCommentSample[];
  source_type: 'LIVE_AUTO_SCAN' | 'MEDIA_CELL_LOG' | 'YOUTUBE_API_V3' | 'META_GRAPH_API' | 'WATCHLIST_RSS';
  response_status: 'PENDING_REVIEW' | 'FACT_CHECK_PUBLISHED' | 'REPORTED_PLATFORM' | 'MONITORING';
  verification_status?: 'PENDING' | 'VERIFIED' | 'REJECTED';
  verified_by_name?: string;
  counter_response_bn?: string;
  logged_by_id?: string;
  logged_by_name?: string;
  created_at: string;
}

export interface KormiSubmissionStat {
  user_id: string;
  full_name: string;
  role: UserRole;
  district_name_bn: string;
  upazila_name_bn: string;
  detention_count: number;
  media_dossier_count: number;
  total_count: number;
}

export interface MediaWatchlistFeed {
  id: string;
  label: string;
  platform: SocialPlatform;
  feed_url: string;
  enabled: boolean;
}

export interface MediaMonitorConfig {
  youtube_api_key?: string;
  meta_page_id?: string;
  meta_access_token?: string;
  auto_scan_enabled: boolean;
  auto_scan_interval_min: number;
  keywords: string[];
  watchlist_feeds: MediaWatchlistFeed[];
  last_auto_scan_at?: string;
}

// 33. Emergency Safety Check-In ("কে নিরাপদ আছে?" Roll-Call System)
export interface SafetyCheckInResponse {
  cadre_id: string;
  cadre_name: string;
  designation_bn: string;
  unit_name_bn: string;
  phone?: string;
  status: 'SAFE' | 'NEED_HELP';
  note_bn?: string;
  latitude?: number;
  longitude?: number;
  responded_at: string;
}

export interface SafetyCheckInCampaign {
  id: string;
  title_bn: string;
  message_bn: string;
  scope_division_bn?: string;
  scope_district_bn?: string;
  scope_upazila_bn?: string;
  scope_union_bn?: string;
  created_by_id: string;
  created_by_name: string;
  created_at: string;
  status: 'ACTIVE' | 'CLOSED';
  responses: SafetyCheckInResponse[];
}

// 34. Hierarchical Scoped Directives (Global / Division / District / Upazila / Union)
export type DirectiveScope = 'GLOBAL' | 'DIVISION' | 'DISTRICT' | 'UPAZILA' | 'UNION';
export type DirectivePriority = 'NORMAL' | 'URGENT' | 'CRITICAL';

export interface PartyDirectiveItem {
  id: string;
  title_bn: string;
  body_bn: string;
  scope: DirectiveScope;
  priority: DirectivePriority;
  target_wing: PartyWing | 'ALL';
  target_division_bn?: string;
  target_district_bn?: string;
  target_upazila_bn?: string;
  target_union_bn?: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  sender_designation_bn?: string;
  sender_unit_bn?: string;
  recipient_count: number;
  acknowledged_by_ids: string[];
  created_at: string;
}

// 35. Facebook-Style Party Groups & Group Chat
export interface CommunityGroup {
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

export interface GroupMessageItem {
  id: string;
  group_id: string;
  sender_id: string;
  sender_name: string;
  sender_role_bn?: string;
  content_bn: string;
  created_at: string;
}
