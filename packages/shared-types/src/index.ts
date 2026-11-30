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
  | 'LEADER_UNION'
  | 'LEADER_UPAZILA'
  | 'LEADER_DISTRICT'
  | 'LEADER_DIVISION'
  | 'HIGH_COMMAND_CENTRAL';

export interface CadreUser {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  nid_number?: string;
  avatar_url?: string;
  blood_group?: string;
  role: UserRole;
  designation_bn?: string;
  unit_id: string;
  unit_name_bn?: string;
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  is_verified: boolean;
  is_active: boolean;
  loyalty_points: number;
  qr_code_token?: string;
  joined_at?: string;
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

// 4. Counter-Intelligence & Adverse Dossiers
export type AdverseSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL_EMERGENCY';

export type CaseStatus =
  | 'NEW'
  | 'UNDER_INVESTIGATION'
  | 'SHOW_CAUSE_ISSUED'
  | 'ACTION_TAKEN'
  | 'DISMISSED';

export interface AdverseDossier {
  id: string;
  case_number: string;
  reporter_id?: string;
  reporter_hash?: string;
  unit_id: string;
  unit_name_bn?: string;
  accused_person_name: string;
  accused_person_role?: string;
  incident_type: string;
  incident_location: string;
  incident_date: string;
  description: string;
  evidence_urls: string[];
  evidence_types?: ('audio' | 'image' | 'video' | 'document')[];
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
  latitude: number;
  longitude: number;
  status: 'ACTIVE' | 'RESPONDED' | 'RESOLVED';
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
