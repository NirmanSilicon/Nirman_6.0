create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  section_id uuid references public.project_sections(id),
  uploaded_by uuid not null references public.profiles(id),
  capture_timestamp timestamptz not null,
  uploaded_at timestamptz not null default now(),
  latitude double precision not null,
  longitude double precision not null,
  gps_accuracy_m double precision,
  point_geom geography(point,4326),
  within_boundary boolean,
  distance_to_boundary_m double precision,
  storage_bucket text not null default 'evidence-photos',
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null,
  sha256_hash text not null,
  notes text,
  verification_status text not null default 'pending_review',
  review_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists evidence_project_idx on public.evidence(project_id);
create index if not exists evidence_uploaded_by_idx on public.evidence(uploaded_by);
create index if not exists evidence_point_idx on public.evidence using gist(point_geom);

create table if not exists public.survey_measurements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  section_id uuid references public.project_sections(id),
  surveyor_id uuid references public.profiles(id),
  surveyor_name text not null,
  survey_date date not null,
  method text not null,
  latitude double precision,
  longitude double precision,
  location_geom geography(point,4326),
  measured_length_m double precision,
  measured_width_m double precision,
  measured_area_sqm double precision,
  measured_thickness_mm double precision,
  material_test_summary text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.comparison_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  section_id uuid references public.project_sections(id),
  survey_id uuid references public.survey_measurements(id) on delete cascade,
  metric_name text not null,
  official_value double precision,
  measured_value double precision,
  unit text not null,
  difference_value double precision,
  coverage_pct double precision,
  result_status text not null,
  limitations text not null,
  source_summary text not null,
  review_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  is_demo boolean not null default false,
  computed_at timestamptz not null default now()
);

