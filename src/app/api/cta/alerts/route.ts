import { NextResponse } from "next/server";
import { fetchCtaStatusAndAlerts } from "@/lib/cta-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await fetchCtaStatusAndAlerts();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
