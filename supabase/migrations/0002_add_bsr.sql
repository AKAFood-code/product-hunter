-- Add current Best Sellers Rank to products (product_snapshots.bsr already
-- tracks history; this is "what it is right now" for at-a-glance sorting).

alter table products add column bsr integer;
alter table products add column bsr_category text;
