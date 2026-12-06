import { NextResponse } from "next/server";
import { getWorkforceStatus } from "@/lib/ssh-prober";

export async function GET() {
  const status = await getWorkforceStatus();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "no-store" },
  });
}
