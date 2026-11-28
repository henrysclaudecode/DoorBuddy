-- Foot in the Door: v1 beta schema.
-- Hidden homeowner state (patience, real concern) lives only here and is read
-- by Edge Functions with the service role. Clients can read their own finished
-- knocks but never the live hidden state.

create table if not exists public.knocks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  industry        text not null,
  industry_label  text not null,
  role            text not null check (role in ('company', 'owner')),
  difficulty_picked text not null check (difficulty_picked in ('random', 'easy', 'medium', 'hard')),
  difficulty      text not null check (difficulty in ('easy', 'medium', 'hard')),
  persona         jsonb not null,          -- hidden until the scorecard
  patience        integer not null,        -- hidden, 0..100
  summary         text not null default '',-- rolling summary for long knocks
  turns           jsonb not null default '[]'::jsonb,
  status          text not null default 'live' check (status in ('live', 'ended', 'scored')),
  outcome         text check (outcome in ('win', 'loss')),
  ending          text,                    -- how the door ended, in plain words
  scorecard       jsonb,
  started_at      timestamptz not null default now(),
  ended_at        timestamptz
);

create index if not exists knocks_user_started_idx on public.knocks (user_id, started_at desc);

create table if not exists public.drill_results (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  industry    text not null,
  objection   text not null,
  answer      text not null,
  rating      text not null,
  created_at  timestamptz not null default now()
);

alter table public.knocks enable row level security;
alter table public.drill_results enable row level security;

-- Users may read their own rows. All writes go through Edge Functions
-- (service role), which keeps hidden state and limits server-side.
create policy "read own knocks" on public.knocks
  for select using (auth.uid() = user_id and status = 'scored');
create policy "read own drills" on public.drill_results
  for select using (auth.uid() = user_id);
