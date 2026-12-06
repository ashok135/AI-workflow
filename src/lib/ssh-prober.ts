import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { ActivityState, AgentNode, FlowEvent, WorkforceStatus } from "@/types/workforce";

const execFileAsync = promisify(execFile);

interface VmSpec {
  id: "vm1" | "vm2" | "vm3";
  name: string;
  role: string;
  tier: "Manager" | "Employee";
  host: string;
  user: string;
  model: string;
  cmd: string;
}

const VMS: VmSpec[] = [
  {
    id: "vm1",
    name: "Nila",
    role: "Main Assistant & Coordinator",
    tier: "Manager",
    host: "instabox-ai",
    user: "ibssh_wlzcpvfipjmfvndujo7evhrhdm",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; systemctl --user is-active hermes-gateway; echo '---'; tail -n 8 ~/.hermes/logs/gateway.log 2>/dev/null",
  },
  {
    id: "vm2",
    name: "Video Editor",
    role: "ReachMora 2D Long-Form",
    tier: "Employee",
    host: "bold-maple-7380",
    user: "ibssh_f3zo44qcjzyo2dtmvvmna3lfju",
    model: "nvidia/nemotron-3-ultra-550b-a55b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'reachmora-2d-longform'; echo '---'; pgrep -af '[e]ngine|[f]fmpeg|[s]herpa' | head -n 5 || echo 'IDLE'; echo '---'; tail -n 6 /data/workspace/video-worker/*/work/render.log ~/reachmora-videos/*/work/render.log 2>/dev/null | head -n 8; ls -1t /data/workspace/video-worker/*/out/*.mp4 ~/reachmora-videos/*/out/*.mp4 2>/dev/null | head -n 2",
  },
  {
    id: "vm3",
    name: "YouTube Manager",
    role: "Research, Scripts & Context",
    tier: "Employee",
    host: "hemusyoutube",
    user: "ibssh_uln5llthgwgfkqn7mo3xuriheu",
    model: "ytb-research + ytb-edit-kit",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'context-hub'; echo '---'; pgrep -af '[y]tb|[r]esearch|[s]cript\\.py|[h]ermes' | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/youtube-manager/context/* /data/workspace/youtube-manager/scripts/* /data/workspace/youtube-manager/ideas/* 2>/dev/null | head -n 5",
  },
];

const globalStore = globalThis as typeof globalThis & {
  __nilaCache?: { ts: number; data: WorkforceStatus | null };
  __nilaPrevActivity?: Record<string, ActivityState>;
  __nilaLastTgIn?: string;
  __nilaLastTgOut?: string;
  __nilaEvents?: FlowEvent[];
  __nilaWebhooks?: Record<string, { task: string; progress: number; ts: number }>;
};

const cache = (globalStore.__nilaCache ??= { ts: 0, data: null });
const prevActivity = (globalStore.__nilaPrevActivity ??= {});
const events = (globalStore.__nilaEvents ??= []);
const webhooks = (globalStore.__nilaWebhooks ??= {});

function deriveTask(
  vmId: VmSpec["id"],
  status: "online" | "sleeping" | "degraded",
  svc: string,
  logs: string[],
  extra: string[]
): { task: string; progress: number; activity: ActivityState } {
  const wh = webhooks[vmId];
  if (wh && Date.now() - wh.ts < 60_000) {
    return { task: wh.task, progress: wh.progress, activity: "working" };
  }
  if (status === "sleeping") {
    return { task: "Paused (30m idle) · Waiting for Wake", progress: 0, activity: "sleeping" };
  }

  const joined = logs.join("\n");
  const extraText = extra.join("\n");

  if (vmId === "vm1") {
    let lastIn = -1;
    let lastOut = -1;
    logs.forEach((l, i) => {
      if (l.includes("inbound message")) lastIn = i;
      if (l.includes("Sending response")) lastOut = i;
    });
    if (lastIn > lastOut) return { task: "Thinking & Delegating Telegram task", progress: 65, activity: "working" };
    if (logs.at(-1)?.includes("Sending response")) return { task: "Delivered update to Boss · Waiting", progress: 100, activity: "ready" };
    return { task: "Waiting for Boss on @n8nashokbot", progress: 0, activity: svc === "active" ? "ready" : "degraded" };
  }

  if (vmId === "vm2") {
    const isRunning = logs.length > 0 && logs[0] !== "IDLE";
    if (isRunning) {
      const m = [...extraText.matchAll(/(\d+)\s*\/\s*(\d+)\s*shot/gi)];
      if (m.length > 0) {
        const last = m[m.length - 1];
        const done = Number(last[1]);
        const total = Math.max(1, Number(last[2]));
        const pct = Math.min(95, Math.max(5, Math.round((done / total) * 100)));
        return { task: `Rendering 2D shots (${done}/${total})`, progress: pct, activity: "working" };
      }
      if (joined.includes("audio")) return { task: "Adding music + SFX mix", progress: 85, activity: "working" };
      if (joined.includes("final")) return { task: "Final 1080p MP4 mux", progress: 95, activity: "working" };
      if (joined.includes("align")) return { task: "Aligning voiceover (sherpa-onnx)", progress: 20, activity: "working" };
      if (joined.includes("stills")) return { task: "Rendering contact sheets", progress: 35, activity: "working" };
      if (joined.includes("render") || joined.includes("ffmpeg")) return { task: "Rendering ReachMora 2D frames", progress: 50, activity: "working" };
    }
    const mp4 = extra.find((l) => l.endsWith(".mp4"));
    if (mp4) return { task: `Waiting for work · Last: ${path.basename(mp4)}`, progress: 0, activity: "ready" };
    return { task: "Waiting for work · ReachMora 2D Ready", progress: 0, activity: "ready" };
  }

  if (logs.length > 0 && logs[0] !== "IDLE") {
    return { task: "Researching content & writing script", progress: 60, activity: "working" };
  }
  if (extra.length > 0) {
    return { task: `Waiting for work · Context: ${path.basename(extra[0])}`, progress: 0, activity: "ready" };
  }
  return { task: "Waiting for work · YouTube Hub Ready", progress: 0, activity: "ready" };
}

async function probeVm(vm: VmSpec): Promise<AgentNode> {
  try {
    const { stdout } = await execFileAsync(
      "ssh",
      ["-o", "BatchMode=yes", "-o", "ConnectTimeout=4", "-p", "2222", `${vm.user}@ssh.instabox.sh`, vm.cmd],
      { timeout: 7000 }
    );
    const parts = stdout.trim().split("---").map((s) => s.trim());
    const uptime = parts[0] || "running";
    const ram = parts[1] || "?";
    const disk = parts[2] || "?";
    const svc = parts[3] || "ok";
    const logs = parts[4] ? parts[4].split(/\r?\n/) : [];
    const extra = parts[5] ? parts[5].split(/\r?\n/) : [];

    const status = vm.id !== "vm1" || svc === "active" ? "online" : "degraded";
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
  } catch {
    const { task, progress, activity } = deriveTask(vm.id, "sleeping", "offline", [], []);
    return {
      id: vm.id,
      name: vm.name,
      role: vm.role,
      tier: vm.tier,
      host: vm.host,
      model: vm.model,
      status: "sleeping",
      activity,
      task,
      progress,
      uptime: "paused",
      ram: "-",
      disk: "-",
      extra: "offline",
      logs: ["VM paused or unreachable"],
    };
  }
}

export function pushWebhookEvent(payload: { id?: string; dir?: FlowEvent["dir"]; task?: string; progress?: number }) {
  const time = new Date().toTimeString().slice(0, 8);
  const seq = Date.now();
  if (payload.id === "vm1" || payload.id === "vm2" || payload.id === "vm3") {
    webhooks[payload.id] = {
      task: payload.task || "Working",
      progress: Number(payload.progress ?? 50),
      ts: Date.now(),
    };
  }
  if (payload.id === "boss" || payload.id === "vm2" || payload.id === "vm3") {
    events.push({
      id: payload.id,
      dir: payload.dir || "to_worker",
      seq,
      task: payload.task || "Task update",
      time,
    });
    if (events.length > 30) events.splice(0, events.length - 30);
  }
  cache.ts = 0;
}

export async function getWorkforceStatus(): Promise<WorkforceStatus> {
  if (cache.data && Date.now() - cache.ts < 3500) {
    return cache.data;
  }

  const vms = await Promise.all(VMS.map(probeVm));

  for (const vm of vms) {
    const prev = prevActivity[vm.id];
    if (vm.id === "vm1") {
      const inLine = vm.logs.filter((l) => l.includes("inbound message")).at(-1);
      const outLine = vm.logs.filter((l) => l.includes("Sending response")).at(-1);
      if (inLine && globalStore.__nilaLastTgIn && inLine !== globalStore.__nilaLastTgIn) {
        events.push({ id: "boss", dir: "to_nila", seq: Date.now() + 1, task: "Ashok -> Nila (Telegram)" });
      }
      if (outLine && globalStore.__nilaLastTgOut && outLine !== globalStore.__nilaLastTgOut) {
        events.push({ id: "boss", dir: "to_boss", seq: Date.now() + 2, task: "Nila -> Ashok (Reply)" });
      }
      if (inLine) globalStore.__nilaLastTgIn = inLine;
      if (outLine) globalStore.__nilaLastTgOut = outLine;
    }
    if (prev && prev !== vm.activity && (vm.id === "vm2" || vm.id === "vm3")) {
      if (vm.activity === "working") {
        events.push({ id: vm.id, dir: "to_worker", seq: Date.now(), task: vm.task });
      } else if (prev === "working") {
        events.push({ id: vm.id, dir: "to_manager", seq: Date.now(), task: vm.task });
      }
    }
    prevActivity[vm.id] = vm.activity;
  }

  if (events.length > 30) events.splice(0, events.length - 30);

  const data: WorkforceStatus = {
    timestamp: new Date().toTimeString().slice(0, 8),
    boss: {
      id: "boss",
      name: "Ashok (Boss)",
      role: "Owner · Telegram @AshokS135",
      status: "online",
      task: "Connected via Telegram @n8nashokbot",
    },
    vms,
    events: events.slice(-10),
  };
  cache.ts = Date.now();
  cache.data = data;
  return data;
}
