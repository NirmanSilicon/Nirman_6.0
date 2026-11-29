alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.contractors enable row level security;
alter table public.projects enable row level security;
alter table public.project_sections enable row level security;
alter table public.project_progress enable row level security;
alter table public.project_documents enable row level security;
alter table public.public_facilities enable row level security;
alter table public.evidence enable row level security;
alter table public.survey_measurements enable row level security;
alter table public.comparison_results enable row level security;
alter table public.inspection_records enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_updates enable row level security;
alter table public.complaint_assignments enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.future_scenarios enable row level security;
alter table public.scenario_models enable row level security;

create or replace function public.is_staff()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and account_status = 'active'
      and role in ('officer', 'admin')
  );
$$;

create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and account_status = 'active' and role = 'admin'
  );
$$;

drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists departments_public_read on public.departments;
create policy departments_public_read on public.departments for select using (true);
drop policy if exists contractors_public_read on public.contractors;
create policy contractors_public_read on public.contractors for select using (true);

drop policy if exists projects_public_read on public.projects;
create policy projects_public_read on public.projects for select using (true);
drop policy if exists projects_staff_write on public.projects;
create policy projects_staff_write on public.projects for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists project_sections_public_read on public.project_sections;
create policy project_sections_public_read on public.project_sections for select using (true);
drop policy if exists project_progress_public_read on public.project_progress;
create policy project_progress_public_read on public.project_progress for select using (true);
drop policy if exists project_documents_public_read on public.project_documents;
create policy project_documents_public_read on public.project_documents for select using (true);
drop policy if exists public_facilities_read on public.public_facilities;
create policy public_facilities_read on public.public_facilities for select using (true);

drop policy if exists evidence_access on public.evidence;
create policy evidence_access on public.evidence for select using (
  uploaded_by = auth.uid() or public.is_staff() or (is_demo = true and verification_status = 'verified')
);
drop policy if exists evidence_insert on public.evidence;
create policy evidence_insert on public.evidence for insert with check (uploaded_by = auth.uid());
drop policy if exists evidence_staff_update on public.evidence;
create policy evidence_staff_update on public.evidence for update using (public.is_staff()) with check (public.is_staff());

drop policy if exists surveys_staff_read on public.survey_measurements;
create policy surveys_staff_read on public.survey_measurements for select using (public.is_staff());
drop policy if exists surveys_staff_write on public.survey_measurements;
create policy surveys_staff_write on public.survey_measurements for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists comparisons_read on public.comparison_results;
create policy comparisons_read on public.comparison_results for select using (true);

drop policy if exists complaints_citizen_read on public.complaints;
create policy complaints_citizen_read on public.complaints for select using (
  citizen_id = auth.uid() or public.is_staff()
);
drop policy if exists complaints_citizen_insert on public.complaints;
create policy complaints_citizen_insert on public.complaints for insert with check (citizen_id = auth.uid());
drop policy if exists complaints_staff_update on public.complaints;
create policy complaints_staff_update on public.complaints for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists complaint_updates_read on public.complaint_updates;
create policy complaint_updates_read on public.complaint_updates for select using (
  public.is_staff() or exists (
    select 1 from public.complaints c where c.id = complaint_id and c.citizen_id = auth.uid()
  )
);
drop policy if exists complaint_assignments_read on public.complaint_assignments;
create policy complaint_assignments_read on public.complaint_assignments for select using (
  public.is_staff() or exists (
    select 1 from public.complaints c where c.id = complaint_id and c.citizen_id = auth.uid()
  )
);

drop policy if exists notifications_owner on public.notifications;
create policy notifications_owner on public.notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists audit_admin_read on public.audit_logs;
create policy audit_admin_read on public.audit_logs for select using (public.is_admin());

drop policy if exists scenarios_access on public.future_scenarios;
create policy scenarios_access on public.future_scenarios for select using (
  created_by = auth.uid() or is_public = true or public.is_staff()
);
drop policy if exists scenarios_insert on public.future_scenarios;
create policy scenarios_insert on public.future_scenarios for insert with check (created_by = auth.uid());
drop policy if exists scenarios_owner_update on public.future_scenarios;
create policy scenarios_owner_update on public.future_scenarios for update using (
  created_by = auth.uid() or public.is_admin()
) with check (created_by = auth.uid() or public.is_admin());
drop policy if exists scenarios_owner_delete on public.future_scenarios;
create policy scenarios_owner_delete on public.future_scenarios for delete using (
  created_by = auth.uid() or public.is_admin()
);
drop policy if exists scenario_models_access on public.scenario_models;
create policy scenario_models_access on public.scenario_models for select using (
  exists (select 1 from public.future_scenarios s where s.id = scenario_id
          and (s.created_by = auth.uid() or s.is_public or public.is_staff()))
);
drop policy if exists scenario_models_write on public.scenario_models;
create policy scenario_models_write on public.scenario_models for all using (
  exists (select 1 from public.future_scenarios s where s.id = scenario_id
          and (s.created_by = auth.uid() or public.is_admin()))
) with check (
  exists (select 1 from public.future_scenarios s where s.id = scenario_id
          and (s.created_by = auth.uid() or public.is_admin()))
);

create or replace function public.get_projects_geojson()
returns table (
  id uuid, project_code text, name text, description text,
  department_id uuid, department_name text, contractor_id uuid, contractor_name text,
  category text, status text, city text, ward text, locality text, pin_code text,
  lat double precision, lng double precision,
  boundary_geojson jsonb, approved_specs jsonb, budget_inr numeric,
  start_date date, expected_end_date date, official_progress_pct numeric,
  source_name text, source_url text, retrieved_at timestamptz,
  data_classification text, is_demo boolean
)
language sql stable security invoker set search_path = public as $$
  select p.id, p.project_code, p.name, p.description,
    p.department_id, d.name, p.contractor_id, c.name,
    p.category, p.status, p.city, p.ward, p.locality, p.pin_code,
    st_y(p.location::geometry), st_x(p.location::geometry),
    case when p.boundary is null then null else
      st_asgeojson(p.boundary::geometry)::jsonb end,
    p.approved_specs, p.budget_inr, p.start_date, p.expected_end_date,
    p.official_progress_pct, p.source_name, p.source_url, p.retrieved_at,
    p.data_classification, p.is_demo
  from public.projects p
  left join public.departments d on d.id = p.department_id
  left join public.contractors c on c.id = p.contractor_id;
$$;

create or replace function public.check_point_in_project_boundary(p_project_id uuid, p_lng double precision, p_lat double precision)
returns table(within_boundary boolean, distance_m double precision)
language sql stable security invoker set search_path = public as $$
  select
    case when p.boundary is null then null
         else st_covers(p.boundary::geometry, st_setsrid(st_makepoint(p_lng,p_lat),4326)) end,
    case when p.boundary is null then null
         else st_distance(p.boundary, geography(st_setsrid(st_makepoint(p_lng,p_lat),4326))) end
  from public.projects p where p.id = p_project_id;
$$;

create or replace function public.nearest_public_facilities(p_lng double precision, p_lat double precision)
returns table(facility_type text, facility_name text, lat double precision, lng double precision, distance_m double precision, source_name text)
language sql stable security invoker set search_path = public as $$
  select f.facility_type, f.facility_name,
         st_y(f.location::geometry), st_x(f.location::geometry),
         st_distance(f.location, geography(st_setsrid(st_makepoint(p_lng,p_lat),4326))),
         f.source_name
  from public.public_facilities f
  order by f.location <-> geography(st_setsrid(st_makepoint(p_lng,p_lat),4326))
  limit 12;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('evidence-photos','evidence-photos',false,10485760,array['image/jpeg','image/png','image/webp']),
  ('complaint-photos','complaint-photos',false,10485760,array['image/jpeg','image/png','image/webp']),
  ('project-documents','project-documents',false,20971520,array['application/pdf','image/jpeg','image/png','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists evidence_photos_owner_or_staff on storage.objects;
create policy evidence_photos_owner_or_staff on storage.objects for select using (
  bucket_id = 'evidence-photos'
  and (public.is_staff() or (owner_id = auth.uid()::text))
);
drop policy if exists evidence_photos_owner_upload on storage.objects;
create policy evidence_photos_owner_upload on storage.objects for insert with check (
  bucket_id = 'evidence-photos'
  and (owner_id = auth.uid()::text)
);
drop policy if exists complaint_photos_owner_or_staff on storage.objects;
create policy complaint_photos_owner_or_staff on storage.objects for select using (
  bucket_id = 'complaint-photos'
  and (public.is_staff() or split_part(name, '/', 1) = auth.uid()::text)
);
drop policy if exists complaint_photos_owner_upload on storage.objects;
create policy complaint_photos_owner_upload on storage.objects for insert with check (
  bucket_id = 'complaint-photos'
  and (public.is_staff() or split_part(name, '/', 1) = auth.uid()::text)
);
drop policy if exists project_documents_staff_read on storage.objects;
create policy project_documents_staff_read on storage.objects for select using (
  bucket_id = 'project-documents' and public.is_staff()
);
drop policy if exists project_documents_staff_upload on storage.objects;
create policy project_documents_staff_upload on storage.objects for insert with check (
  bucket_id = 'project-documents' and public.is_staff()
);

