import type { WorkforceStatus, AgentNode } from "@/types/workforce";

export const instaboxIds = ["vm1", "vm2", "vm3", "vm4"] as const;
export function responding(vms: AgentNode[]) {
  return instaboxIds.filter((id) =>
    vms.some((vm) => vm.id === id && vm.connectivity === "reachable"),
  );
}

// A successful HTTP response can contain four failed SSH checks.
export function recordSync(
  data: WorkforceStatus,
  previous: number | null,
  received: number,
) {
  const checkedAt = data.checkedAt ?? received;
  const count = responding(data.vms).length;
  return {
    checkedAt,
    lastFullSync: count === instaboxIds.length ? checkedAt : previous,
  };
}
