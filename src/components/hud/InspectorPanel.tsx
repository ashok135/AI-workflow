"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, RotateCw, Home, MessageSquare, X } from "lucide-react";
import type { NodeId, WorkforceStatus } from "@/types/workforce";
import type { ChatTarget } from "./GroupChatPanel";

interface InspectorPanelProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  open: boolean;
  onSelect: (id: NodeId) => void;
  onClose: () => void;
  onZoom: (dir: number) => void;
  onToggleRotate: () => void;
  onReset: () => void;
  onOpenChat?: (target: ChatTarget) => void;
}

export default function InspectorPanel({
  data,
  selectedId,
  open,
  onSelect,
  onClose,
  onZoom,
  onToggleRotate,
  onReset,
  onOpenChat,
}: InspectorPanelProps) {
  const isBoss = selectedId === "boss";
  const vm = data?.vms.find((v) => v.id === selectedId);
  const boss = data?.boss;
  const onlineCount = data?.vms.filter((v) => v.status === "online").length ?? 0;
  const workingCount = data?.vms.filter((v) => v.activity === "working").length ?? 0;

  return (
    <div className="roster fixed top-[72px] right-4 z-15 flex items-start gap-2.5 pointer-events-none">
      <div className="camera-tools glass pointer-events-auto flex flex-col gap-1 p-1.5 rounded-2xl">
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

      <AnimatePresence>
        {open && (
          <motion.aside
            key={selectedId}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            className="glass pointer-events-auto w-[285px] sm:w-[310px] max-h-[calc(100vh-155px)] overflow-y-auto rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                  TEAM ROSTER · {onlineCount}/{data?.vms.length ?? 5} ONLINE
                </div>
                <h2 className="text-base font-extrabold text-slate-900 mt-0.5">
                  Workforce Roster
                </h2>
                <p className="text-[11px] text-slate-500">
                  {workingCount > 0 ? `${workingCount} working · click any worker for left VM stats` : "Idle / Break time · click any worker"}
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-6 h-6 rounded-lg hover:bg-slate-200/70 text-slate-500 grid place-items-center cursor-pointer"
                title="Close Roster"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <button
                onClick={() => onSelect("boss")}
                className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                  selectedId === "boss"
                    ? "bg-amber-50 border-amber-300"
                    : "bg-white/60 border-slate-200/70 hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{boss?.name ?? "Ashok (Boss)"}</div>
                  <div className="text-[10.5px] text-slate-500 truncate">{boss?.task ?? "Watching workforce"}</div>
                </div>
                <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                  BOSS
                </span>
              </button>

              {(data?.vms ?? []).map((v) => {
                const isSel = selectedId === v.id;
                const pill =
                  v.status === "sleeping"
                    ? "bg-amber-100 text-amber-800"
                    : v.status === "degraded"
                    ? "bg-rose-100 text-rose-800"
                    : v.activity === "working"
                    ? "bg-sky-100 text-sky-800"
                    : "bg-emerald-100 text-emerald-800";
                const label =
                  v.status === "sleeping"
                    ? "SLEEP"
                    : v.status === "degraded"
                    ? "OFFLINE"
                    : v.activity === "working"
                    ? `${v.progress}%`
                    : "BREAK";
                return (
                  <button
                    key={v.id}
                    onClick={() => onSelect(v.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSel
                        ? "bg-blue-50 border-blue-300"
                        : "bg-white/60 border-slate-200/70 hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {v.name} <span className="text-[10px] font-medium text-slate-400">({v.id.toUpperCase()})</span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate">{v.role}</div>
                    </div>
                    <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full shrink-0 ${pill}`}>
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>

            {onOpenChat && (
              <button
                onClick={() => onOpenChat((isBoss ? "group" : vm?.id ?? "group") as ChatTarget)}
                className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {isBoss ? "Open Team Group Chat" : `Message ${vm?.name ?? "Agent"}`}
              </button>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
