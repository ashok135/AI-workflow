"use client";

import { motion } from "framer-motion";
import { Search, Radio } from "lucide-react";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface TopBarProps {
  data: WorkforceStatus | null;
  searchQuery: string;
  onSearch: (q: string) => void;
  onFocus: (target: NodeId | "all") => void;
}

export default function TopBar({ data, searchQuery, onSearch, onFocus }: TopBarProps) {
  const online = data?.vms.filter((v) => v.status === "online").length ?? 0;
  const total = data?.vms.length ?? 3;

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-3.5 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none"
    >
      <div className="flex items-center gap-2.5 pointer-events-auto">
        <button
          onClick={() => onFocus("all")}
          className="glass flex items-center gap-2.5 px-3.5 py-2 rounded-xl font-bold text-slate-900 cursor-pointer hover:scale-[1.02] transition"
        >
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white grid place-items-center text-sm font-extrabold">
            N
          </span>
          <span className="text-[15px]">NilaTrack</span>
        </button>

        <div className="glass hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl w-80">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search Boss, Nila, Video Editor, YouTube..."
            className="bg-transparent outline-none text-xs text-slate-800 w-full placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 pointer-events-auto">
        <div className="glass hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs">
          <span className="bg-blue-600 text-white font-bold px-2 py-0.5 rounded-md text-[10px]">
            BOSS + 3-VM
          </span>
          <div>
            <div className="font-bold text-slate-900">AI Workforce Studio</div>
            <div className="text-[10px] text-slate-500">
              {online}/{total} agents online · {data?.timestamp ?? "--:--:--"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-100/90 border border-emerald-400/40 shadow-sm">
          <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
          <span>Live {data?.timestamp?.slice(0, 5) ?? "--:--"}</span>
        </div>

        <button
          onClick={() => onFocus("boss")}
          className="glass flex items-center gap-2 px-3 py-1.5 rounded-xl cursor-pointer hover:border-blue-400 transition"
        >
          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-900 to-amber-500 text-white text-[11px] font-bold grid place-items-center">
            AK
          </span>
          <div className="text-left text-[11.5px]">
            <div className="font-bold text-slate-900">Ashok Kumar</div>
            <div className="text-[10px] text-amber-600 font-semibold">Boss</div>
          </div>
        </button>
      </div>
    </motion.header>
  );
}
