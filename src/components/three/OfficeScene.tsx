"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { NodeId, WorkforceStatus } from "@/types/workforce";

interface OfficeSceneProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  focusTarget: NodeId | "all";
  focusTrigger: number;
  zoomSignal: number;
  autoRotate: boolean;
  onSelect: (id: NodeId) => void;
}

interface HumanRig {
  root: THREE.Group;
  upper: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

interface StudioRig {
  g: THREE.Group;
  human: HumanRig;
  zzzGroup: THREE.Group;
  zSpheres: THREE.Mesh[];
  prop: THREE.Group;
  ring: THREE.Mesh;
  screens: THREE.Mesh[];
  screenColor: number;
  labelPos: THREE.Vector3;
  pos: THREE.Vector3;
}

function makeHumanWorker(shirtColor: number, hairColor: number, skinColor = 0xf1c27d): HumanRig {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.45 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

  const legGeo = new THREE.CapsuleGeometry(0.085, 0.36, 4, 8);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.65, 0);
  const lLegMesh = new THREE.Mesh(legGeo, pants);
  lLegMesh.position.y = -0.26;
  lLegMesh.castShadow = true;
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), shoeMat);
  lShoe.position.set(0, -0.54, -0.04);
  leftLeg.add(lLegMesh, lShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.65, 0);
  const rLegMesh = new THREE.Mesh(legGeo, pants);
  rLegMesh.position.y = -0.26;
  rLegMesh.castShadow = true;
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), shoeMat);
  rShoe.position.set(0, -0.54, -0.04);
  rightLeg.add(rLegMesh, rShoe);

  const upper = new THREE.Group();
  upper.position.set(0, 0.65, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.26), shirt);
  torso.position.y = 0.28;
  torso.castShadow = true;
  upper.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skin);
  neck.position.y = 0.58;
  upper.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.78;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 16), skin);
  skull.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 0.03;
  hair.rotation.x = 0.2;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
  lEye.position.set(-0.07, 0.02, -0.19);
  const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
  rEye.position.set(0.07, 0.02, -0.19);
  head.add(skull, hair, lEye, rEye);
  upper.add(head);

  const armGeo = new THREE.CapsuleGeometry(0.065, 0.34, 4, 8);
  const handGeo = new THREE.SphereGeometry(0.065, 8, 8);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.31, 0.48, 0);
  const lArmMesh = new THREE.Mesh(armGeo, shirt);
  lArmMesh.position.y = -0.2;
  lArmMesh.castShadow = true;
  const lHand = new THREE.Mesh(handGeo, skin);
  lHand.position.y = -0.42;
  leftArm.add(lArmMesh, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.31, 0.48, 0);
  const rArmMesh = new THREE.Mesh(armGeo, shirt);
  rArmMesh.position.y = -0.2;
  rArmMesh.castShadow = true;
  const rHand = new THREE.Mesh(handGeo, skin);
  rHand.position.y = -0.42;
  rightArm.add(rArmMesh, rHand);

  upper.add(leftArm, rightArm);
  root.add(leftLeg, rightLeg, upper);
  return { root, upper, head, leftArm, rightArm, leftLeg, rightLeg };
}

export default function OfficeScene({
  data,
  selectedId,
  focusTarget,
  focusTrigger,
  zoomSignal,
  autoRotate,
  onSelect,
}: OfficeSceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef<WorkforceStatus | null>(data);
  const selectedRef = useRef<NodeId>(selectedId);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const flyRef = useRef<{ pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const seenSeqsRef = useRef<Set<number>>(new Set());
  const spawnPacketRef = useRef<((id: "boss" | "vm1" | "vm2" | "vm3" | "vm4", dir: string) => void) | null>(null);

  useEffect(() => {
    dataRef.current = data;
    if (data?.events && spawnPacketRef.current) {
      for (const evt of data.events) {
        if (!seenSeqsRef.current.has(evt.seq)) {
          seenSeqsRef.current.add(evt.seq);
          spawnPacketRef.current(evt.id, evt.dir);
        }
      }
    }
  }, [data]);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const camTargets: Record<NodeId | "all", { pos: THREE.Vector3; look: THREE.Vector3 }> = {
      all: { pos: new THREE.Vector3(21, 16, 24), look: new THREE.Vector3(0, 1.2, 0.8) },
      boss: { pos: new THREE.Vector3(5.5, 7.2, 14.5), look: new THREE.Vector3(0, 1.2, 7.2) },
      oracle: { pos: new THREE.Vector3(5.5, 7.2, 4.5), look: new THREE.Vector3(0, 1.2, -3.8) },
      vm1: { pos: new THREE.Vector3(-4.5, 7.2, 10.5), look: new THREE.Vector3(-9.5, 1.2, 3.8) },
      vm2: { pos: new THREE.Vector3(-4.5, 7.2, 1.5), look: new THREE.Vector3(-9.5, 1.2, -4.2) },
      vm3: { pos: new THREE.Vector3(14.5, 7.2, 1.5), look: new THREE.Vector3(9.5, 1.2, -4.2) },
      vm4: { pos: new THREE.Vector3(14.5, 7.2, 10.5), look: new THREE.Vector3(9.5, 1.2, 3.8) },
    };
    flyRef.current = camTargets[focusTarget] ?? camTargets.all;
  }, [focusTarget, focusTrigger]);

  useEffect(() => {
    if (!cameraRef.current || zoomSignal === 0) return;
    cameraRef.current.position.multiplyScalar(zoomSignal > 0 ? 0.88 : 1.14);
  }, [zoomSignal]);

  useEffect(() => {
    const container = wrapRef.current;
    const labelsLayer = labelsRef.current;
    if (!container || !labelsLayer) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f7);
    scene.fog = new THREE.Fog(0xeef2f7, 36, 85);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(18, 14.5, 21);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 42;
    controls.target.set(0, 1.2, 0.8);

    scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.8));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.75);
    sun.position.set(18, 28, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 22;
    sun.shadow.camera.bottom = -22;
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle walkways
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.04, 1.6), pathMat);
    pLeft.position.set(-3.5, 0.02, -1.6);
    pLeft.rotation.y = -0.55;
    scene.add(pLeft);
    const pRight = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.04, 1.6), pathMat);
    pRight.position.set(3.5, 0.02, -1.6);
    pRight.rotation.y = 0.55;
    scene.add(pRight);
    const pCenter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 10.5), pathMat);
    pCenter.position.set(0, 0.02, 0.6);
    scene.add(pCenter);

    // Trees
    [
      [-11, -7, 1.0],
      [-10.5, 6.5, 1.1],
      [11, -7, 0.95],
      [10.5, 6.5, 1.1],
      [-12.5, 0, 1.0],
      [12.5, 0, 0.9],
    ].forEach(([x, z, s]) => {
      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13 * s, 0.17 * s, 0.7 * s, 8),
        new THREE.MeshStandardMaterial({ color: 0x92400e })
      );
      trunk.position.y = 0.35 * s;
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.62 * s, 14, 14),
        new THREE.MeshStandardMaterial({ color: 0x34d399 })
      );
      crown.position.y = 1.0 * s;
      crown.castShadow = true;
      tg.add(trunk, crown);
      tg.position.set(x, 0, z);
      scene.add(tg);
    });

    function makeAgentStudio(
      id: NodeId,
      x: number,
      z: number,
      accentColor: number,
      screenColor: number,
      kind: NodeId,
      shirtColor: number,
      hairColor: number
    ): StudioRig {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(6.0, 0.2, 5.2),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
      );
      floor.position.y = 0.1;
      floor.receiveShadow = true;
      floor.castShadow = true;
      g.add(floor);

      const wallMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.7, 0.18), wallMat);
      backWall.position.set(0, 1.45, -2.51);
      backWall.castShadow = true;
      backWall.receiveShadow = true;
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 5.2), wallMat);
      leftWall.position.set(-2.91, 1.45, 0);
      leftWall.castShadow = true;
      g.add(backWall, leftWall);

      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.12, 1.25),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
      );
      desk.position.set(0, 0.92, -0.65);
      desk.castShadow = true;
      g.add(desk);

      const chair = new THREE.Group();
      chair.position.set(0, 0.2, 0.45);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.62), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      seat.position.y = 0.48;
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.65, 0.1), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      backrest.position.set(0, 0.82, 0.26);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x64748b }));
      stem.position.y = 0.24;
      chair.add(seat, backrest, stem);
      g.add(chair);

      const screens: THREE.Mesh[] = [];
      for (const mx of [-0.68, 0.68]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.66, 0.06), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        frame.position.set(mx, 1.38, -0.95);
        frame.rotation.y = mx < 0 ? 0.22 : -0.22;
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.56), new THREE.MeshBasicMaterial({ color: screenColor }));
        scr.position.z = 0.035;
        frame.add(scr);
        g.add(frame);
        screens.push(scr);
      }

      const human = makeHumanWorker(shirtColor, hairColor);
      human.root.position.set(0, 0.2, 0.45);
      g.add(human.root);

      const zzzGroup = new THREE.Group();
      zzzGroup.position.set(0, 2.2, 0.35);
      const zMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 });
      const zSpheres = [0.1, 0.14, 0.18].map((r, idx) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), zMat);
        m.position.set(idx * 0.18, idx * 0.28, 0);
        zzzGroup.add(m);
        return m;
      });
      zzzGroup.visible = false;
      g.add(zzzGroup);

      const prop = new THREE.Group();
      if (kind === "boss") {
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.44, 0),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.3 })
        );
        prop.add(star);
        prop.position.set(1.9, 1.65, -1.35);
      } else if (kind === "oracle") {
        const globe = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.42, 1),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
        );
        prop.add(globe);
        prop.position.set(1.9, 1.65, -1.35);
      } else if (kind === "vm1") {
        const briefcase = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.36, 0.18),
          new THREE.MeshStandardMaterial({ color: 0xf97316 })
        );
        prop.add(briefcase);
        prop.position.set(1.9, 1.65, -1.35);
      } else if (kind === "vm2") {
        const reel = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 10, 24), new THREE.MeshStandardMaterial({ color: 0xa855f7 }));
        prop.add(reel);
        prop.position.set(1.9, 1.65, -1.35);
      } else if (kind === "vm3") {
        for (let b = 0; b < 3; b++) {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.35 + b * 0.25, 0.2),
            new THREE.MeshStandardMaterial({ color: 0x10b981 })
          );
          bar.position.set((b - 1) * 0.3, (0.35 + b * 0.25) / 2, 0);
          prop.add(bar);
        }
        prop.position.set(1.9, 0.95, -1.35);
      } else {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.45, 0.45),
          new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true })
        );
        prop.add(cube);
        prop.position.set(1.9, 1.65, -1.35);
      }
      g.add(prop);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.6, 3.82, 4),
        new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = Math.PI / 4;
      ring.position.y = 0.22;
      ring.visible = id === "vm1";
      g.add(ring);

      scene.add(g);
      return {
        g,
        human,
        zzzGroup,
        zSpheres,
        prop,
        ring,
        screens,
        screenColor,
        labelPos: new THREE.Vector3(x, 3.35, z),
        pos: new THREE.Vector3(x, 0.8, z),
      };
    }

    const studios: Record<NodeId, StudioRig> = {
      boss: makeAgentStudio("boss", 0, 7.2, 0x0f172a, 0xfbbf24, "boss", 0x0f172a, 0x0f172a),
      oracle: makeAgentStudio("oracle", 0, -3.8, 0x2563eb, 0x38bdf8, "oracle", 0x1d4ed8, 0x1e293b),
      vm1: makeAgentStudio("vm1", -9.5, 3.8, 0xea580c, 0xfb923c, "vm1", 0xc2410c, 0x1e293b),
      vm2: makeAgentStudio("vm2", -9.5, -4.2, 0x7c3aed, 0xe879f9, "vm2", 0x6d28d9, 0x451a03),
      vm3: makeAgentStudio("vm3", 9.5, -4.2, 0x059669, 0x34d399, "vm3", 0x047857, 0x0f172a),
      vm4: makeAgentStudio("vm4", 9.5, 3.8, 0x0891b2, 0x22d3ee, "vm4", 0x0e7490, 0x1e293b),
    };

    const routes: Record<"boss" | "vm1" | "vm2" | "vm3" | "vm4", { curve: THREE.QuadraticBezierCurve3; tube: THREE.Mesh; color: number }> = {} as never;
    const activeFlights: Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number; dir: number; speed: number }> = [];

    function makeRoute(targetId: "boss" | "vm1" | "vm2" | "vm3" | "vm4", fromPos: THREE.Vector3, toPos: THREE.Vector3, color: number) {
      const mid = fromPos.clone().lerp(toPos, 0.5);
      mid.y += 2.2;
      const curve = new THREE.QuadraticBezierCurve3(fromPos, mid, toPos);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, 0.04, 8, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22 })
      );
      scene.add(tube);
      routes[targetId] = { curve, tube, color };
    }
    makeRoute("boss", studios.boss.pos, studios.oracle.pos, 0xf59e0b);
    makeRoute("vm1", studios.oracle.pos, studios.vm1.pos, 0xf97316);
    makeRoute("vm2", studios.oracle.pos, studios.vm2.pos, 0x7c3aed);
    makeRoute("vm3", studios.oracle.pos, studios.vm3.pos, 0x10b981);
    makeRoute("vm4", studios.oracle.pos, studios.vm4.pos, 0x06b6d4);

    spawnPacketRef.current = (targetId, dir) => {
      const r = routes[targetId];
      if (!r) return;
      const forward = dir === "to_worker" || dir === "to_nila";
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.24, 0.32),
        new THREE.MeshStandardMaterial({
          color: forward ? 0xf59e0b : 0x10b981,
          emissive: r.color,
          emissiveIntensity: 0.45,
        })
      );
      scene.add(mesh);
      activeFlights.push({
        mesh,
        curve: r.curve,
        t: forward ? 0 : 1,
        dir: forward ? 1 : -1,
        speed: 0.55,
      });
    };

    // Floating Labels
    labelsLayer.innerHTML = "";
    const labelEls: Record<NodeId, HTMLDivElement> = {} as never;
    const baseLabels: Record<NodeId, string> = {
      boss: "Ashok (Boss)",
      oracle: "Nila (24/7 Oracle)",
      vm1: "Job Applier (VM1)",
      vm2: "Video Editor (VM2)",
      vm3: "YouTube Mgr (VM3)",
      vm4: "Worker 4 (VM4)",
    };

    (Object.keys(studios) as NodeId[]).forEach((id) => {
      const el = document.createElement("div");
      el.className = "float-label";
      el.innerHTML = `
        <div class="float-top">
          <div class="float-left"><span class="float-dot" id="ldot-${id}"></span><span>${baseLabels[id]}</span></div>
          <span class="float-pct" id="lpct-${id}">--</span>
        </div>
        <div class="float-task" id="ltask-${id}">Connecting...</div>
        <div class="float-bar"><div class="float-bar-fill" id="lbar-${id}" style="width:0%"></div></div>
      `;
      el.onclick = () => onSelect(id);
      labelsLayer.appendChild(el);
      labelEls[id] = el;
    });

    const clock = new THREE.Clock();
    const tmpV = new THREE.Vector3();
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const t = clock.elapsedTime;
      const curData = dataRef.current;

      (Object.keys(studios) as NodeId[]).forEach((id) => {
        const st = studios[id];
        st.ring.visible = selectedRef.current === id;

        const vm = curData?.vms.find((v) => v.id === id);
        const isBoss = id === "boss";
        const sleeping = !isBoss && vm?.status === "sleeping";
        const working = !isBoss && vm?.activity === "working";
        const h = st.human;

        st.screens.forEach((s) => (s.material as THREE.MeshBasicMaterial).color.setHex(sleeping ? 0x1e293b : st.screenColor));

        if (sleeping) {
          h.root.position.set(0, 0.2, 0.45);
          h.root.rotation.y = 0;
          h.upper.position.y = 0.45;
          h.upper.rotation.x = 0.55;
          h.head.rotation.set(0.35, 0, 0);
          h.leftArm.rotation.x = 1.25;
          h.rightArm.rotation.x = 1.25;
          h.leftLeg.rotation.x = -1.2;
          h.rightLeg.rotation.x = -1.2;
          st.zzzGroup.visible = true;
          st.zSpheres.forEach((z, idx) => {
            const p = (t * 0.6 + idx * 0.33) % 1;
            z.position.y = p * 0.9;
            z.position.x = Math.sin(t * 2 + idx) * 0.12 + idx * 0.12;
          });
          st.prop.rotation.y += dt * 0.15;
        } else if (working) {
          st.zzzGroup.visible = false;
          h.root.position.set(0, 0.2, 0.45);
          h.root.rotation.y = 0;
          h.upper.position.y = 0.52;
          h.upper.rotation.x = 0.12;
          h.head.rotation.set(Math.sin(t * 3) * 0.06, Math.sin(t * 1.5) * 0.22, 0);
          h.leftArm.rotation.x = 1.05 + Math.sin(t * 10) * 0.22;
          h.rightArm.rotation.x = 1.05 + Math.cos(t * 10) * 0.22;
          h.leftLeg.rotation.x = -1.25;
          h.rightLeg.rotation.x = -1.25;
          st.prop.rotation.y += dt * 3.8;
        } else {
          st.zzzGroup.visible = false;
          const phase = t * 1.05 + (id === "vm2" ? 1.5 : id === "vm3" ? 3.0 : id === "boss" ? 0.6 : 0);
          const wx = Math.sin(phase) * 1.3;
          const wz = 1.15 + Math.cos(phase * 0.7) * 0.4;
          h.root.position.set(wx, 0.2, wz);
          h.root.rotation.y = Math.cos(phase) >= 0 ? -Math.PI / 2 : Math.PI / 2;
          h.upper.position.y = 0.65;
          h.upper.rotation.x = 0;
          h.head.rotation.set(0, Math.sin(t * 1.4) * 0.35, 0);
          const walkSwing = Math.sin(t * 5.0) * 0.42;
          h.leftLeg.rotation.x = walkSwing;
          h.rightLeg.rotation.x = -walkSwing;
          h.leftArm.rotation.x = -walkSwing * 0.7;
          h.rightArm.rotation.x = walkSwing * 0.7;
          st.prop.rotation.y += dt * 1.0;
        }

        // Sync floating pill DOM text
        const dotEl = document.getElementById(`ldot-${id}`);
        const pctEl = document.getElementById(`lpct-${id}`);
        const taskEl = document.getElementById(`ltask-${id}`);
        const barEl = document.getElementById(`lbar-${id}`);
        if (isBoss && curData?.boss) {
          if (dotEl) dotEl.className = "float-dot";
          if (pctEl) pctEl.textContent = "BOSS";
          if (taskEl) taskEl.textContent = curData.boss.task;
          if (barEl) barEl.style.width = "100%";
        } else if (vm) {
          if (dotEl) dotEl.className = `float-dot ${vm.status === "sleeping" ? "sleeping" : vm.activity}`;
          if (pctEl) pctEl.textContent = `${vm.progress}%`;
          if (taskEl) taskEl.textContent = vm.task;
          if (barEl) barEl.style.width = `${vm.progress}%`;
        }

        tmpV.copy(st.labelPos).project(camera);
        const el = labelEls[id];
        if (tmpV.z < 1) {
          el.style.display = "flex";
          el.style.left = `${(tmpV.x * 0.5 + 0.5) * window.innerWidth}px`;
          el.style.top = `${(-tmpV.y * 0.5 + 0.5) * window.innerHeight}px`;
        } else {
          el.style.display = "none";
        }
      });

      (["boss", "vm1", "vm2", "vm3", "vm4"] as const).forEach((tid) => {
        const vm = curData?.vms.find((v) => v.id === tid);
        const mat = routes[tid].tube.material as THREE.MeshBasicMaterial;
        mat.opacity = vm?.activity === "working" ? 0.48 : 0.16;
      });

      for (let i = activeFlights.length - 1; i >= 0; i--) {
        const p = activeFlights[i];
        p.t += dt * p.speed * p.dir;
        if (p.t > 1 || p.t < 0) {
          scene.remove(p.mesh);
          activeFlights.splice(i, 1);
        } else {
          p.mesh.position.copy(p.curve.getPoint(p.t));
          p.mesh.rotation.y += dt * 3.0;
        }
      }

      if (flyRef.current) {
        camera.position.lerp(flyRef.current.pos, 0.06);
        controls.target.lerp(flyRef.current.look, 0.06);
        if (camera.position.distanceTo(flyRef.current.pos) < 0.08) flyRef.current = null;
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      container.innerHTML = "";
      labelsLayer.innerHTML = "";
    };
  }, [onSelect]);

  return (
    <>
      <div ref={wrapRef} className="fixed inset-0 z-[1]" />
      <div ref={labelsRef} className="fixed inset-0 z-[5] pointer-events-none overflow-hidden" />
    </>
  );
}
