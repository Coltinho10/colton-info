import { NextRequest, NextResponse } from "next/server";
import { normalizeRouteId, type CtaRouteId } from "@/lib/cta-constants";
import { fetchCtaTrainPositions } from "@/lib/cta-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rtParam = request.nextUrl.searchParams.get("rt");
  let routeFilter: CtaRouteId[] | undefined;

  if (rtParam) {
    const parsed = rtParam
      .split(",")
      .map((r) => normalizeRouteId(r))
      .filter((r): r is CtaRouteId => r !== null);
    if (parsed.length === 0) {
      return NextResponse.json(
        { error: "Invalid rt parameter. Expected comma-separated CTA route codes." },
        { status: 400 }
      );
    }
    routeFilter = Array.from(new Set(parsed));
  }

  const data = await fetchCtaTrainPositions(routeFilter);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
