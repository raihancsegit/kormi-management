-- ==============================================================================
-- KORMISHAKTI OS (কর্মীশক্তি ওএস) - MASTER SUPABASE DATABASE SCHEMA
-- Version: 3.0.0
-- Architecture: PostgreSQL + Row Level Security (RLS) + Realtime Telemetry
-- Compatible with: Supabase Cloud SQL Editor
-- ==============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. TABLE: GEO_UNITS (বাংলাদেশ ৬-স্তরীয় প্রশাসনিক স্তর)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.geo_units (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_bn TEXT NOT NULL,
    tier TEXT NOT NULL CHECK (tier IN ('NATIONAL', 'DIVISION', 'DISTRICT', 'UPAZILA', 'UNION', 'VILLAGE')),
    parent_id TEXT REFERENCES public.geo_units(id) ON DELETE SET NULL,
    division_id TEXT,
    district_id TEXT,
    total_booths INTEGER DEFAULT 0,
    total_voters INTEGER DEFAULT 0,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 3. TABLE: CADRE_USERS (কর্মী তালিকা ও ডিজিটাল এনরোলমেন্ট)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.cadre_users (
    id TEXT PRIMARY KEY DEFAULT ('user-' || floor(random() * 899999 + 100000)::text),
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT,
    nid_number TEXT,
    avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    blood_group TEXT DEFAULT 'O+',
    role TEXT NOT NULL DEFAULT 'CADRE_FIELD' CHECK (role IN (
        'HIGH_COMMAND_CENTRAL',
        'LEADER_DIVISION',
        'LEADER_DISTRICT',
        'LEADER_UPAZILA',
        'LEADER_UNION',
        'CADRE_FIELD',
        'BOOTH_AGENT',
        'INTELLIGENCE_SPECIAL'
    )),
    designation_bn TEXT NOT NULL DEFAULT 'তৃণমূল মাঠ কর্মী',
    unit_id TEXT NOT NULL DEFAULT 'div-dhaka',
    unit_name_bn TEXT NOT NULL DEFAULT 'ঢাকা ইউনিট',
    division_name_bn TEXT NOT NULL DEFAULT 'ঢাকা',
    district_name_bn TEXT NOT NULL DEFAULT 'ঢাকা',
    upazila_name_bn TEXT,
    is_verified BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    loyalty_points INTEGER DEFAULT 100,
    qr_code_token TEXT UNIQUE DEFAULT ('QR-KS-' || floor(random() * 89999 + 10000)::text || '-REG'),
    password_hash TEXT DEFAULT 'kormi123',
    joined_at DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 4. TABLE: ADVERSE_DOSSIERS (গোয়েন্দা ও শৃঙ্খলাভঙ্গ ডসিয়ার)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.adverse_dossiers (
    id TEXT PRIMARY KEY DEFAULT ('dos-' || floor(random() * 89999 + 10000)::text),
    case_number TEXT NOT NULL UNIQUE,
    unit_id TEXT NOT NULL,
    unit_name_bn TEXT NOT NULL,
    accused_person_name TEXT NOT NULL,
    accused_person_role TEXT NOT NULL DEFAULT 'অজ্ঞাত',
    incident_type TEXT NOT NULL DEFAULT 'শৃঙ্খলাভঙ্গ',
    incident_location TEXT NOT NULL,
    incident_date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT NOT NULL,
    evidence_urls TEXT[] DEFAULT '{}',
    evidence_types TEXT[] DEFAULT '{"image"}',
    witness_info TEXT DEFAULT '',
    severity TEXT NOT NULL DEFAULT 'HIGH' CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL_RED')),
    status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'UNDER_INVESTIGATION', 'HEARING_SCHEDULED', 'DISCIPLINARY_ACTION_TAKEN', 'RESOLVED_DISMISSED')),
    is_anonymous BOOLEAN DEFAULT true,
    reporter_hash TEXT,
    reporter_id TEXT,
    internal_notes TEXT DEFAULT 'এনক্রিপ্টেড চ্যানেলে কেন্দ্রীয় কমান্ডে জমা দেওয়া হয়েছে।',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 5. TABLE: SOCIAL_POSTS (কর্মী সামাজিক ফিড ও মাঠ বুলেটিন)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.social_posts (
    id TEXT PRIMARY KEY DEFAULT ('post-' || floor(random() * 89999 + 10000)::text),
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_role TEXT NOT NULL,
    author_avatar TEXT NOT NULL,
    author_unit_bn TEXT NOT NULL,
    caption TEXT NOT NULL,
    media_urls TEXT[] DEFAULT '{}',
    scope TEXT NOT NULL DEFAULT 'UNION' CHECK (scope IN ('NATIONAL', 'DIVISION', 'DISTRICT', 'UPAZILA', 'UNION', 'VILLAGE')),
    likes_count INTEGER DEFAULT 0,
    salutes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    shares_count INTEGER DEFAULT 0,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    location_name TEXT DEFAULT 'বাংলাদেশ',
    is_approved BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 6. TABLE: FIELD_TASKS (মাঠের অপারেশন ও নির্বাচনী বুথ টাস্ক)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.field_tasks (
    id TEXT PRIMARY KEY DEFAULT ('task-' || floor(random() * 89999 + 10000)::text),
    title TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'HIGH' CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'NORMAL')),
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'VERIFIED_COMPLETED', 'DELAYED')),
    assigned_to_unit TEXT NOT NULL,
    assigned_to_name TEXT NOT NULL,
    deadline TEXT NOT NULL,
    completion_pct INTEGER DEFAULT 0,
    target_booths INTEGER DEFAULT 100,
    verified_booths INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. ENABLE ROW LEVEL SECURITY (RLS)
-- ==============================================================================
ALTER TABLE public.geo_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cadre_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adverse_dossiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_tasks ENABLE ROW LEVEL SECURITY;

-- Allow Public/Anon Read & Authenticated/Anon Insert for Demo & Hybrid mode
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Public read geo_units" ON public.geo_units;
    CREATE POLICY "Public read geo_units" ON public.geo_units FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public read cadre_users" ON public.cadre_users;
    CREATE POLICY "Public read cadre_users" ON public.cadre_users FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public insert cadre_users" ON public.cadre_users;
    CREATE POLICY "Public insert cadre_users" ON public.cadre_users FOR INSERT WITH CHECK (true);

    DROP POLICY IF EXISTS "Public update cadre_users" ON public.cadre_users;
    CREATE POLICY "Public update cadre_users" ON public.cadre_users FOR UPDATE USING (true);

    DROP POLICY IF EXISTS "Public read adverse_dossiers" ON public.adverse_dossiers;
    CREATE POLICY "Public read adverse_dossiers" ON public.adverse_dossiers FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public insert adverse_dossiers" ON public.adverse_dossiers;
    CREATE POLICY "Public insert adverse_dossiers" ON public.adverse_dossiers FOR INSERT WITH CHECK (true);

    DROP POLICY IF EXISTS "Public update adverse_dossiers" ON public.adverse_dossiers;
    CREATE POLICY "Public update adverse_dossiers" ON public.adverse_dossiers FOR UPDATE USING (true);

    DROP POLICY IF EXISTS "Public read social_posts" ON public.social_posts;
    CREATE POLICY "Public read social_posts" ON public.social_posts FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public insert social_posts" ON public.social_posts;
    CREATE POLICY "Public insert social_posts" ON public.social_posts FOR INSERT WITH CHECK (true);

    DROP POLICY IF EXISTS "Public update social_posts" ON public.social_posts;
    CREATE POLICY "Public update social_posts" ON public.social_posts FOR UPDATE USING (true);

    DROP POLICY IF EXISTS "Public read field_tasks" ON public.field_tasks;
    CREATE POLICY "Public read field_tasks" ON public.field_tasks FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public insert field_tasks" ON public.field_tasks;
    CREATE POLICY "Public insert field_tasks" ON public.field_tasks FOR INSERT WITH CHECK (true);

    DROP POLICY IF EXISTS "Public update field_tasks" ON public.field_tasks;
    CREATE POLICY "Public update field_tasks" ON public.field_tasks FOR UPDATE USING (true);
END $$;

-- ==============================================================================
-- 8. INITIAL SEED DATA (বিভাগসমূহ ও প্রাথমিক হাই-কমান্ড কর্মী)
-- ==============================================================================

-- Divisions
INSERT INTO public.geo_units (id, code, name_en, name_bn, tier, total_booths, total_voters, latitude, longitude)
VALUES
    ('div-dhaka', 'BD-C', 'Dhaka', 'ঢাকা', 'DIVISION', 12450, 18500000, 23.8103, 90.4125),
    ('div-chattogram', 'BD-B', 'Chattogram', 'চট্টগ্রাম', 'DIVISION', 8920, 13200000, 22.3569, 91.7832),
    ('div-rajshahi', 'BD-E', 'Rajshahi', 'রাজশাহী', 'DIVISION', 6120, 9400000, 24.3636, 88.6241),
    ('div-khulna', 'BD-D', 'Khulna', 'খুলনা', 'DIVISION', 5480, 8100000, 22.8456, 89.5403),
    ('div-barishal', 'BD-A', 'Barishal', 'বরিশাল', 'DIVISION', 3240, 4800000, 22.7010, 90.3535),
    ('div-sylhet', 'BD-G', 'Sylhet', 'সিলেট', 'DIVISION', 3890, 5600000, 24.8949, 91.8687),
    ('div-rangpur', 'BD-F', 'Rangpur', 'রংপুর', 'DIVISION', 5320, 7900000, 25.7439, 89.2752),
    ('div-mymensingh', 'BD-H', 'Mymensingh', 'ময়মনসিংহ', 'DIVISION', 4180, 6100000, 24.7471, 90.4203)
ON CONFLICT (id) DO NOTHING;

-- Initial Seed Users
INSERT INTO public.cadre_users (id, full_name, phone, email, nid_number, blood_group, role, designation_bn, unit_id, unit_name_bn, division_name_bn, district_name_bn, is_verified, is_active, loyalty_points, qr_code_token, password_hash)
VALUES
    ('user-001', 'মাহবুবউল আলম হানিফ', '01711000001', 'central@awamileague-app.org', '19752692500001', 'B+', 'HIGH_COMMAND_CENTRAL', 'কেন্দ্রীয় যুগ্ম সাধারণ সম্পাদক ও সমন্বয়ক', 'div-dhaka', 'বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় কার্যালয় • ২৩ বঙ্গবন্ধু এভিনিউ', 'ঢাকা', 'ঢাকা', true, true, 980, 'QR-AL-00001-CENTRAL', 'kormi123'),
    ('user-002', 'মো. আখতারুজ্জামান', '01811000002', 'ctg@awamileague-app.org', '19782692500002', 'O+', 'LEADER_DIVISION', 'বিভাগীয় সাংগঠনিক সম্পাদক (আওয়ামী লীগ)', 'div-chattogram', 'চট্টগ্রাম বিভাগীয় আওয়ামী লীগ কার্যালয়', 'চট্টগ্রাম', 'চট্টগ্রাম', true, true, 875, 'QR-AL-00002-CTG-DIV', 'kormi123'),
    ('user-003', 'তানভীর হাসান সৈকত', '01712000003', 'bogura@kormishakti.org', '19922692500003', 'A+', 'LEADER_DISTRICT', 'জেলা সভাপতি ও মনিটরিং প্রধান', 'dist-bogura', 'বগুড়া জেলা কমিটি', 'রাজশাহী', 'বগুড়া', true, true, 790, 'QR-KS-00003-BOG-DIST', 'kormi123'),
    ('user-004', 'মাহমুদুল হক শাকিল', '01911000004', 'savar@kormishakti.org', '19952692500004', 'AB+', 'LEADER_UPAZILA', 'উপজেলা সাধারণ সম্পাদক', 'upz-savar', 'সাভার উপজেলা কমান্ড', 'ঢাকা', 'ঢাকা', true, true, 620, 'QR-KS-00004-SAVAR-UPZ', 'kormi123'),
    ('user-005', 'রাশেদ চৌধুরী জীবন', '01819000005', 'ashulia@kormishakti.org', '19982692500005', 'B+', 'LEADER_UNION', 'ইউনিয়ন সভাপতি', 'uni-ashulia', 'আশুলিয়া ইউনিয়ন শাখা', 'ঢাকা', 'ঢাকা', true, true, 510, 'QR-KS-00005-ASHULIA-UNI', 'kormi123'),
    ('user-006', 'আব্দুর রহমান নোমান', '01611000006', 'field@kormishakti.org', '20012692500006', 'O+', 'CADRE_FIELD', 'তৃণমূল মাঠ কর্মী', 'uni-mirpur14', '১৪ নং মিরপুর ওয়ার্ড ইউনিট', 'ঢাকা', 'ঢাকা', true, true, 430, 'QR-KS-00006-FIELD', 'kormi123')
ON CONFLICT (phone) DO NOTHING;

-- Initial Seed Dossiers
INSERT INTO public.adverse_dossiers (id, case_number, unit_id, unit_name_bn, accused_person_name, accused_person_role, incident_type, incident_location, incident_date, description, severity, status, is_anonymous)
VALUES
    ('dos-101', 'CASE-2026-0891', 'dist-bogura', 'বগুড়া জেলা মনিটরিং সেল', 'রফিকুল বারী', 'সাবেক ইউনিয়ন সহ-সভাপতি', 'দলীয় তহবিল আত্মসাত ও বিপক্ষ দলের সাথে গোপন আঁতাত', 'শিবগঞ্জ উপজেলা বাজার', CURRENT_DATE - INTERVAL '2 day', 'গত নির্বাচনী ফান্ড থেকে ৪ লক্ষ টাকার হিসেব গোপন এবং বিপক্ষ প্রার্থীর সাথে গভীর রাতে গোপন বৈঠকের সিসিটিভি ফুটেজ পাওয়া গেছে।', 'HIGH', 'UNDER_INVESTIGATION', true),
    ('dos-102', 'CASE-2026-0892', 'div-chattogram', 'চট্টগ্রাম বিভাগীয় তদন্ত সেল', 'কবির হোসেন পাটোয়ারী', 'ওয়ার্ড সমন্বয়ক', 'নির্বাচনী বুথ দখল পরিকল্পনা ফাঁস', 'পাহাড়তলী, চট্টগ্রাম', CURRENT_DATE - INTERVAL '1 day', 'বুথ এজেন্টদের হুমকি দিয়ে স্বাক্ষর নেয়ার অভিযোগ। অডিও টেপ রেকর্ড সংযুক্ত আছে।', 'CRITICAL_RED', 'NEW', false),
    ('dos-103', 'CASE-2026-0893', 'dist-sylhet', 'সিলেট মহানগর ভিজিল্যান্স টিম', 'আমজাদ আলী', 'সদস্য', 'সংগঠনের অভ্যন্তরীণ সিদ্ধান্ত সোশ্যালে ফাঁস', 'জিন্দাবাজার, সিলেট', CURRENT_DATE - INTERVAL '3 day', 'অননুমোদিত প্রেস রিলিজ ফেসবুকে প্রকাশ করে বিভেদ সৃষ্টির অপচেষ্টা।', 'MEDIUM', 'HEARING_SCHEDULED', true)
ON CONFLICT (case_number) DO NOTHING;

-- Initial Seed Tasks
INSERT INTO public.field_tasks (id, title, priority, status, assigned_to_unit, assigned_to_name, deadline, completion_pct, target_booths, verified_booths)
VALUES
    ('task-01', 'বগুড়া-৬ নির্বাচনী এলাকার সকল ভোটকেন্দ্রের বুথ কমিটি চূড়ান্তকরণ', 'CRITICAL', 'IN_PROGRESS', 'বগুড়া জেলা মনিটরিং সেল', 'তানভীর হাসান সৈকত', 'আজ রাত ৮:০০', 85, 142, 121),
    ('task-02', 'চট্টগ্রাম সিটি ওয়ার্ড নং ১৫ তে ২০ জন পোলিং এজেন্টের এনআইডি বায়োমেট্রিক ভেরিফিকেশন', 'HIGH', 'IN_PROGRESS', 'চট্টগ্রাম কোতোয়ালি ইউনিট', 'সালাহউদ্দিন আহমেদ', 'আগামীকাল দুপুর ১২:০০', 60, 50, 30),
    ('task-03', 'সাভার উপজেলার ১২টি ইউনিয়নের মোটরসাইকেল জরুরি স্কোয়াড মহড়া', 'MEDIUM', 'VERIFIED_COMPLETED', 'সাভার উপজেলা কমান্ড', 'মাহমুদুল হক শাকিল', 'সম্পন্ন', 100, 36, 36)
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 9. UPGRADE: VILLAGE/UNION COMPLAINTS + LEADER-TEAM MESSENGER & CALL LOGS
-- ==============================================================================
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS supervisor_id TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS union_name_bn TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS village_name_bn TEXT;

ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS complaint_category TEXT DEFAULT 'ANTI_PARTY_SABOTAGE';
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS victim_name TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS division_name_bn TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS district_name_bn TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS upazila_name_bn TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS union_name_bn TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS village_name_bn TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS fir_or_gd_number TEXT;
ALTER TABLE public.adverse_dossiers ADD COLUMN IF NOT EXISTS evidence_files JSONB DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.team_messages (
    id TEXT PRIMARY KEY DEFAULT ('msg-' || floor(random() * 899999 + 100000)::text),
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    receiver_name TEXT,
    is_broadcast BOOLEAN DEFAULT false,
    text TEXT NOT NULL,
    image_data_url TEXT,
    audio_data_url TEXT,
    audio_duration_sec INTEGER DEFAULT 0,
    read_count INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Public read team_messages" ON public.team_messages;
    CREATE POLICY "Public read team_messages" ON public.team_messages FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public insert team_messages" ON public.team_messages;
    CREATE POLICY "Public insert team_messages" ON public.team_messages FOR INSERT WITH CHECK (true);
END $$;

ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'phone';

CREATE TABLE IF NOT EXISTS public.app_config (
    id TEXT PRIMARY KEY DEFAULT 'default',
    config JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Public read app_config" ON public.app_config;
    CREATE POLICY "Public read app_config" ON public.app_config FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Public write app_config" ON public.app_config;
    CREATE POLICY "Public write app_config" ON public.app_config FOR ALL USING (true) WITH CHECK (true);
END $$;

-- ==============================================================================
-- 10. GRASSROOTS POWER TABLES: FUNDS, BLOOD SOS, QR EVENTS, POSTERS & SURVEYS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.party_funds (
    id TEXT PRIMARY KEY,
    receipt_no TEXT NOT NULL,
    cadre_id TEXT NOT NULL,
    cadre_name TEXT NOT NULL,
    unit_name_bn TEXT NOT NULL,
    tx_type TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    trx_id TEXT NOT NULL,
    amount_bdt INTEGER NOT NULL,
    purpose_bn TEXT NOT NULL,
    screenshot_url TEXT,
    status TEXT DEFAULT 'PENDING',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.blood_sos_requests (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    bags_needed INTEGER DEFAULT 1,
    hospital_name TEXT NOT NULL,
    district_bn TEXT NOT NULL,
    union_bn TEXT,
    contact_phone TEXT NOT NULL,
    requester_name TEXT NOT NULL,
    urgency TEXT DEFAULT 'CRITICAL',
    is_injured_cadre BOOLEAN DEFAULT false,
    injury_note TEXT,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.party_events (
    id TEXT PRIMARY KEY,
    event_code TEXT NOT NULL UNIQUE,
    title_bn TEXT NOT NULL,
    event_type TEXT NOT NULL,
    unit_name_bn TEXT NOT NULL,
    organizer_name TEXT NOT NULL,
    scheduled_at TEXT NOT NULL,
    points_reward INTEGER DEFAULT 50,
    attendees JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.voter_surveys (
    id TEXT PRIMARY KEY,
    surveyor_id TEXT NOT NULL,
    surveyor_name TEXT NOT NULL,
    district_bn TEXT NOT NULL,
    upazila_bn TEXT NOT NULL,
    union_bn TEXT NOT NULL,
    village_bn TEXT NOT NULL,
    voter_age_group TEXT NOT NULL,
    sentiment TEXT NOT NULL,
    top_issue_bn TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Approval Audit Trail Columns on cadre_users
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'APPROVED';
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS requested_leader_id TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS requested_leader_name TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approved_by_id TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approved_by_name TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approved_by_role TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approved_by_unit TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approved_at TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS approval_note TEXT;

-- Master Schema Complete


-- ==============================================================================
-- 11. UPGRADE: SELF-PROFILE EDIT, PARTY WORK POINTS LEDGER & PERFORMANCE INDEXES
-- ==============================================================================
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS bio_bn TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS profile_updated_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.point_activities (
    id TEXT PRIMARY KEY DEFAULT ('pts-' || floor(random() * 899999 + 100000)::text),
    cadre_id TEXT NOT NULL REFERENCES public.cadre_users(id) ON DELETE CASCADE,
    cadre_name TEXT NOT NULL,
    action_type TEXT NOT NULL,
    points INTEGER NOT NULL CHECK (points <> 0),
    title_bn TEXT NOT NULL,
    description_bn TEXT NOT NULL,
    reference_id TEXT,
    verified_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Composite B-Tree Indexes (Eliminates N+1 & Full Table Scans for Paginated Queries)
CREATE INDEX IF NOT EXISTS idx_cadre_users_approval_points ON public.cadre_users (approval_status, loyalty_points DESC);
CREATE INDEX IF NOT EXISTS idx_cadre_users_geo ON public.cadre_users (division_name_bn, district_name_bn, upazila_name_bn);
CREATE INDEX IF NOT EXISTS idx_cadre_users_supervisor ON public.cadre_users (supervisor_id);
CREATE INDEX IF NOT EXISTS idx_cadre_users_email ON public.cadre_users (lower(email));
CREATE INDEX IF NOT EXISTS idx_adverse_dossiers_status_cat ON public.adverse_dossiers (status, complaint_category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_point_activities_cadre_created ON public.point_activities (cadre_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_messages_pair ON public.team_messages (sender_id, receiver_id, created_at DESC);

ALTER TABLE public.point_activities ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    DROP POLICY IF EXISTS "Read point_activities" ON public.point_activities;
    CREATE POLICY "Read point_activities" ON public.point_activities FOR SELECT USING (true);
    DROP POLICY IF EXISTS "Insert point_activities" ON public.point_activities;
    CREATE POLICY "Insert point_activities" ON public.point_activities FOR INSERT WITH CHECK (true);
END $$;


-- ==============================================================================
-- 12. UPGRADE v2.0: AWAMI LEAGUE WINGS, MISSIONS, FACT-CHECK, LEARNING, WELFARE, BOOTH & PUSH
-- ==============================================================================
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS wing TEXT DEFAULT 'AWAMI_LEAGUE';
CREATE INDEX IF NOT EXISTS idx_cadre_users_wing ON public.cadre_users (wing, approval_status);

CREATE TABLE IF NOT EXISTS public.daily_missions (
    id TEXT PRIMARY KEY,
    title_bn TEXT NOT NULL,
    description_bn TEXT NOT NULL,
    target_wing TEXT DEFAULT 'ALL',
    target_district TEXT,
    points_reward INTEGER DEFAULT 35,
    deadline_bn TEXT,
    created_by_name TEXT,
    completed_by_ids JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.fact_checks (
    id TEXT PRIMARY KEY,
    rumor_claim_bn TEXT NOT NULL,
    verdict TEXT DEFAULT 'FALSE_RUMOR',
    truth_explanation_bn TEXT NOT NULL,
    share_reply_bn TEXT NOT NULL,
    source_proof_bn TEXT,
    reported_by_name TEXT,
    share_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.welfare_cases (
    id TEXT PRIMARY KEY,
    cadre_name TEXT NOT NULL,
    wing TEXT DEFAULT 'AWAMI_LEAGUE',
    unit_name_bn TEXT,
    case_type TEXT DEFAULT 'JAILED_POLITICAL',
    fir_case_no TEXT,
    next_court_date TEXT,
    assigned_lawyer_bn TEXT,
    lawyer_phone TEXT,
    monthly_stipend_bdt INTEGER DEFAULT 0,
    family_contact_phone TEXT,
    status TEXT DEFAULT 'SUPPORT_ACTIVE',
    notes_bn TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_notifications (
    id TEXT PRIMARY KEY,
    target_user_id TEXT NOT NULL,
    title_bn TEXT NOT NULL,
    body_bn TEXT NOT NULL,
    category TEXT DEFAULT 'GENERAL',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_target ON public.app_notifications (target_user_id, created_at DESC);

-- ==============================================================================
-- 13. UPGRADE v3.0: ZERO-TRUST PRIVACY, REMOTE WIPE, AUDIT LOG & REPEAT-ARREST DETENTION REGISTRY
-- ==============================================================================
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS hide_phone BOOLEAN DEFAULT false;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS disappearing_msg_hours INTEGER DEFAULT 0;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS session_revoked_at BIGINT DEFAULT 0;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS active_device_id TEXT;

ALTER TABLE public.team_messages ADD COLUMN IF NOT EXISTS expires_at BIGINT;

CREATE TABLE IF NOT EXISTS public.detention_records (
    id TEXT PRIMARY KEY,
    cadre_id TEXT,
    full_name TEXT NOT NULL,
    designation_bn TEXT NOT NULL,
    wing TEXT DEFAULT 'AWAMI_LEAGUE',
    division_name_bn TEXT NOT NULL,
    district_name_bn TEXT NOT NULL,
    upazila_name_bn TEXT NOT NULL,
    union_name_bn TEXT,
    village_name_bn TEXT,
    unit_name_bn TEXT NOT NULL,
    current_status TEXT NOT NULL DEFAULT 'IN_JAIL',
    arrest_count INTEGER NOT NULL DEFAULT 1,
    current_jail_bn TEXT,
    next_hearing_date TEXT,
    assigned_lawyer_bn TEXT,
    lawyer_phone TEXT,
    family_contact_name TEXT,
    family_contact_phone TEXT,
    legal_fund_disbursed_bdt INTEGER DEFAULT 0,
    monthly_family_support_bdt INTEGER DEFAULT 0,
    reported_by_id TEXT NOT NULL,
    reported_by_name TEXT NOT NULL,
    episodes JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_detention_area_status ON public.detention_records (district_name_bn, upazila_name_bn, current_status, arrest_count DESC);

CREATE TABLE IF NOT EXISTS public.security_audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    target_id TEXT,
    target_label_bn TEXT,
    ip_address TEXT,
    severity TEXT DEFAULT 'INFO',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.security_audit_logs (created_at DESC);

ALTER TABLE public.detention_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Scoped read detention_records" ON public.detention_records;
    CREATE POLICY "Scoped read detention_records" ON public.detention_records
      FOR SELECT USING (auth.role() = 'service_role' OR reported_by_id = auth.uid()::text);

    DROP POLICY IF EXISTS "Admin only security_audit_logs" ON public.security_audit_logs;
    CREATE POLICY "Admin only security_audit_logs" ON public.security_audit_logs
      FOR SELECT USING (auth.role() = 'service_role');
END $$;

-- ============================================================================
-- 17. Opposition, Sector (Police/BGB/Army/Govt) & Social Media Evidence Dossiers
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.social_monitor_entries (
    id TEXT PRIMARY KEY,
    date_iso TEXT NOT NULL,
    platform TEXT NOT NULL,
    source_name TEXT NOT NULL,
    speaker_name TEXT,
    speaker_identity_bn TEXT,
    speaker_photo_url TEXT,
    sector_category TEXT DEFAULT 'CIVILIAN_POLITICAL',
    posting_unit_bn TEXT,
    post_url TEXT,
    title_or_excerpt TEXT NOT NULL,
    thumbnail_url TEXT,
    screenshot_data_url TEXT,
    division_name_bn TEXT,
    district_name_bn TEXT,
    upazila_name_bn TEXT,
    union_name_bn TEXT,
    village_name_bn TEXT,
    evidences JSONB DEFAULT '[]'::jsonb,
    sentiment TEXT DEFAULT 'CRITICAL_OPPOSITION',
    keywords_matched JSONB DEFAULT '[]'::jsonb,
    top_topics JSONB DEFAULT '[]'::jsonb,
    source_type TEXT DEFAULT 'MEDIA_CELL_LOG',
    response_status TEXT DEFAULT 'PENDING_REVIEW',
    counter_response_bn TEXT,
    logged_by_id TEXT,
    logged_by_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_social_monitor_sector ON public.social_monitor_entries (sector_category, date_iso DESC);
CREATE INDEX IF NOT EXISTS idx_social_monitor_reporter ON public.social_monitor_entries (logged_by_id);

ALTER TABLE public.social_monitor_entries ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Scoped read social_monitor_entries" ON public.social_monitor_entries;
    CREATE POLICY "Scoped read social_monitor_entries" ON public.social_monitor_entries
      FOR SELECT USING (auth.role() = 'service_role' OR logged_by_id = auth.uid()::text);
END $$;

-- ============================================================================
-- 18. Tenure History, Former Leader Badge, Notice Read-Receipts & Task Check-ins
-- ============================================================================
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS is_former_leader BOOLEAN DEFAULT false;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS tenure_start_date TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS tenure_end_date TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS former_designation_bn TEXT;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS tenure_history JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'ACTIVE';
ALTER TABLE public.cadre_users ADD COLUMN IF NOT EXISTS login_pin_hash TEXT;

ALTER TABLE public.field_tasks ADD COLUMN IF NOT EXISTS checkins JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.detention_records ADD COLUMN IF NOT EXISTS documents JSONB DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.sos_alerts (
    id TEXT PRIMARY KEY,
    cadre_id TEXT NOT NULL,
    cadre_name TEXT NOT NULL,
    cadre_phone TEXT,
    unit_name_bn TEXT,
    district_name_bn TEXT,
    upazila_name_bn TEXT,
    union_name_bn TEXT,
    message_bn TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Service role full sos_alerts" ON public.sos_alerts;
    CREATE POLICY "Service role full sos_alerts" ON public.sos_alerts
      FOR ALL USING (auth.role() = 'service_role' OR cadre_id = auth.uid()::text);
END $$;

-- ============================================================================
-- 19. Persistent State Blobs (Notices, Aid, Transfers, Share Links, Config, Polls)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.app_state_blobs (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_state_blobs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Service role full app_state_blobs" ON public.app_state_blobs;
    CREATE POLICY "Service role full app_state_blobs" ON public.app_state_blobs
      FOR ALL USING (auth.role() = 'service_role');
END $$;
