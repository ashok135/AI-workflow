"use client";
import { useEffect, useRef, useState } from "react";
import { paint, seats, colors, names, desk } from "./paint";
import type { NodeId, WorkforceStatus } from "@/types/workforce";
import type { Letter } from "./Mail";
import { getWorkerStageTag } from "@/lib/workerStage";

export default function Studio({
  data,
  letter,
  reading,
  select,
  chat,
  paused,
}: {
  data: WorkforceStatus | null;
  letter?: Letter;
  reading: boolean;
  select: (id: NodeId) => void;
  chat: boolean;
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [narrow, setNarrow] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const state = useRef({ data, letter, reading, paused });
  useEffect(() => {
    state.current = { data, letter, reading, paused };
  }, [data, letter, reading, paused]);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setNarrow(width / height < 1.05);
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);
  const w = narrow ? 300 : 600,
    h = narrow ? 432 : 324;
  useEffect(() => {
    const render = paint(canvas.current!.getContext("2d")!, narrow);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let time = 0,
      last = 0,
      frame = 0,
      previous: typeof state.current | undefined;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const { data, letter, reading, paused } = state.current;
      const stop = paused || reduced.matches;
      if (now - last < 50 || (stop && previous === state.current)) return;
      if (!stop) time += Math.min(100, now - last) / 1000;
      previous = state.current;
      last = now;
      const status = Object.fromEntries(
        data?.vms.map((vm) => [vm.id, vm.activity]) ?? [],
      );
      render(time, status, reading ? letter?.to : undefined);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [narrow]);
  return (
    <div ref={stage} className={"stage" + (chat ? " docked" : "")}>
      <div
        className="room"
        style={{
          aspectRatio: w + "/" + h,
          width: "min(100cqw, " + (100 * w) / h + "cqh)",
        }}
      >
        <canvas
          ref={canvas}
          width={w}
          height={h}
          aria-label="Animated office with six workstations"
        />
        {seats.map((id, i) => {
          const [x, y] = desk(i, narrow);
          const vm = data?.vms.find((v) => v.id === id);
          const stageTag = getWorkerStageTag(vm);
          const status =
            id === "boss"
              ? "Online"
              : !vm
                ? "Connecting"
                : vm.connectivity === "unreachable"
                  ? "Unreachable"
                  : vm.status === "degraded" || vm.activity === "degraded"
                    ? "Offline"
                    : vm.activity === "working"
                      ? "Working"
                      : vm.status === "sleeping"
                        ? "Sleeping"
                        : "Ready";
          return (
            <div key={id}>
              <i
                data-head={id}
                style={{
                  position: "absolute",
                  left: (x / w) * 100 + "%",
                  top: ((y - 70) / h) * 100 + "%",
                }}
              />
              <button
                type="button"
                className={
                  "seat" +
                  (letter?.from === id || letter?.to === id ? " active" : "")
                }
                onClick={() => select(id)}
                aria-label={names[id] + ", " + status}
                title={names[id] + " · " + status + (vm ? " — " + vm.task : "")}
                style={{
                  left: (x / w) * 100 + "%",
                  bottom: ((h - y - 28) / h) * 100 + "%",
                  width: (119 / w) * 100 + "%",
                  height: (87 / h) * 100 + "%",
                }}
              >
                <span style={{ borderColor: colors[i] + "aa" }}>
                  <b style={{ color: colors[i] }}>
                    {id === "oracle"
                      ? "LEAD"
                      : id === "boss"
                        ? "BOSS"
                        : id.toUpperCase()}
                  </b>
                  {names[id]}
                  <i className={"dot " + status} />
                </span>
                {stageTag && <em className="work-tag">{stageTag}</em>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
