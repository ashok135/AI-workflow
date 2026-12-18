import * as T from "three";
import { group, forms } from "./forms";
import type { Forms } from "./forms";
import { character } from "./officeHuman";
import { seats, colors } from "../studio/paint";

const ink = "#24203f",
  night = "#31294d",
  white = "#fff3d9",
  honey = "#f6b570",
  brass = "#ed9758",
  mint = "#65ffd9",
  pink = "#fd8ca1";

// A panoramic illustration on the glass wall. The layered city is generated once.
function city(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 512;
  const c = canvas.getContext("2d")!;
  const sky = c.createLinearGradient(0, 0, 0, 490);
  ["#17194b", "#573c9f", "#a56acc", "#ff8c98", "#ffcb87"].forEach((col, i) =>
    sky.addColorStop(i / 4, col),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 2048, 512);
  let seed = 85;
  const rand = (n: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed * n) / 2147483647);
  };
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  for (let i = 0; i < 210; i++) {
    const x = rand(2048),
      y = rand(230),
      r = 1 + rand(3);
    rect(x, y, r, r, white);
    if (i % 16 === 0) {
      rect(x - 5, y, 12, 1, white);
      rect(x, y - 5, 1, 12, white);
    }
  }
  c.save();
  c.translate(width < 12 ? 1372 : 1637, 143);
  c.scale(((4 * height) / width) * 0.89, 1);
  c.fillStyle = "#fff1bf";
  c.shadowColor = "#ffbb87";
  c.shadowBlur = 54;
  c.beginPath();
  c.arc(0, 0, 61, 0, Math.PI * 2);
  c.fill();
  c.restore();
  for (let i = 0; i < 52; i++)
    rect(rand(2048), 128 + rand(138), 40 + rand(190), rand(7) + 1, "#ffb4c140");
  for (let k = 0; k < 3; k++) {
    for (let x = -12; x < 2048;) {
      const w = 24 + rand(62),
        y = 199 + k * 65 + rand(115) - (rand(6) === 1 ? 60 : 0);
      const col = ["#6d529a", "#443980", "#26234e"][k];
      rect(x, y, w, 512 - y, col);
      rect(x + 6, y - 9, w - 14, 10, col);
      if (rand(4) === 0) {
        rect(x + 12, y - 55, 3, 55, col);
        rect(x + 12, y - 55, 4, 4, "#ff7959");
      }
      for (let i = x + 6; i < x + w - 4; i += 9)
        for (let j = y + 6; j < 512; j += 14)
          if (rand(4) === 0)
            rect(
              i,
              j,
              4,
              7,
              ["#ffb588", "#9a88ff", "#87deec", "#f990ae"][rand(4)],
            );
      x += w + rand(5);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map: texture }),
  );
}

function plant(
  f: Forms,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  pot = white,
) {
  const g = group(p, x, y, z);
  g.scale.setScalar(scale);
  f.cylinder(g, pot, 0, 0.255, 0, 0.344, 0.51, 0.255);
  f.cylinder(g, pot, 0, 0.489, 0, 0.37, 0.096);
  f.cylinder(g, "#493441", 0, 0.54, 0, 0.316, 0.018);
  f.ring(g, brass, 0, 0.111, 0, 0.277, 0.019, Math.PI / 2);
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.399;
    const leaf = group(g);
    leaf.rotation.y = angle;
    const radius = i < 8 ? 0.298 : 0.139;
    f.oval(
      leaf,
      ["#14746c", "#21ab83", "#6ed68c", "#1e9475"][i % 4],
      radius,
      0.79 + i * 0.027,
      0,
      0.135,
      0.39 + (i % 3) * 0.09,
      0.067,
      i < 8 ? -0.91 : -0.37,
    );
  }
  f.pool(g, 0, 0.005, 0, 1.14, 0.96);
}
function books(f: Forms, p: T.Object3D, x: number, y: number, z: number) {
  for (let k = 0; k < 6; k++) {
    const h = 0.35 + 0.078 * ((k * 7) % 4);
    f.round(p, colors[k], x + 0.125 * k, y + h / 2, z, 0.117, h, 0.334, 0.016);
    f.round(
      p,
      white,
      x + 0.125 * k,
      y + h * 0.75,
      z + 0.169,
      0.088,
      0.023,
      0.012,
      0,
    );
  }
}

function station(
  f: Forms,
  room: T.Group,
  i: number,
  x: number,
  y: number,
  z: number,
  angle: number,
) {
  const { round, cylinder, oval, ring, rod, pool } = f;
  const accent = colors[i],
    s = i % 2 === 0 ? -1 : 1;
  const desk = group(room, x, y, z);
  desk.rotation.y = angle;
  // Colored wool oval on a maple landing.
  pool(desk, 0, 0.009, 0.28, 5, 3.98);
  oval(
    desk,
    ["#645292", "#297574", "#914561", "#a86148", "#435a9c", "#814676"][i],
    0,
    0.014,
    0.3,
    2.12,
    0.048,
    1.625,
  );
  oval(desk, accent, 0, 0.024, 0.3, 2.022, 0.043, 1.544);
  oval(desk, night, 0, 0.033, 0.3, 1.98, 0.04, 1.51);
  pool(desk, 0, 0.077, 0.2, 4.19, 3.04);
  // Chair, brass supports, tambour drawer and the curved desktop.
  round(desk, ink, 0, 1, -0.416, 1.11, 1.42, 0.215, 0.1);
  round(desk, accent, 0, 1.34, -0.474, 1.19, 0.798, 0.233, 0.11);
  round(desk, ink, 0, 0.53, 0.009, 1.15, 0.21, 0.947, 0.1);
  cylinder(desk, ink, 0, 0.25, 0, 0.142, 0.41);
  cylinder(desk, ink, 0, 0.103, 0, 0.414, 0.093);
  for (const dx of [-1.346, 1.346]) {
    for (const dz of [0.435, 1.195]) {
      cylinder(desk, ink, dx, 0.523, dz, 0.074, 0.865);
      cylinder(desk, brass, dx, 0.182, dz, 0.079, 0.185);
    }
    pool(desk, dx, 0.082, 0.84, 0.64, 1.48);
  }
  round(desk, night, 1.228 * s, 0.635, 0.835, 0.687, 0.586, 0.875, 0.07);
  for (const yy of [0.506, 0.768]) {
    round(desk, "#534868", 1.228 * s, yy, 1.273, 0.626, 0.236, 0.035, 0.013);
    round(desk, brass, 1.228 * s, yy, 1.305, 0.218, 0.04, 0.047, 0.018);
  }
  round(desk, "#9f5451", 0, 0.928, 0.847, 3.42, 0.159, 1.29, 0.072);
  round(desk, "#f6b478", 0, 1.01, 0.84, 3.46, 0.155, 1.33, 0.077);
  round(desk, accent, 0, 0.936, 1.479, 2.98, 0.033, 0.025, 0.01, 0, 0, 0, true);
  round(desk, night, 0, 1.099, 0.85, 1.708, 0.02, 0.91, 0.009);
  round(desk, ink, 0, 1.132, 0.728, 0.985, 0.053, 0.35, 0.02);
  for (let a = -4; a <= 4; a++)
    for (let k = 0; k < 3; k++)
      round(
        desk,
        k === 0 ? accent : white,
        a * 0.098,
        1.167,
        0.635 + 0.092 * k,
        0.085,
        0.02,
        0.076,
        0.009,
      );
  oval(desk, white, -s * 0.693, 1.147, 0.73, 0.093, 0.054, 0.142);
  // Swiveled displays with individual light-up icons.
  const monitor = group(desk, s * 0.892, 1.093, 0.97);
  monitor.rotation.y = s * 0.32;
  round(monitor, ink, 0, 0.035, 0, 0.617, 0.067, 0.431, 0.03);
  round(monitor, "#675981", 0, 0.267, 0, 0.118, 0.51, 0.102);
  round(monitor, ink, 0, 0.596, 0, 1.216, 0.771, 0.151, 0.075);
  round(monitor, "#494265", 0, 0.604, 0.049, 1.115, 0.661, 0.103, 0.05);
  round(
    monitor,
    accent,
    0,
    0.608,
    -0.08,
    1.146,
    0.676,
    0.02,
    0.009,
    0,
    0,
    0,
    true,
  );
  round(
    monitor,
    accent,
    0,
    0.272,
    0.093,
    0.87,
    0.026,
    0.019,
    0.009,
    0,
    0,
    0,
    true,
  );
  for (let j = -2; j <= 2; j++) {
    const h = 0.102 + 0.148 * (0.5 + 0.5 * Math.cos((i + 1) * j + i));
    round(
      monitor,
      accent,
      j * 0.064,
      0.611,
      0.106,
      0.042,
      h,
      0.021,
      0.01,
      0,
      0,
      0,
      true,
    );
  }
  pool(monitor, 0, 0.005, 0, 1.15, 0.65);
  pool(monitor, 0, 0.61, 0.14, 1, 0.558, accent, 0.19, true);
  const cup = -s * 1.03;
  cylinder(desk, accent, cup, 1.222, 1.117, 0.134, 0.26, 0.12);
  cylinder(desk, "#4a2536", cup, 1.355, 1.117, 0.111, 0.008);
  ring(desk, accent, cup - s * 0.13, 1.239, 1.115, 0.071, 0.022);
  pool(desk, cup, 1.092, 1.116, 0.51, 0.449);
  if (i === 1 || i === 3 || i === 4)
    plant(f, desk, -s * 1.376, 1.086, 0.604, 0.5, i === 4 ? ink : white);
  else {
    for (let j = 0; j < 3; j++)
      round(
        desk,
        [accent, white, ink][j],
        -s * 1.32,
        1.14 + j * 0.092,
        0.593,
        0.416,
        0.086,
        0.506,
        0.018,
        0,
        0,
        j * 0.17,
      );
  }
  // Brass task light.
  const lx = s * 1.51;
  cylinder(desk, ink, lx, 1.119, 0.469, 0.148, 0.05);
  rod(desk, brass, [lx, 1.133, 0.469], [lx, 1.966, 0.469], 0.03);
  rod(desk, brass, [lx, 1.966, 0.469], [lx - s * 0.225, 2.068, 0.514], 0.028);
  cylinder(
    desk,
    accent,
    lx - s * 0.243,
    1.982,
    0.514,
    0.099,
    0.195,
    0.212,
    0,
    -s * 0.38,
  );
  oval(
    desk,
    "#fff4b9",
    lx - s * 0.274,
    1.881,
    0.514,
    0.15,
    0.061,
    0.138,
    -s * 0.38,
    0,
    0,
    true,
  );
  pool(desk, lx - s * 0.274, 1.835, 0.68, 0.878, 0.912, "#ffb44d", 0.36, true);
  const person = character(f, desk, i);
  return { desk, ...person };
}

export function buildLoft(scene: T.Scene, narrow: boolean) {
  const f = forms(),
    { round, cylinder, oval, rod, pool } = f;
  const room = group(scene);
  const width = narrow ? 10 : 17.8,
    rows = narrow ? 3 : 2,
    cols = narrow ? 2 : 3;
  const step = 4.64,
    depth = rows * step,
    back = -depth / 2,
    front = depth / 2,
    rise = 0.68,
    high = (rows - 1) * rise;
  const edge = width / 2;
  // Floating plinth and two (or three) stepped wood landings.
  round(room, ink, 0, -0.32, 0, width + 0.16, 0.602, depth + 0.21, 0.242);
  round(
    room,
    "#855889",
    0,
    -0.236,
    0,
    width + 0.17,
    0.057,
    depth + 0.216,
    0.027,
  );
  for (let j = 0; j < rows; j++) {
    const z = back + (j + 0.5) * step,
      level = (rows - 1 - j) * rise;
    round(
      room,
      "#4d3047",
      0,
      level / 2 - 0.058,
      z,
      width,
      level + 0.106,
      step,
      0.045,
    );
    for (let k = 0; k < 10; k++) {
      round(
        room,
        ["#ae6656", "#bd745d", "#be7453", "#b36955"][k % 4],
        0,
        level - 0.004,
        z - step / 2 + ((k + 0.5) * step) / 10,
        width - 0.049,
        0.069,
        step / 10 - 0.008,
        0.022,
      );
    }
    round(
      room,
      brass,
      0,
      level - 0.057,
      z + step / 2,
      width - 0.12,
      0.124,
      0.091,
      0.038,
    );
    round(
      room,
      "#ffbb73",
      0,
      level - 0.157,
      z + step / 2 + 0.012,
      width - 0.29,
      0.032,
      0.058,
      0.012,
      0,
      0,
      0,
      true,
    );
    if (j < rows - 1) {
      for (const side of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const sx = narrow ? 0 : side * 2.64;
          if (narrow && side < 0) continue;
          round(
            room,
            "#98504b",
            sx,
            level - 0.46 - k * 0.117,
            z + step / 2 + 0.191 + k * 0.325,
            1.06,
            0.442 - k * 0.218,
            0.405,
            0.046,
          );
          round(
            room,
            honey,
            sx,
            level - 0.242 - k * 0.223,
            z + step / 2 + 0.191 + k * 0.326,
            1.08,
            0.082,
            0.414,
            0.038,
          );
        }
    }
  }
  // Wide glass wall with inset cabinetry, illuminated sill and city view.
  const horizon = city(width - 0.35, 4.51);
  horizon.position.set(0, high + 2.457, back - 0.012);
  room.add(horizon);
  round(
    room,
    night,
    0,
    high + 2.29,
    back - 0.224,
    width + 0.18,
    4.936,
    0.386,
    0.153,
  );
  round(room, ink, 0, high + 4.726, back, width + 0.28, 0.25, 0.547, 0.119);
  round(room, "#b57cba", 0, high + 4.865, back, width, 0.057, 0.29, 0.028);
  round(
    room,
    "#633957",
    0,
    high + 0.364,
    back + 0.06,
    width,
    0.719,
    0.39,
    0.058,
  );
  round(room, honey, 0, high + 0.731, back + 0.089, width, 0.113, 0.58, 0.052);
  for (let j = 0; j <= (narrow ? 4 : 8); j++) {
    const x = width * (j / (narrow ? 4 : 8) - 0.5);
    round(room, ink, x, high + 2.63, back + 0.043, 0.097, 4.018, 0.153, 0.03);
  }
  round(room, ink, 0, high + 4.148, back + 0.08, width, 0.066, 0.16, 0.018);
  for (const side of [-1, 1]) {
    const x = side * (edge - 0.89);
    if (!narrow) {
      round(
        room,
        "#512c45",
        x,
        high + 2.34,
        back + 0.205,
        1.864,
        4.708,
        0.456,
        0.083,
      );
      for (let k = 0; k < 5; k++) {
        const y = high + 0.41 + k * 0.834;
        round(room, ink, x, y + 0.391, back + 0.457, 1.62, 0.733, 0.051, 0.025);
        round(room, brass, x, y, back + 0.617, 1.812, 0.077, 0.525, 0.037);
        if (k % 2 === 0) books(f, room, x - 0.617, y + 0.04, back + 0.614);
        else {
          round(
            room,
            k === 1 ? mint : pink,
            x + 0.376 * side,
            y + 0.23,
            back + 0.596,
            0.665,
            0.353,
            0.375,
            0.064,
          );
          round(
            room,
            ink,
            x + 0.376 * side,
            y + 0.244,
            back + 0.801,
            0.208,
            0.044,
            0.032,
            0.015,
          );
        }
        plant(
          f,
          room,
          x + (k % 2 === 0 ? 0.436 : -side * 0.407),
          y + 0.04,
          back + 0.658,
          0.436,
        );
      }
      // Wraparound banquettes and tall trees soften the outside edges of the set.
      for (let j = 0; j < rows; j++) {
        const z = back + (j + 0.5) * step,
          y = (rows - 1 - j) * rise;
        round(
          room,
          ink,
          x + side * 0.168,
          y + 0.28,
          z,
          1.058,
          0.546,
          2.46,
          0.16,
        );
        round(
          room,
          "#287388",
          x + side * 0.584,
          y + 0.789,
          z,
          0.315,
          1.278,
          2.68,
          0.144,
        );
        for (const k of [-1, 1]) {
          round(
            room,
            "#45aea8",
            x + side * 0.022,
            y + 0.638,
            z + k * 0.542,
            0.996,
            0.297,
            1.059,
            0.128,
          );
          round(
            room,
            k === side ? pink : honey,
            x + side * 0.206,
            y + 1.041,
            z + k * 0.695,
            0.235,
            0.588,
            0.63,
            0.102,
            0.26 * side,
            0.15 * k,
          );
          round(
            room,
            "#206480",
            x + side * 0.137,
            y + 0.729,
            z + k * 1.206,
            1.101,
            0.737,
            0.259,
            0.112,
          );
        }
        plant(f, room, x + side * 0.01, y + 0.035, z + 1.794, 0.994);
      }
    }
    for (const k of narrow ? [0.76] : [0.39, 0.699]) {
      const lx = side * edge * k,
        ly = high + (k < 0.6 ? 3.937 : 3.45);
      rod(
        room,
        ink,
        [lx, high + 4.75, back + 0.246],
        [lx, ly, back + 0.246],
        0.022,
      );
      cylinder(room, brass, lx, ly + 0.056, back + 0.246, 0.09, 0.199);
      cylinder(room, night, lx, ly - 0.096, back + 0.246, 0.109, 0.256, 0.368);
      cylinder(
        room,
        "#ffc260",
        lx,
        ly - 0.23,
        back + 0.246,
        0.375,
        0.052,
        0.37,
        0,
        0,
        true,
      );
      oval(
        room,
        "#fff2aa",
        lx,
        ly - 0.245,
        back + 0.246,
        0.163,
        0.116,
        0.16,
        0,
        0,
        0,
        true,
      );
      pool(
        room,
        lx,
        ly - 0.31,
        back + 0.544,
        1.56,
        1.65,
        "#ffb144",
        0.57,
        true,
      );
    }
  }
  // Small sleeping studio cat at the front edge.
  const cat = group(room, narrow ? 0 : 2.64, 0.054, front - 0.889);
  pool(cat, 0, 0, 0, 1.621, 1.05);
  oval(cat, "#f89a45", 0, 0.223, 0, 0.579, 0.28, 0.347);
  oval(cat, "#ffaf53", -0.29, 0.362, 0.17, 0.306, 0.27, 0.273);
  for (const d of [-1, 1]) {
    cylinder(
      cat,
      "#ff923e",
      -0.29 + d * 0.18,
      0.599,
      0.17,
      0.008,
      0.244,
      0.106,
      0,
      -d * 0.28,
    );
    oval(
      cat,
      ink,
      -0.29 + d * 0.109,
      0.385,
      0.424,
      0.051,
      0.013,
      0.019,
      -d * 0.12,
    );
    oval(cat, white, -0.29 + d * 0.08, 0.123, 0.335, 0.116, 0.071, 0.101);
  }
  oval(cat, "#904454", -0.29, 0.338, 0.453, 0.029, 0.021, 0.018);
  const tail = group(cat, 0.449, 0.188, 0.226);
  oval(tail, "#ed833a", -0.21, 0, 0.047, 0.344, 0.091, 0.087);
  oval(tail, white, -0.466, 0.004, 0.047, 0.116, 0.09, 0.088);
  const people = seats.map((_, i) => {
    const row = Math.floor(i / cols),
      col = i % cols;
    const x = (col - (cols - 1) / 2) * (narrow ? 4.75 : 5.11);
    const yaw = x === 0 ? (row === 0 ? 0.153 : -0.153) : -Math.sign(x) * 0.256;
    return station(
      f,
      room,
      i,
      x,
      (rows - 1 - row) * rise + 0.035,
      back + step * (row + 0.5) - 0.348 + (col === 1 && !narrow ? 0.195 : 0),
      yaw,
    );
  });
  f.finish();
  return { room, people, tail, cat, width, depth, high };
}
