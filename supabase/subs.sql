-- =========================================================
-- TRAEVOO · subcategorías
-- Ejecutar: node supabase/db.mjs subs
-- =========================================================
alter table public.products
  add column if not exists subcategory text;
