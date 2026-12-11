-- =========================================================
-- TRAEVOO · abastecimiento por artículo
-- Ejecutar: node supabase/db.mjs fulfill
-- =========================================================
alter table public.orders
  add column if not exists fulfillment jsonb not null default '{}'::jsonb,
  add column if not exists invoice jsonb;

-- Actualiza una línea del pedido (compra, tracking, estado, incidencia).
create or replace function public.update_line(p_order text, p_item text, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  actual jsonb;
  nuevo jsonb;
  evento jsonb;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;

  actual := coalesce(o.fulfillment->p_item, '{}'::jsonb);
  nuevo := actual || p_patch;
  evento := jsonb_build_object('at', now(), 'status', nuevo->>'status', 'note', p_patch->>'note');

  nuevo := jsonb_set(nuevo, '{history}', coalesce(actual->'history', '[]'::jsonb) || evento);

  update public.orders
     set fulfillment = jsonb_set(coalesce(fulfillment, '{}'::jsonb), array[p_item], nuevo)
   where ref = p_order;

  insert into public.payment_audit (order_ref, actor, action, meta)
  values (p_order, coalesce(auth.uid()::text, 'admin'), 'linea_' || coalesce(p_patch->>'status', 'actualizada'),
          jsonb_build_object('item', p_item, 'patch', p_patch));

  return jsonb_build_object('ok', true, 'line', nuevo);
end;
$$;
revoke all on function public.update_line(text, text, jsonb) from public;
grant execute on function public.update_line(text, text, jsonb) to authenticated;

-- Factura / comprobante del pedido
create or replace function public.set_invoice(p_order text, p_invoice jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  update public.orders set invoice = p_invoice where ref = p_order;
  insert into public.payment_audit (order_ref, actor, action, meta)
  values (p_order, coalesce(auth.uid()::text, 'admin'), 'factura', p_invoice);
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.set_invoice(text, jsonb) from public;
grant execute on function public.set_invoice(text, jsonb) to authenticated;
