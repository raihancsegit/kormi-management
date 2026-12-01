export * from './geo-data';
export * from './seed-data';

import {
  CadreUser,
  SocialPost,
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
  VoterSurveyEntry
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
  SEED_VOTER_SURVEYS
} from './seed-data';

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
  public kpis: DashboardKPIs = { ...INITIAL_KPIS };

  private constructor() {}

  public static getInstance(): KormiDatabaseStore {
    if (!KormiDatabaseStore.instance) {
      KormiDatabaseStore.instance = new KormiDatabaseStore();
    }
    return KormiDatabaseStore.instance;
  }

  // Geo Methods
  public getDivisions(): GeoUnit[] {
    return this.divisions;
  }

  public getDistrictsByDivision(divisionId: string): GeoUnit[] {
    return this.districts.filter(d => d.parent_id === divisionId);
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
    const created: TeamMessage = {
      ...msg,
      id: `msg-${Date.now()}`,
      created_at: timeStr
    };
    this.teamMessages.push(created);
    return created;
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
    attendee: { cadre_id: string; cadre_name: string; unit_name_bn: string; gps_verified: boolean }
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
      const user = this.users.find((u) => u.id === attendee.cadre_id);
      if (user) user.loyalty_points += evt.points_reward;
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
    return item;
  }

  // KPIs
  public getKPIs(): DashboardKPIs {
    return this.kpis;
  }
}

export const dbStore = KormiDatabaseStore.getInstance();
