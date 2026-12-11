-- =========================================================
-- TRAEVOO · costos: peso, margen e historial
-- Ejecutar: node supabase/db.mjs costs
-- =========================================================
alter table public.products
  add column if not exists weight_lb numeric,
  add column if not exists dims_in jsonb,
  add column if not exists margin_pct numeric;

alter table public.supplier_costs
  add column if not exists breakdown jsonb not null default '{}'::jsonb;

create table if not exists public.price_history (
  id bigserial primary key,
  product_id text not null,
  at timestamptz not null default now(),
  cost_usd numeric,
  price_usd numeric,
  margin numeric,
  rate_bs numeric,
  source text
);
create index if not exists price_history_product_idx on public.price_history (product_id, at desc);
alter table public.price_history enable row level security;
drop policy if exists "history_admin" on public.price_history;
create policy "history_admin" on public.price_history for all using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.price_history to authenticated;
grant usage, select on sequence public.price_history_id_seq to authenticated;
