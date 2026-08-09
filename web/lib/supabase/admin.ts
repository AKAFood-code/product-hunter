import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client. Server-only — never import this from a Client
 * Component or expose the key via NEXT_PUBLIC_*. Used exclusively to
 * service requests authenticated by our own extension_tokens (which have
 * no Supabase Auth session/cookie to rely on).
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
