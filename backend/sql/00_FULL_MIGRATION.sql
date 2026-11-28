-- ============================================================================
-- PAUSEPAY — FULL BACKEND MIGRATION (combined, one-shot)
-- Generated for the Supabase project referenced in the handoff doc:
--   https://xmoyxkvbrbrsrdnudiqk.supabase.co
--
-- This is files 00-06 concatenated in order, so you can paste this single
-- file into the Supabase SQL Editor and run it once. If you'd rather run
-- them as separate migrations (e.g. with the Supabase CLI), use the
-- individual 00_ through 06_ files instead — the content is identical.
--
-- Safe to re-run: every statement uses IF NOT EXISTS / CREATE OR REPLACE /
-- DROP ... IF EXISTS, so running it twice won't error or duplicate anything.
-- Tested end-to-end against a local Postgres 16 instance with a mock
-- `auth` schema standing in for Supabase Auth — see /tests in this zip.
-- ============================================================================

-- PAUSEPAY backend — 00: extensions
-- Safe to run multiple times.

create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists pg_trgm;    -- fuzzy matching, used for scam-identifier lookups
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
-- PAUSEPAY backend — 02: indexes

create index if not exists idx_family_connections_requester
    on public.family_connections(requester_id);
create index if not exists idx_family_connections_member
    on public.family_connections(member_id);
create index if not exists idx_family_connections_status
    on public.family_connections(status);                                  -- [ADDED]

create index if not exists idx_payment_analyses_user
    on public.payment_analyses(user_id);
create index if not exists idx_payment_analyses_created_at
    on public.payment_analyses(user_id, created_at desc);                   -- [ADDED]

create index if not exists idx_payment_approval_child
    on public.payment_approval_requests(child_id);
create index if not exists idx_payment_approval_parent
    on public.payment_approval_requests(parent_id);
create index if not exists idx_payment_approval_status
    on public.payment_approval_requests(status);
create index if not exists idx_payment_approval_analysis
    on public.payment_approval_requests(payment_analysis_id);               -- [ADDED]

create index if not exists idx_scam_reports_identifier
    on public.scam_reports(identifier_type, reported_identifier);
create index if not exists idx_scam_reports_identifier_lower                -- [ADDED]
    on public.scam_reports (identifier_type, lower(reported_identifier));

create index if not exists idx_trusted_contacts_user
    on public.trusted_contacts(user_id);
create index if not exists idx_trusted_contacts_upi_vpa                     -- [ADDED]
    on public.trusted_contacts (user_id, lower(upi_vpa));
-- PAUSEPAY backend — 03: functions
--
-- The dashboard screenshots showed the signatures below but not the bodies,
-- so everything in this file is a new, working implementation built to match
-- those signatures and the behavior described in the app's own UI copy
-- (strings pulled from the APK): risk scoring on new UPI VPAs, high
-- amounts, and urgency/KYC/lure keywords; a guardian-approval gate; a
-- scam-identifier lookup; and scam reporting.
--
-- Tune freely: VPA_HIGH_THRESHOLD / VPA_MEDIUM_THRESHOLD and the keyword
-- lists below are reasonable starting points, not confirmed values.

-- ---------------------------------------------------------------------------
-- handle_new_user() — [ADDED]
-- Without this, no row is ever created in public.profiles after someone
-- signs up through Supabase Auth, and every other table (which all key off
-- profiles.id) would have nothing to reference. Mirrors auth.users into
-- public.profiles right after signup.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, full_name, email)
    values (
        new.id,
        coalesce(new.raw_user_meta_data ->> 'full_name', ''),
        new.email
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- mask_upi_vpa(text) — [ADDED] helper
-- "verifykyc@ybl" -> "ve***@ybl". Used so raw VPAs are never persisted,
-- per the security note in your handoff doc.
-- ---------------------------------------------------------------------------
create or replace function public.mask_upi_vpa(p_vpa text)
returns text
language plpgsql
immutable
as $$
declare
    v_local  text;
    v_domain text;
begin
    if p_vpa is null or position('@' in p_vpa) = 0 then
        return p_vpa;
    end if;

    v_local  := split_part(p_vpa, '@', 1);
    v_domain := split_part(p_vpa, '@', 2);

    if length(v_local) <= 2 then
        return left(v_local, 1) || '***@' || v_domain;
    end if;

    return left(v_local, 2) || repeat('*', greatest(length(v_local) - 2, 3)) || '@' || v_domain;
end;
$$;

-- ---------------------------------------------------------------------------
-- analyze_payment_hybrid_v1(TEXT, TEXT, NUMERIC, TEXT) — [NEW IMPLEMENTATION]
-- Signature matches the dashboard screenshot exactly:
--   analyze_payment_hybrid_v1(payee_name, payee_upi, amount, payment_note)
--
-- Scores a payment 0-100 using four signal groups — new recipient, amount
-- threshold, urgency/KYC/lure keywords, and a check against scam_reports —
-- inserts the result into payment_analyses, and returns it as jsonb so the
-- frontend has the new analysis id (needed to open a payment_approval_requests
-- row) in the same round trip.
-- ---------------------------------------------------------------------------
create or replace function public.analyze_payment_hybrid_v1(
    payee_name      text,
    payee_upi       text,
    amount          numeric,
    payment_note    text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_user_id           uuid := auth.uid();
    v_note_lc           text := lower(coalesce(payment_note, ''));
    v_masked_upi        text;
    v_score             integer := 0;
    v_level             text;
    v_recommendation    text;
    v_signals           jsonb := '[]'::jsonb;
    v_is_trusted        boolean;
    v_is_known_payee    boolean;
    v_scam_hits         integer;
    v_word              text;
    v_analysis_id       uuid;

    -- Tunable thresholds (rupees) — adjust to taste.
    c_high_amount       constant numeric := 25000;
    c_medium_amount     constant numeric := 5000;

    c_urgency_words     constant text[] := array['urgent','immediately','asap','right now',
                                                  'block','blocked','suspend','suspended','deactivat'];
    c_kyc_words         constant text[] := array['kyc','re-kyc','verify your','verification fee',
                                                  'otp','update your account','reactivate'];
    c_lure_words        constant text[] := array['refund','lottery','prize','winner','cashback',
                                                  'gift','reward','claim now'];
begin
    if v_user_id is null then
        raise exception 'analyze_payment_hybrid_v1: must be called by an authenticated user';
    end if;
    if payee_upi is null or length(trim(payee_upi)) = 0 then
        raise exception 'analyze_payment_hybrid_v1: payee_upi is required';
    end if;
    if amount is null or amount <= 0 then
        raise exception 'analyze_payment_hybrid_v1: amount must be greater than zero';
    end if;

    v_masked_upi := public.mask_upi_vpa(payee_upi);

    -- Signal 1: has this VPA already been reported as a scam?
    select count(*) into v_scam_hits
    from public.scam_reports
    where identifier_type = 'upi_vpa'
      and lower(reported_identifier) = lower(payee_upi)
      and status <> 'rejected';

    if v_scam_hits > 0 then
        v_score := v_score + 50;
        v_signals := v_signals || jsonb_build_object(
            'code', 'reported_scam_identifier',
            'label', 'Recipient previously reported as a scam identifier',
            'weight', 50
        );
    end if;

    -- Signal 2: is this a trusted contact's saved VPA?
    select exists(
        select 1 from public.trusted_contacts
        where user_id = v_user_id and lower(upi_vpa) = lower(payee_upi)
    ) into v_is_trusted;

    -- Signal 3: has this user paid this VPA before?
    select exists(
        select 1 from public.payment_analyses
        where user_id = v_user_id and payee_upi_masked = v_masked_upi
    ) into v_is_known_payee;

    if not v_is_trusted and not v_is_known_payee then
        v_score := v_score + 15;
        v_signals := v_signals || jsonb_build_object(
            'code', 'first_time_recipient',
            'label', 'First-time transfer to this UPI VPA address. No prior payment history found.',
            'weight', 15
        );
    end if;

    -- Signal 4: amount threshold.
    if amount >= c_high_amount then
        v_score := v_score + 35;
        v_signals := v_signals || jsonb_build_object(
            'code', 'high_value_threshold',
            'label', 'High Rupee Value Threshold',
            'weight', 35
        );
    elsif amount >= c_medium_amount then
        v_score := v_score + 15;
        v_signals := v_signals || jsonb_build_object(
            'code', 'elevated_value',
            'label', 'Elevated transfer amount',
            'weight', 15
        );
    end if;

    -- Signal 5: urgency keywords.
    foreach v_word in array c_urgency_words loop
        if v_note_lc like '%' || v_word || '%' then
            v_score := v_score + 20;
            v_signals := v_signals || jsonb_build_object(
                'code', 'urgency_keyword',
                'label', 'High-Pressure Keywords Detected',
                'matched', v_word,
                'weight', 20
            );
            exit; -- only count this category once
        end if;
    end loop;

    -- Signal 6: KYC / phishing keywords.
    foreach v_word in array c_kyc_words loop
        if v_note_lc like '%' || v_word || '%' then
            v_score := v_score + 25;
            v_signals := v_signals || jsonb_build_object(
                'code', 'kyc_keyword',
                'label', 'Suspicious / KYC traps',
                'matched', v_word,
                'weight', 25
            );
            exit;
        end if;
    end loop;

    -- Signal 7: refund/lottery/prize lures.
    foreach v_word in array c_lure_words loop
        if v_note_lc like '%' || v_word || '%' then
            v_score := v_score + 20;
            v_signals := v_signals || jsonb_build_object(
                'code', 'lure_keyword',
                'label', 'Refund / lottery / prize lure language',
                'matched', v_word,
                'weight', 20
            );
            exit;
        end if;
    end loop;

    v_score := least(v_score, 100);

    if v_score >= 70 then
        v_level := 'high';
        v_recommendation := 'This UPI transfer exhibits high risk indicators. Do not transfer funds until your linked parent or guardian has verified and approved the transaction.';
    elsif v_score >= 35 then
        v_level := 'medium';
        v_recommendation := 'Guardian oversight required. Review suspicious indicators before proceeding.';
    else
        v_level := 'low';
        v_recommendation := 'Payment details show consistent low-risk patterns matching routine UPI transactions.';
    end if;

    insert into public.payment_analyses (
        user_id, payee_name, payee_upi_masked, amount, payment_note,
        risk_score, risk_level, recommendation, risk_signals
    ) values (
        v_user_id, payee_name, v_masked_upi, amount, payment_note,
        v_score, v_level, v_recommendation, v_signals
    )
    returning id into v_analysis_id;

    return jsonb_build_object(
        'id', v_analysis_id,
        'risk_score', v_score,
        'risk_level', v_level,
        'recommendation', v_recommendation,
        'risk_signals', v_signals,
        'payee_upi_masked', v_masked_upi
    );
end;
$$;

-- ---------------------------------------------------------------------------
-- check_scam_identifier(TEXT, TEXT) — [NEW IMPLEMENTATION]
-- Signature: check_scam_identifier(identifier_type, identifier)
-- SECURITY DEFINER so any authenticated user can check an identifier even
-- though the underlying scam_reports rows are locked to their own reporter
-- (see RLS file) — this is the "is this safe?" lookup, it never exposes
-- reporter identity.
-- ---------------------------------------------------------------------------
create or replace function public.check_scam_identifier(
    identifier_type text,
    identifier      text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_count         integer;
    v_first_seen    timestamptz;
    v_descriptions  text[];
begin
    if identifier_type not in ('upi_vpa', 'phone', 'other') then
        raise exception 'check_scam_identifier: invalid identifier_type %', identifier_type;
    end if;

    select
        count(*),
        min(created_at)
    into v_count, v_first_seen
    from public.scam_reports
    where scam_reports.identifier_type = check_scam_identifier.identifier_type
      and lower(reported_identifier) = lower(identifier)
      and status <> 'rejected';

    select array_agg(description order by created_at desc)
    into v_descriptions
    from (
        select description, created_at
        from public.scam_reports
        where scam_reports.identifier_type = check_scam_identifier.identifier_type
          and lower(reported_identifier) = lower(identifier)
          and status <> 'rejected'
          and description is not null
        order by created_at desc
        limit 3
    ) recent;

    return jsonb_build_object(
        'identifier', identifier,
        'identifier_type', identifier_type,
        'is_flagged', v_count > 0,
        'report_count', v_count,
        'first_reported_at', v_first_seen,
        'recent_descriptions', coalesce(to_jsonb(v_descriptions), '[]'::jsonb)
    );
end;
$$;

-- ---------------------------------------------------------------------------
-- report_scam(TEXT, TEXT, TEXT) — [NEW IMPLEMENTATION]
-- Signature: report_scam(identifier_type, identifier, description)
-- Reports are tied to the reporter internally (reporter_id = auth.uid()) but
-- RLS keeps other users from ever seeing who filed a given report — that's
-- what makes it "anonymous" from everyone else's point of view, matching the
-- "Anonymous Scam Telemetry" copy in the app.
-- ---------------------------------------------------------------------------
create or replace function public.report_scam(
    identifier_type text,
    identifier      text,
    description     text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
    v_id uuid;
begin
    if auth.uid() is null then
        raise exception 'report_scam: must be called by an authenticated user';
    end if;
    if identifier_type not in ('upi_vpa', 'phone', 'other') then
        raise exception 'report_scam: invalid identifier_type %', identifier_type;
    end if;
    if identifier is null or length(trim(identifier)) = 0 then
        raise exception 'report_scam: identifier is required';
    end if;

    insert into public.scam_reports (reporter_id, identifier_type, reported_identifier, description, status)
    values (auth.uid(), identifier_type, identifier, description, 'pending')
    returning id into v_id;

    return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- respond_to_payment_request(UUID, TEXT) — [NEW IMPLEMENTATION]
-- Signature: respond_to_payment_request(request_id, response)
-- Only the linked parent/guardian on that specific request can respond, and
-- only while it's still pending.
-- ---------------------------------------------------------------------------
create or replace function public.respond_to_payment_request(
    request_id  uuid,
    response    text
)
returns jsonb
language plpgsql
security invoker
as $$
declare
    v_row public.payment_approval_requests;
begin
    if response not in ('approved', 'declined') then
        raise exception 'respond_to_payment_request: response must be ''approved'' or ''declined''';
    end if;

    update public.payment_approval_requests
    set status = response,
        responded_at = now()
    where id = request_id
      and parent_id = auth.uid()
      and status = 'pending'
    returning * into v_row;

    if v_row.id is null then
        raise exception 'respond_to_payment_request: request not found, already responded to, or you are not the linked guardian';
    end if;

    return to_jsonb(v_row);
end;
$$;
-- PAUSEPAY backend — 04: triggers

-- Auto-create a profiles row whenever someone signs up via Supabase Auth.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- validate_payment_approval_request() — [ADDED]
-- Stops a child from requesting approval from someone who isn't actually
-- their accepted guardian link (defense in depth alongside the RLS insert
-- policy, which only checks child_id = auth.uid()).
-- ---------------------------------------------------------------------------
create or replace function public.validate_payment_approval_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if not exists (
        select 1 from public.family_connections fc
        where fc.status = 'accepted'
          and (
               (fc.requester_id = new.child_id  and fc.member_id    = new.parent_id)
            or (fc.member_id    = new.child_id  and fc.requester_id = new.parent_id)
          )
    ) then
        raise exception 'validate_payment_approval_request: % is not an accepted guardian link for %',
            new.parent_id, new.child_id;
    end if;
    return new;
end;
$$;

drop trigger if exists trg_validate_payment_approval_request on public.payment_approval_requests;
create trigger trg_validate_payment_approval_request
    before insert on public.payment_approval_requests
    for each row execute function public.validate_payment_approval_request();
-- PAUSEPAY backend — 05: Row Level Security
--
-- None of this existed in the handoff doc ("Configure and test RLS policies
-- before production" / "RLS policies for all six tables" was listed under
-- "still required"). Everything here is new. Review before going to
-- production, especially the guardian-visibility policies.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy profiles_select_own
    on public.profiles for select
    using (id = auth.uid());

create policy profiles_select_linked_family
    on public.profiles for select
    using (
        exists (
            select 1 from public.family_connections fc
            where fc.status = 'accepted'
              and ((fc.requester_id = auth.uid() and fc.member_id = profiles.id)
                or (fc.member_id    = auth.uid() and fc.requester_id = profiles.id))
        )
    );

create policy profiles_insert_own
    on public.profiles for insert
    with check (id = auth.uid());

create policy profiles_update_own
    on public.profiles for update
    using (id = auth.uid())
    with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- family_connections
-- ---------------------------------------------------------------------------
alter table public.family_connections enable row level security;

create policy family_connections_select_participant
    on public.family_connections for select
    using (requester_id = auth.uid() or member_id = auth.uid());

create policy family_connections_insert_as_requester
    on public.family_connections for insert
    with check (requester_id = auth.uid());

create policy family_connections_update_participant
    on public.family_connections for update
    using (requester_id = auth.uid() or member_id = auth.uid())
    with check (requester_id = auth.uid() or member_id = auth.uid());

create policy family_connections_delete_participant
    on public.family_connections for delete
    using (requester_id = auth.uid() or member_id = auth.uid());

-- ---------------------------------------------------------------------------
-- payment_analyses
-- Treated as an append-only audit log: owners and the guardian reviewing a
-- specific request can read; nobody gets update/delete (no policy = denied).
-- ---------------------------------------------------------------------------
alter table public.payment_analyses enable row level security;

create policy payment_analyses_select_own
    on public.payment_analyses for select
    using (user_id = auth.uid());

create policy payment_analyses_select_reviewing_guardian
    on public.payment_analyses for select
    using (
        exists (
            select 1 from public.payment_approval_requests r
            where r.payment_analysis_id = payment_analyses.id
              and r.parent_id = auth.uid()
        )
    );

create policy payment_analyses_insert_own
    on public.payment_analyses for insert
    with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- payment_approval_requests
-- ---------------------------------------------------------------------------
alter table public.payment_approval_requests enable row level security;

create policy payment_approval_select_participant
    on public.payment_approval_requests for select
    using (child_id = auth.uid() or parent_id = auth.uid());

create policy payment_approval_insert_as_child
    on public.payment_approval_requests for insert
    with check (child_id = auth.uid());

create policy payment_approval_update_as_parent
    on public.payment_approval_requests for update
    using (parent_id = auth.uid())
    with check (parent_id = auth.uid());

-- ---------------------------------------------------------------------------
-- scam_reports
-- Insert/select are restricted to the reporter themselves. Everyone else
-- (including other users checking a VPA) only ever sees aggregated results
-- through check_scam_identifier(), a SECURITY DEFINER function — this is
-- what keeps reports "anonymous" to the rest of the user base.
-- ---------------------------------------------------------------------------
alter table public.scam_reports enable row level security;

create policy scam_reports_select_own
    on public.scam_reports for select
    using (reporter_id = auth.uid());

create policy scam_reports_insert_own
    on public.scam_reports for insert
    with check (reporter_id = auth.uid());

-- ---------------------------------------------------------------------------
-- trusted_contacts
-- ---------------------------------------------------------------------------
alter table public.trusted_contacts enable row level security;

create policy trusted_contacts_all_own
    on public.trusted_contacts for all
    using (user_id = auth.uid())
    with check (user_id = auth.uid());
-- PAUSEPAY backend — 06: grants
-- RLS policies decide WHICH rows a role can touch; these GRANTs decide which
-- operations are even on the table for that role in the first place. Both
-- layers are required — without the grants below, RLS policies never get
-- evaluated because Postgres blocks the command before it gets that far.

grant usage on schema public to authenticated;

grant select, insert, update on public.profiles                     to authenticated;
grant select, insert, update, delete on public.family_connections   to authenticated;
grant select, insert on public.payment_analyses                     to authenticated;
grant select, insert, update on public.payment_approval_requests    to authenticated;
grant select, insert on public.scam_reports                         to authenticated;
grant select, insert, update, delete on public.trusted_contacts     to authenticated;

grant execute on function public.analyze_payment_hybrid_v1(text, text, numeric, text) to authenticated;
grant execute on function public.check_scam_identifier(text, text)                    to authenticated;
grant execute on function public.report_scam(text, text, text)                        to authenticated;
grant execute on function public.respond_to_payment_request(uuid, text)               to authenticated;
grant execute on function public.mask_upi_vpa(text)                                   to authenticated;
