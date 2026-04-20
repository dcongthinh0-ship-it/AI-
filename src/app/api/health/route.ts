import { NextResponse } from "next/server";

import {
  getWaitlistCount,
  getWaitlistStorageDriver,
} from "@/lib/waitlist-repository";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "relayops-web",
    waitlistCount: await getWaitlistCount(),
    waitlistStorageDriver: getWaitlistStorageDriver(),
    timestamp: new Date().toISOString(),
  });
}
