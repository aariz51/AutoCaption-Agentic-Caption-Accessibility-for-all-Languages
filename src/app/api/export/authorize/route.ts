/**
 * POST /api/export/authorize
 *
 * Server-side gate for the VIDEO export. The burned-in video is rendered in
 * the browser, so this endpoint is the enforcement point: the client MUST get
 * a 200 here before it is allowed to render/download. Free users get 402 and
 * are shown the paywall; paid users are authorized and a one-time credit is
 * consumed atomically when applicable.
 *
 * NOTE: because the final render happens client-side, this gate secures the
 * product's export path but cannot, by itself, stop a determined user from
 * re-implementing a canvas render in devtools (they already hold the video +
 * captions in their browser). True bypass-proofing requires server-side
 * rendering — see docs/SECURITY_REVIEW.md.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkExportEntitlement } from "@/lib/subscription";

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    // Cheap pre-check only (NO credit consumed). The real consuming gate is
    // /api/export/render (video) and /api/export (subtitles).
    const ent = await checkExportEntitlement(user.id);

    if (!ent.allowed) {
      return NextResponse.json(
        {
          error: ent.reason,
          code: "UPGRADE_REQUIRED",
          plan: ent.plan,
        },
        { status: 402 }
      );
    }

    return NextResponse.json({
      allowed: true,
      plan: ent.plan,
      usedCredit: ent.usesCredit,
    });
  } catch (error) {
    console.error("[Export Authorize] Error:", error);
    return NextResponse.json({ error: "Authorization failed" }, { status: 500 });
  }
}
