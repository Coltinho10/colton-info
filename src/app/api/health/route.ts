import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "colton.info",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    ctaTrainApiConfigured: Boolean(process.env.CTA_TRAIN_API_KEY),
  });
}
