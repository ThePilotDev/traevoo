-- =========================================================
-- TRAEVOO · carrito por usuario (sincroniza entre dispositivos)
-- Ejecutar: node supabase/db.mjs carts
-- =========================================================
create table if not exists public.carts (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  items      jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.carts enable row level security;
drop policy if exists "carts_own" on public.carts;
create policy "carts_own" on public.carts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.carts to authenticated;
