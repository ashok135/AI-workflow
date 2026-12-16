import { NextResponse } from "next/server";
import { getHermesDashboard } from "@/lib/hermes-prober";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const refresh = searchParams.get("refresh") === "1";
  const data = await getHermesDashboard(refresh);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
