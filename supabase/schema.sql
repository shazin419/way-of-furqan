-- Way of Furqan — Supabase Schema & Row Level Security (RLS)
-- Run this in Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- 1. User profiles with strict role constraint
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  email text unique,
  role text not null default 'student'
    check (role in ('student', 'parent', 'mentor', 'staff', 'admin', 'super_admin')),
  full_name text not null default '',
  whatsapp_number text,
  status text not null default 'active'
    check (status in ('active', 'suspended', 'pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Verified payments table (written strictly by service_role webhook)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  provider_payment_id text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  status text not null check (status in ('captured', 'failed', 'refunded')),
  whatsapp_number text,
  whatsapp_message_id text,
  created_at timestamptz not null default now()
);

-- 3. Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 4. Helper function to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'active'
      and role in ('admin', 'super_admin')
  );
$$;

-- 5. Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.payments enable row level security;

-- Profiles policies
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

-- Only admins (or service_role) can modify roles/profiles.
-- Regular users cannot escalate their own role.
drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can insert profiles" on public.profiles;
create policy "Admins can insert profiles"
  on public.profiles
  for insert
  to authenticated
  with check (public.is_admin());

-- Payments policies (read own or admin; inserts happen only via service_role Edge Function)
drop policy if exists "Users read own payments" on public.payments;
create policy "Users read own payments"
  on public.payments
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- Index for fast username & email lookups
create index if not exists idx_profiles_username on public.profiles (username);
create index if not exists idx_profiles_email on public.profiles (email);
create index if not exists idx_payments_user_id on public.payments (user_id);
