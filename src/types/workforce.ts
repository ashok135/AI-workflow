export type NodeId = "boss" | "oracle" | "vm1" | "vm2" | "vm3" | "vm4";

export type ActivityState = "working" | "ready" | "sleeping" | "degraded";

export interface AgentNode {
  id: "oracle" | "vm1" | "vm2" | "vm3" | "vm4";
  name: string;
  role: string;
  tier: "Manager" | "Employee";
  host: string;
  model: string;
  connectivity: "reachable" | "unreachable";
  agentHealth: "ready" | "unavailable" | "unknown";
  status: "online" | "sleeping" | "degraded";
  activity: ActivityState;
  task: string;
  progress: number;
  uptime: string;
  ram: string;
  disk: string;
  extra: string;
  logs: string[];
}

export interface BossNode {
  id: "boss";
  name: string;
  role: string;
  status: "online";
  task: string;
}

export interface FlowEvent {
  from?: NodeId;
  to?: NodeId;
  failed?: boolean;
  inferred?: boolean;
  id: "boss" | "vm1" | "vm2" | "vm3" | "vm4";
  dir: "to_worker" | "to_manager" | "to_nila" | "to_boss";
  seq: number;
  task: string;
  time?: string;
}

export interface WorkflowHook {
  receivedAt: number;
  id: NodeId;
  label: string;
}
export interface WorkforceStatus {
  checkedAt?: number;
  sync?: {
    checkedAt: number;
    lastFullSync: number | null;
    source: string;
    hook: WorkflowHook | null;
  };
  timestamp: string;
  boss: BossNode;
  vms: AgentNode[];
  events: FlowEvent[];
}
