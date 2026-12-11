-- =========================================================
-- TRAEVOO · identidad: perfiles, roles y agencias
-- Ejecutar: node supabase/db.mjs auth
-- =========================================================

-- ---------- perfiles ampliados ----------
alter table public.profiles
  add column if not exists cedula text,
  add column if not exists phone text,
  add column if not exists carrier text,
  add column if not exists branch_id uuid,
  add column if not exists state text,
  add column if not exists city text,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists email_verified_at timestamptz;

do $$
begin
  alter table public.profiles
    add constraint profiles_carrier_check
    check (carrier is null or carrier in ('mrw','zoom','tealca'));
exception when duplicate_object then null;
end $$;

-- ---------- roles ----------
create table if not exists public.user_roles (
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in ('customer','support','admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;

drop policy if exists "roles_read_own" on public.user_roles;
create policy "roles_read_own" on public.user_roles
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "roles_admin_write" on public.user_roles;
create policy "roles_admin_write" on public.user_roles
  for all using (public.is_admin()) with check (public.is_admin());

-- is_admin ahora se apoya en user_roles (misma firma, sin romper políticas)
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = 'admin'
  );
$$;

create or replace function public.has_role(p_role text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = p_role
  );
$$;

grant execute on function public.has_role(text) to anon, authenticated;

-- ---------- agencias de entrega ----------
create table if not exists public.branches (
  id         uuid primary key default gen_random_uuid(),
  carrier    text not null check (carrier in ('mrw','zoom','tealca')),
  state      text not null,
  city       text not null,
  name       text not null,
  address    text,
  phone      text,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists branches_lookup_idx
  on public.branches (carrier, state, city) where active;

alter table public.branches enable row level security;

drop policy if exists "branches_public_read" on public.branches;
create policy "branches_public_read" on public.branches
  for select using (active = true or public.is_admin());

drop policy if exists "branches_admin_write" on public.branches;
create policy "branches_admin_write" on public.branches
  for all using (public.is_admin()) with check (public.is_admin());

do $$
begin
  alter table public.profiles
    add constraint profiles_branch_fk
    foreign key (branch_id) references public.branches(id) on delete set null;
exception when duplicate_object then null;
end $$;

-- ---------- alta de usuario: perfil + rol + términos ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_branch uuid;
begin
  begin
    v_branch := nullif(meta->>'branch_id', '')::uuid;
  exception when others then
    v_branch := null;
  end;

  insert into public.profiles (id, name, cedula, phone, carrier, branch_id, state, city, terms_accepted_at, email_verified_at)
  values (
    new.id,
    coalesce(meta->>'name', split_part(new.email, '@', 1)),
    nullif(meta->>'cedula', ''),
    nullif(meta->>'phone', ''),
    nullif(meta->>'carrier', ''),
    v_branch,
    nullif(meta->>'state', ''),
    nullif(meta->>'city', ''),
    case when (meta->>'terms') = 'true' then now() else null end,
    new.email_confirmed_at
  )
  on conflict (id) do update set
    name = excluded.name,
    cedula = coalesce(excluded.cedula, public.profiles.cedula),
    phone = coalesce(excluded.phone, public.profiles.phone),
    carrier = coalesce(excluded.carrier, public.profiles.carrier),
    branch_id = coalesce(excluded.branch_id, public.profiles.branch_id),
    state = coalesce(excluded.state, public.profiles.state),
    city = coalesce(excluded.city, public.profiles.city),
    terms_accepted_at = coalesce(public.profiles.terms_accepted_at, excluded.terms_accepted_at),
    updated_at = now();

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- al confirmar el correo, deja constancia en el perfil
create or replace function public.handle_user_confirmed()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles set email_verified_at = new.email_confirmed_at, updated_at = now() where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update on auth.users
  for each row execute function public.handle_user_confirmed();

-- ---------- permisos ----------
grant select on public.branches to anon, authenticated;
grant select on public.user_roles to authenticated;
grant select on public.profiles to authenticated;

-- evita duplicados al recargar el directorio
do $$
begin
  alter table public.branches
    add constraint branches_unique unique (carrier, state, city, name);
exception when duplicate_object then null;
end $$;
