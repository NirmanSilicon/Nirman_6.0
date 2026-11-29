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
