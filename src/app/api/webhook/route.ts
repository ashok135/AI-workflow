import { NextResponse } from "next/server";
import { caption } from "@/lib/letterContext";
import { pushWebhookEvent, recordWorkflowHook } from "@/lib/ssh-prober";

const nodes = ["boss", "oracle", "vm1", "vm2", "vm3", "vm4"];

export async function POST(request: Request) {
  const expected = (process.env.NILATRACK_WEBHOOK_TOKEN || process.env.NILATRACK_EXEC_TOKEN || "").trim();
  if (expected) {
    const auth = request.headers.get("authorization") ?? "";
    const hdr = request.headers.get("x-nilatrack-token") ?? "";
    if (auth !== `Bearer ${expected}` && hdr !== expected) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  try {
    const body = await request.json();
    const { from, to, dir } = body;
    const explicit = from !== undefined || to !== undefined;
    if (
      (explicit &&
        (!nodes.includes(from) || !nodes.includes(to) || from === to)) ||
      (!explicit && !nodes.includes(body.id)) ||
      (dir &&
        !["to_worker", "to_manager", "to_nila", "to_boss"].includes(dir)) ||
      (body.task != null && typeof body.task !== "string")
    ) {
      return NextResponse.json(
        { error: "Invalid message route or task" },
        { status: 400 },
      );
    }
    const id = explicit
      ? to === "oracle"
        ? from
        : to
      : body.id === "oracle" && (dir === "to_boss" || dir === "to_nila")
        ? "boss"
        : body.id;
    const direction =
      dir ??
      (to === "boss"
        ? "to_boss"
        : to === "oracle"
          ? from === "boss"
            ? "to_nila"
            : "to_manager"
          : "to_worker");
    pushWebhookEvent({ ...body, id, dir: direction });
    recordWorkflowHook({
      receivedAt: Date.now(),
      id,
      label: caption({
        task: body.task ?? "",
        dir: direction,
        failed: body.activity === "degraded",
      }),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON" },
      { status: 400 },
    );
  }
}
