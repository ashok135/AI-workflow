"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { NodeId, WorkforceStatus } from "@/types/workforce";
import {
  animateSeatedOfficeHuman,
  createSeatedOfficeHuman,
  WORKER_HUMAN_STYLES,
  type SeatedHumanRig,
} from "./officeHuman";

interface OfficeSceneProps {
  data: WorkforceStatus | null;
  selectedId: NodeId;
  focusTarget: NodeId | "all";
  focusTrigger: number;
  zoomSignal: number;
  autoRotate: boolean;
  onSelect: (id: NodeId) => void;
}

interface StudioRig {
  g: THREE.Group;
  human: SeatedHumanRig;
  zzzGroup: THREE.Group;
  zSpheres: THREE.Mesh[];
  sparkGroup: THREE.Group;
  sparks: THREE.Mesh[];
  lampBulb: THREE.MeshStandardMaterial;
  prop: THREE.Group;
  ring: THREE.Mesh;
  screens: THREE.Mesh[];
  screenColor: number;
  labelPos: THREE.Vector3;
  pos: THREE.Vector3;
}

function makeMonitorTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, 256, 144);

  ctx.fillStyle = "#162238";
  ctx.fillRect(0, 0, 256, 20);
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(14, 10, 4, 0, Math.PI * 2);
  ctx.fill();

  const widths = [110, 165, 90, 190, 140, 175, 120];
  widths.forEach((w, i) => {
    ctx.fillStyle = i % 3 === 0 ? accentHex : "rgba(148, 163, 184, 0.45)";
    ctx.fillRect(16, 32 + i * 14, w, 6);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallDisplay(): {
  mesh: THREE.Group;
  update: (t: number, online: number, total: number, workingCount: number) => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 2.15, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 })
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.8),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.position.z = 0.08;
  group.add(frame, screen);
  group.position.set(0, 2.35, -9.66);

  let lastDraw = -1;
  const update = (t: number, online: number, total: number, workingCount: number) => {
    if (t - lastDraw < 0.15) return;
    lastDraw = t;

    ctx.fillStyle = "#0b1324";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText("NILATRACK STUDIO  ·  AGENTIC WORKFORCE", 44, 52);

    ctx.fillStyle = workingCount > 0 ? "#38bdf8" : online === total ? "#34d399" : "#fbbf24";
    ctx.font = "bold 46px system-ui, sans-serif";
    ctx.fillText(`${online}/${total} ONLINE`, 44, 122);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText(
      workingCount > 0 ? `${workingCount} AGENT WORKING UNDER LOAD` : "STANDBY · ALL AGENTS RESTING",
      44,
      166
    );

    for (let i = 0; i < 18; i++) {
      const h = 26 + Math.abs(Math.sin(t * (workingCount > 0 ? 4.0 : 1.5) + i * 0.45)) * (workingCount > 0 ? 135 : 65);
      ctx.fillStyle = workingCount > 0 ? (i % 2 === 0 ? "#f59e0b" : "#38bdf8") : "#64748b";
      ctx.fillRect(540 + i * 24, 210 - h, 14, h);
    }

    tex.needsUpdate = true;
  };

  return { mesh: group, update };
}

function makeOfficePlanter(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32 * scale, 0.24 * scale, 0.54 * scale, 16),
    new THREE.MeshStandardMaterial({ color: 0xe7e0d6, roughness: 0.65 })
  );
  pot.position.y = 0.27 * scale;
  pot.castShadow = true;

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.28 * scale, 0.05 * scale, 16),
    new THREE.MeshStandardMaterial({ color: 0x4a3525 })
  );
  soil.position.y = 0.52 * scale;

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.15 * scale, 0.65 * scale, 8),
      i % 2 === 0 ? leafMat : darkLeafMat
    );
    leaf.position.set(Math.cos(a) * 0.14 * scale, 0.8 * scale, Math.sin(a) * 0.14 * scale);
    leaf.rotation.z = -Math.cos(a) * 0.38;
    leaf.rotation.x = Math.sin(a) * 0.38;
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.add(pot, soil);
  g.position.set(x, 0.22, z);
  return g;
}

function makeLoungeCorner(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  // Warm round cafe table + espresso machine + 2 pouf stools
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.03, 28),
    new THREE.MeshStandardMaterial({ color: 0xd6cfc4, roughness: 0.9 })
  );
  rug.position.y = 0.015;
  rug.receiveShadow = true;

  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.06, 24),
    new THREE.MeshStandardMaterial({ color: 0xc2956b, roughness: 0.45 })
  );
  tableTop.position.y = 0.72;
  tableTop.castShadow = true;
  const leg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.28, 0.7, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
  );
  leg.position.y = 0.36;

  // Espresso bar box + cup
  const espresso = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.34, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
  );
  espresso.position.set(0, 0.92, -0.1);
  espresso.castShadow = true;

  for (const sx of [-1.05, 1.05]) {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.26, 0.42, 16),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 })
    );
    stool.position.set(sx, 0.21, 0.2);
    stool.castShadow = true;
    g.add(stool);
  }

  g.add(rug, tableTop, leg, espresso);
  g.position.set(x, 0.22, z);
  return g;
}

function makeServerRack(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.4, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 })
  );
  body.position.y = 1.2;
  body.castShadow = true;
  g.add(body);

  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.045, 0.04),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0x10b981 })
    );
    bar.position.set(0, 0.42 + i * 0.33, 0.41);
    g.add(bar);
  }
  g.position.set(x, 0.22, z);
  return g;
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
      all: { pos: new THREE.Vector3(0, 17.5, 24.5), look: new THREE.Vector3(0, 0.9, 0.4) },
      boss: { pos: new THREE.Vector3(4.2, 5.5, 13.5), look: new THREE.Vector3(0, 1.1, 7.6) },
      oracle: { pos: new THREE.Vector3(4.2, 5.5, 1.6), look: new THREE.Vector3(0, 1.1, -5.2) },
      vm1: { pos: new THREE.Vector3(-4.2, 5.5, 9.5), look: new THREE.Vector3(-9.2, 1.1, 4.0) },
      vm2: { pos: new THREE.Vector3(-4.2, 5.5, 1.2), look: new THREE.Vector3(-9.2, 1.1, -4.4) },
      vm3: { pos: new THREE.Vector3(4.2, 5.5, 1.2), look: new THREE.Vector3(9.2, 1.1, -4.4) },
      vm4: { pos: new THREE.Vector3(4.2, 5.5, 9.5), look: new THREE.Vector3(9.2, 1.1, 4.0) },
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
    scene.background = new THREE.Color(0xeae6df);
    scene.fog = new THREE.Fog(0xeae6df, 46, 98);

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 17.5, 24.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 44;
    controls.target.set(0, 0.9, 0.4);
    controls.addEventListener("start", () => {
      flyRef.current = null;
    });

    // Warm Architectural Studio Lighting
    scene.add(new THREE.HemisphereLight(0xfffcf5, 0x94a3b8, 1.0));

    const sun = new THREE.DirectionalLight(0xfff3dc, 1.9);
    sun.position.set(16, 28, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.camera.left = -24;
    sun.shadow.camera.right = 24;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.6);
    rim.position.set(-14, 10, -18);
    scene.add(rim);

    // Outer ground + Modern Matte Slate & Warm Walnut Studio Floor
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0xdce2ea, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const hqFloor = new THREE.Mesh(
      new THREE.BoxGeometry(28.5, 0.22, 22.0),
      new THREE.MeshStandardMaterial({ color: 0xede7dd, roughness: 0.48 })
    );
    hqFloor.position.set(0, 0.11, 0.8);
    hqFloor.receiveShadow = true;
    hqFloor.castShadow = true;
    scene.add(hqFloor);

    // Subtle warm wood floor planks (replaces harsh wireframe GridHelper)
    const plankMat = new THREE.MeshStandardMaterial({ color: 0xe3d9ca, roughness: 0.65 });
    for (let pz = -9.2; pz <= 10.8; pz += 2.0) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.008, 0.03), plankMat);
      strip.position.set(0, 0.224, pz);
      strip.receiveShadow = true;
      scene.add(strip);
    }

    // Perimeter dark-slate architectural plinth border
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 });
    const frontEdge = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.24, 0.16), borderMat);
    frontEdge.position.set(0, 0.12, 11.82);
    scene.add(frontEdge);

    // Modern Acoustic Slate + Warm Oak Slat Back Wall
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(28.5, 3.8, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    );
    backWall.position.set(0, 2.1, -10.1);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    scene.add(backWall);

    const slatMat = new THREE.MeshStandardMaterial({ color: 0xb98b5c, roughness: 0.55 });
    for (let sx = -13.2; sx <= 13.2; sx += 0.45) {
      if (Math.abs(sx) < 4.2) continue;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.4, 0.08), slatMat);
      slat.position.set(sx, 2.05, -9.92);
      scene.add(slat);
    }

    const wallDisplay = makeWallDisplay();
    wallDisplay.mesh.position.z = -9.88;
    scene.add(wallDisplay.mesh);

    // Frosted Glass Side Partitions with Brushed Mullions
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.25,
      roughness: 0.15,
    });
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
    for (const sx of [-14.15, 14.15]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 22.0), glassMat);
      sideGlass.position.set(sx, 1.0, 0.8);
      scene.add(sideGlass);
      for (const mz of [-9, -2, 5, 11]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.14), mullionMat);
        post.position.set(sx, 1.05, mz);
        scene.add(post);
      }
    }

    // Central Collaboration Lounge Hub
    const hubRug = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.3, 0.03, 40),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.88 })
    );
    hubRug.position.set(0, 0.235, 1.2);
    hubRug.receiveShadow = true;
    scene.add(hubRug);

    const confTable = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.65, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0xc2956b, roughness: 0.35 })
    );
    confTable.position.set(0, 0.96, 1.2);
    confTable.castShadow = true;
    const confLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.48, 0.72, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
    );
    confLeg.position.set(0, 0.58, 1.2);
    scene.add(confTable, confLeg);

    const centralCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.4, 1),
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.6,
        wireframe: true,
      })
    );
    centralCore.position.set(0, 1.72, 1.2);
    scene.add(centralCore);

    // Server racks + Planters + Cozy Coffee Lounge Corner
    scene.add(makeServerRack(-5.2, -9.2));
    scene.add(makeServerRack(5.2, -9.2));
    scene.add(makeLoungeCorner(-9.5, 9.2));
    scene.add(makeOfficePlanter(-12.8, -8.8, 1.15));
    scene.add(makeOfficePlanter(12.8, -8.8, 1.15));
    scene.add(makeOfficePlanter(12.8, 9.8, 1.05));
    scene.add(makeOfficePlanter(-4.2, 9.8, 0.9));
    scene.add(makeOfficePlanter(4.2, 9.8, 0.9));

    function makeWorkstation(
      _id: NodeId,
      x: number,
      z: number,
      rotY: number,
      accentColor: number,
      screenColor: number,
      screenHex: string,
      kind: NodeId
    ): StudioRig {
      const g = new THREE.Group();
      g.position.set(x, 0.22, z);
      g.rotation.y = rotY;

      // Modern acoustic carpet pad + desk mat
      const zone = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.028, 4.0),
        new THREE.MeshStandardMaterial({ color: 0xdbe1e8, roughness: 0.88 })
      );
      zone.position.y = 0.014;
      zone.receiveShadow = true;
      g.add(zone);

      const deskMat = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.012, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
      );
      deskMat.position.set(0, 0.806, -0.44);
      g.add(deskMat);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 0.04, 0.12),
        new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.3 })
      );
      trim.position.set(0, 0.025, -2.04);
      g.add(trim);

      // Warm Oak Desk with Matte Slate Legs
      const deskTop = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 0.08, 1.3),
        new THREE.MeshStandardMaterial({ color: 0xc5966c, roughness: 0.42 })
      );
      deskTop.position.set(0, 0.76, -0.75);
      deskTop.castShadow = true;
      deskTop.receiveShadow = true;
      g.add(deskTop);

      for (const lx of [-1.35, 1.35]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.075, 0.72, 1.05),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45 })
        );
        leg.position.set(lx, 0.36, -0.75);
        leg.castShadow = true;
        g.add(leg);
      }

      // Desk lamp + coffee mug on desk
      const lampBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      lampBase.position.set(-1.18, 0.82, -0.95);
      const lampNeck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8),
        new THREE.MeshStandardMaterial({ color: 0x475569 })
      );
      lampNeck.position.set(-1.18, 1.06, -0.95);
      const lampBulb = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: accentColor,
        emissiveIntensity: 0.4,
      });
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 14), lampBulb);
      lampShade.position.set(-1.18, 1.3, -0.9);
      g.add(lampBase, lampNeck, lampShade);

      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.05, 0.11, 12),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      );
      mug.position.set(0.92, 0.855, -0.45);
      g.add(mug);

      const keyboard = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.025, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: accentColor, emissiveIntensity: 0.25 })
      );
      keyboard.position.set(0, 0.815, -0.42);
      g.add(keyboard);

      // Ergonomic chair
      const chair = new THREE.Group();
      chair.position.set(0, 0, 0.48);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 0.56), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      seat.position.y = 0.46;
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.09), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      backrest.position.set(0, 0.82, 0.25);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0x64748b }));
      stem.position.y = 0.23;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x475569 }));
      base.position.y = 0.03;
      chair.add(seat, backrest, stem, base);
      g.add(chair);

      const monTex = makeMonitorTexture(screenHex);
      const screens: THREE.Mesh[] = [];
      for (const mx of [-0.64, 0.64]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.66, 0.055), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        frame.position.set(mx, 1.22, -1.04);
        frame.rotation.y = mx < 0 ? 0.2 : -0.2;
        const scr = new THREE.Mesh(
          new THREE.PlaneGeometry(0.98, 0.56),
          new THREE.MeshStandardMaterial({
            map: monTex,
            emissive: screenColor,
            emissiveMap: monTex,
            emissiveIntensity: 0.75,
            roughness: 0.2,
          })
        );
        scr.position.z = 0.032;
        frame.add(scr);
        g.add(frame);
        screens.push(scr);
      }

      // Sleeping Zzz orbs above seated worker's head
      const zzzGroup = new THREE.Group();
      zzzGroup.position.set(0.18, 1.75, 0.42);
      const zMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 });
      const zSpheres = [0.08, 0.12, 0.16].map((r, idx) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), zMat);
        m.position.set(idx * 0.15, idx * 0.25, 0);
        zzzGroup.add(m);
        return m;
      });
      zzzGroup.visible = false;
      g.add(zzzGroup);

      // Working "focus / hustle" rising energy sparks above seated worker
      const sparkGroup = new THREE.Group();
      sparkGroup.position.set(0, 0.9, 0.35);
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      const sparks = [0, 1, 2, 3, 4].map((idx) => {
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), sparkMat);
        m.position.set(Math.cos(idx * 1.25) * 0.5, idx * 0.3, Math.sin(idx * 1.25) * 0.5);
        sparkGroup.add(m);
        return m;
      });
      sparkGroup.visible = false;
      g.add(sparkGroup);

      const prop = new THREE.Group();
      if (kind === "boss") {
        prop.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45 })));
      } else if (kind === "oracle") {
        prop.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })));
      } else if (kind === "vm1") {
        prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.14), new THREE.MeshStandardMaterial({ color: 0xf97316 })));
      } else if (kind === "vm2") {
        prop.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24), new THREE.MeshStandardMaterial({ color: 0xa855f7 })));
      } else if (kind === "vm3") {
        for (let b = 0; b < 3; b++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2 + b * 0.12, 0.11), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
          bar.position.set((b - 1) * 0.16, (0.2 + b * 0.12) / 2 - 0.14, 0);
          prop.add(bar);
        }
      } else {
        prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true })));
      }
      prop.position.set(1.22, 1.12, -0.7);
      g.add(prop);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.55, 2.72, 40),
        new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.045;
      g.add(ring);

      const human = createSeatedOfficeHuman(WORKER_HUMAN_STYLES[kind] ?? WORKER_HUMAN_STYLES.vm1);
      g.add(human.root);

      scene.add(g);
      return {
        g,
        human,
        zzzGroup,
        zSpheres,
        sparkGroup,
        sparks,
        lampBulb,
        prop,
        ring,
        screens,
        screenColor,
        labelPos: new THREE.Vector3(x, 2.75, z + 0.15),
        pos: new THREE.Vector3(x, 0.9, z),
      };
    }

    const studios: Record<NodeId, StudioRig> = {
      boss: makeWorkstation("boss", 0, 7.6, 0, 0xf59e0b, 0xfbbf24, "#fbbf24", "boss"),
      oracle: makeWorkstation("oracle", 0, -5.2, 0, 0x2563eb, 0x38bdf8, "#38bdf8", "oracle"),
      vm1: makeWorkstation("vm1", -9.2, 4.0, 0.42, 0xea580c, 0xfb923c, "#fb923c", "vm1"),
      vm2: makeWorkstation("vm2", -9.2, -4.4, 0.32, 0x7c3aed, 0xe879f9, "#e879f9", "vm2"),
      vm3: makeWorkstation("vm3", 9.2, -4.4, -0.32, 0x059669, 0x34d399, "#34d399", "vm3"),
      vm4: makeWorkstation("vm4", 9.2, 4.0, -0.42, 0x0891b2, 0x22d3ee, "#22d3ee", "vm4"),
    };

    let disposed = false;

    (Object.keys(studios) as NodeId[]).forEach((id) => {
      studios[id].g.traverse((obj) => {
        obj.userData.nodeId = id;
      });
    });

    const routes: Record<"boss" | "vm1" | "vm2" | "vm3" | "vm4", { curve: THREE.QuadraticBezierCurve3; tube: THREE.Mesh; color: number }> = {} as never;
    const handoffRoutes: Array<{ a: NodeId; b: NodeId; curve: THREE.QuadraticBezierCurve3; tube: THREE.Mesh; color: number }> = [];
    const activeFlights: Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number; dir: number; speed: number }> = [];

    function makeRoute(targetId: "boss" | "vm1" | "vm2" | "vm3" | "vm4", fromPos: THREE.Vector3, toPos: THREE.Vector3, color: number) {
      const mid = fromPos.clone().lerp(toPos, 0.5);
      mid.y += 1.7;
      const curve = new THREE.QuadraticBezierCurve3(fromPos, mid, toPos);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.03, 8, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 })
      );
      scene.add(tube);
      routes[targetId] = { curve, tube, color };
    }
    makeRoute("boss", studios.boss.pos, studios.oracle.pos, 0xf59e0b);
    makeRoute("vm1", studios.oracle.pos, studios.vm1.pos, 0xf97316);
    makeRoute("vm2", studios.oracle.pos, studios.vm2.pos, 0x7c3aed);
    makeRoute("vm3", studios.oracle.pos, studios.vm3.pos, 0x10b981);
    makeRoute("vm4", studios.oracle.pos, studios.vm4.pos, 0x06b6d4);

    function makeHandoffRoute(a: NodeId, b: NodeId, color: number) {
      const fromPos = studios[a].pos;
      const toPos = studios[b].pos;
      const mid = fromPos.clone().lerp(toPos, 0.5);
      mid.y += 2.1;
      const curve = new THREE.QuadraticBezierCurve3(fromPos, mid, toPos);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, 0.028, 8, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08 })
      );
      scene.add(tube);
      handoffRoutes.push({ a, b, curve, tube, color });
    }
    makeHandoffRoute("vm2", "vm3", 0xa855f7);
    makeHandoffRoute("vm1", "vm2", 0xf97316);
    makeHandoffRoute("vm3", "vm4", 0x10b981);

    const spawnHandoffPacket = (curve: THREE.QuadraticBezierCurve3, color: number) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 12, 12),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: color,
          emissiveIntensity: 1.0,
        })
      );
      scene.add(mesh);
      activeFlights.push({ mesh, curve, t: 0, dir: 1, speed: 0.78 });
    };

    spawnPacketRef.current = (targetId, dir) => {
      const r = routes[targetId];
      if (!r) return;
      const forward = dir === "to_worker" || dir === "to_nila";
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 12),
        new THREE.MeshStandardMaterial({
          color: forward ? 0xf59e0b : 0x10b981,
          emissive: r.color,
          emissiveIntensity: 0.85,
        })
      );
      scene.add(mesh);
      activeFlights.push({
        mesh,
        curve: r.curve,
        t: forward ? 0 : 1,
        dir: forward ? 1 : -1,
        speed: 0.72,
      });
    };

    labelsLayer.innerHTML = "";
    const labelEls: Record<NodeId, HTMLDivElement> = {} as never;
    const baseLabels: Record<NodeId, string> = {
      boss: "Boss · Ashok",
      oracle: "Oracle · Nila",
      vm1: "VM1 · Assistant",
      vm2: "VM2 · Video",
      vm3: "VM3 · YouTube",
      vm4: "VM4 · n8n",
    };

    (Object.keys(studios) as NodeId[]).forEach((id) => {
      const el = document.createElement("div");
      el.className = "float-label";
      el.innerHTML = `
        <div class="float-top">
          <div class="float-left"><span class="float-dot" id="ldot-${id}"></span><span>${baseLabels[id]}</span></div>
          <span class="float-pct" id="lpct-${id}">Ready</span>
        </div>
        <div class="float-task" id="ltask-${id}">${id === "boss" ? "Watching workforce" : "Standby"}</div>
        <div class="float-bar" id="lbarwrap-${id}" style="display:none"><div class="float-bar-fill" id="lbar-${id}" style="width:0%"></div></div>
      `;
      el.onclick = () => onSelect(id);
      labelsLayer.appendChild(el);
      labelEls[id] = el;
    });

    const clock = new THREE.Clock();
    const tmpV = new THREE.Vector3();
    let lastHandoffPulse = 0;
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const curData = dataRef.current;

      const onlineCount = curData?.vms.filter((v) => v.status === "online").length ?? 0;
      const totalCount = curData?.vms.length ?? 5;
      const workingCount = curData?.vms.filter((v) => v.activity === "working").length ?? 0;
      wallDisplay.update(t, onlineCount, totalCount, workingCount);

      centralCore.rotation.y += dt * (workingCount > 0 ? 1.5 : 0.7);
      centralCore.rotation.x = Math.sin(t * 0.8) * 0.25;
      centralCore.position.y = 1.72 + Math.sin(t * 1.6) * 0.08;

      (Object.keys(studios) as NodeId[]).forEach((id, sIdx) => {
        const st = studios[id];
        const vm = curData?.vms.find((v) => v.id === id);
        const isBoss = id === "boss";
        const sleeping = !isBoss && vm?.status === "sleeping";
        const working = !isBoss && vm?.activity === "working";
        const isDegraded = !isBoss && (vm?.status === "degraded" || vm?.activity === "degraded");

        st.ring.visible = selectedRef.current === id || working;
        const ringMat = st.ring.material as THREE.MeshBasicMaterial;
        ringMat.opacity =
          selectedRef.current === id
            ? 0.85
            : working
            ? 0.45 + 0.35 * Math.sin(t * 6 + sIdx)
            : 0.0;

        st.screens.forEach((s) => {
          const m = s.material as THREE.MeshStandardMaterial;
          m.emissiveIntensity = sleeping ? 0.12 : working ? 1.35 : 0.65;
        });

        st.lampBulb.emissiveIntensity = sleeping ? 0.08 : working ? 1.4 : 0.45;

        // Show Zzz when sleeping OR idle/ready? Show Zzz when sleeping, subtle rest when idle
        st.zzzGroup.visible = sleeping;
        if (sleeping) {
          st.zSpheres.forEach((z, idx) => {
            const p = (t * 0.45 + idx * 0.33) % 1;
            z.position.y = p * 0.8;
            z.position.x = Math.sin(t * 1.6 + idx) * 0.08 + idx * 0.1;
          });
        }

        // Show stressed/busy sparks rising when working
        st.sparkGroup.visible = working;
        if (working) {
          st.sparks.forEach((sp, idx) => {
            const p = (t * 1.1 + idx * 0.2) % 1;
            const ang = t * 3.5 + idx * 1.25;
            sp.position.set(Math.cos(ang) * 0.55, p * 1.45, Math.sin(ang) * 0.55);
            sp.rotation.y += dt * 4;
          });
        }

        st.prop.rotation.y += dt * (working ? 3.2 : sleeping ? 0.12 : 0.55);
        st.prop.position.y = 1.12 + Math.sin(t * (working ? 4.5 : 1.6) + sIdx) * (working ? 0.07 : 0.025);

        // Animate seated office human at their computer
        const humanState: "working" | "ready" | "sleeping" = sleeping
          ? "sleeping"
          : working || (isBoss && workingCount > 0)
          ? "working"
          : "ready";
        animateSeatedOfficeHuman(st.human, humanState, t, sIdx * 1.15);

        // Sync floating VM + Working/Ready box + mind/task line
        const dotEl = document.getElementById(`ldot-${id}`);
        const pctEl = document.getElementById(`lpct-${id}`);
        const taskEl = document.getElementById(`ltask-${id}`);
        const barWrap = document.getElementById(`lbarwrap-${id}`);
        const barEl = document.getElementById(`lbar-${id}`);
        const el = labelEls[id];
        if (el) {
          el.classList.toggle("selected", selectedRef.current === id);
        }
        if (isBoss) {
          if (dotEl) dotEl.className = "float-dot";
          if (pctEl) {
            pctEl.className = "float-pct";
            pctEl.textContent = "Online";
          }
          if (taskEl) {
            taskEl.className = "float-task";
            taskEl.textContent = curData?.boss?.task ?? "Watching workforce";
          }
          if (barWrap) barWrap.style.display = "none";
        } else if (vm) {
          const cls = sleeping ? "sleeping" : isDegraded ? "degraded" : working ? "working" : "";
          if (dotEl) dotEl.className = `float-dot ${cls}`;
          if (pctEl) {
            pctEl.className = `float-pct ${cls}`;
            pctEl.textContent = working
              ? `Working ${vm.progress}%`
              : sleeping
              ? "Sleeping"
              : isDegraded
              ? "Offline"
              : "Ready";
          }
          if (taskEl) {
            taskEl.className = `float-task ${working ? "working" : ""}`;
            const rawTask = vm.task || (sleeping ? "Idle / sleeping" : "Standby");
            const prefix = id === "oracle" && working ? "🎬 " : id === "vm1" && working ? "💭 " : "";
            taskEl.textContent = `${prefix}${rawTask}`;
          }
          if (barWrap) barWrap.style.display = working ? "block" : "none";
          if (barEl) barEl.style.width = `${vm.progress}%`;
        }

        tmpV.copy(st.labelPos).project(camera);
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
        mat.opacity = vm?.activity === "working" ? 0.62 : 0.16;
      });

      const shouldPulseHandoff = t - lastHandoffPulse > 1.8;
      if (shouldPulseHandoff) lastHandoffPulse = t;

      handoffRoutes.forEach((hr) => {
        const va = curData?.vms.find((v) => v.id === hr.a);
        const vb = curData?.vms.find((v) => v.id === hr.b);
        const bothWorking = va?.activity === "working" && vb?.activity === "working";
        const eitherWorking = va?.activity === "working" || vb?.activity === "working";
        const mat = hr.tube.material as THREE.MeshBasicMaterial;
        mat.opacity = bothWorking ? 0.68 : eitherWorking ? 0.22 : 0.06;
        if (bothWorking && shouldPulseHandoff) {
          spawnHandoffPacket(hr.curve, hr.color);
        }
      });

      if (shouldPulseHandoff) {
        (["vm1", "vm2", "vm3", "vm4"] as const).forEach((vid) => {
          const vm = curData?.vms.find((v) => v.id === vid);
          const oracleVm = curData?.vms.find((v) => v.id === "oracle");
          if (vm?.activity === "working" && oracleVm?.activity === "working") {
            spawnHandoffPacket(routes[vid].curve, routes[vid].color);
          }
        });
      }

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
        const flyK = 1 - Math.exp(-dt * 5.5);
        camera.position.lerp(flyRef.current.pos, flyK);
        controls.target.lerp(flyRef.current.look, flyK);
        if (camera.position.distanceTo(flyRef.current.pos) < 0.08) flyRef.current = null;
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const roots = (Object.keys(studios) as NodeId[]).map((id) => studios[id].g);
      const hits = raycaster.intersectObjects(roots, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.nodeId) {
          obj = obj.parent;
        }
        const nid = obj?.userData?.nodeId as NodeId | undefined;
        if (nid) onSelect(nid);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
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
