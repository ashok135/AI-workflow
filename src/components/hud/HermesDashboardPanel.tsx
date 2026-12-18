"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bot,
  Cpu,
  ExternalLink,
  FileSpreadsheet,
  Languages,
  RefreshCw,
  Server,
  Sparkles,
  X,
} from "lucide-react";
import type { HermesDashboardData } from "@/lib/hermes-prober";

interface HermesDashboardPanelProps {
  open: boolean;
  onClose: () => void;
}

type TabId = "vms" | "bot" | "sheet";

export default function HermesDashboardPanel({ open, onClose }: HermesDashboardPanelProps) {
  const [data, setData] = useState<HermesDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<TabId>("vms");
  const [err, setErr] = useState<string | null>(null);

  const loadData = useCallback(async (force = false) => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch(`/api/hermes${force ? "?refresh=1" : ""}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "SSH probe failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/hermes", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: HermesDashboardData) => {
        if (active) {
          setData(json);
          setErr(null);
        }
      })
      .catch((e: unknown) => {
        if (active) setErr(e instanceof Error ? e.message : "SSH probe failed");
      });
    return () => {
      active = false;
    };
  }, [open]);

  const isSyncing = loading || (open && data === null && !err);

  const onlineVms = data?.vms.filter((v) => v.online).length ?? 0;
  const totalVms = data?.vms.length ?? 5;
  const totalSkills = data?.vms.reduce((acc, v) => acc + v.skills.length, 0) ?? 0;
  const bj = data?.beetlejuice ?? null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.section
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="glass w-full max-w-6xl max-h-[90vh] rounded-3xl overflow-hidden flex flex-col select-text"
          >
            {/* Header */}
            <header className="px-5 py-4 border-b border-slate-200/80 bg-white/95 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-700 text-amber-300 grid place-items-center shadow-sm">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                      Hermes Workforce &amp; BeetleJuice Control
                    </h2>
                    <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300/60">
                      {onlineVms}/{totalVms} VMs Online
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {err ? "Check failed · previous results may be stale" : isSyncing ? "Checking connections…" : data ? `Checked at ${data.timestamp} · ${onlineVms} of ${totalVms} responded` : "Waiting for status"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => loadData(true)}
                  disabled={isSyncing}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                  <span>{isSyncing ? "Checking…" : "Refresh status"}</span>
                </button>
                <button
                  onClick={onClose}
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 grid place-items-center cursor-pointer transition"
                  title="Close Hermes Dashboard"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* KPI Strip & Tabs */}
            <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setTab("vms")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    tab === "vms" ? "bg-slate-900 text-white shadow-sm" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>All VMs &amp; Hermes Skills ({totalSkills})</span>
                </button>
                <button
                  onClick={() => setTab("bot")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    tab === "bot" ? "bg-slate-900 text-white shadow-sm" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>BeetleJuice Tamil Bot</span>
                  {bj?.status === "active" && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                </button>
                <button
                  onClick={() => setTab("sheet")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    tab === "sheet" ? "bg-slate-900 text-white shadow-sm" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>YouTube Sheet ({data?.sheet.length ?? 0})</span>
                </button>
              </div>

              {bj && (
                <div className="flex items-center gap-3 text-[11.5px] font-semibold text-slate-600 tabular-nums">
                  <span>Bot: <strong className="text-emerald-700">@Beetle_juice135bot</strong></span>
                  <span>·</span>
                  <span>Replies: <strong className="text-slate-900">{bj.stats.total_replies}</strong></span>
                  <span>·</span>
                  <span>GIFs: <strong className="text-slate-900">{bj.stats.cached_gifs}/{bj.stats.total_gifs}</strong></span>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 bg-white/70">
              {err && (
                <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                  SSH probe error: {err}
                </div>
              )}

              {tab === "vms" && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                        <th className="py-3 px-4">Agent / VM</th>
                        <th className="py-3 px-4">Status &amp; Daemon</th>
                        <th className="py-3 px-4">Disk</th>
                        <th className="py-3 px-4">Installed Hermes Skills</th>
                        <th className="py-3 px-4">Recent Jobs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.vms ?? []).map((vm) => (
                        <tr key={vm.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3.5 px-4 align-top">
                            <div className="font-bold text-slate-900">{vm.name}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{vm.id} · {vm.host}</div>
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                                vm.online ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {vm.online ? "ONLINE" : "OFFLINE"}
                            </span>
                            <div className="text-[11px] text-slate-600 font-mono mt-1">{vm.service}</div>
                          </td>
                          <td className="py-3.5 px-4 align-top text-slate-700 font-medium tabular-nums">{vm.disk}</td>
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex flex-wrap gap-1.5">
                              {vm.skills.length > 0 ? (
                                vm.skills.map((s) => (
                                  <span
                                    key={s}
                                    className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 text-[11px] font-semibold"
                                  >
                                    {s}
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-400 text-[11px]">No custom skills</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            <div className="space-y-1 font-mono text-[11px] text-slate-600">
                              {vm.jobs.length > 0 ? vm.jobs.map((j) => <div key={j}>{j}</div>) : <span className="text-slate-400">-</span>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === "bot" && (
                <div className="space-y-5">
                  {!bj ? (
                    <div className="p-6 rounded-2xl border border-slate-200 bg-white text-sm text-slate-600">
                      Waiting for `@Beetle_juice135bot` telemetry (`metrics.json`) from VM1...
                    </div>
                  ) : (
                    <>
                      {/* KPI Bento Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                            <span>Bot Daemon</span>
                            <Activity className="w-4 h-4 text-emerald-600" />
                          </div>
                          <div className="text-lg font-extrabold text-slate-900 mt-1">{bj.bot_username}</div>
                          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                            {bj.status.toUpperCase()} · PID {bj.pid} · Avg {bj.stats.avg_latency_ms}ms
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                            <span>Model Cascade</span>
                            <Sparkles className="w-4 h-4 text-indigo-600" />
                          </div>
                          <div className="text-sm font-bold text-slate-900 mt-1.5 font-mono">{bj.models.friends_primary}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            Pro/FB: {bj.models.professional_primary.split("/").pop()}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                            <span>GIF Cooldown &amp; Pool</span>
                            <Bot className="w-4 h-4 text-amber-600" />
                          </div>
                          <div className="text-lg font-extrabold text-slate-900 mt-1 tabular-nums">
                            {bj.stats.cached_gifs}/{bj.stats.total_gifs} Cached
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {bj.stats.gif_sent_count} GIFs sent across {bj.stats.total_replies} replies
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                            <span>Auto Language Switch</span>
                            <Languages className="w-4 h-4 text-blue-600" />
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {Object.entries(bj.stats.lang_counts || {}).length > 0 ? (
                              Object.entries(bj.stats.lang_counts).map(([lang, cnt]) => (
                                <span key={lang} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                                  {lang}: {cnt}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">Tamil · Tanglish · EN · Regional Ready</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Friends Matrix */}
                      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                          Verified Friends &amp; Mode Matrix
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                          {bj.contacts.map((c) => (
                            <div key={c.name} className="p-4">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    c.verified && c.mode === "friends"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {c.verified ? c.mode.toUpperCase() : "NEEDS ID"}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-1.5 space-y-0.5">
                                <div>Last Lang: <strong className="text-slate-700">{c.last_lang}</strong></div>
                                <div>Last Mood: <strong className="text-slate-700">{c.last_mood}</strong></div>
                                <div>Last Seen: <strong className="text-slate-700">{c.last_seen}</strong></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Privacy-safe Activity Feed */}
                      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                          Privacy-Safe Live AI Telemetry (No Raw Chat Leaks)
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-slate-500 border-b border-slate-100">
                                <th className="py-2.5 px-4">Time</th>
                                <th className="py-2.5 px-4">Contact</th>
                                <th className="py-2.5 px-4">Mode</th>
                                <th className="py-2.5 px-4">Lang</th>
                                <th className="py-2.5 px-4">Mood</th>
                                <th className="py-2.5 px-4">GIF</th>
                                <th className="py-2.5 px-4">Model</th>
                                <th className="py-2.5 px-4">Latency</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 tabular-nums">
                              {bj.activity_feed.length === 0 ? (
                                <tr>
                                  <td colSpan={8} className="py-4 px-4 text-slate-400">
                                    Waiting for next incoming DM since last bot restart...
                                  </td>
                                </tr>
                              ) : (
                                [...bj.activity_feed].reverse().map((ev, i) => (
                                  <tr key={`${ev.at}-${i}`}>
                                    <td className="py-2 px-4 text-slate-500">{ev.at}</td>
                                    <td className="py-2 px-4 font-bold text-slate-900">{ev.contact}</td>
                                    <td className="py-2 px-4">{ev.mode}</td>
                                    <td className="py-2 px-4 font-semibold text-indigo-700">{ev.lang}</td>
                                    <td className="py-2 px-4">{ev.mood}</td>
                                    <td className="py-2 px-4">{ev.gif ? "Sent" : "Text"}</td>
                                    <td className="py-2 px-4 font-mono text-[11px]">{ev.model}</td>
                                    <td className="py-2 px-4">{ev.ms}ms</td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {tab === "sheet" && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Topic</th>
                        <th className="py-3 px-4">Skill</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.sheet ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-5 px-4 text-slate-400">
                            No rows found in VM3 content_tracker.csv
                          </td>
                        </tr>
                      ) : (
                        (data?.sheet ?? []).map((r, i) => (
                          <tr key={`${r.id}-${i}`} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-bold text-slate-900">{r.id}</td>
                            <td className="py-3 px-4 text-slate-600 tabular-nums">{r.date}</td>
                            <td className="py-3 px-4 text-slate-900">{r.topic}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-semibold">
                                {r.skill}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-bold">{r.status}</td>
                            <td className="py-3 px-4">
                              {r.url ? (
                                <a
                                  href={r.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                                >
                                  <span>Watch</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                "-"
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
