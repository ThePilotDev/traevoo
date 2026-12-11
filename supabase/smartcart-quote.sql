-- =========================================================
-- TRAEVOO · SmartCart: solo descuenta en piezas elegibles
-- Ejecutar: node supabase/db.mjs smartcart
-- =========================================================
create or replace function public.smartcart_quote(p_items jsonb, p_pct numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  deseo numeric := coalesce(p_pct, 0) / 100.0;
  margen numeric := 0.06;
  fila record;
  costo numeric;
  permitido numeric;
  elegibles jsonb := '[]'::jsonb;
  base_elegible numeric := 0;
begin
  select coalesce((value->>'minMargin')::numeric, 0.06) into margen
    from public.app_settings where key = 'smartcart';
  if margen is null then margen := 0.06; end if;

  if deseo <= 0 then
    return jsonb_build_object('pct', 0, 'usd', 0, 'capped', false, 'eligible', '[]'::jsonb);
  end if;

  for fila in
    select (item->>'id') as id,
           nullif(item->>'price','')::numeric as price,
           coalesce((item->>'qty')::int, 1) as qty
      from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as item
  loop
    if fila.price is null or fila.price <= 0 then continue; end if;

    select sc.cost_usd into costo from public.supplier_costs sc where sc.product_id = fila.id;
    if costo is null or costo <= 0 then continue; end if;

    permitido := 1 - (costo * (1 + margen)) / fila.price;
    if permitido >= deseo then
      elegibles := elegibles || to_jsonb(fila.id);
      base_elegible := base_elegible + fila.price * fila.qty;
    end if;
  end loop;

  if jsonb_array_length(elegibles) = 0 then
    return jsonb_build_object('pct', 0, 'usd', 0, 'capped', true, 'eligible', elegibles);
  end if;

  return jsonb_build_object(
    'pct', round(deseo * 100, 2),
    'usd', round(base_elegible * deseo, 2),
    'capped', false,
    'eligible', elegibles
  );
end;
$$;

revoke all on function public.smartcart_quote(jsonb, numeric) from public;
grant execute on function public.smartcart_quote(jsonb, numeric) to anon, authenticated;
