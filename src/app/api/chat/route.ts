import { cookies } from "next/headers";
import { createHmac, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { LIFETRAKER_SYSTEM_SCHEMA, isLifeTrakerIntent } from "@/lib/lifetraker-db";
import { caption } from "@/lib/letterContext";
import { getWorkforceStatus, pushWebhookEvent } from "@/lib/ssh-prober";

const execFileAsync = promisify(execFile);

export type ChatTarget = "group" | "oracle" | "vm1" | "vm2" | "vm3" | "vm4";
export type WorkerId = "vm1" | "vm2" | "vm3" | "vm4";

export interface GroupChatMessage {
  id: string;
  sender: "boss" | "oracle" | WorkerId | "system";
  senderName: string;
  target: ChatTarget;
  text: string;
  time: string;
  sessionLabel?: string;
}

const VM_SSH: Record<WorkerId, { name: string; user: string }> = {
  vm1: { name: "Personal Assistant (VM1)", user: "ibssh_wlzcpvfipjmfvndujo7evhrhdm" },
  vm2: { name: "Video Editor (VM2)", user: "ibssh_f3zo44qcjzyo2dtmvvmna3lfju" },
  vm3: { name: "YouTube Manager (VM3)", user: "ibssh_uln5llthgwgfkqn7mo3xuriheu" },
  vm4: { name: "n8n Manager (VM4)", user: "ibssh_w3ejllj5xjqgajdu7j56d2bjy4" },
};

const globalChat = globalThis as typeof globalThis & {
  __nilaGroupChat?: GroupChatMessage[];
  __nilaSeenTgIds?: Set<string>;
  __nilaSeenEvtSeqs?: Set<number>;
  __nilaLastTgSync?: number;
  __nilaLastTgSid?: string;
  __nilaSessionNum?: number;
  __nilaCurrentSession?: string;
};

const messages = (globalChat.__nilaGroupChat ??= [
  {
    id: "init-sys-1",
    sender: "system",
    senderName: "Session #1",
    target: "group",
    text: `🟢 Session #1 Started · Live Company Group (${new Date().toTimeString().slice(0, 8)})`,
    time: new Date().toTimeString().slice(0, 8),
    sessionLabel: "Session #1",
  },
]);
const seenTgIds = (globalChat.__nilaSeenTgIds ??= new Set<string>());
const seenEvtSeqs = (globalChat.__nilaSeenEvtSeqs ??= new Set<number>());
globalChat.__nilaSessionNum ??= 1;
globalChat.__nilaCurrentSession ??= "Session #1";

function startNewSessionMarker(sourceLabel: string) {
  globalChat.__nilaSessionNum = (globalChat.__nilaSessionNum ?? 1) + 1;
  const label = `Session #${globalChat.__nilaSessionNum}`;
  globalChat.__nilaCurrentSession = label;
  const tStr = new Date().toTimeString().slice(0, 8);
  addMsg("system", label, "group", `🟢 ${label} Started · ${sourceLabel} (${tStr})`);
  return label;
}

async function syncLiveTelegramAndWork() {
  const now = Date.now();
  if (globalChat.__nilaLastTgSync && now - globalChat.__nilaLastTgSync < 3500) return;
  globalChat.__nilaLastTgSync = now;

  // 1. Pull recent Telegram messages & Nila replies from Oracle state.db
  const py = [
    "import sqlite3, json",
    "conn = sqlite3.connect('/home/opc/.hermes/state.db')",
    "rows = conn.execute(\"\"\"",
    "  SELECT m.id, m.role, m.content, m.timestamp, m.session_id",
    "  FROM messages m",
    "  JOIN sessions s ON m.session_id = s.id",
    "  WHERE s.source = 'telegram' AND s.chat_type='dm' AND s.chat_id='933397101'",
    "  AND m.active=1 AND m.tool_calls IS NULL AND m.role IN ('user', 'assistant') AND m.content IS NOT NULL AND length(trim(m.content)) > 0",
    "  ORDER BY m.id DESC LIMIT 16",
    "\"\"\").fetchall()",
    "print(json.dumps([{'id': r[0], 'role': r[1], 'text': r[2], 'ts': r[3], 'sid': r[4]} for r in reversed(rows)]))",
  ].join("\n");
  const pyB64 = Buffer.from(py, "utf8").toString("base64");
  try {
    const { stdout } = await execFileAsync(
      "wsl",
      [
        "-d", "Ubuntu-24.04", "-u", "hermes", "--",
        "ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=5", "-i", "/home/hermes/.ssh/id_ed25519",
        "opc@140.245.199.53", `echo ${pyB64} | base64 -d | python3 -`,
      ],
      { timeout: 8000 }
    );
    const tgRows = JSON.parse(stdout.trim() || "[]") as { id: number; role: string; text: string; ts: number; sid?: string }[];
    for (const r of tgRows) {
      const key = `tg-${r.id}`;
      if (seenTgIds.has(key)) continue;
      seenTgIds.add(key);
      if (r.sid && globalChat.__nilaLastTgSid && r.sid !== globalChat.__nilaLastTgSid) {
        startNewSessionMarker(`Telegram (${r.sid.slice(-6)})`);
      }
      if (r.sid) globalChat.__nilaLastTgSid = r.sid;
      const tStr = new Date((r.ts || Date.now() / 1000) * 1000).toTimeString().slice(0, 8);
      messages.push({
        id: key,
        sender: r.role === "user" ? "boss" : "oracle",
        senderName: r.role === "user" ? "Ashok (Boss · Telegram)" : "Nila (Manager)",
        target: "group",
        text: r.text,
        time: tStr,
      });
    }
  } catch {
    // Ignore transient SSH errors
  }

  // 2. Pull live VM work events from ssh-prober
  try {
    const wf = await getWorkforceStatus();
    for (const evt of wf.events) {
      if (seenEvtSeqs.has(evt.seq)) continue;
      seenEvtSeqs.add(evt.seq);
      if (evt.id === "vm1" || evt.id === "vm2" || evt.id === "vm3" || evt.id === "vm4") {
        const isWorking = evt.dir === "to_worker";
        messages.push({
          id: `evt-${evt.seq}`,
          sender: evt.id,
          senderName: `${VM_SSH[evt.id].name}`,
          target: "group",
          text: evt.failed ? "Request failed" : isWorking ? `⚙️ Working: ${evt.task}` : `✅ Update: ${evt.task}`,
          time: evt.time || new Date().toTimeString().slice(0, 8),
        });
      }
    }
  } catch {
    // Ignore
  }

  if (messages.length > 80) messages.splice(0, messages.length - 80);
}

function addMsg(sender: GroupChatMessage["sender"], senderName: string, target: ChatTarget, text: string) {
  messages.push({
    id: `${sender}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender,
    senderName,
    target,
    text,
    time: new Date().toTimeString().slice(0, 8),
  });
  if (messages.length > 80) messages.splice(0, messages.length - 80);
}

function cleanHermesOutput(raw: string): string {
  return raw
    .replace(/\r/g, "")
    .split("\n")
    .filter((l) => {
      const t = l.trim();
      return !t.startsWith("session_id:") && !t.startsWith("│");
    })
    .join("\n")
    .trim();
}

interface WorkerReply {
  ok: boolean;
  text: string;
}

async function askWorkerVm(vmId: WorkerId, prompt: string, sender: "oracle" | "boss" = "oracle", context=prompt): Promise<WorkerReply> {
  const vm = VM_SSH[vmId];
  const b64 = Buffer.from(prompt, "utf8").toString("base64");
  const remoteCmd = `P=$(echo ${b64} | base64 -d); timeout 90 /data/workspace/hermes-agent/.venv/bin/hermes chat -Q --yolo -q "$P" 2>&1`;

  pushWebhookEvent({ id: vmId, from: sender, to: vmId, dir: "to_worker", task: caption({task:context,dir:"to_worker"}), progress: 50 });
  try {
    const { stdout } = await execFileAsync(
      "ssh",
      ["-o", "BatchMode=yes", "-o", "ConnectTimeout=8", "-p", "2222", `${vm.user}@ssh.instabox.sh`, remoteCmd],
      { timeout: 95_000 }
    );
    const text = cleanHermesOutput(stdout);
    if (!text) {
      pushWebhookEvent({
        id: vmId,
        from: vmId, to: sender, dir: "to_manager",
        task: "Worker returned no response",
        progress: 0,
        activity: "degraded",
      });
      return { ok: false, text: `${vm.name} returned no response.` };
    }
    pushWebhookEvent({ id: vmId, from: vmId, to: sender, dir: "to_manager", task: caption({task:"Reply · "+text,dir:"to_manager"}), progress: 25 });
    return { ok: true, text };
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? ` (${String(err.code)})` : "";
    pushWebhookEvent({
      id: vmId,
      from: vmId, to: sender, dir: "to_manager",
      task: "Worker request failed",
      progress: 0,
      activity: "degraded",
    });
    return { ok: false, text: `Request to ${vm.name} failed${code}. Check SSH and Hermes logs.` };
  }
}

async function callOracleLLM(systemPrompt: string, userPrompt: string, jsonMode = false): Promise<string> {
  const py = [
    "import os, json, urllib.request",
    `SYS_P = ${JSON.stringify(systemPrompt)}`,
    `USR_P = ${JSON.stringify(userPrompt)}`,
    `JSON_MODE = ${jsonMode ? "True" : "False"}`,
    "env = {}",
    "for line in open(os.path.expanduser('~/.hermes/.env')):",
    "    if '=' in line and not line.strip().startswith('#'):",
    "        k, v = line.strip().split('=', 1)",
    "        env[k] = v.strip().strip('\"').strip(\"'\")",
    "payload = {",
    "    'model': 'nvidia/nemotron-3.5-super-vl-120b-a12b',",
    "    'messages': [",
    "        {'role': 'system', 'content': SYS_P},",
    "        {'role': 'user', 'content': USR_P}",
    "    ],",
    "    'max_tokens': 900,",
    "    'temperature': 0.3",
    "}",
    "if JSON_MODE:",
    "    payload['response_format'] = {'type': 'json_object'}",
    "req = urllib.request.Request(",
    "    'https://integrate.api.nvidia.com/v1/chat/completions',",
    "    data=json.dumps(payload).encode(),",
    "    headers={'Authorization': 'Bearer ' + env.get('NVIDIA_API_KEY', ''), 'Content-Type': 'application/json'}",
    ")",
    "with urllib.request.urlopen(req, timeout=25) as r:",
    "    res = json.loads(r.read().decode())",
    "print(res['choices'][0]['message']['content'].strip())",
  ].join("\n");

  const pyB64 = Buffer.from(py, "utf8").toString("base64");
  const remoteCmd = `echo ${pyB64} | base64 -d | python3 -`;

  const { stdout } = await execFileAsync(
    "wsl",
    [
      "-d", "Ubuntu-24.04", "-u", "hermes", "--",
      "ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=6", "-i", "/home/hermes/.ssh/id_ed25519",
      "opc@140.245.199.53", remoteCmd,
    ],
    { timeout: 32_000 }
  );
  return stdout.trim();
}

async function runGroupTalk(bossText: string): Promise<{ failures: string[] }> {
  pushWebhookEvent({ id: "boss", dir: "to_nila", task: caption({task:bossText,dir:"to_nila"}), progress: 40 });

  const low = bossText.toLowerCase();
  const chain: { vm: WorkerId; nilaAsk: string; task: string }[] = [];

  const hasLifeTraker = isLifeTrakerIntent(bossText);
  const hasAssist =
    hasLifeTraker ||
    [
      "briefing",
      "schedule",
      "task",
      "todo",
      "note",
      "email",
      "calendar",
      "remind",
      "assistant",
      "vm1",
    ].some((kw) => low.includes(kw));

  const hasVideo = ["edit", "render", "hyperframes", "ffmpeg", "video", "script", "vm2"].some((kw) =>
    low.includes(kw)
  );

  const hasYouTube = ["youtube", "thumbnail", "sheet", "drive", "upload", "deepminute", "vm3"].some((kw) =>
    low.includes(kw)
  );

  const hasN8n = ["n8n", "workflow", "webhook", "automation", "trigger", "vm4"].some((kw) =>
    low.includes(kw)
  );

  if (hasAssist) {
    const ltHint = hasLifeTraker
      ? " First run skill_view('lifetraker-db') and use /data/workspace/personal-assistant/lifetraker/lifetraker_client.py (get-settings / snapshot first, then update-profile, set-theme, update-schedule, update-split, update-budget-settings, update-study-settings, update-diet-plan, update-gym-settings, or log-* commands) to inspect or update Ashok's LifeTraker Firestore data."
      : "";
    chain.push({
      vm: "vm1",
      nilaAsk: `Hey @Personal Assistant (VM1), please handle this request from Boss: "${bossText}" and report back to me.`,
      task: `You are Personal Assistant (VM1). Nila asked you to take this task: ${bossText}.${ltHint} Reply directly to @Nila in 2 short sentences confirming your verified findings or exact fields updated.`,
    });
  }

  if (hasVideo && !hasYouTube) {
    chain.push({
      vm: "vm2",
      nilaAsk: `Hey @Video Editor (VM2), please handle the scriptwriting and video rendering for "${bossText}" using video-editor-flow (HyperFrames / FFmpeg).`,
      task: `You are Video Editor (VM2) in our company group chat. Nila asked you to script and edit/render "${bossText}" via video-editor-flow (HyperFrames / FFmpeg). Reply directly to @Nila and @Ashok (Boss) in 2-3 short sentences confirming your plan.`,
    });
  } else if (hasYouTube && !hasVideo) {
    chain.push({
      vm: "vm3",
      nilaAsk: `Hey @YouTube Manager (VM3), please handle the YouTube research, thumbnail, Sheets/Drive, or upload work for "${bossText}" and report back.`,
      task: `You are YouTube Manager (VM3) in our company group chat. Nila assigned you "${bossText}". Reply directly to @Nila in 2-3 short sentences confirming what you are handling and your next step.`,
    });
  } else if (hasYouTube && hasVideo) {
    chain.push({
      vm: "vm3",
      nilaAsk: `Hey @YouTube Manager (VM3), please take this task first — prepare the topic research, thumbnail, and DeepMinute sheet plan for "${bossText}", then let me know.`,
      task: `You are YouTube Manager (VM3) in our company group chat. Nila just asked you to prepare the topic research, thumbnail, and DeepMinute sheet plan for: "${bossText}". Reply directly to @Nila in 2-3 short sentences confirming what you prepared and handing it back to Nila.`,
    });
    chain.push({
      vm: "vm2",
      nilaAsk: `Thanks @YouTube Manager (VM3)! Now @Video Editor (VM2), please take VM3's package and handle the scriptwriting and video render using video-editor-flow (HyperFrames / FFmpeg).`,
      task: `You are Video Editor (VM2) in our company group chat. Nila just forwarded YouTube Manager's plan to you for: "${bossText}". Reply directly to @Nila and @Ashok (Boss) in 2-3 short sentences confirming you're taking it with video-editor-flow (HyperFrames / FFmpeg).`,
    });
  }

  if (hasN8n) {
    chain.push({
      vm: "vm4",
      nilaAsk: `Hey @n8n Manager (VM4), please handle the n8n workflow/automation work for "${bossText}" and report back.`,
      task: `You are n8n Manager (VM4). Nila asked you to handle this n8n automation request: ${bossText}. Reply directly to @Nila in 2 short sentences confirming your next step.`,
    });
  }

  if (chain.length === 0) {
    chain.push({
      vm: "vm1",
      nilaAsk: `Hey @Personal Assistant (VM1), please take this request from Boss: "${bossText}" and report back to me.`,
      task: `You are Personal Assistant (VM1). Nila asked you to handle this request: ${bossText}. Reply directly to @Nila in 2 short sentences confirming you took it and your next step.`,
    });
  }

  const thread: string[] = [`Ashok (Boss): ${bossText}`];
  const failures: string[] = [];

  for (let i = 0; i < chain.length; i++) {
    const step = chain[i];
    // 1. Nila assigns the step to that specific teammate
    addMsg("oracle", "Nila (Manager)", "group", step.nilaAsk);
    thread.push(`Nila (Manager): ${step.nilaAsk}`);

    // 2. That teammate's real AI replies back to Nila in the group
    const workerPrompt = `Recent company group chat:\n${thread.join("\n")}\n\n${step.task}`;
    const reply = await askWorkerVm(step.vm, workerPrompt, "oracle", bossText);
    addMsg(
      reply.ok ? step.vm : "system",
      reply.ok ? VM_SSH[step.vm].name : "Orchestrator",
      "group",
      reply.text
    );
    thread.push(`${reply.ok ? VM_SSH[step.vm].name : "Orchestrator"}: ${reply.text}`);
    if (!reply.ok) {
      failures.push(VM_SSH[step.vm].name);
      addMsg("system", "Orchestrator", "group", `Halted downstream chain because prerequisite worker (${VM_SSH[step.vm].name}) failed.`);
      break;
    }
  }

  const workerNames = chain.map((c) => VM_SSH[c.vm].name).join(" → ");
  const wrapMsg = failures.length > 0
    ? `Worker chain halted due to failure in: ${failures.join(", ")}. Completion has not been verified.`
    : `Responses received from ${workerNames}. Task completion has not been independently verified.`;
  addMsg("oracle", "Nila (Manager)", "group", wrapMsg);
  pushWebhookEvent({
    id: "boss",
    dir: "to_boss",
    task: failures.length > 0 ? "Worker chain halted on failure" : "Worker replies received; awaiting verification",
    progress: failures.length > 0 ? 0 : 25,
    activity: failures.length > 0 ? "degraded" : "ready",
  });
  return { failures };
}

function isAuthorizedLocalExec(req: Request): boolean {
  const expected = process.env.NILATRACK_EXEC_TOKEN?.trim();
  if (!expected) return true;
  const auth = req.headers.get("authorization") ?? "";
  const hdr = req.headers.get("x-nilatrack-token") ?? "";
  return auth === `Bearer ${expected}` || hdr === expected;
}

async function telegramMirror() {
  const jar = await cookies();
  const secret = process.env.ORACLE_API_TOKEN;
  const headers = { "Cache-Control": "private, no-store" };
  if (!secret) return NextResponse.json({error:"Bridge unavailable"}, {status:503, headers});
  const sign = (value: string) => createHmac("sha256", secret).update("chat:"+value).digest("hex");
  const [id, expires, signature] = (jar.get("nila-chat")?.value || "").split(".");
  const linked = !!id && Number(expires)>Date.now() && signature===sign(id+"."+expires);
  let pending = jar.get("nila-link")?.value;
  if (!linked && !pending) {
    pending = randomUUID();
    jar.set("nila-link", pending, {httpOnly:true, secure:true, sameSite:"strict", maxAge:600});
  }
  const code = "Link NilaTrack browser " + sign("link:"+pending).slice(0,20);
  const locked = () => NextResponse.json({messages:[], hosted:true, link:code, currentSession:"Connect Telegram"}, {headers});
  if (!linked && !jar.get("nila-link")) return locked();
  try {
    const res = await fetch(process.env.ORACLE_API_URL!.replace(/\/+$/, "")+"/api/chat", {
      headers:{Authorization:"Bearer "+secret}, cache:"no-store", signal:AbortSignal.timeout(7000)
    });
    if (!res.ok) throw new Error("Chat unavailable");
    const rows: (GroupChatMessage & {ts:number})[] = (await res.json()).messages;
    if (!linked) {
      if (!rows.some(m => m.sender==="boss" && m.text.trim()===code && m.ts*1000>Date.now()-600000)) return locked();
      const value = randomUUID()+"."+(Date.now()+86400000);
      jar.set("nila-chat",value+"."+sign(value),{httpOnly:true,secure:true,sameSite:"strict",maxAge:86400});
      jar.delete("nila-link");
    }
    return NextResponse.json({hosted:true,currentSession:"Telegram · IST",messages:rows.filter(m=>!m.text.startsWith("Link NilaTrack browser "))},{headers});
  } catch {
    return NextResponse.json({error:"Telegram sync unavailable"},{status:503,headers});
  }
}

export async function GET() {
  if (process.env.ORACLE_API_URL) return telegramMirror();
  if (!process.env.ORACLE_API_URL) {
    await syncLiveTelegramAndWork();
  }
  return NextResponse.json(
    { messages: messages.slice(-60), currentSession: globalChat.__nilaCurrentSession },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  if (process.env.ORACLE_API_URL) {
    return NextResponse.json(
      {
        error: "Read-only Vercel bridge mode — dispatch commands via Telegram @n8nashokbot or localhost.",
        messages: messages.slice(-60),
      },
      { status: 501 }
    );
  }
  if (!isAuthorizedLocalExec(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { action?: string; target?: ChatTarget; message?: string };
  if (body.action === "new_session") {
    const label = startNewSessionMarker("Web Group Chat");
    return NextResponse.json({ messages: messages.slice(-60), currentSession: label });
  }
  const text = (body.message ?? "").trim();
  if (!text) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  let target: ChatTarget = body.target || "group";
  const lower = text.toLowerCase();
  if (target === "group") {
    if (lower.startsWith("@vm1")) target = "vm1";
    else if (lower.startsWith("@vm2")) target = "vm2";
    else if (lower.startsWith("@vm3")) target = "vm3";
    else if (lower.startsWith("@vm4")) target = "vm4";
    else if (lower.startsWith("@nila")) target = "oracle";
  }

  addMsg("boss", "Ashok (Boss)", target, text);

  if (target === "vm1" || target === "vm2" || target === "vm3" || target === "vm4") {
    const directPrompt =
      target === "vm1" && isLifeTrakerIntent(text)
        ? `Load skill_view('lifetraker-db') and use /data/workspace/personal-assistant/lifetraker/lifetraker_client.py (get-settings / snapshot first, then the matching update-* or log-* command) to handle: ${text}`
        : text;
    const reply = await askWorkerVm(target, directPrompt, "boss", text);
    addMsg(
      reply.ok ? target : "system",
      reply.ok ? VM_SSH[target].name : "Orchestrator",
      target,
      reply.text
    );
    if (!reply.ok) {
      return NextResponse.json(
        { error: "Worker request failed", messages: messages.slice(-60) },
        { status: 502 }
      );
    }
    addMsg("system", "Orchestrator", target, "Worker response received; task completion has not been independently verified.");
  } else if (target === "oracle") {
    pushWebhookEvent({ id: "boss", dir: "to_nila", task: caption({task:text,dir:"to_nila"}), progress: 60 });
    let replyText: string;
    try {
      if (isLifeTrakerIntent(text)) {
        const vm1Reply = await askWorkerVm(
          "vm1",
          `Load skill_view('lifetraker-db') and use /data/workspace/personal-assistant/lifetraker/lifetraker_client.py (run get-settings or snapshot first, then run the matching update-* or log-* command cleanly) to execute Ashok's request: ${text}`
        );
        if (!vm1Reply.ok) {
          addMsg("system", "Orchestrator", target, vm1Reply.text);
          return NextResponse.json(
            { error: "Worker request failed", messages: messages.slice(-60) },
            { status: 502 }
          );
        }
        replyText = await callOracleLLM(
          `You are Nila, Ashok's AI Coordinator. VM1 (Personal Assistant) just executed Ashok's LifeTraker request. Summarize ONLY the verified VM1 result concisely and accurately for Ashok (do not invent any additional changes).`,
          `Ashok asked: ${text}\n\nVerified VM1 output:\n${vm1Reply.text}`
        );
      } else {
        replyText = await callOracleLLM(
          `You are Nila, Ashok's 24/7 AI Coordinator on Oracle Cloud managing VM1 (Personal Assistant), VM2 (Video Editor), VM3 (YouTube Manager), VM4 (n8n Manager). VM1 has the 'lifetraker-db' skill for LifeTraker database lookups/writes and settings.\n\n${LIFETRAKER_SYSTEM_SCHEMA}\n\nBe concise and direct.`,
          text
        );
      }
    } catch {
      pushWebhookEvent({
        id: "boss",
        dir: "to_boss",
        task: "Nila request failed",
        progress: 0,
        activity: "degraded",
      });
      addMsg("system", "Orchestrator", target, "Could not reach Nila. Check Oracle/model logs.");
      return NextResponse.json(
        { error: "Nila request failed", messages: messages.slice(-60) },
        { status: 502 }
      );
    }
    pushWebhookEvent({ id: "boss", dir: "to_boss", task: caption({task:"Nila · "+replyText,dir:"to_boss"}), progress: 100, activity: "ready" });
    addMsg("oracle", "Nila (Oracle Coordinator)", target, replyText);
  } else {
    const result = await runGroupTalk(text);
    if (result.failures.length > 0) {
      return NextResponse.json(
        { error: "One or more worker requests failed", messages: messages.slice(-60) },
        { status: 502 }
      );
    }
  }

  return NextResponse.json({ messages: messages.slice(-60) });
}
