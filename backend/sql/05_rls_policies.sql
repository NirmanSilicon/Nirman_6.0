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
