import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { ActivityState, AgentNode, FlowEvent, WorkforceStatus } from "@/types/workforce";

const execFileAsync = promisify(execFile);

interface VmSpec {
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

const VMS: VmSpec[] = [
  {
    id: "oracle",
    name: "Nila",
    role: "24/7 Main Coordinator",
    tier: "Manager",
    host: "hermusaget (Oracle)",
    transport: "oracle_wsl",
    user: "opc",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h / | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; systemctl --user is-active hermes-gateway; echo '---'; tail -n 8 ~/.hermes/logs/gateway.log 2>/dev/null",
  },
  {
    id: "vm1",
    name: "Job Applier",
    role: "AI Roles, Resumes & Portals",
    tier: "Employee",
    host: "instabox-ai",
    transport: "instabox",
    user: "ibssh_wlzcpvfipjmfvndujo7evhrhdm",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'job-applier'; echo '---'; pgrep -af '[j]ob|[c]hromium|[p]laywright|cli\\.py' | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/job-applier/applications/* /data/workspace/job-applier/cover_letters/* 2>/dev/null | head -n 4",
  },
  {
    id: "vm2",
    name: "Video Editor",
    role: "ReachMora & Stick-Figure 2D",
    tier: "Employee",
    host: "bold-maple-7380",
    transport: "instabox",
    user: "ibssh_f3zo44qcjzyo2dtmvvmna3lfju",
    model: "nvidia/nemotron-3-ultra-550b-a55b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'video-editor'; echo '---'; pgrep -af '[e]ngine|[f]fmpeg|[s]herpa|[r]ender\\.js' | head -n 5 || echo 'IDLE'; echo '---'; tail -n 6 /data/workspace/video-worker/*/work/render.log ~/reels/*/*.mp4 2>/dev/null | head -n 6; ls -1t /data/workspace/video-worker/*/out/*.mp4 ~/reels/*/*.mp4 2>/dev/null | head -n 2",
  },
  {
    id: "vm3",
    name: "YouTube Manager",
    role: "Research, Scripts & Upload",
    tier: "Employee",
    host: "hemusyoutube",
    transport: "instabox",
    user: "ibssh_uln5llthgwgfkqn7mo3xuriheu",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'youtube-mgr'; echo '---'; pgrep -af '[y]outube_upload|[y]tb|cli\\.py' | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/youtube-manager/context/* /data/workspace/youtube-manager/scripts/* /data/workspace/youtube-manager/ideas/* 2>/dev/null | head -n 5",
  },
  {
    id: "vm4",
    name: "Worker 4",
    role: "Compute, Docker & Browser",
    tier: "Employee",
    host: "keen-comet-6631",
    transport: "instabox",
    user: "ibssh_w3ejllj5xjqgajdu7j56d2bjy4",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    cmd: "uptime -p; echo '---'; free -m | awk '/Mem:/{printf \"%d/%d MB\", $3, $2}'; echo '---'; df -h /data | awk 'NR==2{print $3\"/\"$2\" (\"$5\")\"}'; echo '---'; echo 'worker-node'; echo '---'; pgrep -af '[d]ocker|[c]hromium|cli\\.py' | head -n 4 || echo 'IDLE'; echo '---'; ls -1t /data/workspace/worker/* 2>/dev/null | head -n 4",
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
      return { task: "Searching jobs & prepping applications", progress: 55, activity: "working" };
    }
    return { task: "Waiting for work · Job Applier Ready", progress: 0, activity: "ready" };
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
      if (joined.includes("final")) return { task: "Final MP4 mux", progress: 95, activity: "working" };
      if (joined.includes("render") || joined.includes("ffmpeg")) return { task: "Rendering 2D/9:16 animation", progress: 50, activity: "working" };
    }
    const mp4 = extra.find((l) => l.endsWith(".mp4"));
    if (mp4) return { task: `Waiting for work · Last: ${path.basename(mp4)}`, progress: 0, activity: "ready" };
    return { task: "Waiting for work · Video Studio Ready", progress: 0, activity: "ready" };
  }

  if (vmId === "vm3") {
    if (logs.length > 0 && logs[0] !== "IDLE") {
      return { task: "Researching content & writing script", progress: 60, activity: "working" };
    }
    if (extra.length > 0) return { task: `Waiting for work · Context: ${path.basename(extra[0])}`, progress: 0, activity: "ready" };
    return { task: "Waiting for work · YouTube Hub Ready", progress: 0, activity: "ready" };
  }

  if (logs.length > 0 && logs[0] !== "IDLE") {
    return { task: "Running compute / browser task", progress: 50, activity: "working" };
  }
  return { task: "Waiting for work · Worker 4 Ready", progress: 0, activity: "ready" };
}

async function probeVm(vm: VmSpec): Promise<AgentNode> {
  try {
    const execCmd =
      vm.transport === "oracle_wsl"
        ? {
            bin: "wsl",
            args: [
              "-d", "Ubuntu-24.04", "-u", "hermes", "--",
              "ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=4", "-i", "/home/hermes/.ssh/id_ed25519",
              `${vm.user}@140.245.199.53`, vm.cmd,
            ],
          }
        : {
            bin: "ssh",
            args: ["-o", "BatchMode=yes", "-o", "ConnectTimeout=4", "-p", "2222", `${vm.user}@ssh.instabox.sh`, vm.cmd],
          };

    const { stdout } = await execFileAsync(execCmd.bin, execCmd.args, { timeout: 8000 });
    const parts = stdout.trim().split("---").map((s) => s.trim());
    const uptime = parts[0] || "running";
    const ram = parts[1] || "?";
    const disk = parts[2] || "?";
    const svc = parts[3] || "ok";
    const logs = parts[4] ? parts[4].split(/\r?\n/) : [];
    const extra = parts[5] ? parts[5].split(/\r?\n/) : [];

    const status = vm.id !== "oracle" || svc === "active" ? "online" : "degraded";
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
  if (payload.id === "oracle" || payload.id === "vm1" || payload.id === "vm2" || payload.id === "vm3" || payload.id === "vm4") {
    webhooks[payload.id] = {
      task: payload.task || "Working",
      progress: Number(payload.progress ?? 50),
      ts: Date.now(),
    };
  }
  if (payload.id === "boss" || payload.id === "vm1" || payload.id === "vm2" || payload.id === "vm3" || payload.id === "vm4") {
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
    if (vm.id === "oracle") {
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
    if (prev && prev !== vm.activity && (vm.id === "vm1" || vm.id === "vm2" || vm.id === "vm3" || vm.id === "vm4")) {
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
