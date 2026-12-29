-- Run in Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.

-- Cloud copy of each user's business data
create table if not exists public.workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Subscription records. Only the server (service role key) may write these.
create table if not exists public.billing (
  user_id uuid primary key references auth.users (id) on delete cascade,
  customer_code text,
  subscription_code text,
  status text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

-- For tables that already existed
alter table public.billing add column if not exists customer_code text;
alter table public.billing add column if not exists subscription_code text;
alter table public.billing add column if not exists status text;
alter table public.billing add column if not exists current_period_end timestamptz;
alter table public.billing add column if not exists updated_at timestamptz not null default now();
create unique index if not exists billing_user_id_key on public.billing (user_id);

alter table public.workspaces enable row level security;
alter table public.billing enable row level security;

drop policy if exists "own workspace read" on public.workspaces;
create policy "own workspace read" on public.workspaces for select to authenticated using (auth.uid() = user_id);
drop policy if exists "own workspace add" on public.workspaces;
create policy "own workspace add" on public.workspaces for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "own workspace change" on public.workspaces;
create policy "own workspace change" on public.workspaces for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Remove every old rule on billing, so nobody can give themselves Pro
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'billing' loop
    execute format('drop policy %I on public.billing', p.policyname);
  end loop;
end $$;
create policy "own billing read" on public.billing for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete on public.billing from anon, authenticated;

-- Check the result: billing should show only "own billing read"
select tablename, policyname, cmd from pg_policies where schemaname = 'public' and tablename in ('billing', 'workspaces') order by 1, 2;
