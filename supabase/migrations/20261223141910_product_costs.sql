-- What each product costs the shop, and the profit records the admin's Stats page reads.
--
-- Costs are in their own table because `products` can be read by anyone: a cost column there would
-- show the shop's margins to every visitor. Only admins can read or change this table.

create table public.product_costs (
  product_id text primary key references public.products (id) on update cascade on delete cascade,
  cost numeric(10, 2) not null check (cost >= 0),
  updated_at timestamptz not null default now()
);

alter table public.product_costs enable row level security;
revoke all on public.product_costs from anon, authenticated;
grant select, insert, update, delete on public.product_costs to authenticated;

create policy "Admins can manage product costs" on public.product_costs
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create trigger product_costs_set_updated_at
  before update on public.product_costs
  for each row execute function public.set_updated_at();

-- The costs on the day an order was approved, as {"product id": cost}. Changing a cost later doesn't
-- rewrite old profits. Null for orders that aren't approved and for sales from before costs existed;
-- products without a cost are left out.
alter table public.orders add column item_costs jsonb;

create function private.record_order_costs()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
  -- Orders placed before this feature stay out of the profit figures, even if approved again.
  if new.status = 'approved' and new.created_at >= timestamptz '2026-12-23 00:00:00+03' then
    select coalesce(jsonb_object_agg(c.product_id, c.cost), '{}'::jsonb)
      into new.item_costs
    from public.product_costs c
    where c.product_id in (select x ->> 'product_id' from jsonb_array_elements(new.items) x);
  else
    new.item_costs := null;
  end if;
  return new;
end;
$function$;

create trigger orders_record_costs
  before update of status on public.orders
  for each row
  when (old.status is distinct from new.status)
  execute function private.record_order_costs();
