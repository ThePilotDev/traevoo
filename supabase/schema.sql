-- =========================================================
-- TRAEVOO · esquema Supabase
-- Ejecutar con: node supabase/db.mjs schema
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- catálogo público ----------
create table if not exists public.products (
  id            text primary key,
  slug          text unique not null,
  brand         text not null,
  title         text not null,
  subtitle      text,
  category      text not null,
  condition     text,
  availability  text not null default 'bajo-pedido'
                check (availability in ('inmediata','limitada','bajo-pedido','agotado')),
  price_eur     numeric(10,2) not null check (price_eur > 0),
  compare_eur   numeric(10,2),
  image_url     text,
  specs         jsonb not null default '[]'::jsonb,
  deliveries    text[] not null default '{express,smart}',
  featured      boolean not null default false,
  tags          text[] not null default '{}',
  active        boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category) where active;
create index if not exists products_featured_idx on public.products (featured) where active;

-- ---------- costos de proveedor (nunca públicos) ----------
create table if not exists public.supplier_costs (
  product_id   text references public.products(id) on delete cascade,
  supplier     text not null,
  cost_eur     numeric(10,2) not null check (cost_eur >= 0),
  supplier_url text,
  note         text,
  updated_at   timestamptz not null default now(),
  primary key (product_id, supplier)
);

-- ---------- administradores ----------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- ---------- pedidos ----------
create table if not exists public.orders (
  id           uuid primary key default gen_random_uuid(),
  ref          text unique not null,
  user_id      uuid references auth.users(id) on delete set null,
  customer     jsonb not null,
  items        jsonb not null,
  subtotal_eur numeric(10,2) not null,
  delivery_key text not null check (delivery_key in ('express','smart','now')),
  delivery_eur numeric(10,2) not null default 0,
  discount_eur numeric(10,2) not null default 0,
  total_eur    numeric(10,2) not null,
  rate_bs      numeric(12,4) not null,
  total_bs     numeric(14,2) not null,
  pay_method   text not null check (pay_method in ('pagomovil','binance','zelle')),
  status       text not null default 'recibido'
               check (status in ('recibido','pagado','comprado','preparando','transito','en-venezuela','distribucion','entregado','cancelado')),
  notes        text,
  created_at   timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

-- ---------- favoritos ----------
create table if not exists public.favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ---------- solicitudes ----------
create table if not exists public.requests (
  id          uuid primary key default gen_random_uuid(),
  product     text not null,
  brand       text,
  model       text,
  budget      text,
  qty         text,
  description text,
  reference   text,
  user_id     uuid references auth.users(id) on delete set null,
  status      text not null default 'nueva' check (status in ('nueva','revisando','conseguido','cerrada')),
  created_at  timestamptz not null default now()
);

create index if not exists requests_status_idx on public.requests (status, created_at desc);

-- ---------- newsletter ----------
create table if not exists public.newsletter (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ---------- perfiles ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text,
  phone      text,
  city       text,
  address    text,
  updated_at timestamptz not null default now()
);

-- =========================================================
-- RLS
-- =========================================================
alter table public.products       enable row level security;
alter table public.supplier_costs enable row level security;
alter table public.admins         enable row level security;
alter table public.orders         enable row level security;
alter table public.favorites      enable row level security;
alter table public.requests       enable row level security;
alter table public.newsletter     enable row level security;
alter table public.profiles       enable row level security;

-- catálogo: lectura pública, escritura solo admin
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select using (active = true or public.is_admin());

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- costos: solo admin
drop policy if exists "costs_admin_all" on public.supplier_costs;
create policy "costs_admin_all" on public.supplier_costs
  for all using (public.is_admin()) with check (public.is_admin());

-- admins: solo admin puede leer
drop policy if exists "admins_admin_read" on public.admins;
create policy "admins_admin_read" on public.admins
  for select using (public.is_admin());

-- pedidos: cualquiera puede crear; cada uno ve los suyos; admin ve todos
drop policy if exists "orders_insert_any" on public.orders;
create policy "orders_insert_any" on public.orders
  for insert with check (true);

drop policy if exists "orders_read_own" on public.orders;
create policy "orders_read_own" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- favoritos: solo el dueño
drop policy if exists "favorites_own" on public.favorites;
create policy "favorites_own" on public.favorites
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- solicitudes: cualquiera crea; admin lee
drop policy if exists "requests_insert_any" on public.requests;
create policy "requests_insert_any" on public.requests
  for insert with check (true);

drop policy if exists "requests_read_admin" on public.requests;
create policy "requests_read_admin" on public.requests
  for select using (public.is_admin());

drop policy if exists "requests_update_admin" on public.requests;
create policy "requests_update_admin" on public.requests
  for update using (public.is_admin()) with check (public.is_admin());

-- newsletter: cualquiera se suscribe; admin lee
drop policy if exists "newsletter_insert_any" on public.newsletter;
create policy "newsletter_insert_any" on public.newsletter
  for insert with check (true);

drop policy if exists "newsletter_read_admin" on public.newsletter;
create policy "newsletter_read_admin" on public.newsletter
  for select using (public.is_admin());

-- perfiles: solo el dueño
drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

-- =========================================================
-- Seguimiento de pedido para invitados: ref + correo
-- =========================================================
create or replace function public.track_order(p_ref text, p_email text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o
  from public.orders
  where ref = upper(trim(p_ref))
    and lower(customer->>'email') = lower(trim(p_email))
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'ref', o.ref,
    'status', o.status,
    'created_at', o.created_at,
    'items', o.items,
    'subtotal_eur', o.subtotal_eur,
    'delivery_key', o.delivery_key,
    'delivery_eur', o.delivery_eur,
    'discount_eur', o.discount_eur,
    'total_eur', o.total_eur,
    'rate_bs', o.rate_bs,
    'total_bs', o.total_bs,
    'pay_method', o.pay_method,
    'customer', jsonb_build_object('name', o.customer->>'name', 'city', o.customer->>'city', 'state', o.customer->>'state')
  );
end;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- =========================================================
-- Trigger: perfil al registrarse
-- =========================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- Permisos de tabla
-- RLS decide qué filas; estos grants deciden qué operaciones
-- puede intentar cada rol. Sin ellos PostgREST devuelve 401.
-- =========================================================
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
