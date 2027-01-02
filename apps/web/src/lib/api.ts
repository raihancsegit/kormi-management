import { dbStore } from '@kormi/database';
import {
  CadreUser,
  AdverseDossier,
  DashboardKPIs,
  GeoUnit,
  SocialPost,
  FieldTaskReport,
  CaseStatus,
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
  DailyMissionItem,
  FactCheckItem,
  KormiSubmissionStat,
  WelfareCaseItem,
  BoothVoterFamily,
  AppNotificationItem,
  MessageConversationSummary,
  PartyPollItem,
  PartyNoticeDocItem,
  HumanitarianAidRequest,
  CalendarEventItem,
  YouthOpportunityItem,
  DetentionRecord,
  DetentionEpisode,
  DetentionDocument,
  DetentionStatus,
  DirectivePriority,
  DirectiveScope,
  PartyDirectiveItem,
  PartyWing,
  SecurityAuditEntry,
  SafetyCheckInCampaign,
  SocialMediaMonitorEntry,
  MediaMonitorConfig,
  MediaWatchlistFeed,
  SocialPlatform,
  MonitorSentiment,
  E10TallySubmission,
  VoterRecord,
  EmergencySOSAlert
} from '@kormi/shared-types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const TOKEN_STORAGE_KEY = 'kormi_auth_token_v1';

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function buildHeaders(extra?: HeadersInit): Record<string, string> {
  const token = getStoredAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra as Record<string, string>)
  };
}

async function safeFetch<T>(endpoint: string, fallback: () => T, options?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: buildHeaders(options?.headers),
      // Short timeout to fallback quickly if API is unreachable
      signal: AbortSignal.timeout(3000)
    });
    if (res.status === 401) {
      setStoredAuthToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('kormi-auth-expired'));
      }
      throw new Error('HTTP error 401');
    }
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const json = await res.json();
    return json.data !== undefined ? json.data : json;
  } catch (err) {
    // Graceful offline-first fallback to local database store
    return fallback();
  }
}

export const api = {
  // 1. KPIs
  getKPIs: (): Promise<DashboardKPIs> => {
    return safeFetch('/analytics/kpis', () => dbStore.getKPIs());
  },

  // 2. Geo
  getDivisions: (): Promise<GeoUnit[]> => {
    return safeFetch('/geo/divisions', () => dbStore.getDivisions());
  },

  getDistricts: (divisionId?: string): Promise<GeoUnit[]> => {
    const query = divisionId ? `?divisionId=${divisionId}` : '';
    return safeFetch(`/geo/districts${query}`, () =>
      divisionId ? dbStore.getDistrictsByDivision(divisionId) : dbStore.districts
    );
  },

  getUpazilas: (districtId?: string): Promise<GeoUnit[]> => {
    const query = districtId ? `?districtId=${districtId}` : '';
    return safeFetch(`/geo/upazilas${query}`, () =>
      districtId ? dbStore.getUpazilasByDistrict(districtId) : dbStore.upazilas
    );
  },

  // 3. Cadres
  getCadres: (filter?: { role?: string; query?: string; unitId?: string }): Promise<CadreUser[]> => {
    const params = new URLSearchParams();
    if (filter?.role && filter.role !== 'ALL') params.append('role', filter.role);
    if (filter?.query) params.append('query', filter.query);
    if (filter?.unitId) params.append('unitId', filter.unitId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return safeFetch(`/cadres${qs}`, () => dbStore.getUsers(filter));
  },

  updateCadre: async (id: string, updates: Partial<CadreUser>): Promise<CadreUser> => {
    try {
      const res = await fetch(`${API_BASE}/cadres/${id}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify(updates),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        dbStore.updateUserStatus(id, updates);
        return json.data;
      }
    } catch (e) {
      // ignore
    }
    const updated = dbStore.updateUserStatus(id, updates);
    return updated || (dbStore.getUserById(id) as CadreUser);
  },

  approveOrRejectCadre: async (
    id: string,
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
      const res = await fetch(`${API_BASE}/cadres/${id}/approval`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) {
        const json = await res.json();
        dbStore.approveOrRejectUser(id, payload);
        return json.data;
      }
    } catch {
      // fallback
    }
    return dbStore.approveOrRejectUser(id, payload);
  },

  // 4. Dossiers
  getDossiers: (status?: string): Promise<AdverseDossier[]> => {
    const query = status && status !== 'ALL' ? `?status=${status}` : '';
    return safeFetch(`/dossiers${query}`, () => dbStore.getDossiers(status));
  },

  createDossier: async (data: Omit<AdverseDossier, 'id' | 'case_number' | 'status' | 'created_at'>): Promise<AdverseDossier> => {
    try {
      const res = await fetch(`${API_BASE}/dossiers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.createDossier(data);
  },

  updateDossierStatus: async (id: string, status: CaseStatus, notes?: string): Promise<AdverseDossier | null> => {
    try {
      const res = await fetch(`${API_BASE}/dossiers/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, internal_notes: notes }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        dbStore.updateDossierStatus(id, status, notes);
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.updateDossierStatus(id, status, notes);
  },

  // 5. Social Posts
  getPosts: (scope?: string): Promise<SocialPost[]> => {
    const query = scope && scope !== 'ALL' ? `?scope=${scope}` : '';
    return safeFetch(`/posts${query}`, () => dbStore.getPosts(scope));
  },

  createPost: async (data: any): Promise<SocialPost> => {
    try {
      const res = await fetch(`${API_BASE}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.createPost(data);
  },

  reactToPost: async (postId: string, reaction: ReactionType): Promise<SocialPost | null> => {
    try {
      const res = await fetch(`${API_BASE}/posts/${postId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.reactToPost(postId, reaction);
  },

  // 6. Field Tasks
  getFieldTasks: (): Promise<FieldTaskReport[]> => {
    return safeFetch('/field-tasks', () => dbStore.fieldTasks);
  },

  // 7. Auth
  login: async (identifier: string, password?: string): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, ...(password ? { pin: password, password } : {}) }),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.token) setStoredAuthToken(json.data.token);
        return json.data?.user || null;
      }
    } catch (e) {
      // fallback
    }
    return null;
  },

  register: async (cadreData: any): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cadreData),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) {
        const json = await res.json();
        return json.data?.user || null;
      }
    } catch (e) {
      // fallback
    }
    return null;
  },

  registerWithResult: async (
    cadreData: any
  ): Promise<{ ok: boolean; user?: CadreUser; error?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cadreData),
        signal: AbortSignal.timeout(6000)
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data?.user) {
        return { ok: true, user: json.data.user };
      }
      return { ok: false, error: json.error || 'নিবন্ধন সম্পন্ন করা যায়নি।' };
    } catch {
      return { ok: false, error: 'ব্যাকএন্ড সার্ভারে সংযোগ পাওয়া যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।' };
    }
  },

  // 8. Leader-Subordinate Team Messages & Voice Calls
  getTeamMessages: (): Promise<TeamMessage[]> => {
    return safeFetch('/messages', () => dbStore.getTeamMessages());
  },

  sendTeamMessage: async (data: Omit<TeamMessage, 'id' | 'created_at'>): Promise<TeamMessage> => {
    try {
      const res = await fetch(`${API_BASE}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.addTeamMessage(data);
  },

  getCallLogs: (): Promise<CallLogEntry[]> => {
    return safeFetch('/calls', () => dbStore.getCallLogs());
  },

  addCallLog: async (data: Omit<CallLogEntry, 'id'>): Promise<CallLogEntry> => {
    try {
      const res = await fetch(`${API_BASE}/calls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.addCallLog(data);
  },

  // 9. Role Permissions & Mobile App Remote Config
  getAppConfig: (): Promise<MobileAppConfig> => {
    return safeFetch('/app-config', () => dbStore.getAppConfig());
  },

  updateAppConfig: async (nextConfig: Partial<MobileAppConfig>): Promise<MobileAppConfig> => {
    try {
      const res = await fetch(`${API_BASE}/app-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        dbStore.updateAppConfig(json.data);
        return json.data;
      }
    } catch (e) {
      // fallback
    }
    return dbStore.updateAppConfig(nextConfig);
  },

  // 10. Grassroots Operations Admin Controls (Funds, Blood, QR Events, Posters, Surveys)
  getFunds: (): Promise<PartyFundTransaction[]> =>
    safeFetch('/funds', () => dbStore.getFunds()),

  createFund: async (
    data: Omit<PartyFundTransaction, 'id' | 'receipt_no' | 'created_at'>
  ): Promise<PartyFundTransaction> => {
    try {
      const res = await fetch(`${API_BASE}/funds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addFund(data);
  },

  updateFundStatus: async (
    id: string,
    status: PartyFundTransaction['status']
  ): Promise<PartyFundTransaction | null> => {
    try {
      const res = await fetch(`${API_BASE}/funds/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.updateFundStatus(id, status);
  },

  getBloodRequests: (): Promise<BloodSosRequest[]> =>
    safeFetch('/blood', () => dbStore.getBloodRequests()),

  updateBloodStatus: async (
    id: string,
    status: BloodSosRequest['status']
  ): Promise<BloodSosRequest | null> => {
    try {
      const res = await fetch(`${API_BASE}/blood/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.updateBloodStatus(id, status);
  },

  getPartyEvents: (): Promise<PartyEventItem[]> =>
    safeFetch('/events', () => dbStore.getPartyEvents()),

  createPartyEvent: async (
    data: Omit<PartyEventItem, 'id' | 'event_code' | 'attendees' | 'status'>
  ): Promise<PartyEventItem> => {
    try {
      const res = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.createPartyEvent(data);
  },

  getPosterTemplates: (): Promise<PosterTemplate[]> =>
    safeFetch('/posters', () => dbStore.getPosterTemplates()),

  createPosterTemplate: async (
    data: Omit<PosterTemplate, 'id'>
  ): Promise<PosterTemplate> => {
    try {
      const res = await fetch(`${API_BASE}/posters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addPosterTemplate(data);
  },

  togglePosterTemplate: async (id: string): Promise<PosterTemplate | null> => {
    try {
      const res = await fetch(`${API_BASE}/posters/${id}/toggle`, {
        method: 'POST',
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.togglePosterTemplate(id);
  },

  getVoterSurveys: (): Promise<VoterSurveyEntry[]> =>
    safeFetch('/surveys', () => dbStore.getVoterSurveys()),

  // 11. Party Contribution & Points Ledger (Zero N+1 single-pass batch statsMap!)
  getPointActivities: async (
    cadreId?: string
  ): Promise<{
    items: PointActivityEntry[];
    statsMap: Record<string, { count: number; earned: number; lastAction?: string }>;
  }> => {
    const qs = cadreId ? `?cadreId=${encodeURIComponent(cadreId)}` : '';
    try {
      const res = await fetch(`${API_BASE}/points${qs}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return {
          items: Array.isArray(json.data) ? json.data : [],
          statsMap: json.statsMap || dbStore.getPointStatsByCadreMap()
        };
      }
    } catch {
      // fallback
    }
    return {
      items: dbStore.getPointActivities(cadreId),
      statsMap: dbStore.getPointStatsByCadreMap()
    };
  },

  awardPoints: async (payload: {
    cadre_id: string;
    cadre_name?: string;
    action_type?: PointActionType;
    points: number;
    title_bn?: string;
    description_bn: string;
    verified_by?: string;
  }): Promise<{ entry: PointActivityEntry | null; user?: CadreUser | null }> => {
    try {
      const res = await fetch(`${API_BASE}/points/award`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        return { entry: json.data?.entry || null, user: json.data?.user || null };
      }
    } catch {
      // fallback
    }
    const entry = dbStore.awardPoints({
      ...payload,
      action_type: payload.action_type || 'ADMIN_BONUS'
    });
    return { entry, user: dbStore.getUserById(payload.cadre_id) || null };
  },

  // 12. v2.0 Awami League Missions, Fact-Check, Welfare & Booth Turnout
  getMissions: (): Promise<DailyMissionItem[]> =>
    safeFetch('/missions', () => dbStore.getDailyMissions()),

  createMission: async (
    payload: Omit<DailyMissionItem, 'id' | 'completed_by_ids' | 'status' | 'created_at'>
  ): Promise<DailyMissionItem> => {
    try {
      const res = await fetch(`${API_BASE}/missions`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.createDailyMission(payload);
  },

  getFactChecks: (): Promise<FactCheckItem[]> =>
    safeFetch('/fact-checks', () => dbStore.getFactChecks()),

  createFactCheck: async (
    payload: Omit<FactCheckItem, 'id' | 'share_count' | 'created_at'>
  ): Promise<FactCheckItem> => {
    try {
      const res = await fetch(`${API_BASE}/fact-checks`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addFactCheck(payload);
  },

  getWelfareCases: (): Promise<WelfareCaseItem[]> =>
    safeFetch('/welfare', () => dbStore.getWelfareCases()),

  createWelfareCase: async (payload: Omit<WelfareCaseItem, 'id'>): Promise<WelfareCaseItem> => {
    try {
      const res = await fetch(`${API_BASE}/welfare`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addWelfareCase(payload);
  },

  updateWelfareStatus: async (
    id: string,
    status: WelfareCaseItem['status']
  ): Promise<WelfareCaseItem | null> => {
    try {
      const res = await fetch(`${API_BASE}/welfare/${id}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.updateWelfareStatus(id, status);
  },

  getBoothFamilies: (): Promise<BoothVoterFamily[]> =>
    safeFetch('/booth-families', () => dbStore.getBoothFamilies()),

  // 13. Facebook-Style Notification Bell & Messenger Inbox
  getNotifications: async (
    userId: string
  ): Promise<{ items: AppNotificationItem[]; unreadCount: number }> => {
    try {
      const res = await fetch(`${API_BASE}/notifications?userId=${encodeURIComponent(userId)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        const items: AppNotificationItem[] = Array.isArray(json.data) ? json.data : [];
        const unreadCount =
          typeof json.unread_count === 'number'
            ? json.unread_count
            : items.filter((n) => !n.is_read).length;
        return { items, unreadCount };
      }
    } catch {
      // fallback
    }
    const items = dbStore.getNotificationsForUser(userId);
    return { items, unreadCount: items.filter((n) => !n.is_read).length };
  },

  markNotificationRead: async (id: string, userId: string): Promise<void> => {
    try {
      await fetch(`${API_BASE}/notifications/read`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ id, user_id: userId }),
        signal: AbortSignal.timeout(3000)
      });
    } catch {
      // ignore
    }
    dbStore.markNotificationRead(id, userId);
  },

  markAllNotificationsRead: async (userId: string): Promise<void> => {
    try {
      await fetch(`${API_BASE}/notifications/read-all`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ user_id: userId }),
        signal: AbortSignal.timeout(3000)
      });
    } catch {
      // ignore
    }
    dbStore.markAllNotificationsRead(userId);
  },

  getMessageInbox: async (
    userId: string
  ): Promise<{ conversations: MessageConversationSummary[]; total_unread: number }> => {
    try {
      const res = await fetch(`${API_BASE}/messages/inbox?userId=${encodeURIComponent(userId)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) return json.data;
      }
    } catch {
      // fallback
    }
    return dbStore.getMessageInboxForUser(userId);
  },

  markMessageThreadRead: async (userId: string, peerId: string): Promise<void> => {
    try {
      await fetch(`${API_BASE}/messages/read`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ user_id: userId, peer_id: peerId }),
        signal: AbortSignal.timeout(3000)
      });
    } catch {
      // ignore
    }
    dbStore.markThreadRead(userId, peerId);
  },

  // 14. Official v1.0.0 Polls, Official Notices, Humanitarian Aid, Calendar, Youth Jobs & Leaderboard
  getPolls: (): Promise<PartyPollItem[]> => safeFetch('/polls', () => dbStore.getPolls()),

  createPoll: async (payload: {
    question_bn: string;
    scope_bn: string;
    options_bn: string[];
    created_by_name: string;
  }): Promise<PartyPollItem> => {
    try {
      const res = await fetch(`${API_BASE}/polls`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.createPoll(payload);
  },

  getNotices: (): Promise<PartyNoticeDocItem[]> =>
    safeFetch('/notices', () => dbStore.getNotices()),

  createNotice: async (
    payload: Omit<PartyNoticeDocItem, 'id' | 'published_at'>
  ): Promise<PartyNoticeDocItem> => {
    try {
      const res = await fetch(`${API_BASE}/notices`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addNotice(payload);
  },

  getAidRequests: (): Promise<HumanitarianAidRequest[]> =>
    safeFetch('/aid', () => dbStore.getAidRequests()),

  updateAidStatus: async (
    id: string,
    status: HumanitarianAidRequest['status']
  ): Promise<HumanitarianAidRequest | null> => {
    try {
      const res = await fetch(`${API_BASE}/aid/${id}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.updateAidStatus(id, status);
  },

  getCalendarEvents: (): Promise<CalendarEventItem[]> =>
    safeFetch('/calendar', () => dbStore.getCalendarEvents()),

  createCalendarEvent: async (
    payload: Omit<CalendarEventItem, 'id' | 'rsvp_user_ids'>
  ): Promise<CalendarEventItem> => {
    try {
      const res = await fetch(`${API_BASE}/calendar`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addCalendarEvent(payload);
  },

  getYouthOpportunities: (): Promise<YouthOpportunityItem[]> =>
    safeFetch('/opportunities', () => dbStore.getYouthOpportunities()),

  createYouthOpportunity: async (
    payload: Omit<YouthOpportunityItem, 'id'>
  ): Promise<YouthOpportunityItem> => {
    try {
      const res = await fetch(`${API_BASE}/opportunities`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return (await res.json()).data;
    } catch {}
    return dbStore.addYouthOpportunity(payload);
  },

  getLeaderboard: (): Promise<
    {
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
    }[]
  > => safeFetch('/leaderboard', () => dbStore.getLeaderboard()),

  // 14. Detention, Jail, Remand & Repeat-Arrest Registry + Security Audit & Remote Wipe
  getDetentions: async (params?: {
    requesterId?: string;
    status?: string;
    repeatOnly?: boolean;
    upcomingHearing?: boolean;
    district?: string;
    query?: string;
  }): Promise<{
    items: DetentionRecord[];
    summary: {
      total_records: number;
      currently_in_jail: number;
      on_remand: number;
      repeat_detainees: number;
      re_arrested_at_gate: number;
      released_on_bail: number;
      martyrs_count?: number;
      injured_count?: number;
      upcoming_hearings_7d: number;
      total_legal_fund_bdt: number;
    };
    kormi_leaderboard?: KormiSubmissionStat[];
  }> => {
    const qs = new URLSearchParams();
    if (params?.requesterId) qs.set('requesterId', params.requesterId);
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params?.repeatOnly) qs.set('repeatOnly', 'true');
    if (params?.upcomingHearing) qs.set('upcomingHearing', 'true');
    if (params?.district && params.district !== 'ALL') qs.set('district', params.district);
    if (params?.query) qs.set('query', params.query);
    try {
      const res = await fetch(`${API_BASE}/detentions?${qs.toString()}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) {
        const json = await res.json();
        return {
          items: Array.isArray(json.data) ? json.data : [],
          summary: json.summary || {
            total_records: 0,
            currently_in_jail: 0,
            on_remand: 0,
            repeat_detainees: 0,
            re_arrested_at_gate: 0,
            released_on_bail: 0,
            martyrs_count: 0,
            injured_count: 0,
            upcoming_hearings_7d: 0,
            total_legal_fund_bdt: 0
          },
          kormi_leaderboard: Array.isArray(json.kormi_leaderboard) ? json.kormi_leaderboard : undefined
        };
      }
    } catch {}
    const items = dbStore.getDetentionRecords();
    return {
      items,
      summary: {
        total_records: items.length,
        currently_in_jail: items.filter((r) => r.current_status === 'IN_JAIL' || r.current_status === 'RE_ARRESTED_AT_GATE').length,
        on_remand: items.filter((r) => r.current_status === 'ON_REMAND').length,
        repeat_detainees: items.filter((r) => r.arrest_count >= 2).length,
        re_arrested_at_gate: items.filter((r) => r.current_status === 'RE_ARRESTED_AT_GATE').length,
        released_on_bail: items.filter((r) => r.current_status === 'BAIL_GRANTED_RELEASED').length,
        upcoming_hearings_7d: 0,
        total_legal_fund_bdt: items.reduce((s, r) => s + (r.legal_fund_disbursed_bdt || 0), 0)
      }
    };
  },

  createDetention: async (payload: any): Promise<DetentionRecord | null> => {
    try {
      const res = await fetch(`${API_BASE}/detentions`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  addDetentionEpisode: async (
    recordId: string,
    payload: Omit<DetentionEpisode, 'episode_no'> & { current_status?: DetentionStatus; actor_id?: string }
  ): Promise<DetentionRecord | null> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/${encodeURIComponent(recordId)}/episode`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  updateDetention: async (recordId: string, payload: any): Promise<DetentionRecord | null> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/${encodeURIComponent(recordId)}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  deleteDetention: async (recordId: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/${encodeURIComponent(recordId)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(4000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  deleteDossier: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/dossiers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(4000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  deletePost: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/posts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(4000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  deleteSosAlert: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/sos/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(4000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  deleteVoter: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/voters/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(4000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  getPublicMemorialSummary: async (): Promise<{
    stats: { total_martyrs: number; total_detained: number; districts_count: number };
    martyrs: any[];
    detained: any[];
  }> => {
    try {
      const res = await fetch(`${API_BASE}/public/memorial-summary`, {
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.data) return json.data;
      }
    } catch {}
    return { stats: { total_martyrs: 0, total_detained: 0, districts_count: 0 }, martyrs: [], detained: [] };
  },

  getSecurityAuditLogs: async (requesterId?: string): Promise<SecurityAuditEntry[]> => {
    const qs = requesterId ? `?requesterId=${encodeURIComponent(requesterId)}` : '';
    return safeFetch(`/security/audit-logs${qs}`, () => dbStore.getAuditLogs());
  },

  revokeCadreDevice: async (payload: {
    target_user_id: string;
    actor_id: string;
    reason_bn: string;
  }): Promise<{ ok: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/security/revoke-device`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error };
    } catch {
      return { ok: false, message: 'সার্ভারে সংযোগ পাওয়া যায়নি।' };
    }
  },

  // 15. Real E-10 Tallies, Voters, SOS Alerts & Day-Wise Social Media Monitor
  getE10Tallies: (): Promise<E10TallySubmission[]> =>
    safeFetch('/e10-tallies', () => dbStore.getE10Tallies()),

  submitE10Tally: async (payload: any): Promise<E10TallySubmission | null> => {
    try {
      const res = await fetch(`${API_BASE}/e10-tallies`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getVoters: (query?: string): Promise<VoterRecord[]> => {
    const qs = query?.trim() ? `?query=${encodeURIComponent(query.trim())}` : '';
    return safeFetch(`/voters${qs}`, () => dbStore.searchVoters(query));
  },

  addVoter: async (payload: any): Promise<VoterRecord | null> => {
    try {
      const res = await fetch(`${API_BASE}/voters`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getSosAlerts: (): Promise<EmergencySOSAlert[]> =>
    safeFetch('/sos', () => dbStore.getSosAlerts()),

  getMediaMonitor: async (params?: {
    requesterId?: string;
    date?: string;
    platform?: string;
    sentiment?: string;
    sector?: string;
    topic?: string;
    query?: string;
  }): Promise<{
    items: SocialMediaMonitorEntry[];
    day_summary: Record<string, { total: number; critical: number; disinfo: number; neutral?: number; supportive?: number }>;
    platform_summary: Record<string, number>;
    district_sector_summary?: Record<string, { total: number; police: number; bgb: number; army: number; govt: number }>;
    topic_summary: Record<string, number>;
    daily_series: { date: string; total: number; critical: number; disinfo: number; neutral: number; supportive: number }[];
    kormi_leaderboard?: KormiSubmissionStat[];
  }> => {
    const qs = new URLSearchParams();
    if (params?.requesterId) qs.set('requesterId', params.requesterId);
    if (params?.date && params.date !== 'ALL') qs.set('date', params.date);
    if (params?.platform && params.platform !== 'ALL') qs.set('platform', params.platform);
    if (params?.sentiment && params.sentiment !== 'ALL') qs.set('sentiment', params.sentiment);
    if (params?.sector && params.sector !== 'ALL') qs.set('sector', params.sector);
    if (params?.topic && params.topic !== 'ALL') qs.set('topic', params.topic);
    if (params?.query?.trim()) qs.set('query', params.query.trim());
    try {
      const res = await fetch(`${API_BASE}/media-monitor?${qs.toString()}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(6000)
      });
      if (res.ok) {
        const json = await res.json();
        return {
          items: Array.isArray(json.data) ? json.data : [],
          day_summary: json.day_summary || {},
          platform_summary: json.platform_summary || {},
          district_sector_summary: json.district_sector_summary || {},
          topic_summary: json.topic_summary || {},
          daily_series: Array.isArray(json.daily_series) ? json.daily_series : [],
          kormi_leaderboard: Array.isArray(json.kormi_leaderboard) ? json.kormi_leaderboard : undefined
        };
      }
    } catch {}
    return { items: [], day_summary: {}, platform_summary: {}, topic_summary: {}, daily_series: [] };
  },

  addMediaMonitorEntry: async (payload: any): Promise<SocialMediaMonitorEntry | null> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  addMediaDossierEvidence: async (
    id: string,
    payload: {
      platform?: string;
      post_url?: string;
      excerpt: string;
      screenshot_data_url?: string;
      added_by_id?: string;
      added_by_name?: string;
    }
  ): Promise<SocialMediaMonitorEntry | null> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/${encodeURIComponent(id)}/evidence`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  mergeMediaDossiers: async (primaryId: string, duplicateIds: string[]): Promise<SocialMediaMonitorEntry | null> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/merge`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ primary_id: primaryId, duplicate_ids: duplicateIds }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  runLiveMediaScan: async (payload: {
    keyword: string;
    platform?: string;
  }): Promise<{ ok: boolean; message?: string; scanned_count: number; added_count: number; sources_used: string[] }> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/live-scan`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000)
      });
      const json = await res.json().catch(() => ({}));
      return {
        ok: res.ok,
        message: json.message || json.error,
        scanned_count: json.data?.scanned_count || 0,
        added_count: json.data?.added_count || 0,
        sources_used: Array.isArray(json.data?.sources_used) ? json.data.sources_used : []
      };
    } catch {
      return { ok: false, message: 'লাইভ স্ক্যানে সংযোগ পাওয়া যায়নি।', scanned_count: 0, added_count: 0, sources_used: [] };
    }
  },

  updateMediaMonitorEntry: async (id: string, payload: any): Promise<SocialMediaMonitorEntry | null> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getMediaMonitorConfig: async (): Promise<(MediaMonitorConfig & { has_youtube_key?: boolean; has_meta_token?: boolean }) | null> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/config`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  saveMediaMonitorConfig: async (payload: Partial<MediaMonitorConfig>): Promise<{ ok: boolean; message?: string; data?: any }> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/config`, {
        method: 'PUT',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error, data: json.data };
    } catch {
      return { ok: false, message: 'কনফিগারেশন সংরক্ষণে ব্যর্থ।' };
    }
  },

  addWatchlistFeed: async (payload: { label: string; platform?: SocialPlatform; feed_url: string }): Promise<{ ok: boolean; error?: string; data?: MediaWatchlistFeed }> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/watchlist`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, error: json.error, data: json.data };
    } catch {
      return { ok: false, error: 'ওয়াচলিস্ট যোগ করতে সমস্যা হয়েছে।' };
    }
  },

  removeWatchlistFeed: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/watchlist/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  fetchUrlMetadata: async (url: string): Promise<{
    ok: boolean;
    error?: string;
    data?: {
      post_url: string;
      platform: SocialPlatform;
      source_name: string;
      title_or_excerpt: string;
      thumbnail_url?: string;
      sentiment: MonitorSentiment;
      top_topics: string[];
    };
  }> => {
    try {
      const res = await fetch(`${API_BASE}/media-monitor/fetch-url`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(8000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, error: json.error, data: json.data };
    } catch {
      return { ok: false, error: 'লিংক অটো-ফেচ ব্যর্থ হয়েছে।' };
    }
  },

  // 16. Court Hearing Reminders, Encrypted Doc Vault & Emergency Safety Check-In
  getUpcomingHearings: async (requesterId?: string, days = 14): Promise<(DetentionRecord & { days_left: number })[]> => {
    try {
      const qs = new URLSearchParams();
      if (requesterId) qs.set('requesterId', requesterId);
      qs.set('days', String(days));
      const res = await fetch(`${API_BASE}/detentions/upcoming-hearings?${qs.toString()}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  triggerCourtReminders: async (): Promise<{ ok: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/trigger-reminders`, {
        method: 'POST',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error };
    } catch {
      return { ok: false, message: 'রিমাইন্ডার পাঠানো যায়নি।' };
    }
  },

  uploadDetentionDocument: async (
    recordId: string,
    payload: {
      title_bn: string;
      doc_type: DetentionDocument['doc_type'];
      file_data_url: string;
      mime_type: string;
      uploaded_by_id?: string;
      uploaded_by_name?: string;
    }
  ): Promise<DetentionDocument | null> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/${encodeURIComponent(recordId)}/documents`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  deleteDetentionDocument: async (recordId: string, docId: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/${encodeURIComponent(recordId)}/documents/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  getSafetyCheckIns: async (
    requesterId?: string
  ): Promise<
    (SafetyCheckInCampaign & {
      target_cadres_count: number;
      safe_count: number;
      need_help_count: number;
      unresponded_count: number;
      unresponded_cadres: { id: string; full_name: string; designation_bn: string; unit_name_bn: string; phone?: string }[];
    })[]
  > => {
    try {
      const qs = requesterId ? `?requesterId=${encodeURIComponent(requesterId)}` : '';
      const res = await fetch(`${API_BASE}/safety-checkins${qs}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  createSafetyCheckIn: async (payload: {
    title_bn: string;
    message_bn?: string;
    scope_division_bn?: string;
    scope_district_bn?: string;
    scope_upazila_bn?: string;
    scope_union_bn?: string;
    created_by_id?: string;
    created_by_name?: string;
  }): Promise<{ ok: boolean; message?: string; data?: SafetyCheckInCampaign }> => {
    try {
      const res = await fetch(`${API_BASE}/safety-checkins`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error, data: json.data };
    } catch {
      return { ok: false, message: 'সেফটি চেক-ইন চালু করা যায়নি।' };
    }
  },

  closeSafetyCheckIn: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/safety-checkins/${encodeURIComponent(id)}/close`, {
        method: 'PATCH',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  getDirectives: async (
    requesterId?: string,
    filter: 'ALL' | 'LOCAL' | 'GLOBAL' = 'ALL'
  ): Promise<PartyDirectiveItem[]> => {
    try {
      const qs = new URLSearchParams();
      if (requesterId) qs.set('requesterId', requesterId);
      if (filter) qs.set('filter', filter);
      const res = await fetch(`${API_BASE}/directives?${qs.toString()}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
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
  }): Promise<{ ok: boolean; message?: string; data?: PartyDirectiveItem }> => {
    try {
      const res = await fetch(`${API_BASE}/directives`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error, data: json.data };
    } catch {
      return { ok: false, message: 'নির্দেশনা পাঠানো যায়নি।' };
    }
  },

  getEncryptedBackups: async (): Promise<
    { filename: string; size_kb: number; created_at: string; encrypted: boolean }[]
  > => {
    try {
      const res = await fetch(`${API_BASE}/security/backups`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  createEncryptedBackup: async (): Promise<{
    ok: boolean;
    message?: string;
    data?: { filename: string; size_kb: number; created_at: string };
  }> => {
    try {
      const res = await fetch(`${API_BASE}/security/backups/create`, {
        method: 'POST',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error, data: json.data };
    } catch {
      return { ok: false, message: 'ব্যাকআপ তৈরি করা যায়নি।' };
    }
  },

  downloadEncryptedBackup: async (
    filename: string
  ): Promise<{ filename: string; encrypted_payload: string } | null> => {
    try {
      const res = await fetch(
        `${API_BASE}/security/backups/download?file=${encodeURIComponent(filename)}`,
        {
          headers: buildHeaders(),
          signal: AbortSignal.timeout(8000)
        }
      );
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  restoreEncryptedBackup: async (payload: {
    filename?: string;
    encrypted_payload?: string;
  }): Promise<{ ok: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/security/backups/restore`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, message: json.message || json.error };
    } catch {
      return { ok: false, message: 'ব্যাকআপ রিস্টোর করা যায়নি।' };
    }
  },

  getDailyHub: async (): Promise<{
    briefing: any | null;
    polls: any[];
    banner_templates: any[];
  }> => {
    try {
      const res = await fetch(`${API_BASE}/daily-hub`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || { briefing: null, polls: [], banner_templates: [] };
    } catch {}
    return { briefing: null, polls: [], banner_templates: [] };
  },

  publishDailyBriefing: async (payload: {
    title_bn: string;
    summary_bn: string;
    banner_slogan_bn?: string;
    issued_by_bn?: string;
  }): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/daily-hub/briefing`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  createDailyPoll: async (payload: {
    question_bn: string;
    options: string[];
  }): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/daily-hub/polls`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  updateSosStatus: async (
    id: string,
    status: 'ACTIVE' | 'RESPONDED' | 'RESOLVED'
  ): Promise<EmergencySOSAlert | null> => {
    try {
      const res = await fetch(`${API_BASE}/sos/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getLearningModules: async (): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/learning`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  createLearningModule: async (payload: {
    title_bn: string;
    category_bn?: string;
    duration_bn?: string;
    summary_bn: string;
    key_points_bn?: string[];
    quiz_question_bn: string;
    quiz_options_bn: string[];
    correct_option_idx: number;
    points_reward?: number;
  }): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/learning`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  deleteLearningModule: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/learning/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  broadcastPushNotification: async (payload: {
    title_bn: string;
    body_bn: string;
    target_division_bn?: string;
    target_district_bn?: string;
    target_wing?: string;
  }): Promise<{ ok: boolean; sent_count: number; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/notifications/broadcast`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      const json = await res.json().catch(() => ({}));
      return {
        ok: res.ok,
        sent_count: json.data?.sent_count || 0,
        message: json.message || json.error
      };
    } catch {
      return { ok: false, sent_count: 0 };
    }
  },

  getGroups: async (requesterId: string): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/groups?requesterId=${encodeURIComponent(requesterId)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  createGroup: async (payload: {
    name_bn: string;
    description_bn?: string;
    wing?: string;
    created_by_id: string;
    created_by_name?: string;
    member_ids?: string[];
  }): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/groups`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  updateGroupMembers: async (
    groupId: string,
    payload: { actor_id: string; add_member_ids?: string[]; remove_member_id?: string }
  ): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/groups/${encodeURIComponent(groupId)}/members`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  toggleGroupActive: async (groupId: string, isActive: boolean): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/groups/${encodeURIComponent(groupId)}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ is_active: isActive }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  deleteGroup: async (groupId: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/groups/${encodeURIComponent(groupId)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      return res.ok;
    } catch {}
    return false;
  },

  getGroupMessages: async (groupId: string): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/groups/${encodeURIComponent(groupId)}/messages`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  sendGroupMessage: async (
    groupId: string,
    payload: { sender_id: string; sender_name: string; content_bn: string }
  ): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/groups/${encodeURIComponent(groupId)}/messages`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getHierarchyStats: async (requesterId: string): Promise<{
    viewer: { id: string; full_name: string; role: string; role_label_bn: string; rank: number; location_label_bn: string };
    summary: { subordinates_total: number; subordinates_online: number; pending_approvals: number; reports_under_me: number };
    location_breakdown: { area_name: string; total_cadres: number; online_cadres: number; pending_count: number; total_points: number }[];
    top_performers: {
      id: string;
      full_name: string;
      role: string;
      role_label_bn: string;
      designation_bn: string;
      avatar_url?: string;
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
      role: string;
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
      role: string;
      role_label_bn: string;
      location_label_bn: string;
      phone: string;
      last_active_at?: string;
    }[];
    pending_approvals_list: {
      id: string;
      full_name: string;
      phone: string;
      role: string;
      role_label_bn: string;
      designation_bn: string;
      location_label_bn: string;
      joined_at?: string;
    }[];
  } | null> => {
    try {
      const res = await fetch(`${API_BASE}/hierarchy/stats?requesterId=${encodeURIComponent(requesterId)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  promoteCadreRole: async (
    targetId: string,
    payload: {
      actor_id: string;
      role: string;
      designation_bn?: string;
      constituency_name_bn?: string;
      constituency_upazilas?: string[];
      end_tenure?: boolean;
    }
  ): Promise<{ ok: boolean; data?: CadreUser; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/cadres/${encodeURIComponent(targetId)}/role`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok, data: json.data, message: json.message || json.error };
    } catch {
      return { ok: false, message: 'সার্ভার সংযোগ ব্যর্থ হয়েছে।' };
    }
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
      const res = await fetch(`${API_BASE}/briefing/daily?requesterId=${encodeURIComponent(requesterId)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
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
      const res = await fetch(`${API_BASE}/cadres/verify-qr?token=${encodeURIComponent(token)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getCommandSummary: async (): Promise<{
    totals: {
      active_sos: number;
      total_detentions: number;
      total_martyrs: number;
      total_injured: number;
      upcoming_hearings_3d: number;
      pending_aid_bdt: number;
      total_media_dossiers: number;
      total_cadres: number;
    };
    district_heatmap: {
      district_bn: string;
      detentions: number;
      martyrs: number;
      injured: number;
      media_dossiers: number;
      active_sos: number;
      total_incidents: number;
    }[];
    sector_breakdown: { sector: string; count: number }[];
    duplicate_alerts: { type: 'DETENTION' | 'MEDIA'; key: string; label: string; count: number; ids: string[] }[];
  } | null> => {
    try {
      const res = await fetch(`${API_BASE}/analytics/command-summary`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getNoticesList: async (): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/notices`, { headers: buildHeaders(), signal: AbortSignal.timeout(8000) });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  createNoticeItem: async (payload: {
    title_bn: string;
    full_body_bn: string;
    category?: string;
    issued_by_bn?: string;
  }): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/notices`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  ackNoticeItem: async (noticeId: string, userId: string, userName: string): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/notices/${encodeURIComponent(noticeId)}/ack`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ user_id: userId, user_name: userName }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  checkinFieldTaskItem: async (
    taskId: string,
    payload: { cadre_id: string; cadre_name: string; latitude?: number; longitude?: number; note?: string }
  ): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/field-tasks/${encodeURIComponent(taskId)}/checkin`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getAidList: async (): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/aid`, { headers: buildHeaders(), signal: AbortSignal.timeout(8000) });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  updateAidItemStatus: async (id: string, status: 'PENDING' | 'APPROVED' | 'DISBURSED' | 'REJECTED'): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/aid/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  updateDetentionBailStatus: async (id: string, status: string, next_hearing_date?: string): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/detentions/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ current_status: status, ...(next_hearing_date ? { next_hearing_date } : {}) }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  createDossierShareLink: async (payload: {
    kind: 'DETENTION' | 'MEDIA';
    target_id: string;
    password: string;
    ttl_hours?: number;
  }): Promise<{ token: string; expires_in_hours: number; share_path: string } | null> => {
    try {
      const res = await fetch(`${API_BASE}/dossiers/share`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getTransferRequests: async (): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/transfers`, { headers: buildHeaders(), signal: AbortSignal.timeout(8000) });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  approveTransferRequest: async (id: string): Promise<any | null> => {
    try {
      const res = await fetch(`${API_BASE}/transfers/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data || null;
    } catch {}
    return null;
  },

  getOrgTree: async (): Promise<any[]> => {
    try {
      const res = await fetch(`${API_BASE}/org-tree`, { headers: buildHeaders(), signal: AbortSignal.timeout(8000) });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    return [];
  },

  generateCounterDraft: async (payload: { excerpt: string; sector?: string; platform?: string }): Promise<string | null> => {
    try {
      const res = await fetch(`${API_BASE}/ai/counter-draft`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return (await res.json()).data?.draft_bn || null;
    } catch {}
    return null;
  }
};
