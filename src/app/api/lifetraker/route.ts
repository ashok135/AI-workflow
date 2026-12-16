import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import {
  LIFETRAKER_PROJECT_ID,
  LIFETRAKER_SYSTEM_SCHEMA,
} from "@/lib/lifetraker-db";

const execFileAsync = promisify(execFile);

const VM1_USER = "ibssh_wlzcpvfipjmfvndujo7evhrhdm";
const VM1_HOST = "ssh.instabox.sh";
const CLIENT_PATH = "/data/workspace/personal-assistant/lifetraker/lifetraker_client.py";

async function runVm1Client(subcommand: string): Promise<{ ok: boolean; data: unknown; raw?: string }> {
  const { stdout } = await execFileAsync(
    "ssh",
    [
      "-o",
      "BatchMode=yes",
      "-o",
      "ConnectTimeout=8",
      "-p",
      "2222",
      `${VM1_USER}@${VM1_HOST}`,
      `python3 ${CLIENT_PATH} ${subcommand}`,
    ],
    { timeout: 25_000 }
  );
  const raw = stdout.trim();
  try {
    return { ok: true, data: JSON.parse(raw), raw };
  } catch {
    return { ok: true, data: null, raw };
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("mode") || "status";

  const oracleUrl = process.env.ORACLE_API_URL?.replace(/\/+$/, "");
  const oracleToken = process.env.ORACLE_API_TOKEN;
  if (oracleUrl && oracleToken) {
    try {
      const res = await fetch(`${oracleUrl}/api/lifetraker?mode=${encodeURIComponent(mode)}`, {
        headers: { Authorization: `Bearer ${oracleToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      const json = await res.json();
      return NextResponse.json(json, { status: res.status, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Oracle LifeTraker bridge unreachable.";
      return NextResponse.json(
        { projectId: LIFETRAKER_PROJECT_ID, error: msg, schema: LIFETRAKER_SYSTEM_SCHEMA },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  try {
    const configRes = await runVm1Client("check-config");
    const cfg = (configRes.data || {}) as { configured?: boolean };

    if ((mode === "snapshot" || mode === "settings") && cfg.configured) {
      const res = await runVm1Client(mode === "settings" ? "get-settings" : "snapshot");
      return NextResponse.json(
        {
          projectId: LIFETRAKER_PROJECT_ID,
          vm1Config: configRes.data,
          [mode === "settings" ? "settings" : "snapshot"]: res.data,
          schema: LIFETRAKER_SYSTEM_SCHEMA,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        projectId: LIFETRAKER_PROJECT_ID,
        vm1Config: configRes.data,
        schema: LIFETRAKER_SYSTEM_SCHEMA,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unable to reach VM1 Personal Assistant.";
    return NextResponse.json(
      {
        projectId: LIFETRAKER_PROJECT_ID,
        error: msg,
        schema: LIFETRAKER_SYSTEM_SCHEMA,
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
