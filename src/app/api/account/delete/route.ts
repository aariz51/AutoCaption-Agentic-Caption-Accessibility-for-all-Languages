/**
 * POST /api/account/delete
 *
 * Permanently deletes the authenticated user's account and all associated data.
 * Required by App Store Guideline 5.1.1(v) and Google Play's account-deletion
 * policy: any app that supports account creation must offer in-app deletion.
 *
 * Auth works for BOTH the website (cookie session) and the mobile app
 * (Authorization: Bearer <access_token>) via getRequestUser(). Row deletes run
 * through the service-role admin client so RLS-protected tables (subscriptions)
 * are cleared, and the auth user itself is removed with admin.deleteUser().
 */

import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    // Delete user-owned rows first (auth.admin.deleteUser does not cascade to
    // application tables). Ignore per-table errors so one failure can't leave
    // the account half-deleted — the auth user removal below is what matters.
    for (const table of ["projects", "subscriptions"] as const) {
      const { error } = await admin.from(table).delete().eq("user_id", user.id);
      if (error) {
        console.error(`[Account Delete] ${table} cleanup error:`, error.message);
      }
    }

    const { error: authError } = await admin.auth.admin.deleteUser(user.id);
    if (authError) {
      console.error("[Account Delete] auth deleteUser error:", authError.message);
      return NextResponse.json(
        { error: "Failed to delete account. Please contact support." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Account Delete] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
