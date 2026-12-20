"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, X, Users, Maximize2, Minimize2, PlusCircle } from "lucide-react";
import type { WorkforceStatus } from "@/types/workforce";

export type ChatTarget = "group" | "oracle" | "vm1" | "vm2" | "vm3" | "vm4";

interface GroupChatMessage {
  id: string;
  sender: "boss" | "oracle" | "vm1" | "vm2" | "vm3" | "vm4" | "system";
  senderName: string;
  target: ChatTarget;
  text: string;
  time: string;
}

interface GroupChatPanelProps {
  open: boolean;
  onClose: () => void;
  data: WorkforceStatus | null;
  initialTarget?: ChatTarget;
}

const TARGETS: { id: ChatTarget; label: string; color: string }[] = [
  { id: "group", label: "@Group", color: "bg-slate-900 text-white" },
  { id: "oracle", label: "@Nila", color: "bg-blue-600 text-white" },
  { id: "vm1", label: "@VM1 Assist", color: "bg-emerald-600 text-white" },
  { id: "vm2", label: "@VM2 Video", color: "bg-purple-600 text-white" },
  { id: "vm3", label: "@VM3 YT", color: "bg-rose-600 text-white" },
  { id: "vm4", label: "@VM4 n8n", color: "bg-amber-600 text-white" },
];

const SENDER_BADGE: Record<Exclude<GroupChatMessage["sender"], "system">, string> = {
  boss: "bg-amber-100 text-amber-900",
  oracle: "bg-blue-100 text-blue-900",
  vm1: "bg-emerald-100 text-emerald-900",
  vm2: "bg-purple-100 text-purple-900",
  vm3: "bg-rose-100 text-rose-900",
  vm4: "bg-orange-100 text-orange-900",
};

export default function GroupChatPanel({ open, onClose, data, initialTarget }: GroupChatPanelProps) {
  const [messages, setMessages] = useState<GroupChatMessage[]>([]);
  const [target, setTarget] = useState<ChatTarget>("group");
  const [currentSession, setCurrentSession] = useState<string>("Session #1");
  const [input, setInput] = useState("");
  const [hosted, setHosted] = useState(false);
  const [link, setLink] = useState("");
  const [syncError, setSyncError] = useState(false);
  const [sending, setSending] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && initialTarget) setTarget(initialTarget);
  }, [initialTarget,open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/chat", { cache: "no-store" });
        if (!res.ok) throw new Error("Sync failed");
        if (active && !sending) {
          const json = await res.json();
          if (!active) return;
          setHosted(!!json.hosted);
          setLink(json.link || "");
          setSyncError(false);
          setMessages(json.messages ?? []);
          if (json.currentSession) setCurrentSession(json.currentSession);
        }
      } catch {
        if (active) setSyncError(true);
      }
    };
    load();
    const timer = setInterval(load, sending ? 1500 : 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open, sending]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.at(-1)?.id, sending]);

  const startNewSession = async () => {
    if (sending) return;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "new_session" }),
    });
    if (res.ok) {
      const json = await res.json();
      setMessages(json.messages ?? []);
      if (json.currentSession) setCurrentSession(json.currentSession);
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || sending) return;
    if (hosted) {
      window.open("https://t.me/n8nashokbot?text="+encodeURIComponent(text), "_blank", "noopener,noreferrer");
      return;
    }
    setInput("");
    setMessages((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        sender: "boss",
        senderName: "Ashok (Boss)",
        target,
        text,
        time: new Date().toTimeString().slice(0, 8),
      },
    ]);
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, message: text }),
      });
      const json = await res.json().catch(() => ({}));
      if (Array.isArray(json.messages)) setMessages(json.messages);
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            sender: "system",
            senderName: "Orchestrator",
            target,
            text: typeof json.error === "string" ? json.error : "The request failed.",
            time: new Date().toTimeString().slice(0, 8),
          },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: "system",
          senderName: "Orchestrator",
          target,
          text: error instanceof Error ? `Request failed: ${error.message}` : "Request failed.",
          time: new Date().toTimeString().slice(0, 8),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className={`fixed z-40 glass rounded-2xl flex flex-col overflow-hidden pointer-events-auto shadow-2xl border border-slate-200/90 transition-all duration-200 ${
            expanded
              ? "inset-2 sm:inset-5"
              : "inset-x-2 bottom-2 h-[53dvh] md:inset-x-auto md:right-3 md:top-[74px] md:bottom-4 md:h-auto md:w-[390px]"
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between bg-white/85">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-blue-600 text-white grid place-items-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold text-slate-900 truncate flex items-center gap-2">
                  <span>Team chat</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {currentSession}
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 truncate">
                  {data?.vms.filter((v) => v.status === "online").length ?? 0}/5 agents online
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button hidden={hosted} style={hosted ? {display:"none"} : undefined}
                onClick={startNewSession}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-[11px] font-bold text-slate-700 cursor-pointer"
                title="Start New Session"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
              <button
                onClick={() => setExpanded((v) => !v)}
                className="hidden sm:grid w-8 h-8 rounded-lg hover:bg-slate-200/70 place-items-center text-slate-600 cursor-pointer"
                title={expanded ? "Restore size" : "Expand full screen"}
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 grid place-items-center text-slate-600 cursor-pointer"
                title="Close Group Chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live VM Status Strip with Working Emoji */}
          <div className="px-3.5 py-2 border-b border-slate-200/70 bg-white/80 flex items-center gap-1.5 overflow-x-auto">
            {(data?.vms ?? []).map((vm) => {
              const emoji =
                vm.status === "sleeping"
                  ? "💤"
                  : vm.status === "degraded"
                  ? "⚠️"
                  : vm.activity === "working"
                  ? "⚙️"
                  : "✅";
              const pillCls =
                vm.status === "degraded"
                  ? "bg-rose-100 text-rose-800 border-rose-300"
                  : vm.activity === "working"
                  ? "bg-blue-100 text-blue-800 border-blue-300"
                  : vm.status === "sleeping"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200";
              return (
                <span
                  key={vm.id}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${pillCls}`}
                  title={vm.task}
                >
                  <span className={vm.activity === "working" ? "animate-spin inline-block" : ""}>{emoji}</span>
                  <span>{vm.id === "oracle" ? "Nila" : vm.id.toUpperCase()}</span>
                </span>
              );
            })}
          </div>

          {syncError && <p role="alert" className="p-3 text-amber-800">Chat sync unavailable. Retrying…</p>}
          {hosted ? <div className="p-3 text-sm text-slate-700">
            {link ? <>To see your private messages, send this link code to Nila from your own Telegram. This window will refresh automatically.
              <a className="block font-bold text-blue-700 mt-2" href={"https://t.me/n8nashokbot?text="+encodeURIComponent(link)} target="_blank" rel="noreferrer">Connect via Telegram ↗</a>
              <code className="block select-all text-xs mt-2">{link}</code></> : "Live Telegram history · Send opens a draft in Telegram."}
          </div> : (
          <div className="px-3.5 py-2 border-b border-slate-200/60 bg-slate-50/85 flex items-center gap-1.5 overflow-x-auto">
            {TARGETS.map((t) => {
              const active = target === t.id;
              const vm = data?.vms.find((v) => v.id === t.id);
              const isWorking = vm?.activity === "working";
              return (
                <button
                  key={t.id}
                  onClick={() => setTarget(t.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                    active ? t.color : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isWorking ? "⚙️ " : ""}
                  {t.label}
                </button>
              );
            })}
          </div>)}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/60">
            {messages.map((m) => {
              if (m.sender === "system") {
                return (
                  <div key={m.id} className="flex items-center gap-2 my-2">
                    <div className="flex-1 h-px bg-emerald-300/70" />
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300/70 shadow-sm">
                      {m.text}
                    </span>
                    <div className="flex-1 h-px bg-emerald-300/70" />
                  </div>
                );
              }
              const isBoss = m.sender === "boss";
              return (
                <div key={m.id} className={`flex flex-col ${isBoss ? "items-end" : "items-start"}`}>
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${SENDER_BADGE[m.sender]}`}>
                      {m.senderName}
                    </span>
                    <span className="text-[11px] text-slate-400">{m.time}</span>
                  </div>
                  <div
                    className={`max-w-[92%] sm:max-w-[86%] rounded-2xl px-4 py-2.5 text-[13.5px] sm:text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                      isBoss
                        ? "bg-blue-600 text-white rounded-tr-sm"
                        : "bg-white text-slate-800 border border-slate-200/90 rounded-tl-sm"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
            {sending && (
              <div className="flex items-center gap-2 text-xs sm:text-[13px] text-blue-600 font-semibold px-2 py-1">
                <MessageSquare className="w-4 h-4 animate-pulse" />
                <span>Waiting for {target === "group" ? "team" : target.toUpperCase()} reply...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {!link && (
          <div className="p-3 border-t border-slate-200/80 bg-white/90 flex items-center gap-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={hosted ? "Draft a Telegram message…" : `Message ${target === "group" ? "Group (Nila + Team)" : target.toUpperCase()}...`}
              className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
              disabled={sending}
            />
            <button
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white grid place-items-center cursor-pointer transition shrink-0"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>)}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
