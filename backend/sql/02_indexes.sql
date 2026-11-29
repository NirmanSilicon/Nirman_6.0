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
