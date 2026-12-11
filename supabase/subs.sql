-- =========================================================
-- TRAEVOO · sustituciones autorizadas
-- Ejecutar: node supabase/db.mjs subs
-- =========================================================
alter table public.orders
  add column if not exists substitutions jsonb not null default '[]'::jsonb;

create or replace function public.propose_substitution(p_order text, p_item text, p_to text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  nueva jsonb;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;

  nueva := jsonb_build_object(
    'id', substr(md5(random()::text), 1, 10),
    'item', p_item,
    'to', p_to,
    'note', p_note,
    'status', 'propuesta',
    'at', now()
  );

  update public.orders set substitutions = coalesce(substitutions, '[]'::jsonb) || nueva where ref = p_order;
  insert into public.payment_audit (order_ref, actor, action, meta)
  values (p_order, coalesce(auth.uid()::text, 'admin'), 'sustitucion_propuesta', nueva);

  return jsonb_build_object('ok', true, 'substitution', nueva);
end;
$$;
revoke all on function public.propose_substitution(text, text, text, text) from public;
grant execute on function public.propose_substitution(text, text, text, text) to authenticated;

create or replace function public.respond_substitution(p_order text, p_id text, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  lista jsonb := '[]'::jsonb;
  elem jsonb;
  estado text := case when p_accept then 'aceptada' else 'rechazada' end;
begin
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;
  if o.user_id is not null and o.user_id <> auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'sin permisos');
  end if;

  for elem in select * from jsonb_array_elements(coalesce(o.substitutions, '[]'::jsonb)) loop
    if elem->>'id' = p_id then
      elem := jsonb_set(jsonb_set(elem, '{status}', to_jsonb(estado)), '{responded_at}', to_jsonb(now()));
    end if;
    lista := lista || elem;
  end loop;

  update public.orders set substitutions = lista where ref = p_order;
  insert into public.payment_audit (order_ref, actor, action, meta)
  values (p_order, coalesce(auth.uid()::text, 'cliente'), 'sustitucion_' || estado, jsonb_build_object('id', p_id));

  return jsonb_build_object('ok', true, 'status', estado);
end;
$$;
revoke all on function public.respond_substitution(text, text, boolean) from public;
grant execute on function public.respond_substitution(text, text, boolean) to authenticated;
