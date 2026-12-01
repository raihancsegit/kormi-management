import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CadreUser, AdverseDossier, CaseStatus } from '@kormi/shared-types';

let cachedClient: SupabaseClient | null = null;
let currentUrl: string = '';
let currentKey: string = '';

export function getSupabaseCredentials(): { url: string; anonKey: string; isConfigured: boolean } {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  let anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  if (typeof window !== 'undefined') {
    const localUrl = localStorage.getItem('kormi_supabase_url');
    const localKey = localStorage.getItem('kormi_supabase_anon_key');
    if (localUrl && localKey) {
      url = localUrl;
      anonKey = localKey;
    }
  }

  const isConfigured = Boolean(
    url &&
    anonKey &&
    url.startsWith('https://') &&
    url.includes('.supabase.co') &&
    anonKey.length > 20
  );

  return { url, anonKey, isConfigured };
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseCredentials();

  if (!isConfigured) {
    return null;
  }

  if (cachedClient && currentUrl === url && currentKey === anonKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    currentUrl = url;
    currentKey = anonKey;
    return cachedClient;
  } catch (err) {
    console.error('Supabase initialization error:', err);
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseCredentials().isConfigured;
}

export function saveSupabaseRuntimeConfig(url: string, anonKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();
    localStorage.setItem('kormi_supabase_url', cleanUrl);
    localStorage.setItem('kormi_supabase_anon_key', cleanKey);
    cachedClient = null;
    return true;
  } catch (e) {
    return false;
  }
}

export function clearSupabaseRuntimeConfig(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('kormi_supabase_url');
    localStorage.removeItem('kormi_supabase_anon_key');
    cachedClient = null;
  }
}

export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Supabase URL বা Anon Key সঠিকভাবে কনফিগার করা হয়নি।'
    };
  }

  try {
    const { data, error } = await client.from('cadre_users').select('id').limit(1);
    if (error) {
      if (error.code === '42P01') {
        return {
          success: false,
          message: 'Supabase সংযোগ সফল কিন্তু `cadre_users` টেবিল পাওয়া যায়নি। অনুগ্রহ করে `supabase-schema.sql` স্ক্রিপ্টটি রান করুন।'
        };
      }
      return {
        success: false,
        message: `Supabase ত্রুটি: ${error.message} (${error.code || ''})`
      };
    }
    return {
      success: true,
      message: 'Supabase ক্লাউড ডাটাবেজের সাথে সফলভাবে সংযুক্ত হয়েছে!'
    };
  } catch (err: any) {
    return {
      success: false,
      message: `সংযোগ ব্যর্থ: ${err.message || 'অজানা ত্রুটি'}`
    };
  }
}

export interface SupabaseTableHealth {
  tableName: string;
  nameBn: string;
  exists: boolean;
  count: number;
  error?: string;
}

export async function verifyAllSupabaseTables(): Promise<{
  connected: boolean;
  tables: SupabaseTableHealth[];
  allReady: boolean;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { connected: false, tables: [], allReady: false };
  }

  const tableMeta = [
    { key: 'cadre_users', nameBn: 'কর্মী তালিকা ও প্রোফাইল' },
    { key: 'geo_units', nameBn: 'প্রশাসনিক ৬-স্তর ও বুথ' },
    { key: 'adverse_dossiers', nameBn: 'গোপন অন্তর্ঘাত ডসিয়ার' },
    { key: 'social_posts', nameBn: 'মাঠ বুলেটিন ও সোশ্যাল ফিড' },
    { key: 'field_tasks', nameBn: 'মাঠের নির্বাচনী টাস্ক' }
  ];

  const results: SupabaseTableHealth[] = [];

  for (const t of tableMeta) {
    try {
      const { count, error } = await client.from(t.key).select('id', { count: 'exact', head: true });
      if (error) {
        results.push({ tableName: t.key, nameBn: t.nameBn, exists: false, count: 0, error: error.message });
      } else {
        results.push({ tableName: t.key, nameBn: t.nameBn, exists: true, count: count || 0 });
      }
    } catch (e: any) {
      results.push({ tableName: t.key, nameBn: t.nameBn, exists: false, count: 0, error: e.message });
    }
  }

  const allReady = results.length === tableMeta.length && results.every((r) => r.exists);
  return { connected: true, tables: results, allReady };
}

// -----------------------------------------------------------------------------
// Real Supabase Data Operations with Fallback
// -----------------------------------------------------------------------------

export async function supabaseGetCadres(): Promise<CadreUser[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('cadre_users')
      .select('*')
      .order('loyalty_points', { ascending: false });

    if (error || !data) return null;
    return data as CadreUser[];
  } catch (err) {
    return null;
  }
}

export async function supabaseInsertCadre(cadre: CadreUser): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client.from('cadre_users').insert([cadre]);
    return !error;
  } catch (err) {
    return false;
  }
}

export async function supabaseUpdateCadre(id: string, updates: Partial<CadreUser>): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client.from('cadre_users').update(updates).eq('id', id);
    return !error;
  } catch (err) {
    return false;
  }
}

export async function supabaseGetDossiers(): Promise<AdverseDossier[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('adverse_dossiers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data as AdverseDossier[];
  } catch (err) {
    return null;
  }
}

export async function supabaseInsertDossier(dossier: AdverseDossier): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client.from('adverse_dossiers').insert([dossier]);
    return !error;
  } catch (err) {
    return false;
  }
}

export async function supabaseUpdateDossierStatus(
  id: string,
  status: CaseStatus,
  notes?: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const updates: any = { status, updated_at: new Date().toISOString() };
    if (notes) updates.internal_notes = notes;
    const { error } = await client.from('adverse_dossiers').update(updates).eq('id', id);
    return !error;
  } catch (err) {
    return false;
  }
}

export async function supabaseGetPosts(scope?: string): Promise<any[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    let query = client.from('social_posts').select('*').order('created_at', { ascending: false });
    if (scope && scope !== 'ALL') {
      query = query.eq('scope', scope);
    }
    const { data, error } = await query;
    if (error || !data) return null;
    return data;
  } catch (err) {
    return null;
  }
}

export async function supabaseInsertPost(post: any): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client.from('social_posts').insert([post]);
    return !error;
  } catch (err) {
    return false;
  }
}

export async function supabaseReactPost(postId: string, reactionType: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    // Increment reaction count
    const col = reactionType === 'SALUTE' ? 'salutes_count' : reactionType === 'FIRE' ? 'salutes_count' : 'likes_count';
    const { data: post } = await client.from('social_posts').select(col).eq('id', postId).single();
    if (post) {
      const current = (post as any)[col] || 0;
      await client.from('social_posts').update({ [col]: current + 1 }).eq('id', postId);
      return true;
    }
    return false;
  } catch (err) {
    return false;
  }
}
