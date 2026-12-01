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
  VoterSurveyEntry
} from '@kormi/shared-types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

async function safeFetch<T>(endpoint: string, fallback: () => T, options?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {})
      },
      // Short timeout to fallback quickly if API is unreachable
      signal: AbortSignal.timeout(3000)
    });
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
        headers: { 'Content-Type': 'application/json' },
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000)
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
  login: async (identifier: string): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
        signal: AbortSignal.timeout(3000)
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

  register: async (cadreData: any): Promise<CadreUser | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cadreData),
        signal: AbortSignal.timeout(3000)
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
    safeFetch('/surveys', () => dbStore.getVoterSurveys())
};
