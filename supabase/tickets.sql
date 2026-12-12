-- =========================================================
-- TRAEVOO · tickets de soporte
-- Ejecutar: node supabase/db.mjs tickets
-- =========================================================
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  order_ref text,
  subject text not null,
  message text not null,
  status text not null default 'abierto',
  priority text not null default 'normal',
  reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tickets_status_idx on public.tickets (status, created_at desc);
create index if not exists tickets_user_idx on public.tickets (user_id, created_at desc);

alter table public.tickets enable row level security;

drop policy if exists "tickets_insert_any" on public.tickets;
create policy "tickets_insert_any" on public.tickets for insert with check (true);

drop policy if exists "tickets_read_own" on public.tickets;
create policy "tickets_read_own" on public.tickets for select
  using (user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "tickets_admin" on public.tickets;
create policy "tickets_admin" on public.tickets for all using (public.is_admin()) with check (public.is_admin());

grant select, insert, update on public.tickets to anon, authenticated;

-- número legible tipo TKT-XXXXX
create or replace function public.ticket_ref()
returns text language sql as $$
  select 'TKT-' || upper(substr(md5(random()::text), 1, 5))
$$;
