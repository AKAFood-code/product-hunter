"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : null;
}

export async function createCollection(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const name = str(formData, "name");
  if (!name) return;

  await supabase.from("collections").insert({
    user_id: user.id,
    name,
    description: str(formData, "description"),
  });

  revalidatePath("/dashboard/collections");
}

export async function deleteCollection(id: string) {
  const supabase = await createClient();
  await supabase.from("collections").delete().eq("id", id);
  revalidatePath("/dashboard/collections");
}
