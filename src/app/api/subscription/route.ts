/**
 * GET /api/subscription
 *
 * Returns the authenticated user's plan + export entitlement so the client can
 * render the correct UI (Pro badge vs. paywall) WITHOUT trusting the client for
 * enforcement — the actual gate is /api/export and /api/export/authorize.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getUserSubscription,
  hasActiveSubscription,
} from "@/lib/subscription";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const sub = await getUserSubscription(user.id);
    const subscribed = hasActiveSubscription(sub);
    const paidExports = sub.paidExports;

    return NextResponse.json({
      plan: sub.plan,
      status: sub.status,
      hasActiveSubscription: subscribed,
      paidExports,
      canExport: subscribed || paidExports > 0,
    });
  } catch (error) {
    console.error("[Subscription API] Error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
