import { NextResponse } from "next/server";
import { getWorkforceStatus, lastWorkflowHook } from "@/lib/ssh-prober";
import { recordSync } from "@/lib/statusSync";

let lastFullSync: number | null = null;
const headers = { "Cache-Control": "no-store" };
export async function GET() {
  const source =
    process.env.ORACLE_API_URL && process.env.ORACLE_API_TOKEN
      ? "Oracle bridge"
      : "Direct SSH";
  try {
    const status = await getWorkforceStatus();
    const sync = recordSync(status, lastFullSync, Date.now());
    lastFullSync = sync.lastFullSync;
    return NextResponse.json(
      {
        ...status,
        sync: {
          ...sync,
          source,
          hook: lastWorkflowHook() ?? status.sync?.hook ?? null,
        },
      },
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Status check failed", source },
      { status: 502, headers },
    );
  }
}
