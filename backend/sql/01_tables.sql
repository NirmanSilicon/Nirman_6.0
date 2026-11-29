-- PAUSEPAY backend — 01: tables
--
-- Base structure comes from your handoff doc / screenshots. Everything tagged
-- [CONFIRMED] matches what you saw in the Supabase dashboard. Everything
-- tagged [ADDED] is new — a constraint, default, or column I added so the
-- schema actually works end-to-end. [ADDED] items are safe (nullable /
-- additive) but double check them against the live table before applying
-- this to a project that already has data in it.

-- ---------------------------------------------------------------------------
-- profiles  — [CONFIRMED] id, full_name, created_at. The dashboard showed a
-- 4th column whose name wasn't visible. `email` is the most common 4th
-- column in this pattern (client code can't read auth.users directly, so
-- the email is mirrored here). If your real 4th column is something else
-- (e.g. avatar_url, phone_number), rename it — nothing else in this schema
-- depends on the column being called "email".
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
    id          uuid primary key references auth.users(id) on delete cascade,
    full_name   text,
    email       text,                         -- [ADDED] best guess for the 4th column
    created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- family_connections — [CONFIRMED] 6 columns as listed.
-- [ADDED] status/relationship checks + a uniqueness guard so the same pair
-- can't spawn duplicate pending links.
-- ---------------------------------------------------------------------------
create table if not exists public.family_connections (
    id              uuid primary key default gen_random_uuid(),
    requester_id    uuid not null references public.profiles(id) on delete cascade,
    member_id       uuid not null references public.profiles(id) on delete cascade,
    relationship    text,                                           -- e.g. 'Father', 'Mother', 'Guardian'
    status          text not null default 'pending',                -- [ADDED] default
    created_at      timestamptz not null default now(),
    constraint family_connections_status_check                      -- [ADDED]
        check (status in ('pending', 'accepted', 'declined')),
    constraint family_connections_not_self check (requester_id <> member_id), -- [ADDED]
    constraint family_connections_unique_pair unique (requester_id, member_id) -- [ADDED]
);

-- ---------------------------------------------------------------------------
-- payment_analyses — [CONFIRMED] 11 columns as listed.
-- [ADDED] value/range checks on the risk fields.
-- ---------------------------------------------------------------------------
create table if not exists public.payment_analyses (
    id                  uuid primary key default gen_random_uuid(),
    user_id             uuid not null references public.profiles(id) on delete cascade,
    payee_name          text,
    payee_upi_masked    text,
    amount              numeric not null,
    payment_note        text,
    risk_score          integer,
    risk_level          text,
    recommendation      text,
    risk_signals        jsonb not null default '[]'::jsonb,
    created_at          timestamptz not null default now(),
    constraint payment_analyses_amount_positive check (amount > 0),              -- [ADDED]
    constraint payment_analyses_risk_score_range                                  -- [ADDED]
        check (risk_score is null or (risk_score between 0 and 100)),
    constraint payment_analyses_risk_level_check                                  -- [ADDED]
        check (risk_level is null or risk_level in ('low', 'medium', 'high'))
);

-- ---------------------------------------------------------------------------
-- payment_approval_requests — [CONFIRMED] 8 columns as listed.
-- [ADDED] status check + default.
-- ---------------------------------------------------------------------------
create table if not exists public.payment_approval_requests (
    id                      uuid primary key default gen_random_uuid(),
    child_id                uuid not null references public.profiles(id) on delete cascade,
    parent_id               uuid not null references public.profiles(id) on delete cascade,
    payment_analysis_id     uuid references public.payment_analyses(id) on delete cascade,
    status                  text not null default 'pending',     -- [ADDED] default
    message                 text,
    created_at              timestamptz not null default now(),
    responded_at            timestamptz,
    constraint payment_approval_requests_status_check             -- [ADDED]
        check (status in ('pending', 'approved', 'declined')),
    constraint payment_approval_requests_not_self check (child_id <> parent_id) -- [ADDED]
);

-- ---------------------------------------------------------------------------
-- scam_reports — [CONFIRMED] 7 columns as listed.
-- [ADDED] identifier_type/status checks + default.
-- ---------------------------------------------------------------------------
create table if not exists public.scam_reports (
    id                      uuid primary key default gen_random_uuid(),
    reporter_id             uuid references public.profiles(id) on delete set null,
    identifier_type         text not null,
    reported_identifier     text not null,
    description             text,
    status                  text not null default 'pending',   -- [ADDED] default
    created_at              timestamptz not null default now(),
    constraint scam_reports_identifier_type_check                -- [ADDED]
        check (identifier_type in ('upi_vpa', 'phone', 'other')),
    constraint scam_reports_status_check                         -- [ADDED]
        check (status in ('pending', 'verified', 'rejected'))
);

-- ---------------------------------------------------------------------------
-- trusted_contacts — [CONFIRMED] 5 columns as listed.
-- [ADDED] optional upi_vpa column. The app is UPI-centric ("Trusted
-- Contacts" protecting known payees), so a saved VPA per contact is what
-- lets the risk engine recognize "this isn't actually a new recipient."
-- It's nullable, so it won't break anything if you don't use it.
-- ---------------------------------------------------------------------------
create table if not exists public.trusted_contacts (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references public.profiles(id) on delete cascade,
    contact_name    text not null,
    phone_number    text,
    upi_vpa         text,                  -- [ADDED] optional, used by the risk engine
    created_at      timestamptz not null default now()
);
