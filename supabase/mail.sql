-- =========================================================
-- TRAEVOO · correos: registro, reintentos y bajas
-- Ejecutar: node supabase/db.mjs mail
-- =========================================================
create table if not exists public.mail_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  template text not null,
  to_email text not null,
  order_ref text,
  status text not null default 'pendiente',
  attempts int not null default 0,
  provider_id text,
  error text,
  payload jsonb not null default '{}'::jsonb,
  sent_at timestamptz
);
create index if not exists mail_log_status_idx on public.mail_log (status, at desc);
alter table public.mail_log enable row level security;
drop policy if exists "mail_log_admin" on public.mail_log;
create policy "mail_log_admin" on public.mail_log for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.mail_log to authenticated;
grant usage, select on sequence public.mail_log_id_seq to authenticated;

-- bajas de marketing
alter table public.newsletter
  add column if not exists unsubscribed_at timestamptz,
  add column if not exists token text;

update public.newsletter set token = md5(random()::text || email) where token is null;
create unique index if not exists newsletter_token_uidx on public.newsletter (token);

create or replace function public.unsubscribe_newsletter(p_token text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  update public.newsletter set unsubscribed_at = now()
   where token = p_token and unsubscribed_at is null;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n > 0);
end;
$$;
revoke all on function public.unsubscribe_newsletter(text) from public;
grant execute on function public.unsubscribe_newsletter(text) to anon, authenticated;

grant usage, select on sequence public.mail_log_id_seq to authenticated, service_role;
grant select, insert, update on public.mail_log to service_role;
