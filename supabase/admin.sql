-- =========================================================
-- TRAEVOO · administración: roles, reembolsos y auditoría
-- Ejecutar: node supabase/db.mjs admin
-- =========================================================

-- el admin puede leer todos los perfiles
drop policy if exists "profiles_admin_read" on public.profiles;
create policy "profiles_admin_read" on public.profiles for select using (public.is_admin());

-- estados de pago: se añade reembolsado
alter table public.orders drop constraint if exists orders_payment_status_chk;
alter table public.orders add constraint orders_payment_status_chk
  check (payment_status in ('pendiente', 'confirmado', 'rechazado', 'reembolsado'));

-- auditoría general
create table if not exists public.admin_audit (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text,
  action text not null,
  target text,
  meta jsonb not null default '{}'::jsonb
);
create index if not exists admin_audit_at_idx on public.admin_audit (at desc);
alter table public.admin_audit enable row level security;
drop policy if exists "admin_audit_admin" on public.admin_audit;
create policy "admin_audit_admin" on public.admin_audit for all using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.admin_audit to authenticated;
grant usage, select on sequence public.admin_audit_id_seq to authenticated, service_role;

-- cambiar rol de un usuario
create or replace function public.set_role(p_user uuid, p_role text)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  if p_role not in ('customer', 'support', 'admin') then return jsonb_build_object('ok', false, 'error', 'rol no válido'); end if;

  delete from public.user_roles where user_id = p_user;
  insert into public.user_roles (user_id, role) values (p_user, p_role);

  insert into public.admin_audit (actor, action, target, meta)
  values (auth.uid()::text, 'rol_cambiado', p_user::text, jsonb_build_object('role', p_role));

  return jsonb_build_object('ok', true, 'role', p_role);
end;
$$;
revoke all on function public.set_role(uuid, text) from public;
grant execute on function public.set_role(uuid, text) to authenticated;

-- reembolso total (o parcial con importe)
create or replace function public.refund_order(p_order text, p_amount numeric default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare o record; importe numeric;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'sin permisos'); end if;
  select * into o from public.orders where ref = p_order;
  if not found then return jsonb_build_object('ok', false, 'error', 'pedido no encontrado'); end if;
  if o.payment_status <> 'confirmado' then return jsonb_build_object('ok', false, 'error', 'el pago no está confirmado'); end if;

  importe := coalesce(p_amount, o.total_eur);

  update public.orders set payment_status = 'reembolsado' where ref = p_order;

  insert into public.payment_audit (order_ref, actor, action, amount, meta)
  values (p_order, auth.uid()::text, 'reembolso', importe, jsonb_build_object('note', p_note));

  insert into public.admin_audit (actor, action, target, meta)
  values (auth.uid()::text, 'reembolso', p_order, jsonb_build_object('amount', importe, 'note', p_note));

  return jsonb_build_object('ok', true, 'amount', importe);
end;
$$;
revoke all on function public.refund_order(text, numeric, text) from public;
grant execute on function public.refund_order(text, numeric, text) to authenticated;
