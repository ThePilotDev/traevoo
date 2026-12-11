-- =========================================================
-- TRAEVOO · pagos: referencia, verificación y auditoría
-- Ejecutar: node supabase/db.mjs pagos
-- =========================================================
alter table public.orders
  add column if not exists payment_ref jsonb,
  add column if not exists paid_at timestamptz,
  add column if not exists verified_by text;

create unique index if not exists orders_payment_ref_uidx
  on public.orders ((payment_ref->>'reference'))
  where payment_ref is not null;

create table if not exists public.payment_audit (
  id bigserial primary key,
  order_ref text not null,
  at timestamptz not null default now(),
  actor text,
  action text not null,
  amount numeric,
  reference text,
  meta jsonb not null default '{}'::jsonb
);
create index if not exists payment_audit_ref_idx on public.payment_audit (order_ref, at desc);
alter table public.payment_audit enable row level security;
drop policy if exists "payment_audit_admin" on public.payment_audit;
create policy "payment_audit_admin" on public.payment_audit for all using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.payment_audit to authenticated;
grant usage, select on sequence public.payment_audit_id_seq to authenticated;

create table if not exists public.payment_events (
  id text primary key,
  at timestamptz not null default now(),
  type text,
  order_ref text,
  payload jsonb not null default '{}'::jsonb
);
alter table public.payment_events enable row level security;
drop policy if exists "payment_events_admin" on public.payment_events;
create policy "payment_events_admin" on public.payment_events for all using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.payment_events to authenticated;

-- El cliente registra su referencia de pago.
create or replace function public.submit_payment(p_order text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  o record;
  v_ref text := nullif(p_data->>'reference', '');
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
    values (p_order, 'cliente', 'rechazado_reutilizada', nullif(p_data->>'amount','')::numeric, v_ref, p_data);
    return jsonb_build_object('ok', false, 'error', 'referencia ya usada');
  end if;

  update public.orders
     set payment_ref = p_data,
         payment_status = 'pendiente'
   where ref = p_order;

  insert into public.payment_audit (order_ref, actor, action, amount, reference, meta)
  values (p_order, 'cliente', 'referencia_enviada', nullif(p_data->>'amount','')::numeric, v_ref, p_data);

  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.submit_payment(text, jsonb) from public;
grant execute on function public.submit_payment(text, jsonb) to anon, authenticated;

-- El admin confirma o rechaza el pago.
create or replace function public.review_payment(p_order text, p_action text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare o record;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;

  if p_action = 'confirmar' then
    update public.orders set payment_status = 'confirmado', paid_at = now(), verified_by = auth.uid()::text where ref = p_order;
  elsif p_action = 'rechazar' then
    update public.orders set payment_status = 'rechazado' where ref = p_order;
  else
    return jsonb_build_object('ok', false, 'error', 'acción no válida');
  end if;

  insert into public.payment_audit (order_ref, actor, action, amount, reference, meta)
  values (p_order, coalesce(auth.uid()::text, 'admin'), p_action, o.total_eur, o.payment_ref->>'reference', jsonb_build_object('note', p_note));

  return jsonb_build_object('ok', true, 'status', p_action);
end;
$$;
revoke all on function public.review_payment(text, text, text) from public;
grant execute on function public.review_payment(text, text, text) to authenticated;
