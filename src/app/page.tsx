"use client";

import { useCallback, useEffect, useState } from "react";
import OfficeScene from "@/components/three/OfficeScene";
import TopBar from "@/components/hud/TopBar";
import InspectorPanel from "@/components/hud/InspectorPanel";
import BottomDock from "@/components/hud/BottomDock";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

export default function HomePage() {
  const [data, setData] = useState<WorkforceStatus | null>(null);
  const [selectedId, setSelectedId] = useState<NodeId>("oracle");
  const [focusTarget, setFocusTarget] = useState<NodeId | "all">("all");
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [zoomSignal, setZoomSignal] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        if (res.ok && active) {
          setData(await res.json());
        }
      } catch {
        // Ignore transient network errors
      }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleFocus = useCallback((target: NodeId | "all") => {
    if (target !== "all") setSelectedId(target);
    setFocusTarget(target);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleSearch = useCallback(
    (q: string) => {
      setSearchQuery(q);
      const low = q.toLowerCase().trim();
      if (!low) return;
      if (low.includes("boss") || low.includes("ashok")) handleFocus("boss");
      else if (low.includes("nila") || low.includes("oracle") || low.includes("manager")) handleFocus("oracle");
      else if (low.includes("job") || low.includes("apply") || low.includes("vm1")) handleFocus("vm1");
      else if (low.includes("video") || low.includes("edit") || low.includes("reach") || low.includes("vm2")) handleFocus("vm2");
      else if (low.includes("you") || low.includes("script") || low.includes("research") || low.includes("vm3")) handleFocus("vm3");
      else if (low.includes("work") || low.includes("vm4") || low.includes("comet")) handleFocus("vm4");
    },
    [handleFocus]
  );

  const online = data?.vms.filter((v) => v.status === "online").length ?? 0;
  const vm2 = data?.vms.find((v) => v.id === "vm2");
  const vm3 = data?.vms.find((v) => v.id === "vm3");

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      <OfficeScene
        data={data}
        selectedId={selectedId}
        focusTarget={focusTarget}
        focusTrigger={focusTrigger}
        zoomSignal={zoomSignal}
        autoRotate={autoRotate}
        onSelect={handleFocus}
      />

      <TopBar data={data} searchQuery={searchQuery} onSearch={handleSearch} onFocus={handleFocus} />

      {/* Top-left KPI Cards */}
      <div className="fixed top-[72px] left-4 z-15 hidden md:flex gap-2.5 pointer-events-none">
        <button onClick={() => handleFocus("all")} className="glass pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl min-w-[165px] cursor-pointer hover:-translate-y-0.5 transition text-left">
          <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 grid place-items-center text-sm">🤖</span>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Active Agents</div>
            <div className="text-base font-extrabold text-slate-900">{online} / {data?.vms.length ?? 3}</div>
            <div className="text-[10px] text-emerald-600 font-semibold">Live SSH Sync</div>
          </div>
        </button>

        <button onClick={() => handleFocus("vm2")} className="glass pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl min-w-[165px] cursor-pointer hover:-translate-y-0.5 transition text-left">
          <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 grid place-items-center text-sm">🎬</span>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Video Editor</div>
            <div className="text-base font-extrabold text-slate-900">ReachMora</div>
            <div className="text-[10px] text-purple-600 font-semibold">{vm2?.activity === "working" ? `${vm2.progress}% Rendering` : vm2?.status ?? "..."}</div>
          </div>
        </button>

        <button onClick={() => handleFocus("vm3")} className="glass pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl min-w-[165px] cursor-pointer hover:-translate-y-0.5 transition text-left">
          <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 grid place-items-center text-sm">📈</span>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">YouTube Mgr</div>
            <div className="text-base font-extrabold text-slate-900">Strategy</div>
            <div className="text-[10px] text-emerald-600 font-semibold">{vm3?.status ?? "..."}</div>
          </div>
        </button>
      </div>

      <InspectorPanel
        data={data}
        selectedId={selectedId}
        onZoom={(dir) => setZoomSignal((prev) => (dir > 0 ? Math.abs(prev) + 1 : -(Math.abs(prev) + 1)))}
        onToggleRotate={() => setAutoRotate((r) => !r)}
        onReset={() => handleFocus("all")}
      />

      <BottomDock data={data} selectedId={selectedId} onSelect={handleFocus} />
    </main>
  );
}
