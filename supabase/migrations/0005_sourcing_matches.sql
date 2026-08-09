-- Sourcing matches (spec §71): links an Amazon product you're tracking to
-- candidate manufacturer/supplier pages found elsewhere on the web.

create table sourcing_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  us_product_id uuid not null references products(id) on delete cascade,
  source_marketplace text,
  source_url text,
  source_title text,
  source_price numeric,
  source_currency text default 'USD',
  image_url text,
  notes text,
  created_at timestamptz default now()
);

create index sourcing_matches_us_product_id_idx on sourcing_matches(us_product_id);
create index sourcing_matches_user_id_idx on sourcing_matches(user_id);

alter table sourcing_matches enable row level security;

create policy "Users can view own sourcing_matches" on sourcing_matches for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own sourcing_matches" on sourcing_matches for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own sourcing_matches" on sourcing_matches for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own sourcing_matches" on sourcing_matches for delete to authenticated using ((select auth.uid()) = user_id);
