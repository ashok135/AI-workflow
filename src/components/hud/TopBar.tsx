"use client";

import { motion } from "framer-motion";
import { Cpu, Search, Radio, Users } from "lucide-react";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface TopBarProps {
  data: WorkforceStatus | null;
  searchQuery: string;
  onSearch: (q: string) => void;
  onFocus: (target: NodeId | "all") => void;
  chatOpen: boolean;
  onToggleChat: () => void;
  hermesOpen: boolean;
  onToggleHermes: () => void;
}

export default function TopBar({
  data,
  searchQuery,
  onSearch,
  onFocus,
  chatOpen,
  onToggleChat,
  hermesOpen,
  onToggleHermes,
}: TopBarProps) {
  const online = data?.vms.filter((v) => v.status === "online").length ?? 0;
  const total = data?.vms.length ?? 5;
  const anyWorking = data?.vms.some((v) => v.activity === "working") ?? false;

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-3 left-3 right-3 sm:left-4 sm:right-4 z-20 flex items-center justify-between gap-2 pointer-events-none"
    >
      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          onClick={() => onFocus("all")}
          className="glass flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold text-slate-900 cursor-pointer hover:scale-[1.02] transition"
          title="Reset camera to full studio"
        >
          <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white grid place-items-center text-xs font-extrabold">
            N
          </span>
          <span className="text-sm">NilaTrack</span>
        </button>

        <div className="glass hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl w-64">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Focus agent (Nila, VM2, n8n...)"
            className="bg-transparent outline-none text-xs text-slate-800 w-full placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onToggleHermes}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition cursor-pointer ${
            hermesOpen
              ? "bg-slate-900 text-amber-300 border border-amber-400/60"
              : "glass text-slate-800 hover:bg-slate-900 hover:text-amber-300"
          }`}
          title="Open Hermes All-VM & BeetleJuice Control Dashboard"
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Hermes</span>
        </button>

        <button
          onClick={onToggleChat}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition cursor-pointer ${
            chatOpen
              ? "bg-blue-600 text-white"
              : "glass text-slate-800 hover:bg-blue-50 hover:text-blue-700"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Chat</span>
          {anyWorking && <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />}
        </button>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-100/90 border border-emerald-400/40 shadow-sm">
          <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
          <span>{online}/{total} Live</span>
        </div>

        <button
          onClick={() => onFocus("boss")}
          className="glass flex items-center gap-2 px-2.5 py-1 rounded-xl cursor-pointer hover:border-blue-400 transition"
          title="Focus Ashok (Boss)"
        >
          <span className="w-6 h-6 rounded-full bg-gradient-to-br from-slate-900 to-amber-500 text-white text-[10px] font-bold grid place-items-center">
            AK
          </span>
          <span className="hidden sm:inline text-xs font-bold text-slate-900">Ashok</span>
        </button>
      </div>
    </motion.header>
  );
}
