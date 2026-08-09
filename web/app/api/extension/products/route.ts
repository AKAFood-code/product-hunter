import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateExtensionRequest, CORS_HEADERS } from "@/lib/extension-auth";
import { findOrCreateSeller } from "@/lib/seller-upsert";

export const dynamic = "force-dynamic";

const ProductInput = z.object({
  asin: z.string().min(1).max(20).nullable().optional(),
  url: z.string().url().nullable().optional(),
  title: z.string().max(500).nullable().optional(),
  price: z.number().positive().nullable().optional(),
  rating: z.number().min(0).max(5).nullable().optional(),
  reviewCount: z.number().int().nonnegative().nullable().optional(),
  brand: z.string().max(200).nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  category: z.string().max(200).nullable().optional(),
  bsr: z.number().int().positive().nullable().optional(),
  bsrCategory: z.string().max(200).nullable().optional(),
  sellerName: z.string().max(200).nullable().optional(),
  sellerUrl: z.string().url().nullable().optional(),
  sellerExternalId: z.string().max(100).nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  notes: z.string().max(5000).nullable().optional(),
  tags: z.array(z.string().max(50)).optional(),
  collectionId: z.string().uuid().nullable().optional(),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

// Lightweight list for the extension's product-picker (used when linking a
// sourcing match to an existing Amazon product).
export async function GET(request: Request) {
  const auth = await authenticateExtensionRequest(request);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: CORS_HEADERS });
  }
  const { supabase, userId } = auth;

  const { data, error } = await supabase
    .from("products")
    .select("id, title, asin, image_url")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(300);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500, headers: CORS_HEADERS });
  }

  return NextResponse.json({ products: data ?? [] }, { headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  const auth = await authenticateExtensionRequest(request);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: CORS_HEADERS });
  }
  const { supabase, userId } = auth;

  const body = await request.json().catch(() => null);
  const parsed = ProductInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400, headers: CORS_HEADERS },
    );
  }
  const input = parsed.data;
  const marketplace = "amazon_us";

  const sellerId = await findOrCreateSeller(supabase, userId, marketplace, {
    sellerName: input.sellerName,
    sellerUrl: input.sellerUrl,
    sellerExternalId: input.sellerExternalId,
  });

  let existingProduct: { id: string } | null = null;
  if (input.asin) {
    const { data } = await supabase
      .from("products")
      .select("id")
      .eq("user_id", userId)
      .eq("marketplace", marketplace)
      .eq("asin", input.asin)
      .maybeSingle();
    existingProduct = data;
  }

  let productId: string;
  let alreadyExisted = false;

  if (existingProduct) {
    alreadyExisted = true;
    productId = existingProduct.id;
    const update: Record<string, unknown> = {};
    if (input.title != null) update.title = input.title;
    if (input.price != null) update.price = input.price;
    if (input.rating != null) update.rating = input.rating;
    if (input.reviewCount != null) update.review_count = input.reviewCount;
    if (input.brand != null) update.brand = input.brand;
    if (input.imageUrl != null) update.image_url = input.imageUrl;
    if (input.category != null) update.category = input.category;
    if (input.bsr != null) update.bsr = input.bsr;
    if (input.bsrCategory != null) update.bsr_category = input.bsrCategory;
    if (input.url != null) update.amazon_url = input.url;
    if (sellerId) update.seller_id = sellerId;
    if (Object.keys(update).length > 0) {
      await supabase.from("products").update(update).eq("id", productId);
    }
  } else {
    const { data: newProduct, error } = await supabase
      .from("products")
      .insert({
        user_id: userId,
        marketplace,
        asin: input.asin ?? null,
        amazon_url: input.url ?? null,
        title: input.title ?? null,
        brand: input.brand ?? null,
        image_url: input.imageUrl ?? null,
        price: input.price ?? null,
        rating: input.rating ?? null,
        review_count: input.reviewCount ?? null,
        category: input.category ?? null,
        bsr: input.bsr ?? null,
        bsr_category: input.bsrCategory ?? null,
        seller_id: sellerId,
        priority: input.priority ?? "MEDIUM",
        notes: input.notes ?? null,
        source: "chrome_extension",
      })
      .select("id")
      .single();

    if (error || !newProduct) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to save product" },
        { status: 500, headers: CORS_HEADERS },
      );
    }
    productId = newProduct.id;
  }

  await supabase.from("product_snapshots").insert({
    product_id: productId,
    price: input.price ?? null,
    rating: input.rating ?? null,
    review_count: input.reviewCount ?? null,
    bsr: input.bsr ?? null,
  });

  if (input.collectionId) {
    const { data: collection } = await supabase
      .from("collections")
      .select("id")
      .eq("id", input.collectionId)
      .eq("user_id", userId)
      .maybeSingle();
    if (collection) {
      await supabase
        .from("product_collections")
        .upsert(
          { product_id: productId, collection_id: collection.id },
          { onConflict: "product_id,collection_id" },
        );
    }
  }

  if (input.tags?.length) {
    const names = [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
    for (const name of names) {
      const { data: existingTag } = await supabase
        .from("tags")
        .select("id")
        .eq("user_id", userId)
        .eq("name", name)
        .maybeSingle();

      const tagId =
        existingTag?.id ??
        (
          await supabase
            .from("tags")
            .insert({ user_id: userId, name })
            .select("id")
            .single()
        ).data?.id;

      if (tagId) {
        await supabase
          .from("product_tags")
          .upsert({ product_id: productId, tag_id: tagId }, { onConflict: "product_id,tag_id" });
      }
    }
  }

  return NextResponse.json(
    { success: true, productId, alreadyExisted },
    { headers: CORS_HEADERS },
  );
}
