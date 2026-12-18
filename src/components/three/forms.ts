import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Bake fixed pieces into one draw per articulated part, retaining their vertex colors.
export function forms() {
  const matte = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 24,
    specular: 0x181525,
  });
  const bright = new T.MeshBasicMaterial({ vertexColors: true });
  const unit = new T.SphereGeometry(1, 16, 10);
  const detail = new T.SphereGeometry(1, 9, 6);
  const cache = new Map<string, T.BufferGeometry>();
  const batches = new Map<T.Object3D, T.BufferGeometry[][]>();
  const matrix = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler();
  function add(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    col: string,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rz = 0,
    rx = 0,
    ry = 0,
    lit = false,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute("uv");
    const color = new T.Color(col);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    matrix.compose(
      new T.Vector3(x, y, z),
      q.setFromEuler(e.set(rx, ry, rz)),
      new T.Vector3(w, h, d),
    );
    g.applyMatrix4(matrix);
    if (!batches.has(parent)) batches.set(parent, [[], []]);
    batches.get(parent)![lit ? 1 : 0].push(g);
  }
  function round(
    p: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.04,
    rz = 0,
    rx = 0,
    ry = 0,
    lit = false,
  ) {
    const key = [w, h, d, r].join();
    if (!cache.has(key))
      cache.set(
        key,
        r >= 0.02
          ? new RoundedBoxGeometry(w, h, d, r > 0.15 ? 2 : 1, r)
          : new T.BoxGeometry(w, h, d),
      );
    add(p, cache.get(key)!, color, x, y, z, 1, 1, 1, rz, rx, ry, lit);
  }
  function oval(
    p: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
    lit = false,
  ) {
    add(
      p,
      Math.max(w, h, d) < 0.24 ? detail : unit,
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      rz,
      rx,
      ry,
      lit,
    );
  }
  function cylinder(
    p: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    b = r,
    rx = 0,
    rz = 0,
    lit = false,
  ) {
    const key = "c" + [r, h, b].join();
    if (!cache.has(key)) cache.set(key, new T.CylinderGeometry(r, b, h, 16));
    add(p, cache.get(key)!, color, x, y, z, 1, 1, 1, rz, rx, 0, lit);
  }
  function ring(
    p: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    r: number,
    tube: number,
    rx = 0,
    ry = 0,
    lit = false,
  ) {
    add(
      p,
      new T.TorusGeometry(r, tube, 7, 32),
      color,
      x,
      y,
      z,
      1,
      1,
      1,
      0,
      rx,
      ry,
      lit,
    );
  }
  function rod(
    p: T.Object3D,
    color: string,
    a: number[],
    b: number[],
    radius: number,
  ) {
    const v = new T.Vector3().fromArray(a),
      u = new T.Vector3().fromArray(b);
    const mid = v.clone().lerp(u, 0.5);
    const len = v.distanceTo(u);
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        u.sub(v).normalize(),
      ),
    );
    add(
      p,
      new T.CylinderGeometry(radius, radius, len, 10),
      color,
      mid.x,
      mid.y,
      mid.z,
      1,
      1,
      1,
      rot.z,
      rot.x,
      rot.y,
    );
  }
  const plane = new T.PlaneGeometry();
  function radial() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const ctx = tile.getContext("2d")!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.38, "#ffffff90");
    grad.addColorStop(1, "#ffffff00");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(tile);
  }
  const fade = radial();
  function pool(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    col = "#150d2e",
    opacity = 0.62,
    vertical = false,
  ) {
    const m = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        map: fade,
        color: col,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: col === "#150d2e" ? T.NormalBlending : T.AdditiveBlending,
      }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, d, 1);
    m.rotation.x = vertical ? 0 : -Math.PI / 2;
    p.add(m);
  }
  function finish() {
    for (const [parent, parts] of batches)
      parts.forEach((gs, i) => {
        if (!gs.length) return;
        const merged = mergeGeometries(gs);
        const mesh = new T.Mesh(merged, i ? bright : matte);
        parent.add(mesh);
        for (const g of gs) g.dispose();
      });
    batches.clear();
    cache.forEach((g) => g.dispose());
    cache.clear();
    unit.dispose();
    detail.dispose();
  }
  return { round, oval, cylinder, ring, rod, pool, finish };
}
export type Forms = ReturnType<typeof forms>;
export function disposeScene(scene: T.Object3D) {
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
  scene.traverse((m) => {
    if (m instanceof T.Mesh) {
      resources.add(m.geometry);
      resources.add(m.material);
      if (m.material.map) resources.add(m.material.map);
    }
  });
  resources.forEach((r) => r.dispose());
}
