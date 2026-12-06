export type NodeId = "boss" | "vm1" | "vm2" | "vm3";

export type ActivityState = "working" | "ready" | "sleeping" | "degraded";

export interface AgentNode {
  id: "vm1" | "vm2" | "vm3";
  name: string;
  role: string;
  tier: "Manager" | "Employee";
  host: string;
  model: string;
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
  id: "boss" | "vm2" | "vm3";
  dir: "to_worker" | "to_manager" | "to_nila" | "to_boss";
  seq: number;
  task: string;
  time?: string;
}

export interface WorkforceStatus {
  timestamp: string;
  boss: BossNode;
  vms: AgentNode[];
  events: FlowEvent[];
}
