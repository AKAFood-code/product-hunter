-- Product Hunter — initial schema (V1: profiles, products, sellers, collections, tags, snapshots, extension tokens)

-- ─────────────────────────────────────────────────────────────
-- profiles
-- ─────────────────────────────────────────────────────────────
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Users can view own profile"
  on profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update own profile"
  on profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- sellers
-- ─────────────────────────────────────────────────────────────
create table sellers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  marketplace text not null default 'amazon_us',
  seller_name text,
  seller_external_id text,
  seller_url text,
  storefront_name text,
  storefront_url text,
  country text,
  status text not null default 'NEW',
  priority text not null default 'MEDIUM',
  notes text,
  discovered_at timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create unique index sellers_user_marketplace_url_unique
  on sellers(user_id, marketplace, seller_url)
  where seller_url is not null;

create index sellers_user_id_idx on sellers(user_id);

alter table sellers enable row level security;

create policy "Users can view own sellers" on sellers for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own sellers" on sellers for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own sellers" on sellers for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own sellers" on sellers for delete to authenticated using ((select auth.uid()) = user_id);

create trigger sellers_set_updated_at before update on sellers
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- products
-- ─────────────────────────────────────────────────────────────
create table products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  marketplace text not null default 'amazon_us',
  asin text,
  amazon_url text,
  title text,
  brand text,
  image_url text,
  price numeric,
  currency text default 'USD',
  rating numeric,
  review_count integer,
  category text,
  seller_id uuid references sellers(id) on delete set null,
  status text not null default 'NEW',
  priority text not null default 'MEDIUM',
  notes text,
  source text default 'chrome_extension',
  discovered_at timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create unique index products_user_marketplace_asin_unique
  on products(user_id, marketplace, asin)
  where asin is not null;

create index products_user_id_idx on products(user_id);
create index products_seller_id_idx on products(seller_id);
create index products_status_idx on products(user_id, status);

alter table products enable row level security;

create policy "Users can view own products" on products for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own products" on products for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own products" on products for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own products" on products for delete to authenticated using ((select auth.uid()) = user_id);

create trigger products_set_updated_at before update on products
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- collections
-- ─────────────────────────────────────────────────────────────
create table collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz default now()
);

create index collections_user_id_idx on collections(user_id);

alter table collections enable row level security;

create policy "Users can view own collections" on collections for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own collections" on collections for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own collections" on collections for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own collections" on collections for delete to authenticated using ((select auth.uid()) = user_id);

create table product_collections (
  product_id uuid references products(id) on delete cascade,
  collection_id uuid references collections(id) on delete cascade,
  primary key (product_id, collection_id)
);

alter table product_collections enable row level security;

create policy "Users can view own product_collections" on product_collections for select to authenticated
  using (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));
create policy "Users can insert own product_collections" on product_collections for insert to authenticated
  with check (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));
create policy "Users can delete own product_collections" on product_collections for delete to authenticated
  using (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));

-- ─────────────────────────────────────────────────────────────
-- tags
-- ─────────────────────────────────────────────────────────────
create table tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create unique index tags_user_name_unique on tags(user_id, name);

alter table tags enable row level security;

create policy "Users can view own tags" on tags for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own tags" on tags for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own tags" on tags for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own tags" on tags for delete to authenticated using ((select auth.uid()) = user_id);

create table product_tags (
  product_id uuid references products(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  primary key (product_id, tag_id)
);

alter table product_tags enable row level security;

create policy "Users can view own product_tags" on product_tags for select to authenticated
  using (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));
create policy "Users can insert own product_tags" on product_tags for insert to authenticated
  with check (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));
create policy "Users can delete own product_tags" on product_tags for delete to authenticated
  using (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));

create table seller_tags (
  seller_id uuid references sellers(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  primary key (seller_id, tag_id)
);

alter table seller_tags enable row level security;

create policy "Users can view own seller_tags" on seller_tags for select to authenticated
  using (exists (select 1 from sellers s where s.id = seller_id and s.user_id = (select auth.uid())));
create policy "Users can insert own seller_tags" on seller_tags for insert to authenticated
  with check (exists (select 1 from sellers s where s.id = seller_id and s.user_id = (select auth.uid())));
create policy "Users can delete own seller_tags" on seller_tags for delete to authenticated
  using (exists (select 1 from sellers s where s.id = seller_id and s.user_id = (select auth.uid())));

-- ─────────────────────────────────────────────────────────────
-- snapshots (historical tracking — never overwrite, always append)
-- ─────────────────────────────────────────────────────────────
create table product_snapshots (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  price numeric,
  rating numeric,
  review_count integer,
  bsr integer,
  captured_at timestamptz default now()
);

create index product_snapshots_product_id_idx on product_snapshots(product_id, captured_at desc);

alter table product_snapshots enable row level security;

create policy "Users can view own product_snapshots" on product_snapshots for select to authenticated
  using (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));
create policy "Users can insert own product_snapshots" on product_snapshots for insert to authenticated
  with check (exists (select 1 from products p where p.id = product_id and p.user_id = (select auth.uid())));

create table seller_snapshots (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers(id) on delete cascade,
  product_count integer,
  captured_at timestamptz default now()
);

create index seller_snapshots_seller_id_idx on seller_snapshots(seller_id, captured_at desc);

alter table seller_snapshots enable row level security;

create policy "Users can view own seller_snapshots" on seller_snapshots for select to authenticated
  using (exists (select 1 from sellers s where s.id = seller_id and s.user_id = (select auth.uid())));
create policy "Users can insert own seller_snapshots" on seller_snapshots for insert to authenticated
  with check (exists (select 1 from sellers s where s.id = seller_id and s.user_id = (select auth.uid())));

-- ─────────────────────────────────────────────────────────────
-- extension_tokens (Chrome extension auth — hashed, never raw)
-- ─────────────────────────────────────────────────────────────
create table extension_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null,
  name text,
  last_used_at timestamptz,
  created_at timestamptz default now(),
  revoked_at timestamptz
);

create unique index extension_tokens_token_hash_unique on extension_tokens(token_hash);
create index extension_tokens_user_id_idx on extension_tokens(user_id);

alter table extension_tokens enable row level security;

create policy "Users can view own extension_tokens" on extension_tokens for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own extension_tokens" on extension_tokens for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own extension_tokens" on extension_tokens for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own extension_tokens" on extension_tokens for delete to authenticated using ((select auth.uid()) = user_id);

-- Note: extension_tokens is validated server-side with the service-role key
-- (via a trusted API route), not through the client SDK — RLS above covers
-- the case where a user manages their own tokens from the dashboard.
