-- ============================================================================
-- Migration: 004_city_and_ward_roles.sql
-- Purpose: Add City Corporation, Thana, Pourashava, Ward, Presidium & Polling Agent roles
-- ============================================================================

ALTER TABLE public.cadre_users
  ADD COLUMN IF NOT EXISTS ward_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS city_corporation_bn TEXT;

ALTER TABLE public.adverse_dossiers
  ADD COLUMN IF NOT EXISTS ward_name_bn TEXT,
  ADD COLUMN IF NOT EXISTS city_corporation_bn TEXT;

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
    'CENTRAL_PRESIDIUM',
    'HIGH_COMMAND_CENTRAL',
    'LEADER_DIVISION',
    'LEADER_METROPOLITAN',
    'LEADER_DISTRICT',
    'MP_CONSTITUENCY',
    'LEADER_UPAZILA',
    'LEADER_THANA',
    'LEADER_POURASHAVA',
    'LEADER_UNION',
    'LEADER_WARD',
    'PAGE_PRAMUKH',
    'POLLING_AGENT',
    'CADRE_VILLAGE',
    'PUBLIC_CITIZEN',
    'CADRE_FIELD',
    'BOOTH_AGENT',
    'INTELLIGENCE_SPECIAL'
  )
);

CREATE OR REPLACE FUNCTION public.get_role_rank(p_role TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_role
    WHEN 'PRIME_MINISTER' THEN 11
    WHEN 'CENTRAL_PRESIDIUM' THEN 10
    WHEN 'HIGH_COMMAND_CENTRAL' THEN 9
    WHEN 'LEADER_DIVISION' THEN 8
    WHEN 'LEADER_METROPOLITAN' THEN 7
    WHEN 'LEADER_DISTRICT' THEN 7
    WHEN 'MP_CONSTITUENCY' THEN 6
    WHEN 'LEADER_UPAZILA' THEN 5
    WHEN 'LEADER_THANA' THEN 5
    WHEN 'LEADER_POURASHAVA' THEN 5
    WHEN 'LEADER_UNION' THEN 4
    WHEN 'LEADER_WARD' THEN 3
    WHEN 'PAGE_PRAMUKH' THEN 2
    WHEN 'POLLING_AGENT' THEN 2
    WHEN 'CADRE_VILLAGE' THEN 1
    WHEN 'CADRE_FIELD' THEN 1
    WHEN 'BOOTH_AGENT' THEN 2
    ELSE 0
  END;
$$;
