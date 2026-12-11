-- =========================================================
-- TRAEVOO · precios en dólares (renombra columnas)
-- Ejecutar: node supabase/db.mjs usd
-- =========================================================

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='products' and column_name='price_eur') then
    alter table public.products rename column price_eur to price_usd;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='products' and column_name='compare_eur') then
    alter table public.products rename column compare_eur to compare_usd;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='supplier_costs' and column_name='cost_eur') then
    alter table public.supplier_costs rename column cost_eur to cost_usd;
  end if;
end $$;
