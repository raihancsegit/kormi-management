-- ============================================================================
-- Migration: 003_supabase_hierarchy_and_performance.sql
-- Purpose: Full Supabase PostgreSQL Schema Update for:
--   1. Complete 10-tier Role Hierarchy (PRIME_MINISTER -> MP_CONSTITUENCY -> LEADER_UPAZILA -> LEADER_UNION -> CADRE_VILLAGE)
--   2. 5-tier Location Columns (Division -> District -> Upazila/Thana -> Union -> Village)
--   3. Live Online Tracking (last_active_at) & Approval/Recruitment Audit
--   4. Supabase Views & RPC Functions for Performance, Online Count & Leader Recruitment
-- ============================================================================

-- 1. Create or extend core cadres table in Supabase
CREATE TABLE IF NOT EXISTS public.cadres (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  email TEXT,
  nid_number VARCHAR(32),
  avatar_url TEXT,
  blood_group VARCHAR(8),
  role VARCHAR(40) NOT NULL DEFAULT 'CADRE_VILLAGE',
  wing VARCHAR(48) NOT NULL DEFAULT 'AWAMI_LEAGUE',
  designation_bn TEXT,
  unit_id TEXT,
  unit_name_bn TEXT,
  division_name_bn TEXT,
  district_name_bn TEXT,
  upazila_name_bn TEXT,
  union_name_bn TEXT,
  village_name_bn TEXT,
  constituency_name_bn TEXT,
  constituency_upazilas JSONB DEFAULT '[]'::jsonb,
  supervisor_id TEXT,
  referral_code VARCHAR(32),
  referred_by_code VARCHAR(32),
  referrals_count INTEGER NOT NULL DEFAULT 0,
  approval_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  requested_leader_id TEXT,
  requested_leader_name TEXT,
  approved_by_id TEXT,
  approved_by_name TEXT,
  approved_by_role TEXT,
  approved_by_unit TEXT,
  approved_at TIMESTAMPTZ,
  approval_note TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  account_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  loyalty_points INTEGER NOT NULL DEFAULT 0,
  last_active_at TIMESTAMPTZ,
  last_device_info TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safely add new columns if public.cadres already existed in Supabase
ALTER TABLE public.cadres
  ADD COLUMN IF NOT EXISTS division_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS district_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS upazila_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS union_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS village_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS constituency_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS constituency_upazilas JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS supervisor_id TEXT,
  ADD COLUMN IF NOT EXISTS referral_code VARCHAR(32),
  ADD COLUMN IF NOT EXISTS referred_by_code VARCHAR(32),
  ADD COLUMN IF NOT EXISTS referrals_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS approved_by_id TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_name TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS loyalty_points INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';

-- Update role constraint to include PRIME_MINISTER & MP_CONSTITUENCY
ALTER TABLE public.cadres DROP CONSTRAINT IF EXISTS cadres_role_check;
ALTER TABLE public.cadres ADD CONSTRAINT cadres_role_check CHECK (
  role IN (
    'PRIME_MINISTER',
    'HIGH_COMMAND_CENTRAL',
    'LEADER_DIVISION',
    'LEADER_DISTRICT',
    'MP_CONSTITUENCY',
    'LEADER_UPAZILA',
    'LEADER_UNION',
    'PAGE_PRAMUKH',
    'CADRE_VILLAGE',
    'PUBLIC_CITIZEN'
  )
);

-- Indexes for fast location-based & online queries
CREATE INDEX IF NOT EXISTS idx_cadres_role ON public.cadres (role);
CREATE INDEX IF NOT EXISTS idx_cadres_location ON public.cadres (division_name_bn, district_name_bn, upazila_name_bn, union_name_bn, village_name_bn);
CREATE INDEX IF NOT EXISTS idx_cadres_last_active ON public.cadres (last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_cadres_approved_by ON public.cadres (approved_by_id);

-- 2. Field Tasks table (if not already present) for performance scoring
CREATE TABLE IF NOT EXISTS public.field_tasks (
  id TEXT PRIMARY KEY,
  cadre_id TEXT NOT NULL,
  task_type VARCHAR(48) NOT NULL,
  division_name_bn TEXT,
  district_name_bn TEXT,
  upazila_name_bn TEXT,
  union_name_bn TEXT,
  village_name_bn TEXT,
  title_bn TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Role Rank Helper Function in PostgreSQL/Supabase
CREATE OR REPLACE FUNCTION public.get_role_rank(p_role TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_role
    WHEN 'PRIME_MINISTER' THEN 9
    WHEN 'HIGH_COMMAND_CENTRAL' THEN 8
    WHEN 'LEADER_DIVISION' THEN 7
    WHEN 'LEADER_DISTRICT' THEN 6
    WHEN 'MP_CONSTITUENCY' THEN 5
    WHEN 'LEADER_UPAZILA' THEN 4
    WHEN 'LEADER_UNION' THEN 3
    WHEN 'PAGE_PRAMUKH' THEN 2
    WHEN 'CADRE_VILLAGE' THEN 1
    ELSE 0
  END;
$$;

-- 4. View: Live Online Cadres Grouped by Location (গ্রাম -> ইউনিয়ন -> উপজেলা -> জেলা -> বিভাগ)
CREATE OR REPLACE VIEW public.v_online_cadres_by_location AS
SELECT
  COALESCE(division_name_bn, 'অনির্ধারিত') AS division_name_bn,
  COALESCE(district_name_bn, 'অনির্ধারিত') AS district_name_bn,
  COALESCE(upazila_name_bn, 'অনির্ধারিত') AS upazila_name_bn,
  COALESCE(union_name_bn, 'অনির্ধারিত') AS union_name_bn,
  COALESCE(village_name_bn, 'অনির্ধারিত') AS village_name_bn,
  COUNT(*) FILTER (WHERE approval_status = 'APPROVED' AND is_active = TRUE) AS total_approved_cadres,
  COUNT(*) FILTER (
    WHERE approval_status = 'APPROVED'
      AND is_active = TRUE
      AND last_active_at >= NOW() - INTERVAL '10 minutes'
  ) AS online_cadres_count,
  COUNT(*) FILTER (WHERE approval_status = 'PENDING') AS pending_approvals_count,
  COALESCE(SUM(loyalty_points) FILTER (WHERE approval_status = 'APPROVED'), 0) AS total_area_points
FROM public.cadres
GROUP BY 1, 2, 3, 4, 5;

-- 5. View: Leader & Cadre Performance Summary (কে কতজন যুক্ত করেছে, কে ভালো কাজ করছে)
CREATE OR REPLACE VIEW public.v_leader_performance_summary AS
SELECT
  c.id,
  c.full_name,
  c.role,
  public.get_role_rank(c.role) AS role_rank,
  c.division_name_bn,
  c.district_name_bn,
  c.upazila_name_bn,
  c.union_name_bn,
  c.village_name_bn,
  c.constituency_name_bn,
  c.loyalty_points,
  (c.last_active_at IS NOT NULL AND c.last_active_at >= NOW() - INTERVAL '10 minutes') AS is_online,
  (SELECT COUNT(*) FROM public.cadres sub WHERE sub.approved_by_id = c.id) AS approved_cadres_count,
  (SELECT COUNT(*) FROM public.cadres ref WHERE ref.referred_by_code = c.referral_code AND c.referral_code IS NOT NULL) + COALESCE(c.referrals_count, 0) AS added_cadres_count,
  (SELECT COUNT(*) FROM public.field_tasks ft WHERE ft.cadre_id = c.id) AS tasks_submitted_count,
  (
    COALESCE(c.loyalty_points, 0)
    + ((SELECT COUNT(*) FROM public.field_tasks ft WHERE ft.cadre_id = c.id) * 15)
    + (((SELECT COUNT(*) FROM public.cadres ref WHERE ref.referred_by_code = c.referral_code AND c.referral_code IS NOT NULL) + COALESCE(c.referrals_count, 0)) * 25)
    + ((SELECT COUNT(*) FROM public.cadres sub WHERE sub.approved_by_id = c.id) * 10)
  ) AS performance_score
FROM public.cadres c
WHERE c.is_active = TRUE AND c.approval_status = 'APPROVED';
