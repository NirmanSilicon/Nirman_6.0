-- PAUSEPAY backend — 00: extensions
-- Safe to run multiple times.

create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists pg_trgm;    -- fuzzy matching, used for scam-identifier lookups
