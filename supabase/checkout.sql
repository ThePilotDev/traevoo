-- =========================================================
-- TRAEVOO · checkout: estado de pago e idempotencia
-- Ejecutar: node supabase/db.mjs checkout
-- =========================================================
alter table public.orders
  add column if not exists payment_status text not null default 'pendiente';

do $$
begin
  alter table public.orders drop constraint if exists orders_payment_status_chk;
  alter table public.orders add constraint orders_payment_status_chk
    check (payment_status in ('pendiente', 'confirmado', 'rechazado'));
end $$;

-- una referencia no puede repetirse
create unique index if not exists orders_ref_uidx on public.orders (ref);

-- pedidos creados desde la misma sesión y carrito en menos de un minuto:
-- el cliente lo evita; esta función permite al admin revisar duplicados.
create or replace function public.duplicate_orders()
returns table (ref text, at timestamptz, total numeric, email text)
language sql security definer set search_path = public as $$
  select o.ref, o.created_at, o.total_eur, coalesce(o.customer->>'email', '')
    from public.orders o
    join public.orders d
      on d.customer->>'email' = o.customer->>'email'
     and d.ref <> o.ref
     and abs(extract(epoch from (d.created_at - o.created_at))) < 120
     and d.total_eur = o.total_eur
   group by o.ref, o.created_at, o.total_eur, o.customer
   order by o.created_at desc;
$$;
revoke all on function public.duplicate_orders() from public;
grant execute on function public.duplicate_orders() to authenticated;
