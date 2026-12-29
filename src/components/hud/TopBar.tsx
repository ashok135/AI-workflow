"use client";

import SyncStatus from "./SyncStatus";
import { motion } from "framer-motion";
import {
  Cpu,
  Search,
  MessagesSquare,
  Box,
  Gamepad2,
  Pause,
  Play,
} from "lucide-react";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface TopBarProps {
  syncFailed: boolean;
  three: boolean;
  onSwitch: () => void;
  paused: boolean;
  onPause: () => void;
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
  syncFailed,
  three,
  onSwitch,
  paused,
  onPause,
  data,
  searchQuery,
  onSearch,
  onFocus,
  chatOpen,
  onToggleChat,
  hermesOpen,
  onToggleHermes,
}: TopBarProps) {
  return (
    <motion.header
      className="studioNav"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <button
        onClick={() => onFocus("all")}
        className="brand"
        title="DeepMinute Studio — Full office"
        aria-label="DeepMinute Studio"
      >
        <svg viewBox="0 0 32 32" width="32" height="32" fill="#67f1cd">
          <path d="M2 5H12V10H17V15H22V5H30V27H21V22H16V17H11V27H2Z" />
        </svg>
        DeepMinute Studio
      </button>
      <SyncStatus data={data} failed={syncFailed} />
      <label>
        <Search size={16} />
        <input
          placeholder="Find agent…"
          value={searchQuery}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Find agent"
        />
      </label>
      <div className="navActions">
        {
          <button
            title={paused ? "Resume office" : "Pause office"}
            onClick={onPause}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        }
        <button
          title={three ? "Show pixel office" : "Show 3D office"}
          onClick={onSwitch}
        >
          {three ? <Gamepad2 size={17} /> : <Box size={17} />}
          <span>{three ? "Pixel" : "3D"}</span>
        </button>
        <button
          aria-label="Hermes"
          aria-pressed={hermesOpen}
          onClick={onToggleHermes}
        >
          <Cpu size={17} />
          <span>Hermes</span>
        </button>
        <button
          className="chatButton"
          aria-label="Chat"
          aria-pressed={chatOpen}
          onClick={onToggleChat}
        >
          <MessagesSquare size={17} />
          <span>Chat</span>
        </button>
      </div>
    </motion.header>
  );
}
