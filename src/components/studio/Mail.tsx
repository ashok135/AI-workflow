"use client";
import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  Mail,
  Play,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  CircleAlert,
  CheckCircle2,
  Send,
  History,
  X,
} from "lucide-react";
import type { NodeId, FlowEvent } from "@/types/workforce";
import { caption } from "@/lib/letterContext";
import { names, seats } from "./paint";

export type Letter = {
  from: NodeId;
  to: NodeId;
  message: string;
  rawTask: string;
  dir: FlowEvent["dir"];
  seq?: number;
  failed?: boolean;
  replay?: boolean;
  time?: string;
};

function route(e: FlowEvent): Letter | null {
  if (e.inferred) return null;
  const outward = e.dir === "to_worker" || (e.id === "boss" && e.dir === "to_nila");
  const a = e.id === "boss" ? "boss" : "oracle",
    b = e.id === "boss" ? "oracle" : e.id;
  const from = e.from ?? (outward ? a : b),
    to = e.to ?? (e.dir === "to_boss" ? "boss" : outward ? b : a);
  if (!seats.includes(from) || !seats.includes(to) || from === to) return null;
  const result = e.task?.match(/^([\w.-]+) -> ([\w-]+)$/);
  return {
    from,
    to,
    dir: e.dir,
    seq: e.seq,
    rawTask: (e.task ?? "").trim(),
    failed: e.failed || !!result?.[2].startsWith("failed"),
    message: result ? result[1] + " · " + result[2].replaceAll("_", " ") : caption(e),
    time: e.time ?? (e.seq >= 1e12 ? new Date(e.seq).toLocaleTimeString() : undefined),
  };
}

function statusMeta(item: Letter) {
  if (item.failed) return { label: "Failed", cls: "is-failed", Icon: CircleAlert };
  if (item.dir === "to_worker") return { label: "Assigned", cls: "is-assigned", Icon: Send };
  if (item.dir === "to_manager") return { label: "Worker update", cls: "is-done", Icon: CheckCircle2 };
  if (item.dir === "to_boss") return { label: "Reply to Boss", cls: "is-done", Icon: CheckCircle2 };
  return { label: "Request to Nila", cls: "is-assigned", Icon: Send };
}

export function useMail() {
  const [queue, setQueue] = useState<Letter[]>([]);
  const [history, setHistory] = useState<Letter[]>([]);
  const seen = useRef(new Set<string>());
  const since = useRef<number | null>(null);
  const lastLedgerSeq = useRef<number | null>(null);
  const accept = useCallback((batch: FlowEvent[]) => {
    const incoming: Letter[] = [];
    const fresh: Letter[] = [];
    const baseline = lastLedgerSeq.current;
    for (const e of batch) {
      const letter = route(e);
      if (!letter) continue;
      const key = [e.seq, letter.from, letter.to, e.dir].join("-");
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      if (seen.current.size > 600)
        seen.current.delete(seen.current.values().next().value!);
      incoming.push(letter);
      // Old events still belong in history, but do not play them again on reload.
      if (e.seq < 1e12) {
        lastLedgerSeq.current = Math.max(lastLedgerSeq.current ?? 0, e.seq);
        if (baseline !== null && e.seq > baseline) fresh.push(letter);
      } else if (!since.current || e.seq >= since.current) fresh.push(letter);
    }
    if (incoming.length) {
      setHistory((old) => [...incoming].reverse().concat(old).slice(0, 30));
      if (fresh.length)
        setQueue((old) =>
          old.filter((l) => !l.replay).concat(fresh),
        );
    }
  }, []);

  useEffect(() => {
    since.current = Date.now() - 1500;
    let active = true,
      timer = 0;
    async function check() {
      try {
        const res = await fetch("/api/events", {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const batch = await res.json();
          if (active && Array.isArray(batch)) accept(batch);
        }
      } catch {
        /* The status endpoint also includes the recent events. */
      }
      if (active) timer = window.setTimeout(check, 1100);
    }
    check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [accept]);
  const current = queue[0];
  const [opened, arrive] = useState<Letter>();
  const finish = useCallback(
    (letter: Letter) => setQueue((q) => (q[0] === letter ? q.slice(1) : q)),
    [],
  );
  return {
    current,
    arrive,
    reading: !!current && opened === current,
    finish,
    history,
    accept,
    waiting: Math.max(0, queue.length - 1),
    next: queue[1],
    replay: (l: Letter) =>
      setQueue((q) => [
        ...q.filter((i) => !i.replay),
        { ...l, replay: true },
      ]),
  };
}

type MailState = ReturnType<typeof useMail>;
function RouteText({ item }: { item: Letter }) {
  return (
    <>
      {item.failed && <CircleAlert color="#ff8592" size={16} />}
      {names[item.from]} <ArrowRight size={14} /> {names[item.to]}
      {item.failed && " · Failed"}
    </>
  );
}
export function MailBar({ mail }: { mail: MailState }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Letter | null>(null);
  const { current, history, waiting } = mail;
  const close = () => {
    setOpen(false);
    setSelected(null);
  };
  const selectedMeta = selected ? statusMeta(selected) : null;
  return (
    <div className="mailbar">
      {open && (
        <section className="history">
          <header>
            {selected ? (
              <button
                className="history-back"
                aria-label="Back to list"
                onClick={() => setSelected(null)}
              >
                <ArrowLeft size={15} /> Back
              </button>
            ) : (
              <span>Recent requests &amp; updates ({history.length})</span>
            )}
            <button aria-label="Close history" onClick={close}>
              <X size={16} />
            </button>
          </header>

          {selected && selectedMeta ? (
            <div className="req-detail">
              <div className="req-detail-top">
                <span className={"req-badge " + selectedMeta.cls}>
                  <selectedMeta.Icon size={13} />
                  {selectedMeta.label}
                </span>
                {selected.time && <span className="req-time">{selected.time}</span>}
              </div>

              <div className="req-route-card">
                <div>
                  <small>From</small>
                  <strong>{names[selected.from]}</strong>
                </div>
                <ArrowRight size={16} className="req-arrow" />
                <div>
                  <small>To</small>
                  <strong>{names[selected.to]}</strong>
                </div>
              </div>

              <div className="req-block">
                <label>Summary</label>
                <p>{selected.message}</p>
              </div>

              <div className="req-block">
                <label>What was assigned / Full details</label>
                <pre className="req-raw">
                  {selected.rawTask || selected.message || "No extra details recorded."}
                </pre>
              </div>

              {selected.seq !== undefined && (
                <div className="req-meta-row">
                  <span>Event ID: #{selected.seq}</span>
                  <span>Direction: {selected.dir}</span>
                </div>
              )}

              <button
                className="req-replay-btn"
                onClick={() => {
                  mail.replay(selected);
                  close();
                }}
              >
                <Play size={14} /> Replay on office
              </button>
            </div>
          ) : (
            <div className="history-list">
              {!history.length && <p>No messages recorded yet.</p>}
              {history.map((item, i) => {
                const m = statusMeta(item);
                return (
                  <button
                    className="replay"
                    key={item.seq ? `${item.seq}-${i}` : i}
                    title={"Open details · " + item.message}
                    onClick={() => setSelected(item)}
                  >
                    <span className={"req-dot " + m.cls} aria-hidden="true" />
                    <span className="request-info">
                      <strong>{item.message}</strong>
                      <small>
                        <RouteText item={item} /> {item.time ? "· " + item.time : ""}
                      </small>
                    </span>
                    <ChevronRight size={15} className="req-chev" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
      <button
        className="historyButton"
        title="Recent requests & updates"
        aria-label="Recent requests & updates"
        onClick={() => setOpen(!open)}
      >
        <History size={18} />
      </button>
      <div role="status">
        {current ? (
          <>
            <span>
              {current.replay ? "Replay" : "Route"}
            </span>
            <RouteText item={current} />
          </>
        ) : (
          <>No messages in transit</>
        )}
      </div>
      {current && waiting > 0 && (
        <span className="live-queue">{waiting} more {waiting === 1 ? "message" : "messages"} · Next: {mail.next && names[mail.next.to]}</span>
      )}
    </div>
  );
}

export function Flight({
  letter,
  arrive,
  finish,
}: {
  letter: Letter;
  arrive: (letter: Letter) => void;
  finish: MailState["finish"];
}) {
  const thought = useRef<HTMLDivElement>(null);
  const icon = useRef<HTMLDivElement>(null),
    line = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const bubble = thought.current!;
    bubble.hidden = true;
    const el = icon.current!,
      path = line.current!;
    let frame = 0,
      last = 0,
      time = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const point = (id: NodeId) => {
      const rect = document
        .querySelector('[data-head="' + id + '"]')
        ?.getBoundingClientRect();
      if (!rect) return null;
      return [
        Math.min(innerWidth - 25, Math.max(25, rect.left)),
        Math.max(88, Math.min(innerHeight - 85, rect.top)),
      ];
    };
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const a = point(letter.from),
        b = point(letter.to);
      if (!a || !b) return;
      if (last) time += Math.min(0.12, (now - last) / 1000);
      last = now;
      const arrival = reduced ? 0 : 1.7;
      const age = time - arrival;
      if (age >= 0) {
        if (bubble.hidden) arrive(letter);
        bubble.hidden = false;
        const half = bubble.offsetWidth / 2;
        const cx = Math.max(half + 7, Math.min(innerWidth - half - 7, b[0]));
        bubble.style.left = cx + "px";
        bubble.style.top = Math.max(70 + bubble.offsetHeight, b[1] - 8) + "px";
        bubble.style.setProperty(
          "--tail",
          Math.max(14, Math.min(2 * half - 14, b[0] - cx + half)) + "px",
        );
        bubble.style.opacity = String(
          Math.min(1, Math.max(0, (2.55 - age) * 5)),
        );
      }
      const u = Math.min(1, Math.max(0, (time - 0.34) / 1.36));
      const p = reduced ? 1 : u * u * (3 - 2 * u);
      const x =
        (a[0] + b[0]) / 2 +
        (Math.abs(a[0] - b[0]) < 65 ? (a[0] > innerWidth * 0.6 ? -90 : 90) : 0);
      const y = Math.max(90, Math.min(a[1], b[1]) - 110);
      const at = (i: number, m: number) =>
        a![i] * (1 - p) ** 2 + 2 * m * p * (1 - p) + b![i] * p * p;
      path.setAttribute(
        "d",
        "M" + a.join(" ") + " Q" + x + " " + y + " " + b.join(" "),
      );
      path.style.opacity = String(
        Math.max(0, Math.min(0.95, (2.1 - time) * 2)),
      );
      el.style.left = at(0, x) + "px";
      el.style.top = at(1, y) + "px";
      el.style.opacity = String(Math.min(1, Math.max(0, -age * 6)));
      el.style.transform =
        "translate(-50%,-50%) rotate(" +
        (reduced ? 0 : Math.sin(p * 6.28) * 14) +
        "deg)";
      el.dataset.phase = p === 1 ? "arrival" : p === 0 ? "sender" : "flight";
      if (age >= 2.55) {
        cancelAnimationFrame(frame);
        finish(letter);
      }
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      bubble.hidden = true;
      el.style.opacity = "0";
    };
  }, [letter, finish, arrive]);
  return (
    <div className={"flight" + (letter.failed ? " failed" : "")}>
      <svg aria-hidden="true" width="100%" height="100%">
        <path
          ref={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray="3 9"
          strokeLinecap="round"
        />
      </svg>
      <div ref={thought} hidden className="thought" role="status">
        <span className="sr-only">{names[letter.to]} thinks </span>
        {letter.message}
      </div>
      <div
        ref={icon}
        aria-hidden="true"
        className="letter"
        style={{ opacity: 0 }}
      >
        {letter.failed ? (
          <CircleAlert size={26} />
        ) : (
          <Mail size={29} strokeWidth={2.2} />
        )}
      </div>
    </div>
  );
}
