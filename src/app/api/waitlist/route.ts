import { NextResponse } from "next/server";

import { validateWaitlistInput } from "@/lib/waitlist";
import {
  createWaitlistEntry,
  getWaitlistCount,
  isDuplicateWaitlistError,
} from "@/lib/waitlist-repository";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    count: await getWaitlistCount(),
  });
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid request body.",
      },
      { status: 400 },
    );
  }

  const validation = validateWaitlistInput(payload);
  if (!validation.isValid || !validation.data) {
    return NextResponse.json(
      {
        error: "Please review the form and try again.",
        fieldErrors: validation.errors,
      },
      { status: 422 },
    );
  }

  try {
    const record = await createWaitlistEntry(validation.data);
    const count = await getWaitlistCount();

    return NextResponse.json(
      {
        message: "Thanks. You are on the beta waitlist and we will share updates shortly.",
        data: {
          id: record.id,
          email: record.email,
          created_at: record.createdAt,
          position: count,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (isDuplicateWaitlistError(error)) {
      return NextResponse.json(
        {
          error: "This email is already on the waitlist.",
        },
        { status: 409 },
      );
    }

    console.error("Waitlist persistence failed", error);
    return NextResponse.json(
      {
        error: "Unable to save your request right now.",
      },
      { status: 500 },
    );
  }
}
