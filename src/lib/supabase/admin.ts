/**
 * Service-role Supabase client (server-only).
 *
 * The `subscriptions` table has RLS that only allows the service role to
 * INSERT/UPDATE. Entitlement mutations (consuming a paid export, etc.) must go
 * through this admin client — the user-context client is intentionally blocked.
 *
 * NEVER import this into client components. It uses the secret service-role key.
 */

import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase admin credentials not configured");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
