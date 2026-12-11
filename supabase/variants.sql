-- =========================================================
-- TRAEVOO · variantes de producto (color, talla, condición…)
-- Ejecutar: node supabase/db.mjs variants
-- =========================================================
alter table public.products
  add column if not exists variants jsonb not null default '[]'::jsonb;
