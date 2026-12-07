"use client";

import { motion } from "framer-motion";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface BottomDockProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  onSelect: (id: NodeId) => void;
}

export default function BottomDock({ data, selectedId, onSelect }: BottomDockProps) {
  const oracle = data?.vms.find((v) => v.id === "oracle");
  const vm2 = data?.vms.find((v) => v.id === "vm2");
  const vm3 = data?.vms.find((v) => v.id === "vm3");

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-3.5 left-4 right-4 z-15 flex flex-col lg:flex-row justify-between items-stretch lg:items-end gap-3.5 pointer-events-none"
    >
      <div className="glass pointer-events-auto rounded-2xl p-3.5 flex-1 max-w-[680px]">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-xs font-bold text-slate-900">🔄 Agentic Command & Reporting Flow</div>
          <span className="text-[11px] text-slate-500">Boss → Manager → Employees → Boss</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5 text-center">
          {[
            { num: "1", title: "Ashok", sub: "Boss Prompt", active: true },
            { num: "2", title: "Nila (Oracle)", sub: "24/7 Manager", active: oracle?.activity === "working" },
            { num: "3", title: "YT Mgr (VM3)", sub: "Research/Script", active: vm3?.activity === "working" },
            { num: "4", title: "Editor (VM2)", sub: "2D/9:16 Render", active: vm2?.activity === "working" },
            { num: "5", title: "Deliver", sub: "Telegram / YT", active: false },
          ].map((s) => (
            <div key={s.num}>
              <div
                className={`w-7 h-7 rounded-full mx-auto mb-1 grid place-items-center text-xs font-bold border-2 border-white shadow-sm ${
                  s.active
                    ? "bg-blue-600 text-white ring-4 ring-blue-600/20"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {s.num}
              </div>
              <div className="text-[11px] font-semibold text-slate-800">{s.title}</div>
              <div className="text-[10px] text-slate-500">{s.sub}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass pointer-events-auto rounded-2xl p-3 w-full lg:w-[360px]">
        <div className="flex items-center justify-between mb-1.5">
          <div className="text-xs font-bold text-slate-900">Workforce Roster</div>
          <span className="text-[10.5px] text-slate-500">Click to focus</span>
        </div>
        <div className="space-y-1.5">
          <button
            onClick={() => onSelect("boss")}
            className={`w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
              selectedId === "boss"
                ? "bg-amber-50 border-amber-400/50"
                : "bg-slate-50/80 border-transparent hover:bg-amber-50/60"
            }`}
          >
            <div>
              <div className="text-xs font-bold text-slate-900">Ashok (Boss)</div>
              <div className="text-[10.5px] text-slate-500 truncate max-w-[230px]">
                {data?.boss.task ?? "Telegram @AshokS135"}
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              BOSS
            </span>
          </button>

          {(data?.vms ?? []).map((vm) => {
            const cls =
              vm.status === "sleeping"
                ? "bg-amber-100 text-amber-800"
                : vm.activity === "working"
                ? "bg-blue-100 text-blue-800"
                : "bg-emerald-100 text-emerald-800";
            const txt = vm.status === "sleeping" ? "SLEEPING" : vm.activity.toUpperCase();
            return (
              <button
                key={vm.id}
                onClick={() => onSelect(vm.id)}
                className={`w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
                  selectedId === vm.id
                    ? "bg-blue-50 border-blue-400/50"
                    : "bg-slate-50/80 border-transparent hover:bg-blue-50/60"
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {vm.name} ({vm.tier})
                  </div>
                  <div className="text-[10.5px] text-slate-500 truncate max-w-[230px]">
                    {vm.task}
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cls}`}>
                  {txt}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
