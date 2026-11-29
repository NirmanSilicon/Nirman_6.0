create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  project_code text unique not null,
  name text not null,
  description text not null,
  department_id uuid not null references public.departments(id),
  contractor_id uuid references public.contractors(id),
  category text not null,
  status text not null default 'planned',
  city text not null default 'Bhubaneswar',
  ward text not null,
  locality text not null,
  pin_code text,
  location geography(point,4326),
  boundary geography(polygon,4326),
  approved_specs jsonb not null default '{}'::jsonb,
  budget_inr numeric(14,2),
  start_date date,
  expected_end_date date,
  official_progress_pct numeric(5,2) not null default 0,
  source_name text not null,
  source_url text,
  retrieved_at timestamptz,
  data_classification text not null default 'community',
  is_demo boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_location_idx on public.projects using gist(location);
create index if not exists projects_boundary_idx on public.projects using gist(boundary);
create index if not exists projects_department_idx on public.projects(department_id);
create index if not exists projects_status_idx on public.projects(status);

create table if not exists public.project_sections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  section_code text not null,
  title text not null,
  approved_specs jsonb not null default '{}'::jsonb,
  geometry geography(linestring,4326),
  created_at timestamptz not null default now(),
  unique(project_id, section_code)
);

create table if not exists public.project_progress (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  reported_by uuid references public.profiles(id),
  reported_progress_pct numeric(5,2) not null,
  summary text not null,
  source_type text not null,
  reported_at timestamptz not null default now()
);

create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  storage_bucket text not null default 'project-documents',
  storage_path text not null,
  title text not null,
  document_type text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null,
  sha256_hash text not null,
  extracted_text text,
  source_name text,
  source_url text,
  retrieved_at timestamptz,
  uploaded_by uuid references public.profiles(id),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.public_facilities (
  id uuid primary key default gen_random_uuid(),
  facility_type text not null,
  facility_name text not null,
  location geography(point,4326) not null,
  source_name text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists public_facilities_location_idx on public.public_facilities using gist(location);

