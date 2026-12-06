import { NextResponse } from "next/server";
import { pushWebhookEvent } from "@/lib/ssh-prober";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    pushWebhookEvent(body);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
}
