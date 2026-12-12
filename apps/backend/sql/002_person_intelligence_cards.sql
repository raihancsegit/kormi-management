-- ============================================================================
-- Migration: 002_person_intelligence_cards.sql
-- Purpose: "কে কী করেছে" (Person Intelligence & Conduct Cards) — Full SQL Schema
-- Compatible with PostgreSQL / Supabase (standard SQL types)
-- ============================================================================

-- 1. Extend existing adverse_dossiers table (if upgrading an existing SQL table)
ALTER TABLE IF EXISTS adverse_dossiers
  ADD COLUMN IF NOT EXISTS accused_identifier TEXT,
  ADD COLUMN IF NOT EXISTS accused_home_address TEXT,
  ADD COLUMN IF NOT EXISTS accused_union_ward TEXT,
  ADD COLUMN IF NOT EXISTS accused_phone VARCHAR(32),
  ADD COLUMN IF NOT EXISTS social_profile_or_link TEXT,
  ADD COLUMN IF NOT EXISTS exact_statement_or_action TEXT,
  ADD COLUMN IF NOT EXISTS who_knows_about_this TEXT;

-- 2. Dedicated Normalized Person Profile Table (সংরক্ষিত ব্যক্তি প্রোফাইল কার্ড)
CREATE TABLE IF NOT EXISTS person_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  identifier_or_father TEXT,           -- পিতা/স্বামীর নাম বা চেনার উপায়
  role_or_designation TEXT,            -- পদবি / পরিচয় / পেশা
  phone VARCHAR(32),                   -- মোবাইল নম্বর
  home_address TEXT,                   -- বাসা কোথায় (গ্রাম, পাড়া, বাড়ি)
  division_name_bn TEXT,               -- বিভাগ
  district_name_bn TEXT,               -- জেলা
  upazila_name_bn TEXT,                -- উপজেলা
  union_ward TEXT,                     -- কোন ইউনিয়নে / ওয়ার্ডে থাকে
  social_profile_or_link TEXT,         -- ফেসবুক বা প্রোফাইল লিংক
  total_reports_count INTEGER NOT NULL DEFAULT 0,
  risk_level VARCHAR(32) NOT NULL DEFAULT 'MEDIUM',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_person_profiles_name
  ON person_profiles (LOWER(full_name));

CREATE INDEX IF NOT EXISTS idx_person_profiles_union
  ON person_profiles (union_ward);

-- 3. Dedicated "কে কী করেছে" Activity / Conduct Log Table (কার্ডের ভেতরের টাইমলাইন)
CREATE TABLE IF NOT EXISTS person_conduct_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person_profiles(id) ON DELETE CASCADE,
  dossier_id TEXT,                     -- অপশনাল লিংক (adverse_dossiers.id)
  category VARCHAR(48) NOT NULL CHECK (
    category IN (
      'ANTI_PARTY_SPEECH',             -- দলের বিপক্ষে কথা বলছে
      'ANTI_PARTY_SABOTAGE',           -- দলের বিপক্ষে কাজ করছে
      'PERSON_ACTIVITY_LOG',           -- কে কী করেছে (কাজের রেকর্ড)
      'FALSE_CASE_OPPRESSION'          -- মিথ্যা মামলা / অত্যাচার
    )
  ),
  exact_statement_or_action TEXT,      -- ঠিক কী বলেছে বা কী করেছে
  description TEXT NOT NULL,           -- বিস্তারিত বিবরণ
  incident_date DATE NOT NULL DEFAULT CURRENT_DATE,
  incident_location TEXT,              -- ঘটনার স্থান
  who_knows_about_this TEXT,           -- এই বিষয়ে কে জানে (তথ্যদাতা/সমর্থনকারী)
  witness_info TEXT,                   -- প্রত্যক্ষদর্শী সাক্ষী
  evidence_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  reporter_id TEXT,
  reporter_name TEXT,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'NEW',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_person_conduct_logs_person_id
  ON person_conduct_logs (person_id, incident_date DESC);

CREATE INDEX IF NOT EXISTS idx_person_conduct_logs_category
  ON person_conduct_logs (category);
