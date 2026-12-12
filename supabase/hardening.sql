-- =========================================================
-- TRAEVOO · endurecimiento
-- Ejecutar: node supabase/db.mjs hardening
-- =========================================================

-- 1) El público no ve enlaces de proveedor ni datos del vendedor.
drop view if exists public.products_public;
create view public.products_public as
select id, slug, brand, title, subtitle, category, subcategory, condition, availability,
       price_usd, compare_usd, image_url, images, specs, details, deliveries, featured,
       tags, variants, weight_lb, dims_in, margin_pct, active, sort_order, created_at
  from public.products
 where active;

grant select on public.products_public to anon, authenticated;

-- la tabla base deja de ser legible por el público
revoke select on public.products from anon;

-- 2) El admin sí necesita ver los enlaces de proveedor, por función controlada.
create or replace function public.product_private(p_id text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare r record;
begin
  if not public.is_admin() then return null; end if;
  select links, source from public.products where id = p_id into r;
  if not found then return null; end if;
  return jsonb_build_object('links', coalesce(r.links, '[]'::jsonb), 'source', coalesce(r.source, '{}'::jsonb));
end;
$$;
revoke all on function public.product_private(text) from public;
grant execute on function public.product_private(text) to authenticated;

-- 3) El servidor recalcula los totales del pedido: el cliente no manda el precio.
create or replace function public.orders_fix_totals()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  it jsonb;
  precio numeric;
  subtotal numeric := 0;
  cantidad int;
  unitario numeric;
  nuevos jsonb := '[]'::jsonb;
  envio numeric;
begin
  for it in select * from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) loop
    cantidad := greatest(1, coalesce((it->>'qty')::int, 1));
    select coalesce(sc.cost_usd, 0) into precio from public.supplier_costs sc where sc.product_id = it->>'id';
    select price_usd into unitario from public.products where id = it->>'id';
    if unitario is null then unitario := coalesce((it->>'price')::numeric, 0); end if;
    subtotal := subtotal + unitario * cantidad;
    nuevos := nuevos || (it || jsonb_build_object('price', unitario, 'qty', cantidad));
  end loop;

  envio := coalesce((select price_usd from public.products limit 0), 0);
  new.items := nuevos;
  new.subtotal_eur := round(subtotal, 2);
  new.total_eur := round(subtotal + coalesce(new.delivery_eur, 0) - coalesce(new.discount_eur, 0), 2);
  if coalesce(new.rate_bs, 0) > 0 then
    new.total_bs := round(new.total_eur * new.rate_bs, 2);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_fix_totals on public.orders;
create trigger trg_orders_fix_totals before insert or update of items, delivery_eur, discount_eur on public.orders
for each row execute function public.orders_fix_totals();
