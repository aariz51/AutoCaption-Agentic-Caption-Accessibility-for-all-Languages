/**
 * GET /api/languages
 *
 * Returns the list of all supported caption languages.
 */

import { NextResponse } from "next/server";
import { SUPPORTED_LANGUAGES, REGION_LABELS } from "@/lib/caption-engine";

export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      languages: SUPPORTED_LANGUAGES,
      regionLabels: REGION_LABELS,
    },
  });
}
