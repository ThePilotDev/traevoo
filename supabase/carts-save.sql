-- guardado del carrito sin conflictos
create or replace function public.save_cart(p_items jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  insert into public.carts (user_id, items, updated_at)
  values (uid, coalesce(p_items, '[]'::jsonb), now())
  on conflict (user_id) do update set items = excluded.items, updated_at = now();
end;
$$;
revoke all on function public.save_cart(jsonb) from public;
grant execute on function public.save_cart(jsonb) to authenticated;
