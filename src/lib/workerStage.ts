import type { AgentNode } from "@/types/workforce";

export function getWorkerStageTag(vm?: AgentNode): string | null {
  if (!vm || vm.activity !== "working") return null;
  const t = (vm.task || "").toLowerCase();
  if (/thumbnail|quality check/.test(t)) return "Checking output";
  if (/encoding|ffmpeg/.test(t)) return "Encoding MP4";
  if (/preparing audio|mixing/.test(t)) return "Preparing audio";
  if (/rendering|frames/.test(t)) return "Rendering frames";
  if (/agy|script/.test(t)) return "Writing script";
  if (/drive|sheet|sync/.test(t)) return "Syncing files";
  if (/upload/.test(t)) return "Uploading";
  if (/research/.test(t)) return "Researching";
  if (/brief|lifetraker/.test(t)) return "Updating records";
  if (/workflow|n8n/.test(t)) return "Running workflow";
  if (/delegat/.test(t)) return "Assigning work";
  return t.startsWith("starting") ? "Starting job" : "Processing request";
}
