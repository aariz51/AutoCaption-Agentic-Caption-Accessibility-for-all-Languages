import { createClient } from "@/lib/supabase/server";

/**
 * Resolve the authenticated user for an API route from EITHER:
 *  - the browser cookie session (the website, same-origin), or
 *  - an `Authorization: Bearer <access_token>` header (the mobile app, which is
 *    a different origin and keeps its Supabase session in localStorage).
 *
 * Cookie auth is tried first so website behaviour is unchanged.
 */
export async function getRequestUser(request: Request) {
  const supabase = await createClient();

  const cookieUser = (await supabase.auth.getUser()).data.user;
  if (cookieUser) return cookieUser;

  const auth = request.headers.get("authorization");
  const token =
    auth && /^bearer\s+/i.test(auth)
      ? auth.replace(/^bearer\s+/i, "").trim()
      : null;
  if (token) {
    return (await supabase.auth.getUser(token)).data.user;
  }
  return null;
}
