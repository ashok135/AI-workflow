"use client";

import { motion } from "framer-motion";
import { Plus, Minus, RotateCw, Home } from "lucide-react";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface InspectorPanelProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  onZoom: (dir: number) => void;
  onToggleRotate: () => void;
  onReset: () => void;
}

function ratioPct(val?: string): number {
  const m = /(\d+)\s*\/\s*(\d+)/.exec(val ?? "");
  if (m) return Math.min(100, Math.round((Number(m[1]) / Math.max(1, Number(m[2]))) * 100));
  const p = /(\d+)%/.exec(val ?? "");
  return p ? Number(p[1]) : 0;
}

export default function InspectorPanel({
  data,
  selectedId,
  onZoom,
  onToggleRotate,
  onReset,
}: InspectorPanelProps) {
  const isBoss = selectedId === "boss";
  const vm = data?.vms.find((v) => v.id === selectedId);
  const boss = data?.boss;

  const badgeText = isBoss
    ? "BOSS"
    : vm?.status === "sleeping"
    ? "SLEEPING"
    : (vm?.activity ?? "ready").toUpperCase();

  const badgeClass = isBoss
    ? "bg-amber-100 text-amber-800"
    : vm?.status === "sleeping"
    ? "bg-amber-100 text-amber-800"
    : vm?.activity === "working"
    ? "bg-blue-100 text-blue-800"
    : "bg-emerald-100 text-emerald-800";

  return (
    <div className="fixed top-[72px] right-4 z-15 flex items-start gap-2.5 pointer-events-none">
      <div className="glass pointer-events-auto flex flex-col gap-1 p-1.5 rounded-2xl">
        <button onClick={() => onZoom(1)} className="w-8 h-8 rounded-lg hover:bg-blue-50 hover:text-blue-600 grid place-items-center cursor-pointer" title="Zoom In">
          <Plus className="w-4 h-4" />
        </button>
        <button onClick={() => onZoom(-1)} className="w-8 h-8 rounded-lg hover:bg-blue-50 hover:text-blue-600 grid place-items-center cursor-pointer" title="Zoom Out">
          <Minus className="w-4 h-4" />
        </button>
        <button onClick={onToggleRotate} className="w-8 h-8 rounded-lg hover:bg-blue-50 hover:text-blue-600 grid place-items-center cursor-pointer" title="Auto Rotate">
          <RotateCw className="w-4 h-4" />
        </button>
        <button onClick={onReset} className="w-8 h-8 rounded-lg hover:bg-blue-50 hover:text-blue-600 grid place-items-center cursor-pointer" title="Reset Camera">
          <Home className="w-4 h-4" />
        </button>
      </div>

      <motion.aside
        key={selectedId}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        className="glass hidden lg:block pointer-events-auto w-[300px] rounded-2xl p-4"
      >
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div>
            <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
              {isBoss ? "OWNER · TELEGRAM" : `${vm?.tier ?? "AGENT"} · ${selectedId.toUpperCase()}`}
            </div>
            <h2 className="text-base font-extrabold text-slate-900 mt-0.5">
              {isBoss ? boss?.name ?? "Ashok (Boss)" : vm?.name ?? "Nila"}
            </h2>
            <p className="text-[11px] text-slate-500">
              {isBoss ? boss?.role : `${vm?.role ?? ""} · ${vm?.host ?? ""}`}
            </p>
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${badgeClass}`}>
            {badgeText}
          </span>
        </div>

        <div className="my-2 px-2.5 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11.5px] font-semibold text-blue-900">
          {isBoss ? boss?.task ?? "Watching workforce" : vm?.task ?? "Waiting for telemetry..."}
        </div>

        {!isBoss && vm && (
          <>
            <div className="my-2">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-500">Task Progress</span>
                <strong className="text-slate-900">{vm.progress}%</strong>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${vm.progress}%` }} />
              </div>
            </div>

            <div className="my-2">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-500">Memory</span>
                <strong className="text-slate-900">{vm.ram}</strong>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${ratioPct(vm.ram)}%` }} />
              </div>
            </div>

            <div className="my-2">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-500">/data Disk</span>
                <strong className="text-slate-900">{vm.disk}</strong>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${ratioPct(vm.disk)}%` }} />
              </div>
            </div>

            <div className="text-[11px] text-slate-500 mt-2">
              Model: <strong className="text-slate-800">{vm.model}</strong>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Uptime: <strong className="text-slate-800">{vm.uptime}</strong>
            </div>

            <div className="mt-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-600 max-h-24 overflow-y-auto leading-relaxed">
              {vm.logs.map((l, idx) => (
                <div key={idx} className="truncate">{l}</div>
              ))}
            </div>
          </>
        )}
      </motion.aside>
    </div>
  );
}
