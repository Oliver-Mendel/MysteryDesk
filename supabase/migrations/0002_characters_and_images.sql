-- Migration 0002: Characters directory, investigator-to-investigator emails, and picture evidence
-- Safe to run on top of 0001_init.sql

-- 1. Support picture evidence alongside 3D models
alter table public.artifacts
  add column if not exists media_type text not null default 'model';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'artifacts_media_type_check'
  ) then
    alter table public.artifacts
      add constraint artifacts_media_type_check
      check (media_type in ('model', 'image'));
  end if;
end $$;

-- 2. Allow investigator-to-investigator emails in direction check constraint
alter table public.emails drop constraint if exists emails_direction_check;
alter table public.emails
  add constraint emails_direction_check
  check (direction in ('npc_to_player', 'player_to_npc', 'player_to_player'));

-- 3. Characters directory for consistent NPC sending & investigator contact list
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  name text not null,
  email_address text not null,
  role_title text not null default '',
  visible_to text not null check (visible_to in ('none', 'player_a', 'player_b', 'both')) default 'both',
  created_at timestamptz not null default now()
);

create index if not exists idx_characters_session on public.characters(session_id);

-- Grant full access to service_role
grant all privileges on table public.characters to service_role;
