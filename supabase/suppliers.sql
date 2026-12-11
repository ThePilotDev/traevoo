-- =========================================================
-- TRAEVOO · enlaces de proveedor por producto
-- Ejecutar: node supabase/db.mjs suppliers
-- =========================================================
alter table public.products
  add column if not exists links jsonb not null default '[]'::jsonb;
