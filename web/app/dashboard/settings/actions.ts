"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { generateToken } from "@/lib/tokens";

export async function createExtensionToken(name: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { raw, hash } = generateToken();
  const { error } = await supabase.from("extension_tokens").insert({
    user_id: user.id,
    token_hash: hash,
    name: name.trim() || null,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/settings");
  return raw;
}

export async function revokeExtensionToken(id: string) {
  const supabase = await createClient();
  await supabase
    .from("extension_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/dashboard/settings");
}
