import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/tokens";

export async function authenticateExtensionRequest(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const raw = authHeader.slice("Bearer ".length).trim();
  if (!raw) return null;

  const supabase = createAdminClient();
  const hash = hashToken(raw);
  const { data: tokenRow } = await supabase
    .from("extension_tokens")
    .select("id, user_id, revoked_at")
    .eq("token_hash", hash)
    .maybeSingle();

  if (!tokenRow || tokenRow.revoked_at) return null;

  await supabase
    .from("extension_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", tokenRow.id);

  return { supabase, userId: tokenRow.user_id as string };
}

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};
