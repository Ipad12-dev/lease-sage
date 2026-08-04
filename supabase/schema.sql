-- =============================================
-- LeaseSage database schema
-- Run this in the Supabase SQL Editor.
-- =============================================

-- Extensions
create extension if not exists "pgcrypto";

-- ---------- PROFILES ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  credits_remaining integer not null default 3,
  total_docs_analyzed integer not null default 0,
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

-- Trigger to auto-create a profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- DOCUMENTS ----------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  filename text not null,
  storage_path text not null,
  status text not null default 'pending', -- pending | processing | completed | failed
  error_message text,
  page_count integer,
  result_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_user_id_idx on public.documents (user_id);
create index if not exists documents_created_at_idx on public.documents (created_at desc);

-- ---------- TRANSACTIONS ----------
-- One row per Paystack transaction that affects credits
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reference text unique not null,
  paystack_id text,
  amount integer not null,          -- amount paid in kobo
  currency text not null default 'NGN',
  credits_added integer not null default 0,
  status text not null default 'pending', -- pending | success | failed
  event text,                        -- e.g. charge.success
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_id_idx on public.transactions (user_id);

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.transactions enable row level security;

-- Profiles: users manage their own
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Documents: users manage their own
drop policy if exists "documents_select_own" on public.documents;
create policy "documents_select_own"
  on public.documents for select
  using (auth.uid() = user_id);

drop policy if exists "documents_insert_own" on public.documents;
create policy "documents_insert_own"
  on public.documents for insert
  with check (auth.uid() = user_id);

drop policy if exists "documents_update_own" on public.documents;
create policy "documents_update_own"
  on public.documents for update
  using (auth.uid() = user_id);

drop policy if exists "documents_delete_own" on public.documents;
create policy "documents_delete_own"
  on public.documents for delete
  using (auth.uid() = user_id);

-- Transactions: users read their own
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  using (auth.uid() = user_id);

-- ---------- FUNCTIONS ----------
-- Adds credits to a user's balance (called by the Paystack webhook via service role)
create or replace function public.add_credits(p_user_id uuid, p_amount integer)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  v_balance integer;
begin
  insert into public.profiles (id, email, credits_remaining)
  values (p_user_id, (select email from auth.users where id = p_user_id), 0)
  on conflict (id) do nothing;

  update public.profiles
  set credits_remaining = credits_remaining + p_amount
  where id = p_user_id;

  select credits_remaining into v_balance from public.profiles where id = p_user_id;
  return v_balance;
end;
$$;
