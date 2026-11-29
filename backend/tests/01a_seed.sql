-- Run this BEFORE 01_functional_tests.sql, as app_tester WITHOUT switching
-- role — simulates Supabase Auth (GoTrue), which writes to auth.users with
-- its own elevated internal role, never as `authenticated`.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'arya.child@example.com', '{"full_name":"Arya (Child)"}'),
  ('22222222-2222-2222-2222-222222222222', 'rajesh.guardian@example.com', '{"full_name":"Rajesh Sharma"}'),
  ('33333333-3333-3333-3333-333333333333', 'stranger@example.com', '{"full_name":"Stranger"}');
