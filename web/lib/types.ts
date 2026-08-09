export const PRODUCT_STATUSES = [
  "NEW",
  "RESEARCHING",
  "TURKEY_MATCH",
  "SHORTLIST",
  "REJECTED",
  "TESTING",
  "LAUNCHED",
] as const;

export const SELLER_STATUSES = [
  "NEW",
  "RESEARCHING",
  "WATCHING",
  "PROMISING",
  "REJECTED",
] as const;

export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export type SellerStatus = (typeof SELLER_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];

export type Product = {
  id: string;
  user_id: string;
  marketplace: string;
  asin: string | null;
  amazon_url: string | null;
  title: string | null;
  brand: string | null;
  image_url: string | null;
  price: number | null;
  currency: string | null;
  rating: number | null;
  review_count: number | null;
  category: string | null;
  bsr: number | null;
  bsr_category: string | null;
  seller_id: string | null;
  status: ProductStatus;
  priority: Priority;
  notes: string | null;
  source: string | null;
  discovered_at: string;
  created_at: string;
  updated_at: string;
};

export type Seller = {
  id: string;
  user_id: string;
  marketplace: string;
  seller_name: string | null;
  seller_external_id: string | null;
  seller_url: string | null;
  storefront_name: string | null;
  storefront_url: string | null;
  country: string | null;
  status: SellerStatus;
  priority: Priority;
  notes: string | null;
  discovered_at: string;
  created_at: string;
  updated_at: string;
};

export type Collection = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
};

export type Tag = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
};
