-- =========================================================
-- TRAEVOO · ficha técnica estructurada (clave: valor)
-- Ejecutar: node supabase/db.mjs details
-- =========================================================
alter table public.products
  add column if not exists details jsonb not null default '{}'::jsonb;
