-- =========================================================
-- TRAEVOO · reglas de pago: incompleto, excedente y stock
-- Ejecutar: node supabase/db.mjs pagosreglas
-- =========================================================

-- Reemplaza submit_payment añadiendo el control de monto.
create or replace function public.submit_payment(p_order text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  v_ref text := nullif(p_data->>'reference', '');
  v_amount numeric := nullif(p_data->>'amount', '')::numeric;
  v_total numeric;
  v_tol numeric;
  v_verdict text := 'exacto';
  v_diff numeric := 0;
  dup integer;
begin
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;
  if o.payment_status = 'confirmado' then return jsonb_build_object('ok', false, 'error', 'ya confirmado'); end if;
  if v_ref is null then return jsonb_build_object('ok', false, 'error', 'falta la referencia'); end if;

  select count(*) into dup from public.orders o2
   where o2.ref <> p_order and o2.payment_ref->>'reference' = v_ref;
  if dup > 0 then
    insert into public.payment_audit (order_ref, actor, action, amount, reference, meta)
    values (p_order, 'cliente', 'rechazado_reutilizada', v_amount, v_ref, p_data);
    return jsonb_build_object('ok', false, 'error', 'referencia ya usada');
  end if;

  v_total := coalesce(o.total_bs, 0);
  v_tol := round(v_total * 0.01, 2);
  if v_total > 0 and v_amount is not null then
    v_diff := round(v_amount - v_total, 2);
    if v_amount < v_total - v_tol then v_verdict := 'incompleto';
    elsif v_amount > v_total + v_tol then v_verdict := 'excedente';
    end if;
  end if;

  if v_verdict = 'incompleto' then
    insert into public.payment_audit (order_ref, actor, action, amount, reference, meta)
    values (p_order, 'cliente', 'monto_incompleto', v_amount, v_ref, jsonb_build_object('falta', abs(v_diff)));
    return jsonb_build_object('ok', false, 'error', 'monto incompleto', 'expected', v_total, 'received', v_amount, 'missing', abs(v_diff));
  end if;

  update public.orders
     set payment_ref = p_data || jsonb_build_object('verdict', v_verdict, 'difference', v_diff, 'expected', v_total),
         payment_status = 'pendiente'
   where ref = p_order;

  insert into public.payment_audit (order_ref, actor, action, amount, reference, meta)
  values (p_order, 'cliente', case when v_verdict = 'excedente' then 'referencia_excedente' else 'referencia_enviada' end,
          v_amount, v_ref, jsonb_build_object('difference', v_diff, 'expected', v_total));

  return jsonb_build_object('ok', true, 'verdict', v_verdict, 'difference', v_diff, 'expected', v_total);
end;
$$;
revoke all on function public.submit_payment(text, jsonb) from public;
grant execute on function public.submit_payment(text, jsonb) to anon, authenticated;

-- Revisión con verificación de stock (y opción de forzar).
drop function if exists public.review_payment(text, text, text);
create or replace function public.review_payment(p_order text, p_action text, p_note text default null, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  faltantes jsonb := '[]'::jsonb;
  it jsonb;
  prod record;
  vari jsonb;
  vqty int;
  vstock int;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;

  if p_action = 'confirmar' and not p_force then
    for it in select * from jsonb_array_elements(o.items) loop
      vqty := coalesce((it->>'qty')::int, 1);
      select * into prod from public.products where id = it->>'id';
      if not found or not prod.active then
        faltantes := faltantes || jsonb_build_object('item', it->>'title', 'motivo', 'no disponible');
      elsif it->>'variantId' is not null then
        select v into vari from jsonb_array_elements(prod.variants) v where v->>'id' = it->>'variantId';
        if vari is not null and vari ? 'stock' and (vari->>'stock') is not null then
          vstock := coalesce((vari->>'stock')::int, 0);
          if vstock < vqty then
            faltantes := faltantes || jsonb_build_object('item', it->>'title', 'motivo', 'stock ' || vstock || ' de ' || vqty);
          end if;
        end if;
      end if;
    end loop;

    if jsonb_array_length(faltantes) > 0 then
      return jsonb_build_object('ok', false, 'error', 'sin stock', 'faltantes', faltantes);
    end if;
  end if;

  if p_action = 'confirmar' then
    update public.orders set payment_status = 'confirmado', paid_at = now(), verified_by = auth.uid()::text where ref = p_order;
  elsif p_action = 'rechazar' then
    update public.orders set payment_status = 'rechazado' where ref = p_order;
  else
    return jsonb_build_object('ok', false, 'error', 'acción no válida');
  end if;

  insert into public.payment_audit (order_ref, actor, action, amount, reference, meta)
  values (p_order, coalesce(auth.uid()::text, 'admin'), p_action, o.total_eur, o.payment_ref->>'reference',
          jsonb_build_object('note', p_note, 'forced', p_force));

  return jsonb_build_object('ok', true, 'status', p_action, 'forced', p_force);
end;
$$;
revoke all on function public.review_payment(text, text, text, boolean) from public;
grant execute on function public.review_payment(text, text, text, boolean) to authenticated;
