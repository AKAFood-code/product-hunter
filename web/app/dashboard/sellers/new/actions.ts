"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : null;
}

export async function createSeller(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const marketplace = "amazon_us";
  const sellerUrl = str(formData, "seller_url");

  if (sellerUrl) {
    const { data: existing } = await supabase
      .from("sellers")
      .select("id")
      .eq("user_id", user.id)
      .eq("marketplace", marketplace)
      .eq("seller_url", sellerUrl)
      .maybeSingle();

    if (existing) {
      redirect(`/dashboard/sellers/${existing.id}?duplicate=1`);
    }
  }

  const { data: seller, error } = await supabase
    .from("sellers")
    .insert({
      user_id: user.id,
      marketplace,
      seller_name: str(formData, "seller_name"),
      seller_url: sellerUrl,
      storefront_name: str(formData, "storefront_name"),
      storefront_url: str(formData, "storefront_url"),
      country: str(formData, "country"),
      priority: str(formData, "priority") ?? "MEDIUM",
      notes: str(formData, "notes"),
    })
    .select("id")
    .single();

  if (error || !seller) {
    throw new Error(error?.message ?? "Failed to create seller");
  }

  redirect(`/dashboard/sellers/${seller.id}`);
}
