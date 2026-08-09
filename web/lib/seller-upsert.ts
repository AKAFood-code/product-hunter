import type { SupabaseClient } from "@supabase/supabase-js";

type SellerInput = {
  sellerName?: string | null;
  sellerUrl?: string | null;
  sellerExternalId?: string | null;
};

/**
 * Finds an existing seller or creates one. Prefers matching on Amazon's
 * stable seller id (seller_external_id) over seller_url — Amazon's seller
 * link embeds the currently-viewed product's ASIN, so the same seller's URL
 * differs on every product page and exact-URL matching creates duplicates.
 */
export async function findOrCreateSeller(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any, "public", any>,
  userId: string,
  marketplace: string,
  input: SellerInput,
): Promise<string | null> {
  if (!input.sellerExternalId && !input.sellerUrl) return null;

  let query = supabase.from("sellers").select("id").eq("user_id", userId).eq("marketplace", marketplace);
  query = input.sellerExternalId
    ? query.eq("seller_external_id", input.sellerExternalId)
    : query.eq("seller_url", input.sellerUrl as string);

  const { data: existing } = await query.maybeSingle();
  if (existing) return existing.id;

  const { data: created } = await supabase
    .from("sellers")
    .insert({
      user_id: userId,
      marketplace,
      seller_name: input.sellerName ?? null,
      seller_url: input.sellerUrl ?? null,
      seller_external_id: input.sellerExternalId ?? null,
    })
    .select("id")
    .single();

  return created?.id ?? null;
}
