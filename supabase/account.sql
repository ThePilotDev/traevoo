-- =========================================================
-- TRAEVOO · cuenta: direcciones, preferencias y datos
-- Ejecutar: node supabase/db.mjs account
-- =========================================================

-- ---------- direcciones ----------
create table if not exists public.addresses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  label        text not null default 'Casa',
  carrier      text not null default 'zoom' check (carrier in ('mrw','zoom','tealca')),
  state        text not null,
  city         text not null,
  branch_id    uuid references public.branches(id) on delete set null,
  address_line text,
  phone        text,
  is_default   boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists addresses_user_idx on public.addresses (user_id);
create unique index if not exists addresses_one_default on public.addresses (user_id) where is_default;

alter table public.addresses enable row level security;

drop policy if exists "addresses_own" on public.addresses;
create policy "addresses_own" on public.addresses
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.addresses to authenticated;

-- la primera dirección queda como predeterminada
create or replace function public.addresses_first_default()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not coalesce(new.is_default, false) then
    if not exists (select 1 from public.addresses where user_id = new.user_id and is_default) then
      new.is_default := true;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists addresses_first_default_trg on public.addresses;
create trigger addresses_first_default_trg
  before insert on public.addresses
  for each row execute function public.addresses_first_default();

-- cambiar la predeterminada de forma atómica
create or replace function public.set_default_address(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'no autenticado'; end if;
  update public.addresses set is_default = false, updated_at = now()
   where user_id = auth.uid() and is_default;
  update public.addresses set is_default = true, updated_at = now()
   where id = p_id and user_id = auth.uid();
end;
$$;
grant execute on function public.set_default_address(uuid) to authenticated;

-- al borrar la predeterminada, otra toma el puesto
create or replace function public.addresses_reassign_default()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.is_default then
    update public.addresses set is_default = true
     where id = (select id from public.addresses where user_id = old.user_id order by created_at limit 1);
  end if;
  return old;
end;
$$;

drop trigger if exists addresses_reassign_default_trg on public.addresses;
create trigger addresses_reassign_default_trg
  after delete on public.addresses
  for each row execute function public.addresses_reassign_default();

-- ---------- preferencias de notificación ----------
alter table public.profiles
  add column if not exists notify_email boolean not null default true,
  add column if not exists notify_whatsapp boolean not null default false,
  add column if not exists notify_news boolean not null default false;

-- ---------- exportar mis datos ----------
create or replace function public.export_my_data()
returns jsonb language plpgsql security definer set search_path = public
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'no autenticado'; end if;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where p.id = uid),
    'addresses', coalesce((select jsonb_agg(to_jsonb(a)) from public.addresses a where a.user_id = uid), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(to_jsonb(o)) from public.orders o where o.user_id = uid), '[]'::jsonb),
    'favorites', coalesce((select jsonb_agg(to_jsonb(f)) from public.favorites f where f.user_id = uid), '[]'::jsonb),
    'exported_at', now()
  );
end;
$$;
revoke all on function public.export_my_data() from public;
grant execute on function public.export_my_data() to authenticated;

-- ---------- eliminar mi cuenta ----------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'no autenticado'; end if;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
