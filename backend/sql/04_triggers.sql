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
