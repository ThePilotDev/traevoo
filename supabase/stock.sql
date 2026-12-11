-- =========================================================
-- TRAEVOO · stock por variante
-- Descuenta de forma atómica y marca agotada al llegar a 0.
-- Ejecutar: node supabase/db.mjs stock
-- =========================================================

create or replace function public.decrement_variant_stock(p_product_id text, p_variant_id text, p_qty int)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  updated jsonb;
begin
  if p_qty is null or p_qty < 1 then
    return jsonb_build_object('ok', false, 'error', 'cantidad no válida');
  end if;

  update public.products p
     set variants = (
       select jsonb_agg(
         case
           when elem->>'id' = p_variant_id and (elem ? 'stock') and (elem->>'stock') is not null then
             jsonb_set(
               jsonb_set(
                 elem,
                 '{stock}',
                 to_jsonb(greatest(0, coalesce((elem->>'stock')::int, 0) - p_qty))
               ),
               '{active}',
               to_jsonb(greatest(0, coalesce((elem->>'stock')::int, 0) - p_qty) > 0)
             )
           else elem
         end
       )
       from jsonb_array_elements(p.variants) elem
     )
   where p.id = p_product_id
     and exists (
       select 1 from jsonb_array_elements(p.variants) e
        where e->>'id' = p_variant_id
     )
  returning variants into updated;

  if updated is null then
    return jsonb_build_object('ok', false, 'error', 'variante no encontrada');
  end if;

  return jsonb_build_object('ok', true, 'variants', updated);
end;
$$;

revoke all on function public.decrement_variant_stock(text, text, int) from public;
grant execute on function public.decrement_variant_stock(text, text, int) to anon, authenticated;
