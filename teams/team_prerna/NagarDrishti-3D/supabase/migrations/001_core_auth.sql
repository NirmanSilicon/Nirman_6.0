create extension if not exists pgcrypto;
create extension if not exists postgis;

create type public.user_role as enum ('citizen', 'officer', 'contractor', 'admin');
create type public.account_status as enum ('active', 'pending_approval', 'suspended');

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  jurisdiction text not null default 'Bhubaneswar',
  contact_email text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.contractors (
  id uuid primary key default gen_random_uuid(),
  registration_code text unique not null,
  name text not null,
  license_class text,
  contact_person text,
  contact_email text,
  phone text,
  is_verified boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  phone text,
  ward text,
  role public.user_role not null default 'citizen',
  requested_role text,
  account_status public.account_status not null default 'active',
  department_id uuid references public.departments(id),
  contractor_id uuid references public.contractors(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  requested text := coalesce(new.raw_user_meta_data->>'requested_role', 'citizen');
begin
  if requested not in ('citizen', 'officer', 'contractor') then
    requested := 'citizen';
  end;

  insert into public.profiles (
    id, email, full_name, role, requested_role, account_status
  ) values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'Citizen'), '@', 1)),
    'citizen',
    requested,
    case when requested = 'citizen' then 'active'::public.account_status
         else 'pending_approval'::public.account_status end
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

