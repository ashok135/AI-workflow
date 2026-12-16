"use client";

import { useCallback, useEffect, useState } from "react";
import OfficeScene from "@/components/three/OfficeScene";
import TopBar from "@/components/hud/TopBar";
import InspectorPanel from "@/components/hud/InspectorPanel";
import LeftWorkerBar from "@/components/hud/LeftWorkerBar";
import BottomDock from "@/components/hud/BottomDock";
import GroupChatPanel, { type ChatTarget } from "@/components/hud/GroupChatPanel";
import HermesDashboardPanel from "@/components/hud/HermesDashboardPanel";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

export default function HomePage() {
  const [data, setData] = useState<WorkforceStatus | null>(null);
  const [selectedId, setSelectedId] = useState<NodeId>("oracle");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [focusTarget, setFocusTarget] = useState<NodeId | "all">("all");
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [zoomSignal, setZoomSignal] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [hermesOpen, setHermesOpen] = useState(false);
  const [chatTarget, setChatTarget] = useState<ChatTarget>("group");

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
    if (target !== "all") {
      setSelectedId(target);
      setInspectorOpen(true);
    } else {
      setInspectorOpen(false);
    }
    setFocusTarget(target);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleSearch = useCallback(
    (q: string) => {
      setSearchQuery(q);
      const low = q.toLowerCase().trim();
      if (!low) return;
      if (low.includes("boss") || low.includes("ashok")) handleFocus("boss");
      else if (low.includes("nila") || low.includes("oracle") || low.includes("coordinator")) handleFocus("oracle");
      else if (
        low.includes("assist") ||
        low.includes("brief") ||
        low.includes("task") ||
        low.includes("note") ||
        low.includes("inbox") ||
        low.includes("schedule") ||
        low.includes("gym") ||
        low.includes("workout") ||
        low.includes("diet") ||
        low.includes("protein") ||
        low.includes("budget") ||
        low.includes("study") ||
        low.includes("lifetraker") ||
        low.includes("fitness") ||
        low.includes("theme") ||
        low.includes("setting") ||
        low.includes("geofence") ||
        low.includes("target") ||
        low.includes("vm1")
      )
        handleFocus("vm1");
      else if (
        low.includes("video") ||
        low.includes("edit") ||
        low.includes("script") ||
        low.includes("viral-16") ||
        low.includes("threejs") ||
        low.includes("agy") ||
        low.includes("ffmpeg") ||
        low.includes("vm2")
      )
        handleFocus("vm2");
      else if (
        low.includes("you") ||
        low.includes("thumb") ||
        low.includes("sheet") ||
        low.includes("drive") ||
        low.includes("upload") ||
        low.includes("deepminute") ||
        low.includes("research") ||
        low.includes("vm3")
      )
        handleFocus("vm3");
      else if (
        low.includes("n8n") ||
        low.includes("workflow") ||
        low.includes("webhook") ||
        low.includes("auto") ||
        low.includes("comet") ||
        low.includes("vm4")
      )
        handleFocus("vm4");
      else if (low.includes("manager")) handleFocus("oracle");
    },
    [handleFocus]
  );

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

      <TopBar
        data={data}
        searchQuery={searchQuery}
        onSearch={handleSearch}
        onFocus={handleFocus}
        chatOpen={chatOpen}
        onToggleChat={() => setChatOpen((v) => !v)}
        hermesOpen={hermesOpen}
        onToggleHermes={() => setHermesOpen((v) => !v)}
      />

      <HermesDashboardPanel open={hermesOpen} onClose={() => setHermesOpen(false)} />

      <GroupChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        data={data}
        initialTarget={chatTarget}
      />

      <LeftWorkerBar
        data={data}
        selectedId={selectedId}
        open={inspectorOpen}
        onSelect={handleFocus}
        onClose={() => setInspectorOpen(false)}
      />

      <InspectorPanel
        data={data}
        selectedId={selectedId}
        open={inspectorOpen}
        onSelect={handleFocus}
        onClose={() => setInspectorOpen(false)}
        onZoom={(dir) => setZoomSignal((prev) => (dir > 0 ? Math.abs(prev) + 1 : -(Math.abs(prev) + 1)))}
        onToggleRotate={() => setAutoRotate((r) => !r)}
        onReset={() => handleFocus("all")}
        onOpenChat={(t) => {
          setChatTarget(t);
          setChatOpen(true);
        }}
      />

      <BottomDock data={data} selectedId={selectedId} onSelect={handleFocus} />
    </main>
  );
}
