-- Reading Time Study schema for Supabase / PostgreSQL.
-- Run this in the Supabase SQL Editor before deploying the site.

create table if not exists public.reading_results (
  participant_id text primary key,
  age integer not null check (age between 1 and 120),
  native_language text not null,
  dyslexia text not null check (dyslexia in ('Yes', 'No')),
  corrective_lenses text not null check (corrective_lenses in ('Yes', 'No')),
  device_type text not null check (device_type in ('Mobile', 'Tablet', 'Desktop')),
  screen_width integer not null check (screen_width > 0),
  font_order text not null,
  passage_order text not null,
  passage1_id integer not null,
  passage1_font text not null,
  passage1_time numeric not null check (passage1_time > 0),
  passage2_id integer not null,
  passage2_font text not null,
  passage2_time numeric not null check (passage2_time > 0),
  passage3_id integer not null,
  passage3_font text not null,
  passage3_time numeric not null check (passage3_time > 0),
  passage4_id integer not null,
  passage4_font text not null,
  passage4_time numeric not null check (passage4_time > 0),
  passage5_id integer not null,
  passage5_font text not null,
  passage5_time numeric not null check (passage5_time > 0),
  completed boolean not null default false,
  submitted_at timestamptz not null default now()
);

-- Anonymous participants may submit completed records but cannot read or modify records.
alter table public.reading_results enable row level security;

drop policy if exists "Allow anonymous completed study submissions" on public.reading_results;
create policy "Allow anonymous completed study submissions"
  on public.reading_results
  for insert
  to anon
  with check (completed = true);

-- Do not create public SELECT, UPDATE, or DELETE policies for participant data.
-- Keep the service-role key private and never place it in app.js or a browser.
