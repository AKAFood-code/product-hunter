// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { SupabaseClient } from "@supabase/supabase-js";

export type ProductFilterParams = {
  status?: string;
  priority?: string;
  q?: string;
  collection?: string;
  tag?: string;
};

/**
 * Applies the products list's filters (status/priority/search/collection/tag)
 * to a query. Shared by the dashboard list page and the CSV export route so
 * the export always matches exactly what's on screen.
 */
export async function applyProductFilters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any, "public", any>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  baseQuery: any,
  { status, priority, q, collection, tag }: ProductFilterParams,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
  let query = baseQuery;

  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (q) {
    query = query.or(
      `title.ilike.%${q}%,brand.ilike.%${q}%,asin.ilike.%${q}%,notes.ilike.%${q}%`,
    );
  }
  if (collection) {
    const { data: links } = await supabase
      .from("product_collections")
      .select("product_id")
      .eq("collection_id", collection);
    const ids = (links ?? []).map((l: { product_id: string }) => l.product_id);
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  if (tag) {
    const { data: tagRow } = await supabase
      .from("tags")
      .select("id")
      .eq("name", tag.toLowerCase())
      .maybeSingle();
    const { data: links } = tagRow
      ? await supabase.from("product_tags").select("product_id").eq("tag_id", tagRow.id)
      : { data: [] };
    const ids = (links ?? []).map((l: { product_id: string }) => l.product_id);
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }

  return query;
}
