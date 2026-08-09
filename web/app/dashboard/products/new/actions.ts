"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : null;
}

function num(formData: FormData, key: string): number | null {
  const v = str(formData, key);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function createProduct(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const marketplace = "amazon_us";
  const asin = str(formData, "asin");

  if (asin) {
    const { data: existing } = await supabase
      .from("products")
      .select("id")
      .eq("user_id", user.id)
      .eq("marketplace", marketplace)
      .eq("asin", asin)
      .maybeSingle();

    if (existing) {
      redirect(`/dashboard/products/${existing.id}?duplicate=1`);
    }
  }

  let sellerId: string | null = null;
  const sellerName = str(formData, "seller_name");
  const sellerUrl = str(formData, "seller_url");

  if (sellerUrl) {
    const { data: existingSeller } = await supabase
      .from("sellers")
      .select("id")
      .eq("user_id", user.id)
      .eq("marketplace", marketplace)
      .eq("seller_url", sellerUrl)
      .maybeSingle();

    if (existingSeller) {
      sellerId = existingSeller.id;
    } else {
      const { data: newSeller } = await supabase
        .from("sellers")
        .insert({
          user_id: user.id,
          marketplace,
          seller_name: sellerName,
          seller_url: sellerUrl,
        })
        .select("id")
        .single();
      sellerId = newSeller?.id ?? null;
    }
  }

  const price = num(formData, "price");
  const rating = num(formData, "rating");
  const reviewCount = num(formData, "review_count");
  const bsr = num(formData, "bsr");

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      user_id: user.id,
      marketplace,
      asin,
      amazon_url: str(formData, "amazon_url"),
      title: str(formData, "title"),
      brand: str(formData, "brand"),
      image_url: str(formData, "image_url"),
      price,
      rating,
      review_count: reviewCount,
      category: str(formData, "category"),
      bsr,
      bsr_category: str(formData, "bsr_category"),
      seller_id: sellerId,
      priority: str(formData, "priority") ?? "MEDIUM",
      notes: str(formData, "notes"),
      source: "manual",
    })
    .select("id")
    .single();

  if (error || !product) {
    throw new Error(error?.message ?? "Failed to create product");
  }

  if (price != null || rating != null || reviewCount != null || bsr != null) {
    await supabase.from("product_snapshots").insert({
      product_id: product.id,
      price,
      rating,
      review_count: reviewCount,
      bsr,
    });
  }

  const collectionId = str(formData, "collection_id");
  if (collectionId) {
    await supabase
      .from("product_collections")
      .insert({ product_id: product.id, collection_id: collectionId });
  }

  const tagsRaw = str(formData, "tags");
  if (tagsRaw) {
    const names = [...new Set(tagsRaw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))];
    for (const name of names) {
      const { data: existingTag } = await supabase
        .from("tags")
        .select("id")
        .eq("user_id", user.id)
        .eq("name", name)
        .maybeSingle();

      const tagId =
        existingTag?.id ??
        (
          await supabase
            .from("tags")
            .insert({ user_id: user.id, name })
            .select("id")
            .single()
        ).data?.id;

      if (tagId) {
        await supabase.from("product_tags").insert({ product_id: product.id, tag_id: tagId });
      }
    }
  }

  redirect(`/dashboard/products/${product.id}`);
}
