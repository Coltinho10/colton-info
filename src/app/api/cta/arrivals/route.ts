import { NextRequest, NextResponse } from "next/server";
import { fetchCtaStationArrivals } from "@/lib/cta-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const mapId = request.nextUrl.searchParams.get("mapid")?.trim() ?? "";
  if (!/^\d{5}$/.test(mapId)) {
    return NextResponse.json(
      { error: "Invalid mapid. Expected a 5-digit CTA station MAP_ID." },
      { status: 400 }
    );
  }

  const data = await fetchCtaStationArrivals(mapId);
  if (!data) {
    return NextResponse.json({ error: "Station not found." }, { status: 404 });
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
