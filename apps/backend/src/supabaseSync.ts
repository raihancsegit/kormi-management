const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  ''
).trim();

export function isSupabaseSyncEnabled(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function sbHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    ...(extra || {}),
  };
}

async function fetchTable(table: string): Promise<any[]> {
  if (!isSupabaseSyncEnabled()) return [];
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&limit=1000`, {
      headers: sbHeaders(),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function upsertTableToSupabase(table: string, rows: any[]): Promise<void> {
  if (!isSupabaseSyncEnabled() || !rows.length) return;
  try {
    const chunkSize = 100;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=id`, {
        method: 'POST',
        headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(chunk),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        console.warn(`[SupabaseSync] Upsert ${table} (${res.status}):`, txt.slice(0, 200));
      }
    }
  } catch (err: any) {
    console.warn(`[SupabaseSync] Upsert ${table} failed:`, err?.message || err);
  }
}

export function mapCadreRow(u: any) {
  return {
    id: u.id,
    full_name: u.full_name,
    phone: u.phone,
    email: u.email || null,
    nid_number: u.nid_number || `NID-${u.id}`,
    blood_group: u.blood_group || 'O+',
    role: u.role || 'CADRE_VILLAGE',
    designation_bn: u.designation_bn || 'সক্রিয় কর্মী',
    unit_id: u.unit_id || 'unit-field',
    unit_name_bn: u.unit_name_bn || 'তৃণমূল ইউনিট',
    division_name_bn: u.division_name_bn || 'ঢাকা',
    district_name_bn: u.district_name_bn || 'ঢাকা',
    upazila_name_bn: u.upazila_name_bn || '',
    union_name_bn: u.union_name_bn || null,
    village_name_bn: u.village_name_bn || null,
    supervisor_id: u.supervisor_id || null,
    avatar_url: u.avatar_url || null,
    is_verified: Boolean(u.is_verified),
    is_active: u.is_active !== false,
    loyalty_points: Number(u.loyalty_points) || 0,
    qr_code_token: u.qr_code_token || null,
    is_former_leader: Boolean(u.is_former_leader),
    tenure_start_date: u.tenure_start_date || null,
    tenure_end_date: u.tenure_end_date || null,
    former_designation_bn: u.former_designation_bn || null,
    tenure_history: Array.isArray(u.tenure_history) ? u.tenure_history : [],
    account_status: u.account_status || 'ACTIVE',
    login_pin_hash: u.login_pin_hash || null,
  };
}

export function mapDetentionRow(d: any) {
  return {
    id: d.id,
    cadre_id: d.cadre_id || null,
    full_name: d.full_name,
    designation_bn: d.designation_bn || 'কর্মী',
    wing: d.wing || 'AWAMI_LEAGUE',
    division_name_bn: d.division_name_bn || 'ঢাকা',
    district_name_bn: d.district_name_bn || 'ঢাকা',
    upazila_name_bn: d.upazila_name_bn || '',
    union_name_bn: d.union_name_bn || null,
    village_name_bn: d.village_name_bn || null,
    unit_name_bn: d.unit_name_bn || '',
    current_status: d.current_status || 'IN_JAIL',
    arrest_count: Number(d.arrest_count) || 1,
    total_days_detained: Number(d.total_days_detained) || 0,
    current_jail_bn: d.current_jail_bn || null,
    next_hearing_date: d.next_hearing_date || null,
    assigned_lawyer_bn: d.assigned_lawyer_bn || null,
    lawyer_phone: d.lawyer_phone || null,
    family_contact_name: d.family_contact_name || null,
    family_contact_phone: d.family_contact_phone || null,
    legal_fund_disbursed_bdt: Number(d.legal_fund_disbursed_bdt) || 0,
    monthly_family_support_bdt: Number(d.monthly_family_support_bdt) || 0,
    reported_by_id: d.reported_by_id || 'user-001',
    reported_by_name: d.reported_by_name || 'অ্যাডমিন',
    episodes: Array.isArray(d.episodes) ? d.episodes : [],
  };
}

export function mapMediaRow(m: any) {
  return {
    id: m.id,
    date_iso: m.date_iso || new Date().toISOString().split('T')[0],
    platform: m.platform || 'FACEBOOK',
    source_name: m.source_name || 'অজানা উৎস',
    speaker_name: m.speaker_name || null,
    speaker_identity_bn: m.speaker_identity_bn || null,
    speaker_photo_url: m.speaker_photo_url || null,
    sector_category: m.sector_category || 'CIVILIAN_POLITICAL',
    posting_unit_bn: m.posting_unit_bn || null,
    post_url: m.post_url || null,
    title_or_excerpt: m.title_or_excerpt || '',
    thumbnail_url: m.thumbnail_url || null,
    screenshot_data_url: m.screenshot_data_url || null,
    division_name_bn: m.division_name_bn || null,
    district_name_bn: m.district_name_bn || null,
    upazila_name_bn: m.upazila_name_bn || null,
    union_name_bn: m.union_name_bn || null,
    village_name_bn: m.village_name_bn || null,
    evidences: Array.isArray(m.evidences) ? m.evidences : [],
    sentiment: m.sentiment || 'CRITICAL_OPPOSITION',
    keywords_matched: Array.isArray(m.keywords_matched) ? m.keywords_matched : [],
    top_topics: Array.isArray(m.top_topics) ? m.top_topics : [],
    source_type: m.source_type || 'MEDIA_CELL_LOG',
    response_status: m.response_status || 'PENDING_REVIEW',
    counter_response_bn: m.counter_response_bn || null,
    logged_by_id: m.logged_by_id || null,
    logged_by_name: m.logged_by_name || null,
  };
}

export function mapSosRow(s: any) {
  return {
    id: s.id,
    cadre_id: s.cadre_id,
    cadre_name: s.cadre_name,
    cadre_phone: s.cadre_phone || null,
    unit_name_bn: s.unit_name_bn || null,
    district_name_bn: s.district_name_bn || null,
    upazila_name_bn: s.upazila_name_bn || null,
    union_name_bn: s.union_name_bn || null,
    message_bn: s.message_bn || '',
    latitude: Number(s.latitude) || 23.8103,
    longitude: Number(s.longitude) || 90.4125,
    status: s.status || 'ACTIVE',
  };
}

export async function initSupabaseSync(dbStore: any): Promise<void> {
  if (!isSupabaseSyncEnabled()) {
    console.log('[SupabaseSync] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — using local disk store.');
    return;
  }
  console.log('[SupabaseSync] Connecting to Supabase:', SUPABASE_URL);
  try {
    const [sbUsers, sbDetentions, sbMedia, sbSos] = await Promise.all([
      fetchTable('cadre_users'),
      fetchTable('detention_records'),
      fetchTable('social_monitor_entries'),
      fetchTable('sos_alerts'),
    ]);

    // Merge Supabase rows into dbStore (Supabase wins for existing IDs if newer, and add any Supabase-only rows)
    const localUsers: any[] = dbStore.getUsers();
    const localUserIds = new Set(localUsers.map((u) => u.id));
    for (const su of sbUsers) {
      if (!localUserIds.has(su.id)) {
        localUsers.push({
          ...su,
          approval_status: su.approval_status || (su.is_verified ? 'APPROVED' : 'PENDING'),
        });
      }
    }
    if (localUsers.length > sbUsers.length) {
      await upsertTableToSupabase('cadre_users', localUsers.map(mapCadreRow));
    }

    const localDets: any[] = dbStore.getDetentionRecords();
    const localDetIds = new Set(localDets.map((d) => d.id));
    for (const sd of sbDetentions) {
      if (!localDetIds.has(sd.id)) localDets.push(sd);
    }
    if (localDets.length > sbDetentions.length) {
      await upsertTableToSupabase('detention_records', localDets.map(mapDetentionRow));
    }

    const localMedia: any[] = dbStore.getSocialMonitorEntries();
    const localMediaIds = new Set(localMedia.map((m) => m.id));
    for (const sm of sbMedia) {
      if (!localMediaIds.has(sm.id)) localMedia.push(sm);
    }
    if (localMedia.length > sbMedia.length) {
      await upsertTableToSupabase('social_monitor_entries', localMedia.slice(0, 500).map(mapMediaRow));
    }

    const localSos: any[] = dbStore.getSosAlerts();
    const localSosIds = new Set(localSos.map((s) => s.id));
    for (const ss of sbSos) {
      if (!localSosIds.has(ss.id)) localSos.push(ss);
    }
    if (localSos.length > sbSos.length) {
      await upsertTableToSupabase('sos_alerts', localSos.map(mapSosRow));
    }

    console.log(
      `[SupabaseSync] Synced -> Users: ${localUsers.length}, Detentions: ${localDets.length}, Media: ${localMedia.length}, SOS: ${localSos.length}`
    );
  } catch (err: any) {
    console.warn('[SupabaseSync] Initial sync error:', err?.message || err);
  }
}
