-- =========================================================
-- TRAEVOO · ajustes financieros
-- Ejecutar: node supabase/db.mjs finance
-- =========================================================

-- margen por categoría
create table if not exists public.category_settings (
  category   text primary key,
  margin_pct numeric not null default 10,
  updated_at timestamptz not null default now()
);

insert into public.category_settings (category, margin_pct) values
  ('Audio', 10), ('Calzado', 10), ('Relojes', 10), ('Fotografía', 10),
  ('Moda', 10), ('Tecnología', 10), ('Hogar', 10), ('Coleccionables', 10)
on conflict (category) do nothing;

alter table public.category_settings enable row level security;
drop policy if exists "cat_settings_read" on public.category_settings;
create policy "cat_settings_read" on public.category_settings for select using (true);
drop policy if exists "cat_settings_admin" on public.category_settings;
create policy "cat_settings_admin" on public.category_settings for all using (public.is_admin()) with check (public.is_admin());
grant select on public.category_settings to anon, authenticated;

-- ajustes generales
create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (key, value) values
  ('min_order_profit', '8'::jsonb),
  ('min_profit_item', '5'::jsonb)
on conflict (key) do nothing;

alter table public.app_settings enable row level security;
drop policy if exists "app_settings_read" on public.app_settings;
create policy "app_settings_read" on public.app_settings for select using (true);
drop policy if exists "app_settings_admin" on public.app_settings;
create policy "app_settings_admin" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());
grant select on public.app_settings to anon, authenticated;

-- historial de tasas
create table if not exists public.rate_history (
  id bigserial primary key,
  at timestamptz not null default now(),
  bcv numeric,
  usdt numeric,
  source text
);
create index if not exists rate_history_at_idx on public.rate_history (at desc);
alter table public.rate_history enable row level security;
drop policy if exists "rates_insert_any" on public.rate_history;
create policy "rates_insert_any" on public.rate_history for insert with check (true);
drop policy if exists "rates_read_admin" on public.rate_history;
create policy "rates_read_admin" on public.rate_history for select using (public.is_admin());
grant insert on public.rate_history to anon, authenticated;
grant select on public.rate_history to authenticated;
grant usage, select on sequence public.rate_history_id_seq to anon, authenticated;

-- ¿el pedido alcanza el beneficio mínimo? (no revela costos, solo sí/no)
create or replace function public.order_profit_ok(p_items jsonb)
returns boolean language plpgsql security definer set search_path = public
as $$
declare
  total numeric;
  minimo numeric;
begin
  select coalesce(sum(
    ((item->>'price')::numeric - coalesce(sc.cost_usd, (item->>'price')::numeric)) * coalesce((item->>'qty')::int, 1)
  ), 0)
  into total
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as item
  left join public.supplier_costs sc on sc.product_id = item->>'id';

  select coalesce((value)::text::numeric, 8) into minimo from public.app_settings where key = 'min_order_profit';
  return total >= coalesce(minimo, 8);
end;
$$;

revoke all on function public.order_profit_ok(jsonb) from public;
grant execute on function public.order_profit_ok(jsonb) to anon, authenticated;
