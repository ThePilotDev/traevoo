-- =========================================================
-- TRAEVOO · operación: storage, errores, cola y cron
-- Ejecutar: node supabase/db.mjs ops
-- =========================================================

-- ---------- Storage: imágenes de producto (público) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880;

-- ---------- Storage: backups (privado) ----------
insert into storage.buckets (id, name, public)
values ('backups', 'backups', false)
on conflict (id) do nothing;

drop policy if exists "products_images_public_read" on storage.objects;
create policy "products_images_public_read" on storage.objects
  for select using (bucket_id = 'products');

drop policy if exists "products_images_admin_write" on storage.objects;
create policy "products_images_admin_write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());

drop policy if exists "products_images_admin_update" on storage.objects;
create policy "products_images_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'products' and public.is_admin());

drop policy if exists "products_images_admin_delete" on storage.objects;
create policy "products_images_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());

-- ---------- Errores del cliente ----------
create table if not exists public.client_errors (
  id         bigserial primary key,
  message    text not null,
  stack      text,
  url        text,
  ua         text,
  created_at timestamptz not null default now()
);

create index if not exists client_errors_created_idx on public.client_errors (created_at desc);

alter table public.client_errors enable row level security;

drop policy if exists "errors_insert_any" on public.client_errors;
create policy "errors_insert_any" on public.client_errors
  for insert with check (true);

drop policy if exists "errors_read_admin" on public.client_errors;
create policy "errors_read_admin" on public.client_errors
  for select using (public.is_admin());

-- ---------- Cola de trabajos ----------
create table if not exists public.jobs (
  id         bigserial primary key,
  kind       text not null,
  payload    jsonb not null default '{}'::jsonb,
  status     text not null default 'pending'
             check (status in ('pending','running','done','failed')),
  attempts   int not null default 0,
  run_at     timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists jobs_pending_idx on public.jobs (status, run_at);

alter table public.jobs enable row level security;

drop policy if exists "jobs_admin_all" on public.jobs;
create policy "jobs_admin_all" on public.jobs
  for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.enqueue_job(p_kind text, p_payload jsonb default '{}'::jsonb, p_delay interval default interval '0')
returns bigint
language sql security definer set search_path = public
as $$
  insert into public.jobs (kind, payload, run_at)
  values (p_kind, coalesce(p_payload, '{}'::jsonb), now() + coalesce(p_delay, interval '0'))
  returning id;
$$;

revoke all on function public.enqueue_job(text, jsonb, interval) from public;
grant execute on function public.enqueue_job(text, jsonb, interval) to authenticated;

-- Toma trabajos pendientes y los marca en ejecución (un solo worker)
create or replace function public.claim_jobs(p_limit int default 10)
returns setof public.jobs
language plpgsql security definer set search_path = public
as $$
begin
  return query
  update public.jobs j
     set status = 'running', attempts = j.attempts + 1, updated_at = now()
   where j.id in (
     select id from public.jobs
      where status = 'pending' and run_at <= now()
      order by run_at
      limit least(coalesce(p_limit, 10), 50)
      for update skip locked
   )
   returning j.*;
end;
$$;

revoke all on function public.claim_jobs(int) from public;
grant execute on function public.claim_jobs(int) to service_role;

-- ---------- Salud del sistema (solo admin) ----------
create or replace function public.health()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'no autorizado';
  end if;

  select jsonb_build_object(
    'products', (select count(*) from public.products where active),
    'orders_today', (select count(*) from public.orders where created_at >= current_date),
    'orders_pending', (select count(*) from public.orders where status = 'recibido'),
    'requests_new', (select count(*) from public.requests where status = 'nueva'),
    'jobs_pending', (select count(*) from public.jobs where status = 'pending'),
    'errors_24h', (select count(*) from public.client_errors where created_at > now() - interval '24 hours'),
    'last_error', (select max(created_at) from public.client_errors)
  ) into result;

  return result;
end;
$$;

revoke all on function public.health() from public;
grant execute on function public.health() to authenticated;

-- ---------- Tareas programadas (pg_cron) ----------
create extension if not exists pg_cron;

-- Limpieza diaria a las 04:00 UTC
select cron.unschedule('traevoo_cleanup')
where exists (select 1 from cron.job where jobname = 'traevoo_cleanup');

select cron.schedule(
  'traevoo_cleanup',
  '0 4 * * *',
  $$
    delete from public.client_errors where created_at < now() - interval '30 days';
    delete from public.jobs where status in ('done','failed') and updated_at < now() - interval '14 days';
    update public.jobs set status = 'pending'
      where status = 'running' and updated_at < now() - interval '15 minutes';
  $$
);

-- Reintento de trabajos cada 10 minutos
select cron.unschedule('traevoo_jobs_retry')
where exists (select 1 from cron.job where jobname = 'traevoo_jobs_retry');

select cron.schedule(
  'traevoo_jobs_retry',
  '*/10 * * * *',
  $$
    update public.jobs set status = 'pending'
     where status = 'running' and updated_at < now() - interval '15 minutes' and attempts < 3;
  $$
);
