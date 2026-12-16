import { VMS, runVmCommand, type VmSpec } from "./ssh-prober";

export interface HermesVmInfo {
  id: VmSpec["id"];
  name: string;
  role: string;
  host: string;
  online: boolean;
  disk: string;
  service: string;
  skills: string[];
  jobs: string[];
}

export interface SheetRow {
  id: string;
  date: string;
  topic: string;
  skill: string;
  status: string;
  url: string;
}

export interface BeetleJuiceContact {
  name: string;
  mode: string;
  roast: boolean;
  gif: boolean;
  verified: boolean;
  last_lang: string;
  last_mood: string;
  last_seen: string;
}

export interface BeetleJuiceActivity {
  at: string;
  contact: string;
  mode: string;
  lang: string;
  mood: string;
  gif: boolean;
  model: string;
  ms: number;
}

export interface BeetleJuiceMetrics {
  bot_username: string;
  status: string;
  pid: number;
  started_at_ist: string;
  uptime_sec: number;
  updated_at: string;
  models: {
    friends_primary: string;
    professional_primary: string;
    fallback: string;
  };
  stats: {
    total_replies: number;
    gif_sent_count: number;
    errors: number;
    avg_latency_ms: number;
    lang_counts: Record<string, number>;
    mood_counts: Record<string, number>;
    cached_gifs: number;
    total_gifs: number;
  };
  contacts: BeetleJuiceContact[];
  activity_feed: BeetleJuiceActivity[];
}

export interface HermesDashboardData {
  timestamp: string;
  vms: HermesVmInfo[];
  sheet: SheetRow[];
  beetlejuice: BeetleJuiceMetrics | null;
}

const globalStore = globalThis as typeof globalThis & {
  __hermesDashCache?: { ts: number; data: HermesDashboardData | null };
};
const hermesCache = (globalStore.__hermesDashCache ??= { ts: 0, data: null });

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseTrackerCsv(raw: string): SheetRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string, fallback: number) => {
    const pos = headers.indexOf(name);
    return pos >= 0 ? pos : fallback;
  };
  const iId = idx("id", 0);
  const iDate = idx("date", 1);
  const iTopic = idx("topic", 2);
  const iSkill = idx("skill", 3);
  const iStatus = idx("status", 4);
  const iUrl = idx("youtube_url", 5);

  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    return {
      id: cols[iId] || "-",
      date: cols[iDate] || "-",
      topic: cols[iTopic] || "-",
      skill: cols[iSkill] || "-",
      status: cols[iStatus] || "-",
      url: cols[iUrl] || "",
    };
  });
}

async function probeSingleHermesVm(vm: VmSpec): Promise<{
  info: HermesVmInfo;
  sheet: SheetRow[];
  beetlejuice: BeetleJuiceMetrics | null;
}> {
  const diskTarget = vm.id === "oracle" ? "/" : "/data";
  const skillsCmd =
    vm.id === "oracle"
      ? `find ~/.hermes/skills -maxdepth 3 -name SKILL.md 2>/dev/null | sed 's|.*/\\.hermes/skills/||; s|/SKILL\\.md||' | sort | tr '\\n' ','`
      : `ls -1 ~/.hermes/skills 2>/dev/null | grep -v '^\\.' | tr '\\n' ','`;
  let cmd =
    `${skillsCmd}; echo '|||'; ` +
    `ls -1t /data/workspace/jobs 2>/dev/null | head -n 5 | tr '\\n' ','; echo '|||'; ` +
    `df -hP ${diskTarget} | awk 'NR==2{print $4" free ("$5")"}'; echo '|||'; `;

  if (vm.id === "oracle") {
    cmd += `(systemctl --user is-active hermes-gateway.service 2>/dev/null || (pgrep -f 'gateway run' >/dev/null && echo active || echo inactive))`;
  } else if (vm.id === "vm1") {
    cmd += `echo "hermes:$(systemctl --user is-active hermes-gateway.service 2>/dev/null || echo off) · beetle:$(systemctl --user is-active beetlejuice-bot.service 2>/dev/null || echo off)"; echo '|||'; cat /data/home/beetlejuice-bot/metrics.json 2>/dev/null`;
  } else if (vm.id === "vm3") {
    cmd += `echo 'youtube-pipeline'; echo '|||'; cat /data/workspace/youtube-manager/context/content_tracker.csv 2>/dev/null`;
  } else if (vm.id === "vm4") {
    cmd += `(curl -sf http://127.0.0.1:5678/healthz >/dev/null && echo 'n8n:5678 online' || echo 'n8n offline')`;
  } else {
    cmd += `echo "viral-16-styles · agy:$(timeout 4 /data/home/.local/bin/agy usage 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i ~ /%$/) print $i}' | head -n1 || echo '?')"`;
  }

  try {
    const out = await runVmCommand(vm, cmd, 10000);
    const parts = out.split("|||");
    const skills = (parts[0] || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const jobs = (parts[1] || "")
      .split(",")
      .map((j) => j.trim())
      .filter(Boolean);
    const disk = (parts[2] || "-").trim();
    const service = (parts[3] || "online").trim();

    let sheet: SheetRow[] = [];
    let beetlejuice: BeetleJuiceMetrics | null = null;
    if (vm.id === "vm3" && parts[4]?.trim()) {
      sheet = parseTrackerCsv(parts[4]);
    } else if (vm.id === "vm1" && parts[4]?.trim()) {
      try {
        beetlejuice = JSON.parse(parts[4].trim()) as BeetleJuiceMetrics;
      } catch {
        beetlejuice = null;
      }
    }

    return {
      info: {
        id: vm.id,
        name: vm.name,
        role: vm.role,
        host: vm.host,
        online: true,
        disk,
        service,
        skills,
        jobs,
      },
      sheet,
      beetlejuice,
    };
  } catch {
    return {
      info: {
        id: vm.id,
        name: vm.name,
        role: vm.role,
        host: vm.host,
        online: false,
        disk: "-",
        service: "unreachable",
        skills: [],
        jobs: [],
      },
      sheet: [],
      beetlejuice: null,
    };
  }
}

export async function getHermesDashboard(forceRefresh = false): Promise<HermesDashboardData> {
  const oracleUrl = process.env.ORACLE_API_URL?.replace(/\/+$/, "");
  const oracleToken = process.env.ORACLE_API_TOKEN;
  if (oracleUrl && oracleToken) {
    const res = await fetch(`${oracleUrl}/api/hermes${forceRefresh ? "?refresh=1" : ""}`, {
      headers: { Authorization: `Bearer ${oracleToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(18_000),
    });
    if (!res.ok) throw new Error(`Oracle bridge HTTP ${res.status}`);
    return (await res.json()) as HermesDashboardData;
  }

  if (!forceRefresh && hermesCache.data && Date.now() - hermesCache.ts < 15_000) {
    return hermesCache.data;
  }

  const settled = await Promise.all(VMS.map(probeSingleHermesVm));
  let sheet: SheetRow[] = [];
  let beetlejuice: BeetleJuiceMetrics | null = null;
  const vms: HermesVmInfo[] = [];

  for (const item of settled) {
    vms.push(item.info);
    if (item.sheet.length > 0) sheet = item.sheet;
    if (item.beetlejuice) beetlejuice = item.beetlejuice;
  }

  const payload: HermesDashboardData = {
    timestamp: new Date().toTimeString().slice(0, 8),
    vms,
    sheet,
    beetlejuice,
  };
  hermesCache.ts = Date.now();
  hermesCache.data = payload;
  return payload;
}
