-- TEST HARNESS ONLY — simulates the parts of Supabase's built-in `auth`
-- schema that our migration depends on (auth.users, auth.uid()).
-- Real Supabase projects already provide these; do NOT include this file
-- when applying the migration to an actual Supabase project.

create schema if not exists auth;

create table if not exists auth.users (
    id                  uuid primary key default gen_random_uuid(),
    email               text,
    raw_user_meta_data  jsonb default '{}'::jsonb,
    created_at          timestamptz default now()
);

-- Supabase sets this session var from the verified JWT; we fake it with
-- set_config() in tests via helper below.
create or replace function auth.uid() returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create or replace function test_login_as(p_user uuid) returns void
language sql as $$
    select set_config('request.jwt.claim.sub', p_user::text, false);
$$;

create or replace function test_logout() returns void
language sql as $$
    select set_config('request.jwt.claim.sub', '', false);
$$;
