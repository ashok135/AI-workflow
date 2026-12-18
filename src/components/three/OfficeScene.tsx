"use client";
import { useEffect, useRef } from "react";
import * as T from "three";
import { buildLoft } from "./loft";
import { disposeScene } from "./forms";
import { seats, names, colors } from "../studio/paint";
import type { Letter } from "../studio/Mail";
import { getWorkerStageTag } from "@/lib/workerStage";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface OfficeSceneProps {
  data: WorkforceStatus | null;
  letter?: Letter;
  reading: boolean;
  chat: boolean;
  paused: boolean;
  focusTarget: NodeId | "all";
  focusTrigger: number;
  zoomSignal: number;
  autoRotate: boolean;
  onSelect: (id: NodeId) => void;
  onFallback: () => void;
}

export default function OfficeScene(props: OfficeSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const current = useRef(props);
  useEffect(() => {
    current.current = props;
  }, [props]);
  useEffect(() => {
    const root = host.current!;
    const canvas = root.querySelector("canvas")!;
    const labels = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button"),
    );
    const anchors = Array.from(
      root.querySelectorAll<HTMLElement>("[data-head]"),
    );
    const reduced = matchMedia("(prefers-reduced-motion:reduce)");
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      current.current.onFallback();
      return;
    }
    const fallback = () => current.current.onFallback();
    canvas.addEventListener("webglcontextlost", fallback);
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const software =
      info &&
      /swiftshader|llvmpipe|software/i.test(
        gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      );
    scene.add(new T.HemisphereLight(0xffedff, 0xbd8fea, 1.47));
    function light(
      color: number,
      intensity: number,
      x: number,
      y: number,
      z: number,
    ) {
      const sun = new T.DirectionalLight(color, intensity);
      sun.position.set(x, y, z);
      scene.add(sun);
    }
    light(0xffdfb3, 2.07, -5, 8, 6);
    light(0xff82bc, 1.8, 3, 4, -8);
    light(0x83caff, 0.78, 7, 3, 1);
    const aim = new T.Vector3(),
      target = new T.Vector3(),
      point = new T.Vector3();
    let width = 0,
      height = 0,
      span = 0,
      narrow = false;
    let loft: ReturnType<typeof buildLoft>;
    let yaw = -0.045,
      pitch = 0.555,
      zoom = 1,
      desired = 1,
      trigger = -1,
      lastZoom = current.current.zoomSignal;
    let last = 0,
      t = 0,
      frame = 0,
      drag: { x: number; y: number; angle: number; pitch: number } | null =
        null;
    let focus: NodeId | "all" = "all";
    let dirty = true,
      previousReading = false,
      previousLetter: Letter | undefined,
      previousStatus = "",
      wasStill = false;
    const fit = () => {
      dirty = true;
      width = root.clientWidth;
      height = root.clientHeight;
      if (width <= 0 || height <= 0) return;
      const portrait = width / height < 1.01;
      if (!loft || portrait !== narrow) {
        if (loft) {
          scene.remove(loft.room);
          disposeScene(loft.room);
        }
        narrow = portrait;
        loft = buildLoft(scene, narrow);
        aim.set(0, (loft.high + 4.35) * 0.5, 0);
        trigger = -1;
      }
      renderer.setPixelRatio(Math.min(software ? 1 : 1.65, devicePixelRatio));
      renderer.setSize(width, height, false);
      span = Math.max(
        ((loft.width + 1.32) * height) / width,
        (loft.high + 6.35) * 0.855 + loft.depth * 0.53,
      );
      camera.top = span / 2;
      camera.bottom = -span / 2;
      camera.right = (span * 0.5 * width) / height;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(fit);
    observer.observe(root);
    fit();
    const start = (event: PointerEvent) => {
      dirty = true;
      canvas.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY, angle: yaw, pitch };
    };
    const move = (event: PointerEvent) => {
      if (!drag) return;
      dirty = true;
      yaw = T.MathUtils.clamp(
        drag.angle - (event.clientX - drag.x) * 0.005,
        -1.26,
        1.26,
      );
      pitch = T.MathUtils.clamp(
        drag.pitch + (event.clientY - drag.y) * 0.004,
        0.19,
        1.22,
      );
    };
    const cancel = () => {
      drag = null;
    };
    const end = (event: PointerEvent) => {
      if (!drag) return;
      const dist = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
      drag = null;
      if (dist > 6) return;
      const rect = canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((event.clientX - rect.left) / width) * 2 - 1,
          1 - ((event.clientY - rect.top) / height) * 2,
        ),
        camera,
      );
      const hit = ray
        .intersectObjects(
          loft.people.map((h) => h.desk),
          true,
        )
        .find(
          (h) => !((h.object as T.Mesh).material as T.Material).transparent,
        );
      if (!hit) return;
      let obj: T.Object3D | null = hit.object;
      while (obj) {
        const i = loft.people.findIndex((h) => h.desk === obj);
        if (i >= 0) {
          current.current.onSelect(seats[i]);
          break;
        }
        obj = obj.parent;
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      desired = T.MathUtils.clamp(
        desired * Math.exp(-e.deltaY * 0.001),
        0.68,
        2.45,
      );
    };
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", cancel);
    canvas.addEventListener("wheel", wheel, { passive: false });
    const place = (el: HTMLElement) => {
      point.project(camera);
      el.style.left = (point.x + 1) * width * 0.5 + "px";
      el.style.top = (1 - point.y) * height * 0.5 + "px";
    };
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (!width || !height || now - last < (software ? 100 : 30)) return;
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      const p = current.current;
      const still = p.paused || reduced.matches;
      // On software WebGL, leave the GPU free for the envelope and render just the two poses.
      if (
        software &&
        p.letter &&
        !dirty &&
        p.letter === previousLetter &&
        p.reading === previousReading
      )
        return;
      const status = p.data?.vms.map((v) => v.activity).join(",") || "";
      if (
        still &&
        wasStill &&
        !dirty &&
        trigger === p.focusTrigger &&
        p.zoomSignal === lastZoom &&
        previousLetter === p.letter &&
        status === previousStatus &&
        p.reading === previousReading &&
        Math.abs(desired - zoom) < 0.001
      )
        return;
      previousReading = p.reading;
      previousLetter = p.letter;
      previousStatus = status;
      wasStill = still;
      dirty = false;
      if (!still) t += dt;
      if (p.focusTrigger !== trigger) {
        trigger = p.focusTrigger;
        focus = p.focusTarget;
        desired = focus === "all" ? 1 : 1.67;
        yaw = -0.045;
        pitch = 0.555;
      }
      if (p.zoomSignal !== lastZoom) {
        lastZoom = p.zoomSignal;
        desired = T.MathUtils.clamp(
          desired * (lastZoom > 0 ? 1.16 : 1 / 1.16),
          0.68,
          2.45,
        );
      }
      const overview = !!p.letter;
      if (overview || focus === "all")
        target.set(0, (loft.high + 4.35) * 0.5, 0);
      else
        target
          .copy(loft.people[seats.indexOf(focus)].desk.position)
          .add(new T.Vector3(0, 1.45, 0));
      const blend = still || software ? 1 : 1 - Math.exp(-9 * dt);
      aim.lerp(target, blend);
      zoom += ((overview ? 1 : desired) - zoom) * blend;
      const angle = overview
        ? -0.045
        : yaw +
          (p.autoRotate && !drag && !still ? 0.28 * Math.sin(t * 0.39) : 0);
      const tilt = overview ? 0.555 : pitch;
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      camera.position
        .setFromSphericalCoords(35, Math.PI / 2 - tilt, angle)
        .add(aim);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      loft.tail.rotation.y = 0.18 * Math.sin(t * 2.6);
      loft.cat.scale.y = 1 + 0.032 * Math.sin(t * 2.7);
      loft.people.forEach((person, i) => {
        const id = seats[i],
          vm = p.data?.vms.find((v) => v.id === id);
        const reading = p.reading && p.letter?.to === id;
        person.update(
          t,
          vm?.activity === "working",
          vm?.activity === "sleeping",
          reading,
        );
        person.head.getWorldPosition(point);
        point.y += 1.08;
        place(anchors[i]);
        point.set(0, 0.815, 1.51).applyMatrix4(person.desk.matrixWorld);
        place(labels[i]);
        labels[i].style.visibility =
          focus !== "all" && focus !== id && !overview ? "hidden" : "visible";
      });
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", fallback);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("wheel", wheel);
      disposeScene(scene);
      renderer.dispose();
    };
  }, []);
  return (
    <div ref={host} className={"stage loft" + (props.chat ? " docked" : "")}>
      <canvas aria-label="3D studio. Drag to orbit, scroll to zoom, select a desk for details." />
      {seats.map((id, i) => {
        const vm = props.data?.vms.find((v) => v.id === id);
        const stageTag = getWorkerStageTag(vm);
        const state =
          id === "boss"
            ? "Online"
            : !vm
              ? "Connecting"
              : vm.connectivity === "unreachable"
                ? "Unreachable"
                : vm.status === "degraded" || vm.activity === "degraded"
                  ? "Offline"
                  : vm.status === "sleeping"
                    ? "Sleeping"
                    : vm.activity === "working"
                      ? "Working"
                      : "Ready";
        return (
          <div key={id}>
            <i data-head={id} />
            <button
              type="button"
              onClick={() => props.onSelect(id)}
              className={
                "desk-pin" +
                (props.letter?.to === id || props.letter?.from === id
                  ? " picked"
                  : "")
              }
              style={{ borderColor: colors[i] + "88" }}
              title={names[id] + " · " + state + (vm ? " — " + vm.task : "")}
            >
              <b style={{ color: colors[i] }}>
                {id === "boss"
                  ? "BOSS"
                  : id === "oracle"
                    ? "LEAD"
                    : id.toUpperCase()}
              </b>
              {names[id]}
              {stageTag && <em className="work-tag">{stageTag}</em>}
              <i className={"dot " + state} aria-label={state} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
