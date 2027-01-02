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

export async function deleteRowFromSupabase(table: string, id: string): Promise<void> {
  if (!isSupabaseSyncEnabled() || !id) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: sbHeaders(),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err: any) {
    console.warn(`[SupabaseSync] Delete ${table}/${id} failed:`, err?.message || err);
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
    episodes: Array.isArray(d.episodes)
      ? d.episodes.map((ep: any, idx: number) =>
          idx === 0
            ? {
                ...ep,
                ...(d.photo_url ? { photo_url: d.photo_url } : {}),
                ...(d.news_url ? { news_url: d.news_url } : {}),
                ...(d.father_name_bn ? { father_name_bn: d.father_name_bn } : {}),
                ...(d.age_label ? { age_label: d.age_label } : {}),
              }
            : ep
        )
      : [],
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

export function mapDossierRow(d: any) {
  return {
    id: d.id,
    case_number: d.case_number || `CASE-${d.id}`,
    unit_id: d.unit_id || 'unit-field',
    unit_name_bn: d.unit_name_bn || 'তৃণমূল ইউনিট',
    accused_person_name: d.accused_person_name || 'অজ্ঞাত',
    accused_person_role: d.accused_person_role || null,
    incident_type: d.incident_type || 'অভিযোগ',
    incident_location: d.incident_location || null,
    incident_date: d.incident_date || new Date().toISOString().split('T')[0],
    description: d.description || '',
    severity: d.severity || 'MEDIUM',
    status: d.status || 'NEW',
    is_anonymous: Boolean(d.is_anonymous),
    complaint_category: d.complaint_category || 'ANTI_PARTY_SABOTAGE',
    victim_name: d.victim_name || null,
    division_name_bn: d.division_name_bn || null,
    district_name_bn: d.district_name_bn || null,
    upazila_name_bn: d.upazila_name_bn || null,
    union_name_bn: d.union_name_bn || null,
    village_name_bn: d.village_name_bn || null,
    fir_or_gd_number: d.fir_or_gd_number || null,
    evidence_files: Array.isArray(d.evidence_files) ? d.evidence_files : [],
  };
}

export function mapFieldTaskRow(t: any) {
  return {
    id: t.id,
    title: t.title || t.notes || 'মাঠ কার্যক্রম',
    priority: t.priority || 'MEDIUM',
    status: t.status || 'IN_PROGRESS',
    assigned_to_unit: t.assigned_to_unit || t.unit_name_bn || 'তৃণমূল ইউনিট',
    assigned_to_name: t.assigned_to_name || t.cadre_name || 'মাঠ কর্মী',
    deadline: t.deadline || 'চলমান',
    completion_pct: Number(t.completion_pct) || 0,
    target_booths: Number(t.target_booths) || 0,
    verified_booths: Number(t.verified_booths) || 0,
    checkins: Array.isArray(t.checkins) ? t.checkins : [],
  };
}

export function mapMessageRow(m: any) {
  return {
    id: m.id,
    sender_id: m.sender_id,
    sender_name: m.sender_name,
    sender_role: m.sender_role || 'CADRE_VILLAGE',
    receiver_id: m.receiver_id,
    receiver_name: m.receiver_name || null,
    is_broadcast: Boolean(m.is_broadcast),
    text: m.text || '',
    image_data_url: m.image_data_url || null,
    audio_data_url: m.audio_data_url || null,
    audio_duration_sec: Number(m.audio_duration_sec) || 0,
  };
}

function applySupabaseTruth(targetArr: any[], sbRows: any[], normalize?: (r: any) => any) {
  if (!Array.isArray(sbRows)) return;
  const existingById = new Map<string, any>();
  for (const item of targetArr) {
    if (item?.id) existingById.set(item.id, item);
  }
  const merged = sbRows.map((raw) => {
    const row = normalize ? normalize(raw) : raw;
    const prev = row?.id ? existingById.get(row.id) : undefined;
    return prev ? { ...prev, ...row } : row;
  });
  targetArr.length = 0;
  targetArr.push(...merged);
}

export async function saveStateBlob(id: string, data: any): Promise<void> {
  if (!isSupabaseSyncEnabled()) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/app_state_blobs?on_conflict=id`, {
      method: 'POST',
      headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([{ id, data, updated_at: new Date().toISOString() }]),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // non-fatal
  }
}

export async function uploadBase64ToSupabaseStorage(
  dataUrl: string,
  folder = 'uploads'
): Promise<string | null> {
  if (!isSupabaseSyncEnabled() || !dataUrl.startsWith('data:')) return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const ext = mime.includes('png')
    ? 'png'
    : mime.includes('webp')
    ? 'webp'
    : mime.includes('mpeg') || mime.includes('mp3')
    ? 'mp3'
    : mime.includes('wav')
    ? 'wav'
    : 'jpg';
  const buf = Buffer.from(match[2], 'base64');
  const objectPath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  try {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/kormi-media/${objectPath}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': mime,
        'x-upsert': 'true',
      },
      body: buf,
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      return `${SUPABASE_URL}/storage/v1/object/public/kormi-media/${objectPath}`;
    }
  } catch {
    // fallback to dataUrl if bucket not ready
  }
  return null;
}

export async function loadAllStateBlobs(): Promise<Record<string, any>> {
  const rows = await fetchTable('app_state_blobs');
  const out: Record<string, any> = {};
  for (const r of rows) {
    if (r?.id && r.data !== undefined) out[r.id] = r.data;
  }
  return out;
}

export async function initSupabaseSync(dbStore: any, extraRefs?: {
  onLoadedBlobs?: (blobs: Record<string, any>) => void;
}): Promise<void> {
  if (!isSupabaseSyncEnabled()) {
    console.log('[SupabaseSync] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — using local disk store.');
    return;
  }
  console.log('[SupabaseSync] Connecting to Supabase (DB Authoritative):', SUPABASE_URL);
  try {
    const [sbUsers, sbDetentions, sbMedia, sbSos, sbDossiers, sbTasks, sbMessages, sbAudit, sbBlobs] = await Promise.all([
      fetchTable('cadre_users'),
      fetchTable('detention_records'),
      fetchTable('social_monitor_entries'),
      fetchTable('sos_alerts'),
      fetchTable('adverse_dossiers'),
      fetchTable('field_tasks'),
      fetchTable('team_messages'),
      fetchTable('security_audit_logs'),
      loadAllStateBlobs(),
    ]);

    const localUsers: any[] = dbStore.getUsers();
    if (sbUsers.length > 0) {
      applySupabaseTruth(localUsers, sbUsers, (su) => ({
        ...su,
        approval_status: su.approval_status || (su.is_verified ? 'APPROVED' : 'PENDING'),
      }));
    } else if (localUsers.length > 0) {
      await upsertTableToSupabase('cadre_users', localUsers.map(mapCadreRow));
    }

    const localDets: any[] = dbStore.getDetentionRecords();
    if (sbDetentions.length > 0) {
      applySupabaseTruth(localDets, sbDetentions, (d) => {
        const ep0 = Array.isArray(d.episodes) ? d.episodes[0] : undefined;
        return {
          ...d,
          photo_url: d.photo_url || ep0?.photo_url || undefined,
          news_url: d.news_url || ep0?.news_url || undefined,
          father_name_bn: d.father_name_bn || ep0?.father_name_bn || undefined,
          age_label: d.age_label || ep0?.age_label || undefined,
        };
      });
    } else if (localDets.length > 0) await upsertTableToSupabase('detention_records', localDets.map(mapDetentionRow));

    const localMedia: any[] = dbStore.getSocialMonitorEntries();
    if (sbMedia.length > 0) applySupabaseTruth(localMedia, sbMedia);
    else if (localMedia.length > 0) await upsertTableToSupabase('social_monitor_entries', localMedia.slice(0, 500).map(mapMediaRow));

    const localSos: any[] = dbStore.getSosAlerts();
    if (sbSos.length > 0) applySupabaseTruth(localSos, sbSos);
    else if (localSos.length > 0) await upsertTableToSupabase('sos_alerts', localSos.map(mapSosRow));

    const localDossiers: any[] = dbStore.dossiers;
    if (sbDossiers.length > 0) applySupabaseTruth(localDossiers, sbDossiers);
    else if (localDossiers.length > 0) await upsertTableToSupabase('adverse_dossiers', localDossiers.map(mapDossierRow));

    const localTasks: any[] = dbStore.fieldTasks;
    if (sbTasks.length > 0) applySupabaseTruth(localTasks, sbTasks);
    else if (localTasks.length > 0) await upsertTableToSupabase('field_tasks', localTasks.map(mapFieldTaskRow));

    const localMsgs: any[] = dbStore.teamMessages;
    if (sbMessages.length > 0) applySupabaseTruth(localMsgs, sbMessages);
    else if (localMsgs.length > 0) await upsertTableToSupabase('team_messages', localMsgs.slice(-200).map(mapMessageRow));

    if (sbAudit.length > 0 && Array.isArray(dbStore.securityAuditLogs)) {
      applySupabaseTruth(dbStore.securityAuditLogs, sbAudit);
    }

    if (extraRefs?.onLoadedBlobs && Object.keys(sbBlobs).length > 0) {
      extraRefs.onLoadedBlobs(sbBlobs);
    }

    console.log(
      `[SupabaseSync] Authoritative Sync Done -> Users: ${localUsers.length}, Detentions: ${localDets.length}, Media: ${localMedia.length}, SOS: ${localSos.length}, Dossiers: ${localDossiers.length}, Tasks: ${localTasks.length}, Messages: ${localMsgs.length}, Blobs: ${Object.keys(sbBlobs).length}`
    );
  } catch (err: any) {
    console.warn('[SupabaseSync] Initial sync error:', err?.message || err);
  }
}
