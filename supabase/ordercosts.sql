-- =========================================================
-- TRAEVOO · costo definitivo por pedido (solo admin)
-- Ejecutar: node supabase/db.mjs ordercosts
-- =========================================================
create table if not exists public.order_costs (
  id bigserial primary key,
  order_ref text not null,
  product_id text,
  cost_usd numeric,
  price_usd numeric,
  margin numeric,
  at timestamptz not null default now()
);
create index if not exists order_costs_ref_idx on public.order_costs (order_ref);
alter table public.order_costs enable row level security;
drop policy if exists "order_costs_admin" on public.order_costs;
create policy "order_costs_admin" on public.order_costs for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.record_order_costs(p_ref text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if p_ref is null or length(p_ref) < 4 then return; end if;
  insert into public.order_costs (order_ref, product_id, cost_usd, price_usd, margin)
  select o.ref,
         item->>'id',
         sc.cost_usd,
         nullif(item->>'price', '')::numeric,
         case when sc.cost_usd > 0 and nullif(item->>'price','')::numeric > 0
              then round((nullif(item->>'price','')::numeric - sc.cost_usd) / nullif(item->>'price','')::numeric, 4)
              else null end
    from public.orders o
    cross join lateral jsonb_array_elements(o.items) as item
    left join public.supplier_costs sc on sc.product_id = item->>'id'
   where o.ref = p_ref
     and not exists (select 1 from public.order_costs c where c.order_ref = o.ref and c.product_id = item->>'id');
end;
$$;

revoke all on function public.record_order_costs(text) from public;
grant execute on function public.record_order_costs(text) to anon, authenticated;
