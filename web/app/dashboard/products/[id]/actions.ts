"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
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

export async function updateProduct(id: string, formData: FormData) {
  const supabase = await createClient();

  const update: Record<string, unknown> = {};
  if (formData.has("status")) update.status = str(formData, "status");
  if (formData.has("priority")) update.priority = str(formData, "priority");
  if (formData.has("notes")) update.notes = str(formData, "notes");

  const { error } = await supabase.from("products").update(update).eq("id", id);
  if (error) throw new Error(error.message);

  const collectionId = formData.get("collection_id");
  if (collectionId !== null) {
    await supabase.from("product_collections").delete().eq("product_id", id);
    if (typeof collectionId === "string" && collectionId.trim()) {
      await supabase
        .from("product_collections")
        .insert({ product_id: id, collection_id: collectionId });
    }
  }

  if (formData.has("tags")) {
    const supabaseUser = (await supabase.auth.getUser()).data.user;
    await supabase.from("product_tags").delete().eq("product_id", id);
    const tagsRaw = str(formData, "tags");
    if (tagsRaw && supabaseUser) {
      const names = [...new Set(tagsRaw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))];
      for (const name of names) {
        const { data: existingTag } = await supabase
          .from("tags")
          .select("id")
          .eq("user_id", supabaseUser.id)
          .eq("name", name)
          .maybeSingle();

        const tagId =
          existingTag?.id ??
          (
            await supabase
              .from("tags")
              .insert({ user_id: supabaseUser.id, name })
              .select("id")
              .single()
          ).data?.id;

        if (tagId) {
          await supabase.from("product_tags").insert({ product_id: id, tag_id: tagId });
        }
      }
    }
  }

  revalidatePath(`/dashboard/products/${id}`);
}

export async function updateMarketData(id: string, formData: FormData) {
  const supabase = await createClient();

  const price = num(formData, "price");
  const rating = num(formData, "rating");
  const reviewCount = num(formData, "review_count");
  const bsr = num(formData, "bsr");
  const bsrCategory = str(formData, "bsr_category");

  const { error } = await supabase
    .from("products")
    .update({ price, rating, review_count: reviewCount, bsr, bsr_category: bsrCategory })
    .eq("id", id);
  if (error) throw new Error(error.message);

  await supabase.from("product_snapshots").insert({
    product_id: id,
    price,
    rating,
    review_count: reviewCount,
    bsr,
  });

  revalidatePath(`/dashboard/products/${id}`);
}

export async function setStatus(id: string, status: string) {
  const supabase = await createClient();
  await supabase.from("products").update({ status }).eq("id", id);
  revalidatePath(`/dashboard/products/${id}`);
  revalidatePath("/dashboard/products");
}

export async function deleteProduct(id: string) {
  const supabase = await createClient();
  await supabase.from("products").delete().eq("id", id);
  redirect("/dashboard/products");
}

export async function createSourcingMatch(productId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("sourcing_matches").insert({
    user_id: user.id,
    us_product_id: productId,
    source_url: str(formData, "source_url"),
    source_title: str(formData, "source_title"),
    source_price: num(formData, "source_price"),
    source_marketplace: str(formData, "source_marketplace"),
    image_url: str(formData, "image_url"),
    notes: str(formData, "notes"),
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/products/${productId}`);
}

export async function deleteSourcingMatch(id: string, productId: string) {
  const supabase = await createClient();
  await supabase.from("sourcing_matches").delete().eq("id", id);
  revalidatePath(`/dashboard/products/${productId}`);
}
