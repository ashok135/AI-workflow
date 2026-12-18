"use client";
import { useRef, useEffect } from "react";
import { ChevronDown, Radio } from "lucide-react";
import { responding, instaboxIds } from "@/lib/statusSync";
import type { WorkforceStatus } from "@/types/workforce";
import { names } from "../studio/paint";

function stamp(value?: number | null) {
  if (!value) return "None recorded";
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}
export default function SyncStatus({
  data,
  failed,
}: {
  data: WorkforceStatus | null;
  failed: boolean;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const sync = data?.sync;
  const vms = data?.vms ?? [];
  const workers = responding(vms).length;
  const online = vms.filter((v) => v.status === "online").length;
  const state = failed
    ? "Check failed"
    : !sync
      ? "Checking…"
      : workers === 4
        ? "Synced"
        : workers
          ? "Partial sync"
          : "No sync";
  const dot =
    failed || !workers ? "Offline" : workers === 4 ? "Online" : "Sleeping";
  useEffect(() => {
    const el = disclosure.current!;
    const close = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) el.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details ref={disclosure} className="syncStatus">
      <summary
        aria-label={"Instabox status · " + state}
        title="Show Instabox sync details"
      >
        <i className={"dot " + dot} />
        <strong>{state}</strong>
        {!failed && sync && <span>{online}/5 online</span>}
        <ChevronDown size={13} />
      </summary>
      <section>
        <h2>
          <Radio size={17} />
          Instabox status
        </h2>
        <p role="status">
          {failed
            ? "Status unavailable. Previous readings may be stale."
            : !sync
              ? "Waiting for the first check…"
              : workers + "/4 workers responded · " + sync.source}
        </p>
        <dl>
          <div>
            <dt>Last status check</dt>
            <dd>{stamp(sync?.checkedAt)}</dd>
          </div>
          <div>
            <dt>Last full status sync</dt>
            <dd>{stamp(sync?.lastFullSync)}</dd>
          </div>
        </dl>
        {[...instaboxIds, "oracle" as const].map((id) => {
          const vm = vms.find((v) => v.id === id);
          const connected = vm?.connectivity === "reachable";
          const diagnostic = vm?.logs?.[0] ?? "";
          const detail = failed
            ? "Stale"
            : !vm
              ? "No data"
              : connected
                ? vm.status === "online"
                  ? "Online"
                  : "Agent unavailable"
                : /^(SSH |Windows Subsystem|Incomplete status)/.test(diagnostic)
                  ? diagnostic
                  : "Unreachable";
          return (
            <div key={id} className="syncRow">
              <span>
                {id === "oracle" ? "Oracle" : id.toUpperCase()} · {names[id]}
              </span>
              <small>{detail}</small>
            </div>
          );
        })}
        <h3>Last workflow webhook</h3>
        {sync?.hook ? (
          <p>
            {stamp(sync.hook.receivedAt)} · {names[sync.hook.id]}
            <br />
            {sync.hook.label}
          </p>
        ) : (
          <p>None received by this server.</p>
        )}
        <footer>
          A full status sync means all four Instabox workers responded. Workflow
          events are tracked separately. Times are local to your browser.
        </footer>
      </section>
    </details>
  );
}
