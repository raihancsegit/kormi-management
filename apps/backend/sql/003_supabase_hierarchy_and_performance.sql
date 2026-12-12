-- ============================================================================
-- Migration: 003_supabase_hierarchy_and_performance.sql
-- Purpose: Full Supabase PostgreSQL Update matching supabase-schema.sql
--   Tables updated: public.cadre_users, public.field_tasks, public.adverse_dossiers
--   Adds: PRIME_MINISTER, MP_CONSTITUENCY, 5-tier location, online tracking,
--         Person Cards ("কে কী করেছে"), and Performance/Online Views.
-- ============================================================================

-- 1. Extend public.cadre_users with 5-tier location, MP constituency, approval & online tracking
ALTER TABLE public.cadre_users
  ADD COLUMN IF NOT EXISTS wing TEXT DEFAULT 'AWAMI_LEAGUE',
  ADD COLUMN IF NOT EXISTS division_name_bn TEXT DEFAULT 'ঢাকা',
  ADD COLUMN IF NOT EXISTS district_name_bn TEXT DEFAULT 'ঢাকা',
  ADD COLUMN IF NOT EXISTS upazila_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS union_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS village_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS constituency_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS constituency_upazilas JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS supervisor_id TEXT,
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS referred_by_code TEXT,
  ADD COLUMN IF NOT EXISTS referrals_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS requested_leader_id TEXT,
  ADD COLUMN IF NOT EXISTS requested_leader_name TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_id TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_name TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_role TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_unit TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approval_note TEXT,
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_device_info TEXT;

-- Safely replace old role CHECK constraint (including legacy & new roles)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.cadre_users'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.cadre_users DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.cadre_users ADD CONSTRAINT cadre_users_role_check CHECK (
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
    'PUBLIC_CITIZEN',
    'CADRE_FIELD',
    'BOOTH_AGENT',
    'INTELLIGENCE_SPECIAL'
  )
);

CREATE INDEX IF NOT EXISTS idx_cadre_users_role ON public.cadre_users (role);
CREATE INDEX IF NOT EXISTS idx_cadre_users_location ON public.cadre_users (division_name_bn, district_name_bn, upazila_name_bn, union_name_bn, village_name_bn);
CREATE INDEX IF NOT EXISTS idx_cadre_users_last_active ON public.cadre_users (last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_cadre_users_approved_by ON public.cadre_users (approved_by_id);

-- 2. Extend public.field_tasks so cadre_id & location columns exist before views
ALTER TABLE public.field_tasks
  ADD COLUMN IF NOT EXISTS cadre_id TEXT,
  ADD COLUMN IF NOT EXISTS task_type TEXT,
  ADD COLUMN IF NOT EXISTS division_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS district_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS upazila_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS union_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS village_name_bn TEXT;

CREATE INDEX IF NOT EXISTS idx_field_tasks_cadre_id ON public.field_tasks (cadre_id);

-- 3. Extend public.adverse_dossiers for "কে কী করেছে" Person Cards & Location Routing
ALTER TABLE public.adverse_dossiers
  ADD COLUMN IF NOT EXISTS complaint_category TEXT DEFAULT 'ANTI_PARTY_SABOTAGE',
  ADD COLUMN IF NOT EXISTS division_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS district_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS upazila_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS union_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS village_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS victim_name TEXT,
  ADD COLUMN IF NOT EXISTS fir_or_gd_number TEXT,
  ADD COLUMN IF NOT EXISTS accused_identifier TEXT,
  ADD COLUMN IF NOT EXISTS accused_home_address TEXT,
  ADD COLUMN IF NOT EXISTS accused_union_ward TEXT,
  ADD COLUMN IF NOT EXISTS accused_phone TEXT,
  ADD COLUMN IF NOT EXISTS social_profile_or_link TEXT,
  ADD COLUMN IF NOT EXISTS exact_statement_or_action TEXT,
  ADD COLUMN IF NOT EXISTS who_knows_about_this TEXT,
  ADD COLUMN IF NOT EXISTS reporter_name TEXT;

-- 4. Role Rank Helper Function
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
    WHEN 'CADRE_FIELD' THEN 1
    WHEN 'BOOTH_AGENT' THEN 2
    ELSE 0
  END;
$$;

-- 5. View: Live Online Cadres Grouped by Location (গ্রাম -> ইউনিয়ন -> উপজেলা -> জেলা -> বিভাগ)
CREATE OR REPLACE VIEW public.v_online_cadres_by_location AS
SELECT
  COALESCE(division_name_bn, 'অনির্ধারিত') AS division_name_bn,
  COALESCE(district_name_bn, 'অনির্ধারিত') AS district_name_bn,
  COALESCE(upazila_name_bn, 'অনির্ধারিত') AS upazila_name_bn,
  COALESCE(union_name_bn, 'অনির্ধারিত') AS union_name_bn,
  COALESCE(village_name_bn, 'অনির্ধারিত') AS village_name_bn,
  COUNT(*) FILTER (WHERE COALESCE(approval_status, 'APPROVED') = 'APPROVED' AND COALESCE(is_active, TRUE) = TRUE) AS total_approved_cadres,
  COUNT(*) FILTER (
    WHERE COALESCE(approval_status, 'APPROVED') = 'APPROVED'
      AND COALESCE(is_active, TRUE) = TRUE
      AND last_active_at >= NOW() - INTERVAL '10 minutes'
  ) AS online_cadres_count,
  COUNT(*) FILTER (WHERE approval_status = 'PENDING') AS pending_approvals_count,
  COALESCE(SUM(loyalty_points) FILTER (WHERE COALESCE(approval_status, 'APPROVED') = 'APPROVED'), 0) AS total_area_points
FROM public.cadre_users
GROUP BY 1, 2, 3, 4, 5;

-- 6. View: Leader & Cadre Performance Summary (কে কতজন যুক্ত করেছে, কে ভালো কাজ করছে)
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
  COALESCE(c.loyalty_points, 0) AS loyalty_points,
  (c.last_active_at IS NOT NULL AND c.last_active_at >= NOW() - INTERVAL '10 minutes') AS is_online,
  (SELECT COUNT(*) FROM public.cadre_users sub WHERE sub.approved_by_id = c.id) AS approved_cadres_count,
  (SELECT COUNT(*) FROM public.cadre_users ref WHERE ref.referred_by_code = c.referral_code AND c.referral_code IS NOT NULL) + COALESCE(c.referrals_count, 0) AS added_cadres_count,
  (SELECT COUNT(*) FROM public.field_tasks ft WHERE ft.cadre_id = c.id) AS tasks_submitted_count,
  (
    COALESCE(c.loyalty_points, 0)
    + ((SELECT COUNT(*) FROM public.field_tasks ft WHERE ft.cadre_id = c.id) * 15)
    + (((SELECT COUNT(*) FROM public.cadre_users ref WHERE ref.referred_by_code = c.referral_code AND c.referral_code IS NOT NULL) + COALESCE(c.referrals_count, 0)) * 25)
    + ((SELECT COUNT(*) FROM public.cadre_users sub WHERE sub.approved_by_id = c.id) * 10)
  ) AS performance_score
FROM public.cadre_users c
WHERE COALESCE(c.is_active, TRUE) = TRUE
  AND COALESCE(c.approval_status, 'APPROVED') = 'APPROVED';
