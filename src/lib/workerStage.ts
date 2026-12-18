import type { AgentNode } from "@/types/workforce";

export function getWorkerStageTag(vm?: AgentNode): string | null {
  if (!vm || vm.activity !== "working") return null;
  const t = (vm.task || "").toLowerCase();
  if (t.includes("thinking") || t.includes("getting") || t.includes("detail") || t.includes("delegat")) {
    return "Getting details";
  }
  if (t.includes("script") || t.includes("start") || t.includes("research")) {
    return "Start generating";
  }
  if (t.includes("encod") || t.includes("ffmpeg") || t.includes("mix")) {
    return "Editing · Exporting";
  }
  if (t.includes("edit") || t.includes("render") || t.includes("frame") || t.includes("agy") || t.includes("compos") || t.includes("thumbnail")) {
    return "Editing";
  }
  if (t.includes("upload") || t.includes("youtube")) {
    return "Uploading";
  }
  if (t.includes("drive") || t.includes("sheet") || t.includes("sync")) {
    return "Syncing files";
  }
  if (t.includes("brief") || t.includes("note") || t.includes("task") || t.includes("lifetraker")) {
    return "Getting details";
  }
  if (t.includes("workflow") || t.includes("n8n")) {
    return "Running flow";
  }
  return "Working";
}
