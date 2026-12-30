import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { ActivityState, AgentNode, FlowEvent, WorkflowHook, WorkforceStatus } from "@/types/workforce";

const execFileAsync = promisify(execFile);

export interface VmSpec {
  id: "oracle" | "vm1" | "vm2" | "vm3" | "vm4";
  name: string;
  role: string;
  tier: "Manager" | "Employee";
  host: string;
  transport: "oracle_wsl" | "instabox";
  user: string;
  model: string;
  cmd: string;
}

export const VMS: VmSpec[] = [
  {
    id: "oracle",
    name: "Nila",
    role: "24/7 Main Coordinator",
    tier: "Manager",
    host: "hermusaget (Oracle)",
    transport: "oracle_wsl",
    user: "opc",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b (fb: step-5-preview, gemini-2.5-flash)",
    cmd: "uptime -p; echo '---'; free -m | python3 -c \"import sys; l=[x.split() for x in sys.stdin if x.startswith('Mem:')][0]; print(f'{l[2]}/{l[1]} MB')\"; echo '---'; df -hP / | python3 -c \"import sys; l=list(sys.stdin)[1].split(); print(f'{l[2]}/{l[1]} ({l[4]})')\"; echo '---'; ((pgrep -f 'gateway run' >/dev/null || XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user is-active --quiet hermes-gateway.service) && echo active || echo inactive); echo '---'; tail -n 10 ~/.hermes/logs/agent.log 2>/dev/null; echo '---'; ((pgrep -f 'gateway run' >/dev/null || XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user is-active --quiet hermes-gateway.service) && echo available || echo missing)",
  },
  {
    id: "vm1",
    name: "Personal Assistant",
    role: "Briefings, Tasks, Notes & Inbox",
    tier: "Employee",
    host: "instabox-ai",
    transport: "instabox",
    user: "ibssh_wlzcpvfipjmfvndujo7evhrhdm",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b (fb: step-5-preview, gemini-2.5-flash)",
    cmd: "uptime -p; echo '---'; free -m | awk '/^Mem:/{print $3\"/\"$2\" MB\"}'; echo '---'; df -P /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'personal-assistant'; echo '---'; ps -eo pid,args | grep -E 'hermes chat' | grep -vE 'grep|bash -c|ssh' | cut -c1-180 | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/jobs/*/status.json /data/workspace/personal-assistant/{briefings,tasks,notes}/* 2>/dev/null | head -n 4; echo '---'; if test -x /data/workspace/hermes-agent/.venv/bin/hermes; then echo available; else echo missing; fi",
  },
  {
    id: "vm2",
    name: "Video Editor",
    role: "Scriptwriting, viral-16-styles & agy",
    tier: "Employee",
    host: "bold-maple-7380",
    transport: "instabox",
    user: "ibssh_f3zo44qcjzyo2dtmvvmna3lfju",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b (fb: gemini-2.5-flash)",
    cmd: "uptime -p; echo '---'; free -m | awk '/^Mem:/{print $3\"/\"$2\" MB\"}'; echo '---'; df -P /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'video-editor'; echo '---'; ps -eo pid,args | grep -E 'render_router|render\\.mjs|agy|ffmpeg|hermes chat' | grep -vE 'grep|bash -c|ssh' | cut -c1-180 | head -n 5 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/jobs/*/output/*.mp4 /data/workspace/video-editor/renders/*.mp4 2>/dev/null | head -n 3; echo '---'; if test -x /data/workspace/hermes-agent/.venv/bin/hermes; then echo available; else echo missing; fi",
  },
  {
    id: "vm3",
    name: "YouTube Manager",
    role: "Research, Thumbnails, Sheets/Drive & Upload",
    tier: "Employee",
    host: "hemusyoutube",
    transport: "instabox",
    user: "ibssh_uln5llthgwgfkqn7mo3xuriheu",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b (fb: gemini-2.5-flash)",
    cmd: "uptime -p; echo '---'; free -m | awk '/^Mem:/{print $3\"/\"$2\" MB\"}'; echo '---'; df -P /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'youtube-mgr'; echo '---'; ps -eo pid,args | grep -E 'youtube_upload|sync_sheet|upload_to_drive|generate_thumbnail|hermes chat' | grep -vE 'grep|bash -c|ssh' | cut -c1-180 | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/jobs/*/status.json /data/workspace/youtube-manager/{research,thumbnails}/* 2>/dev/null | head -n 5; echo '---'; if test -x /data/workspace/hermes-agent/.venv/bin/hermes; then echo available; else echo missing; fi",
  },
  {
    id: "vm4",
    name: "n8n Manager",
    role: "n8n Workflows, Webhooks & Automation",
    tier: "Employee",
    host: "keen-comet-6631",
    transport: "instabox",
    user: "ibssh_w3ejllj5xjqgajdu7j56d2bjy4",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b (fb: nemotron-bolt-e4b, gemini-2.5-flash)",
    cmd: "uptime -p; echo '---'; free -m | awk '/^Mem:/{print $3\"/\"$2\" MB\"}'; echo '---'; df -P /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; (curl -sf http://127.0.0.1:5678/healthz >/dev/null && echo 'n8n:up' || echo 'n8n:down'); echo '---'; ps -eo pid,args | grep -E 'hermes chat|n8n_api' | grep -vE 'grep|bash -c|ssh|dockerd|containerd' | cut -c1-180 | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/jobs/*/status.json /data/workspace/n8n-manager/workflows/*.json 2>/dev/null | head -n 4; echo '---'; if test -x /data/workspace/hermes-agent/.venv/bin/hermes; then echo available; else echo missing; fi",
  },
];

const globalStore = globalThis as typeof globalThis & {
  __nilaCache?: { ts: number; data: WorkforceStatus | null };
  __nilaPrevActivity?: Record<string, ActivityState>;
  __nilaTgLines?: Set<string>;
  __nilaLastHook?:WorkflowHook;
  __nilaEvents?: FlowEvent[];
  __nilaWebhooks?: Record<string, { task: string; progress: number; activity: ActivityState; ts: number }>;
};

const cache = (globalStore.__nilaCache ??= { ts: 0, data: null });
const prevActivity = (globalStore.__nilaPrevActivity ??= {});
const events = (globalStore.__nilaEvents ??= []);
// More than one worker can finish in the same millisecond.
function nextSequence() {
  return Math.max(Date.now(), (events.at(-1)?.seq ?? 0) + 1);
}

export function recordWorkflowHook(hook:WorkflowHook){
  globalStore.__nilaLastHook=hook;
}
export function lastWorkflowHook(){
  return globalStore.__nilaLastHook;
}
export function recentEvents() {
  return events.slice(-30);
}

const webhooks = (globalStore.__nilaWebhooks ??= {});

function deriveTask(
  vmId: VmSpec["id"],
  status: "online" | "sleeping" | "degraded",
  svc: string,
  logs: string[],
  extra: string[]
): { task: string; progress: number; activity: ActivityState } {
  if (status === "degraded") {
    if (vmId === "vm4" && svc.includes("n8n:down")) {
      return { task: "n8n offline (:5678) · Check Docker/n8n", progress: 0, activity: "degraded" };
    }
    return { task: "Agent health check failed · See diagnostics", progress: 0, activity: "degraded" };
  }
  const wh = webhooks[vmId];
  if (wh && Date.now() - wh.ts < 60_000) {
    return { task: wh.task, progress: wh.progress, activity: wh.activity };
  }
  if (status === "sleeping") {
    return { task: "Paused (30m idle) · Waiting for Wake", progress: 0, activity: "sleeping" };
  }

  const joined = logs.join("\n");

  if (vmId === "oracle") {
    let lastIn = -1;
    let lastOut = -1;
    logs.forEach((l, i) => {
      if (l.includes("inbound message")) lastIn = i;
      if (l.includes("Sending response")) lastOut = i;
    });
    if (lastIn > lastOut) return { task: "Thinking & Delegating Telegram task", progress: 65, activity: "working" };
    if (logs.at(-1)?.includes("Sending response")) return { task: "Delivered update to Boss · Waiting", progress: 100, activity: "ready" };
    return { task: "24/7 Online · Waiting on @n8nashokbot", progress: 0, activity: svc === "active" ? "ready" : "degraded" };
  }

  if (vmId === "vm1") {
    if (logs.length > 0 && logs[0] !== "IDLE") {
      return { task: "Getting details · Updating briefings & tasks", progress: 55, activity: "working" };
    }
    if (extra.length > 0) return { task: `Ready · ${path.basename(extra[0])}`, progress: 0, activity: "ready" };
    return { task: "Waiting for work · Personal Assistant Ready", progress: 0, activity: "ready" };
  }

  if (vmId === "vm2") {
    const isRunning = logs.length > 0 && logs[0] !== "IDLE";
    if (isRunning) {
      if (joined.includes("render_router") || joined.includes("render.mjs")) return { task: "Editing · Rendering 1080p frames", progress: 65, activity: "working" };
      if (joined.includes("agy")) return { task: "Start generating script & visuals (agy)", progress: 45, activity: "working" };
      if (joined.includes("ffmpeg")) return { task: "Editing · Encoding MP4 + audio mix", progress: 85, activity: "working" };
      if (joined.includes("hermes")) return { task: "Start generating video script & plan", progress: 35, activity: "working" };
      return { task: "Editing video composition", progress: 50, activity: "working" };
    }
    const mp4 = extra.find((l) => l.endsWith(".mp4"));
    if (mp4) {
      const folder = path.basename(path.dirname(mp4));
      return { task: `Ready · Last: ${folder}/${path.basename(mp4)}`, progress: 0, activity: "ready" };
    }
    return { task: "Waiting for work · Video Editor Ready", progress: 0, activity: "ready" };
  }

  if (vmId === "vm3") {
    if (logs.length > 0 && logs[0] !== "IDLE") {
      if (joined.includes("youtube_upload")) return { task: "Uploading to DeepMinute YouTube", progress: 75, activity: "working" };
      if (joined.includes("upload_to_drive") || joined.includes("sync_sheet")) return { task: "Syncing Google Drive / Sheet", progress: 65, activity: "working" };
      if (joined.includes("generate_thumbnail")) return { task: "Editing YouTube thumbnail", progress: 60, activity: "working" };
      return { task: "Getting details · Researching topics", progress: 55, activity: "working" };
    }
    if (extra.length > 0) return { task: `Ready · ${path.basename(extra[0])}`, progress: 0, activity: "ready" };
    return { task: "Waiting for work · YouTube Manager Ready", progress: 0, activity: "ready" };
  }

  if (logs.length > 0 && logs[0] !== "IDLE") {
    if (joined.includes("n8n_api")) return { task: "Deploying / testing n8n workflow", progress: 60, activity: "working" };
    return { task: "Managing n8n workflows & webhooks", progress: 50, activity: "working" };
  }
  if (extra.length > 0) return { task: `n8n online (:5678) · ${path.basename(extra[0])}`, progress: 0, activity: "ready" };
  return { task: "n8n online (:5678) · Workflow Manager Ready", progress: 0, activity: "ready" };
}

export async function runVmCommand(vm: VmSpec, cmd: string, timeout = 12000): Promise<string> {
  const execCmd =
    vm.transport === "oracle_wsl"
      ? {
          bin: "wsl",
          args: [
            "-d", "Ubuntu-24.04", "-u", "hermes", "--",
            "bash", "-c",
            `echo ${Buffer.from(cmd, "utf8").toString("base64")} | base64 -d | ssh -o BatchMode=yes -o ConnectTimeout=4 -i /home/hermes/.ssh/id_ed25519 ${vm.user}@140.245.199.53 bash -s`,
          ],
        }
      : {
          bin: "ssh",
          args: ["-o", "BatchMode=yes", "-o", "ConnectTimeout=4", "-p", "2222", `${vm.user}@ssh.instabox.sh`, cmd],
        };
  const { stdout } = await execFileAsync(execCmd.bin, execCmd.args, { timeout });
  return stdout.trim();
}

async function probeVm(vm: VmSpec): Promise<AgentNode> {
  try {
    const stdout = await runVmCommand(vm, vm.cmd, 12000);
    const parts = stdout.trim().split("---").map((s) => s.trim());
    if (parts.length < (vm.id==="oracle"?6:7) || !parts[0]) {
      throw new Error("Incomplete status response");
    }
    const uptime = parts[0] || "running";
    const ram = parts[1] || "?";
    const disk = parts[2] || "?";
    const svc = parts[3] || "ok";
    const logs = parts[4] ? parts[4].split(/\r?\n/) : [];
    const extra = parts[5] ? parts[5].split(/\r?\n/) : [];

    const agentHealth =
      vm.id === "oracle"
        ? svc === "active" && parts[5] === "available" ? "ready" : "unavailable"
        : vm.id === "vm4"
        ? parts[6] === "available" && !svc.includes("n8n:down") ? "ready" : "unavailable"
        : parts[6] === "available" ? "ready" : "unavailable";
    const status = agentHealth === "ready" ? "online" : "degraded";
    const { task, progress, activity } = deriveTask(vm.id, status, svc, logs, extra);
    const rawLogs = vm.id === "vm2" && extra.length > 0 ? extra : logs;
    const displayLogs = (rawLogs[0] === "IDLE" ? extra : rawLogs).filter(Boolean).slice(-6);

    return {
      id: vm.id,
      name: vm.name,
      role: vm.role,
      tier: vm.tier,
      host: vm.host,
      model: vm.model,
      connectivity: "reachable",
      agentHealth,
      status,
      activity,
      task,
      progress,
      uptime,
      ram,
      disk,
      extra: svc,
      logs: displayLogs.length > 0 ? displayLogs : ["Waiting for work"],
    };
  } catch (error) {
    const { task, progress, activity } = deriveTask(vm.id, "degraded", "offline", [], []);
    const errorCode =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : error instanceof Error ? error.name : "unknown";
    // Do not expose raw SSH stderr, keys or connection strings to the browser.
    const stderr = error && typeof error==="object" && "stderr" in error ? String(error.stderr) : "";
    const reason =
      errorCode==="ENOENT" ? (vm.transport==="oracle_wsl"?"Windows Subsystem for Linux unavailable":"SSH client unavailable") :
      /Bad owner or permissions|Bad configuration option/i.test(stderr)?"SSH configuration rejected":
      /host key verification failed/i.test(stderr)?"SSH host identity unverified":
      /permission denied/i.test(stderr)?"SSH authentication failed":
      /could not resolve hostname/i.test(stderr)?"SSH host lookup failed":
      /timed out/i.test(stderr)?"SSH connection timed out":
      /connection refused/i.test(stderr)?"SSH connection refused":
      /network is unreachable/i.test(stderr)?"SSH network unreachable":
      error instanceof Error && error.message==="Incomplete status response"?error.message:
      `SSH probe failed (${errorCode})`;
    return {
      id: vm.id,
      name: vm.name,
      role: vm.role,
      tier: vm.tier,
      host: vm.host,
      model: vm.model,
      connectivity: "unreachable",
      agentHealth: "unknown",
      status: "degraded",
      activity,
      task,
      progress,
      uptime: "Unknown",
      ram: "-",
      disk: "-",
      extra: "unreachable",
      logs: [reason],
    };
  }
}

export function pushWebhookEvent(payload: {
  id?: string;
  dir?: FlowEvent["dir"];
  from?: FlowEvent["from"];
  to?: FlowEvent["to"];
  task?: string;
  progress?: number;
  activity?: ActivityState;
}) {
  const time = new Date().toTimeString().slice(0, 8);
  const seq = nextSequence();
  if (payload.id === "oracle" || payload.id === "vm1" || payload.id === "vm2" || payload.id === "vm3" || payload.id === "vm4") {
    webhooks[payload.id] = {
      task: payload.task || "Working",
      progress: Number(payload.progress ?? 50),
      activity: payload.activity ?? (payload.dir === "to_manager" || Number(payload.progress ?? 50) >= 100 ? "ready" : "working"),
      ts: Date.now(),
    };
  }
  if (payload.id === "boss" || payload.id === "vm1" || payload.id === "vm2" || payload.id === "vm3" || payload.id === "vm4") {
    events.push({
      id: payload.id,
      dir: payload.dir || "to_worker",
      from: payload.from,
      to: payload.to,
      failed: payload.activity === "degraded",
      seq,
      task: payload.task || "Task update",
      time,
    });
    if (events.length > 30) events.splice(0, events.length - 30);
  }
  cache.ts = 0;
}

function isHousekeepingLog(line: string): boolean {
  return line.includes("hermes_cli.mem_trim") || line.includes("memory trim:");
}

function ingestOracleTelegramEvents(oracleLogs: string[], outEvents: FlowEvent[]) {
  const initialized = !!globalStore.__nilaTgLines;
  const seen = (globalStore.__nilaTgLines ??= new Set<string>());
  for (const line of oracleLogs) {
    const inbound = line.includes("inbound message");
    if ((!inbound && !line.includes("Sending response")) || seen.has(line)) continue;
    seen.add(line);
    if (seen.size > 128) seen.delete(seen.values().next().value!);
    if (initialized) {
      outEvents.push({
        id: "boss",
        dir: inbound ? "to_nila" : "to_boss",
        seq: nextSequence(),
        task: inbound ? "Ashok -> Nila (Telegram)" : "Nila -> Ashok (Reply)",
      });
    }
  }
}

export async function getWorkforceStatus(): Promise<WorkforceStatus> {
  const oracleUrl = process.env.ORACLE_API_URL?.replace(/\/+$/, "");
  const oracleToken = process.env.ORACLE_API_TOKEN;
  if (oracleUrl && oracleToken) {
    const res = await fetch(`${oracleUrl}/api/status`, {
      headers: { Authorization: `Bearer ${oracleToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(18_000),
    });
    if (!res.ok) throw new Error(`Oracle bridge HTTP ${res.status}`);
    const remote = (await res.json()) as WorkforceStatus;
    const bridgeEvents = Array.isArray(remote.events) ? [...remote.events] : [];
    const oracleVm = remote.vms?.find((v) => v.id === "oracle");
    if (oracleVm && Array.isArray(oracleVm.logs)) {
      ingestOracleTelegramEvents(oracleVm.logs, bridgeEvents);
      const meaningfulLogs = oracleVm.logs.filter((l) => l && !isHousekeepingLog(l));
      oracleVm.logs =
        meaningfulLogs.length > 0
          ? meaningfulLogs.slice(-6)
          : ["24/7 Gateway active · waiting for Telegram messages"];
    }
    remote.events = bridgeEvents.slice(-30);
    return remote;
  }

  if (cache.data && Date.now() - cache.ts < 3500) {
    return cache.data;
  }

  const vms = await Promise.all(VMS.map(probeVm));

  for (const vm of vms) {
    const prev = prevActivity[vm.id];
    if (vm.id === "oracle" && vm.connectivity === "reachable") {
      ingestOracleTelegramEvents(vm.logs, events);
      const meaningfulLogs = vm.logs.filter((l) => l && !isHousekeepingLog(l));
      vm.logs =
        meaningfulLogs.length > 0
          ? meaningfulLogs.slice(-6)
          : ["24/7 Gateway active · waiting for Telegram messages"];
    }
    // Webhook-driven activity already has its own message pair.
    const lastUpdate = webhooks[vm.id]?.ts ?? 0;
    if (vm.id !== "oracle" && Date.now() - lastUpdate > 65_000 && prev && prev !== vm.activity) {
      if (vm.activity === "working") {
        events.push({ id: vm.id, dir: "to_worker", seq: nextSequence(), inferred: true, task: vm.task });
      } else if (prev === "working") {
        events.push({ id: vm.id, dir: "to_manager", seq: nextSequence(), inferred: true, task: vm.task });
      }
    }
    prevActivity[vm.id] = vm.activity;
  }

  if (events.length > 30) events.splice(0, events.length - 30);

  const data: WorkforceStatus = {
    checkedAt:Date.now(),
    timestamp: new Date().toTimeString().slice(0, 8),
    boss: {
      id: "boss",
      name: "Ashok (Boss)",
      role: "Owner · Telegram @AshokS135",
      status: "online",
      task: "Telegram · @n8nashokbot",
    },
    vms,
    events: recentEvents(),
  };
  cache.ts = Date.now();
  cache.data = data;
  return data;
}
