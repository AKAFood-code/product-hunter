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

export async function updateSeller(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("sellers")
    .update({
      status: str(formData, "status"),
      priority: str(formData, "priority"),
      notes: str(formData, "notes"),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/sellers/${id}`);
}

export async function deleteSeller(id: string) {
  const supabase = await createClient();
  await supabase.from("sellers").delete().eq("id", id);
  redirect("/dashboard/sellers");
}
