-- =========================================================
-- TRAEVOO · admin puede leer todos los pedidos (métricas)
-- Ejecutar: node supabase/db.mjs ordersadmin
-- =========================================================
drop policy if exists "orders_read_admin" on public.orders;
create policy "orders_read_admin" on public.orders
  for select using (public.is_admin());
