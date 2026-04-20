import { NextResponse } from "next/server";

import { getWaitlistCount } from "@/lib/waitlist-repository";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "relayops-web",
    waitlistCount: getWaitlistCount(),
    timestamp: new Date().toISOString(),
  });
}
