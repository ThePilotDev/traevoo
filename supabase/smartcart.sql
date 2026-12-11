-- =========================================================
-- TRAEVOO · SmartCart: descuento con margen protegido
-- Ejecutar: node supabase/db.mjs smartcart
-- =========================================================

alter table public.orders add column if not exists smartcart_usd numeric not null default 0;

insert into public.app_settings (key, value) values
  ('smartcart', '{"enabled":true,"tiers":[{"min":150,"off":3},{"min":300,"off":5},{"min":500,"off":8}],"volume":[{"qty":2,"off":2},{"qty":3,"off":3}],"maxOff":10,"minMargin":0.06}'::jsonb)
on conflict (key) do nothing;

-- Devuelve el porcentaje permitido: el menor entre el pedido y el que
-- mantiene el margen mínimo de CADA producto (nunca negativo).
create or replace function public.smartcart_quote(p_items jsonb, p_pct numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  total numeric := 0;
  tope numeric := 100;
  margen numeric := 0.06;
  fila record;
  precio numeric;
  costo numeric;
  permitido numeric;
  final numeric;
begin
  select coalesce((value->>'minMargin')::numeric, 0.06) into margen
    from public.app_settings where key = 'smartcart';
  if margen is null then margen := 0.06; end if;

  for fila in
    select (item->>'id') as id,
           nullif(item->>'price','')::numeric as price,
           coalesce((item->>'qty')::int, 1) as qty
      from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as item
  loop
    if fila.price is null or fila.price <= 0 then continue; end if;
    total := total + fila.price * fila.qty;

    select sc.cost_usd into costo from public.supplier_costs sc where sc.product_id = fila.id;
    if costo is null or costo <= 0 then continue; end if;

    -- precio*(1-d) >= costo*(1+margen)  =>  d <= 1 - costo*(1+margen)/precio
    permitido := 1 - (costo * (1 + margen)) / fila.price;
    if permitido < tope then tope := permitido; end if;
  end loop;

  final := least(coalesce(p_pct, 0) / 100.0, greatest(tope, 0));
  if total <= 0 then final := 0; end if;

  return jsonb_build_object(
    'pct', round(final * 100, 2),
    'usd', round(total * final, 2),
    'capped', (coalesce(p_pct,0) / 100.0) > final
  );
end;
$$;

revoke all on function public.smartcart_quote(jsonb, numeric) from public;
grant execute on function public.smartcart_quote(jsonb, numeric) to anon, authenticated;

-- Devolución parcial proporcional (usa el descuento real del pedido)
create or replace function public.refund_share(p_order_ref text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  subtotal numeric := 0;
  objetivo numeric := 0;
  fila record;
begin
  select * into o from public.orders where ref = p_order_ref;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;

  select coalesce(sum(nullif(item->>'price','')::numeric * coalesce((item->>'qty')::int,1)), 0)
    into subtotal from jsonb_array_elements(o.items) as item;

  for fila in
    select (item->>'id') as id, nullif(item->>'price','')::numeric as price, coalesce((item->>'qty')::int,1) as qty
      from jsonb_array_elements(o.items) as item
     where item->>'id' in (select jsonb_array_elements_text(coalesce(p_items,'[]'::jsonb)))
  loop
    objetivo := objetivo + fila.price * fila.qty;
  end loop;

  if subtotal <= 0 then return jsonb_build_object('ok', false, 'error', 'pedido sin importe'); end if;

  return jsonb_build_object(
    'ok', true,
    'ratio', round(objetivo / subtotal, 6),
    'refund_usd', round((o.total_eur - coalesce(o.smartcart_usd,0)) * (objetivo / subtotal) + coalesce(o.smartcart_usd,0) * (objetivo / subtotal), 2)
  );
end;
$$;

revoke all on function public.refund_share(text, jsonb) from public;
grant execute on function public.refund_share(text, jsonb) to authenticated;
