-- Amazon's seller "link" bakes the viewed product's ASIN into the URL, so
-- the same seller gets a different seller_url on every product page. Dedupe
-- by Amazon's actual stable seller id (seller_external_id) instead, falling
-- back to seller_url only when no id was extractable (e.g. manual entry).

drop index if exists sellers_user_marketplace_url_unique;

create unique index sellers_user_marketplace_external_id_unique
  on sellers(user_id, marketplace, seller_external_id)
  where seller_external_id is not null;

create unique index sellers_user_marketplace_url_unique
  on sellers(user_id, marketplace, seller_url)
  where seller_url is not null and seller_external_id is null;
