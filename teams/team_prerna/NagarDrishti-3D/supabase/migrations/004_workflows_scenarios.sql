create table if not exists public.inspection_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id),
  complaint_id uuid,
  requested_by uuid references public.profiles(id),
  inspector_id uuid references public.profiles(id),
  scheduled_date date,
  completed_date date,
  status text not null default 'requested',
  findings text,
  recommendation text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_code text unique not null,
  citizen_id uuid not null references public.profiles(id),
  related_project_id uuid references public.projects(id),
  category text not null,
  title text not null,
  description text not null,
  address_text text,
  ward text,
  latitude double precision not null,
  longitude double precision not null,
  location_geom geography(point,4326),
  photo_storage_path text,
  photo_sha256 text,
  status text not null default 'Submitted',
  priority text not null default 'medium',
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists complaints_citizen_idx on public.complaints(citizen_id);
create index if not exists complaints_location_idx on public.complaints using gist(location_geom);

create table if not exists public.complaint_updates (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  actor_role text,
  old_status text,
  new_status text not null,
  comment text,
  attachment_storage_path text,
  attachment_sha256 text,
  created_at timestamptz not null default now()
);

create table if not exists public.complaint_assignments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  officer_id uuid references public.profiles(id),
  contractor_id uuid not null references public.contractors(id),
  assigned_by uuid references public.profiles(id),
  deadline_at date,
  instructions text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null,
  reference_type text,
  reference_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_role text,
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.future_scenarios (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  city text not null default 'Bhubaneswar',
  ward text not null,
  created_by uuid not null references public.profiles(id),
  center_lat double precision not null,
  center_lng double precision not null,
  existing_road_area_sqm double precision not null default 0,
  existing_green_area_sqm double precision not null default 0,
  cost_rates jsonb not null default '{}'::jsonb,
  is_simulation boolean not null default true,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scenario_models (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.future_scenarios(id) on delete cascade,
  model_type text not null,
  label text not null,
  position_x double precision not null,
  position_y double precision not null,
  position_z double precision not null,
  rotation_y double precision not null default 0,
  scale_x double precision not null default 1,
  scale_y double precision not null default 1,
  scale_z double precision not null default 1,
  width_m double precision not null,
  length_m double precision not null,
  height_m double precision not null
);

