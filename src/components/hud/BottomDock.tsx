"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface BottomDockProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  onSelect: (id: NodeId) => void;
}

const SHORT_NAMES: Record<NodeId, string> = {
  boss: "Boss",
  oracle: "Oracle · Nila",
  vm1: "VM1 · Assist",
  vm2: "VM2 · Video",
  vm3: "VM3 · YouTube",
  vm4: "VM4 · n8n",
};

const DEFAULT_VMS: NodeId[] = ["oracle", "vm1", "vm2", "vm3", "vm4"];

export default function BottomDock({ data, selectedId, onSelect }: BottomDockProps) {
  const vmList = DEFAULT_VMS.map((id) => {
    const vm = data?.vms.find((v) => v.id === id);
    const isDegraded = vm ? vm.status === "degraded" || vm.activity === "degraded" : false;
    const dot = !vm
      ? "bg-slate-400"
      : vm.status === "sleeping"
      ? "bg-amber-400"
      : isDegraded
      ? "bg-rose-500"
      : vm.activity === "working"
      ? "bg-sky-500 animate-pulse"
      : "bg-emerald-500";
    const state = !vm
      ? "..."
      : vm.status === "sleeping"
      ? "Sleep"
      : isDegraded
      ? "Offline"
      : vm.activity === "working"
      ? "Working"
      : "Ready";
    return { id, dot, state, active: selectedId === id };
  });

  const nodes: Array<{ id: NodeId; dot: string; state: string; active: boolean }> = [
    { id: "boss", dot: "bg-amber-500", state: "Online", active: selectedId === "boss" },
    ...vmList,
  ];

  return (
    <motion.nav
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label="Workforce Dock"
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-15 max-w-[calc(100vw-24px)] pointer-events-auto"
    >
      <div className="glass flex flex-wrap justify-center items-center gap-1 px-2 py-1.5 rounded-2xl">
        {nodes.map((n) => (
          <button
            key={n.id}
            onClick={() => onSelect(n.id)}
            className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11.5px] font-semibold transition cursor-pointer ${
              n.active
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-700 hover:bg-slate-900/5"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${n.dot}`} />
            <span>{SHORT_NAMES[n.id]}</span>
            <span className={`text-[10px] ${n.active ? "text-slate-300" : "text-slate-400"}`}>
              {n.state}
            </span>
          </button>
        ))}
        <span className="text-slate-300 px-1 text-[10px]">|</span>
        <Link href="/privacy" className="px-1.5 py-1 text-[10.5px] font-medium text-slate-500 hover:text-slate-800">
          Privacy
        </Link>
        <Link href="/terms" className="px-1.5 py-1 text-[10.5px] font-medium text-slate-500 hover:text-slate-800">
          Terms
        </Link>
      </div>
    </motion.nav>
  );
}
