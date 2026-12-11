-- =========================================================
-- TRAEVOO · origen del producto (proveedor, ids, vendedor)
-- Ejecutar: node supabase/db.mjs source
-- =========================================================
alter table public.products
  add column if not exists source jsonb not null default '{}'::jsonb;
