"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Activity, Cpu, HardDrive, Server, Terminal, X, ArrowRightLeft } from "lucide-react";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface LeftWorkerBarProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  open: boolean;
  onSelect: (id: NodeId) => void;
  onClose: () => void;
  onMessage:()=>void;
}

function ratioPct(val?: string): number {
  const m = /(\d+)\s*\/\s*(\d+)/.exec(val ?? "");
  if (m) return Math.min(100, Math.round((Number(m[1]) / Math.max(1, Number(m[2]))) * 100));
  const p = /(\d+)%/.exec(val ?? "");
  return p ? Number(p[1]) : 0;
}

const QUICK_IDS: Array<{ id: NodeId; label: string }> = [
  { id: "oracle", label: "Oracle" },
  { id: "vm1", label: "VM1" },
  { id: "vm2", label: "VM2" },
  { id: "vm3", label: "VM3" },
  { id: "vm4", label: "VM4" },
  { id: "boss", label: "Boss" },
];

export default function LeftWorkerBar({
  data,
  selectedId,
  open,
  onSelect,
  onClose,onMessage,
}: LeftWorkerBarProps) {
  const isBoss = selectedId === "boss";
  const vm = data?.vms.find((v) => v.id === selectedId);
  const boss = data?.boss;
  const workingPeers = data?.vms.filter((v) => v.activity === "working" && v.id !== selectedId) ?? [];

  const statusText = isBoss
    ? "ONLINE"
    : vm?.status === "sleeping"
    ? "SLEEPING"
    : vm?.status === "degraded"
    ? vm.connectivity==="unreachable"?"UNREACHABLE":"OFFLINE"
    : vm?.activity === "working"
    ? "WORKING"
    : "READY";

  const statusPill = isBoss
    ? "bg-amber-100 text-amber-800 border-amber-200"
    : vm?.status === "sleeping"
    ? "bg-amber-100 text-amber-800 border-amber-200"
    : vm?.status === "degraded"
    ? "bg-rose-100 text-rose-800 border-rose-200"
    : vm?.activity === "working"
    ? "bg-sky-100 text-sky-800 border-sky-200"
    : "bg-emerald-100 text-emerald-800 border-emerald-200";

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key={`left-${selectedId}`}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          className="fixed top-[72px] left-4 z-15 glass w-[300px] sm:w-[325px] max-h-[calc(100vh-155px)] overflow-y-auto rounded-2xl p-3.5"
        >
          <button className="md:hidden w-full mb-3 rounded-lg bg-indigo-600 text-white p-2 text-sm" onClick={onMessage}>Message {isBoss?"team":vm?.name??selectedId}</button>
          {/* Quick VM switcher */}
          <div className="flex items-center justify-between gap-1.5 mb-2.5">
            <div className="flex flex-wrap gap-1">
              {QUICK_IDS.map((item) => {
                const node = data?.vms.find((v) => v.id === item.id);
                const active = selectedId === item.id;
                const dot =
                  item.id === "boss"
                    ? "bg-amber-500"
                    : node?.activity === "working"
                    ? "bg-sky-500 animate-pulse"
                    : node?.status === "sleeping"
                    ? "bg-amber-400"
                    : node?.status === "degraded"
                    ? "bg-rose-500"
                    : "bg-emerald-500";
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelect(item.id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold transition cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100/80 text-slate-700 hover:bg-slate-200/80"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={onClose}
              className="w-6 h-6 shrink-0 rounded-lg hover:bg-slate-200/70 text-slate-500 grid place-items-center cursor-pointer"
              title="Close Left VM Bar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                {isBoss ? "OWNER · COMMAND" : `${selectedId.toUpperCase()} · ${vm?.tier ?? "WORKER"}`}
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                {isBoss ? boss?.name ?? "Ashok (Boss)" : vm?.name ?? selectedId.toUpperCase()}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isBoss ? boss?.role : `${vm?.role ?? ""} · ${vm?.host ?? ""}`}
              </p>
            </div>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${statusPill}`}>
              {statusText}
            </span>
          </div>

          {/* Live Task / What it's doing */}
          <div className="mt-2.5 p-2.5 rounded-xl bg-sky-50/90 border border-sky-200/80">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 mb-1">
              <Activity className="w-3.5 h-3.5" />
              What {isBoss ? "Boss" : vm?.name ?? "VM"} Is Doing
            </div>
            <div className="text-[12px] font-semibold text-slate-900 leading-snug">
              {isBoss ? boss?.task ?? "Monitoring team" : vm?.task ?? "Waiting for telemetry..."}
            </div>
            {!isBoss && workingPeers.length > 0 && (
              <div className="mt-1.5 pt-1.5 border-t border-sky-200/70 flex items-center gap-1.5 text-[10.5px] font-semibold text-sky-800">
                <ArrowRightLeft className="w-3 h-3 shrink-0" />
                <span>Passing work with {workingPeers.map((p) => p.name).join(", ")}</span>
              </div>
            )}
          </div>

          {/* VM Telemetry: Progress, RAM, Storage */}
          {!isBoss && vm && (
            <div className="mt-2.5 space-y-2.5">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-600 font-medium">Task Progress</span>
                  <strong className="text-slate-900">{vm.progress}%</strong>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full bg-sky-500 transition-all duration-300" style={{ width: `${vm.progress}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Cpu className="w-3 h-3 text-indigo-500" />
                    RAM Usage
                  </div>
                  <div className="text-[11.5px] font-bold text-slate-900 mt-0.5">{vm.ram || "—"}</div>
                  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1.5">
                    <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${ratioPct(vm.ram)}%` }} />
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <HardDrive className="w-3 h-3 text-emerald-500" />
                    Storage (/data)
                  </div>
                  <div className="text-[11.5px] font-bold text-slate-900 mt-0.5">{vm.disk || "—"}</div>
                  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1.5">
                    <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${ratioPct(vm.disk)}%` }} />
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  <Server className="w-3 h-3" />
                  Node Details
                </div>
                <div>
                  Host: <strong className="text-slate-900 font-mono">{vm.host}</strong>
                </div>
                <div>
                  SSH: <strong className="text-slate-900">{vm.connectivity}</strong> · Agent:{" "}
                  <strong className="text-slate-900">{vm.agentHealth}</strong>
                </div>
                <div>
                  Model: <strong className="text-slate-900">{vm.model}</strong>
                </div>
                <div>
                  Uptime: <strong className="text-slate-900">{vm.uptime}</strong>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  <Terminal className="w-3 h-3" />
                  Live Logs
                </div>
                <div className="p-2 rounded-xl bg-slate-900 text-slate-200 font-mono text-[10px] max-h-32 overflow-y-auto leading-relaxed">
                  {vm.logs.length > 0 ? (
                    vm.logs.map((l, idx) => (
                      <div key={idx} className="whitespace-pre-wrap break-words py-0.5 border-b border-slate-800 last:border-b-0">
                        {l}
                      </div>
                    ))
                  ) : (
                    <div className="text-slate-400">No recent log lines.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
