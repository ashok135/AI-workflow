import * as T from "three";
import { group, type Forms } from "./forms";
import { colors } from "../studio/paint";

const ink = "#19162e",
  ivory = "#fff2da",
  gold = "#f5ad52";
export function character(f: Forms, desk: T.Group, i: number) {
  const { round, oval, cylinder, ring, rod } = f;
  const main = colors[i],
    skin = ["#ffbe8e", "#ffceaa", "#be7251", "#fdac80", "#cb7951", "#ffcca0"][
      i
    ];
  const hair = [
    "#432459",
    "#282044",
    "#482437",
    "#ad4b32",
    "#201a2c",
    "#63326f",
  ][i];
  const shade = [
    "#663981",
    "#493372",
    "#723540",
    "#db673c",
    "#382537",
    "#994d97",
  ][i];
  const body = group(desk, 0, 0.64, 0);
  // Hoodie, zipper, sleeves, sneakers and drawstrings.
  oval(body, main, 0, 0.51, 0, 0.47, 0.5, 0.355);
  oval(body, main, 0, 0.8, -0.14, 0.55, 0.25, 0.33);
  oval(body, ivory, 0, 0.72, 0.277, 0.19, 0.23, 0.065);
  cylinder(body, skin, 0, 0.88, 0, 0.18, 0.32);
  for (const s of [-1, 1]) {
    rod(body, ivory, [s * 0.15, 0.8, 0.33], [s * 0.18, 0.55, 0.35], 0.015);
    oval(body, ink, s * 0.2, 0.02, 0.28, 0.19, 0.17, 0.31);
    oval(body, ink, s * 0.2, -0.17, 0.48, 0.165, 0.285, 0.15);
    round(body, ivory, s * 0.2, -0.42, 0.55, 0.36, 0.27, 0.51, 0.12);
    round(body, main, s * 0.2, -0.48, 0.55, 0.37, 0.1, 0.52, 0.045);
    round(body, main, s * 0.2, -0.28, 0.6, 0.18, 0.035, 0.09, 0.014);
  }
  const arms = [-1, 1].map((s) => {
    const arm = group(body, s * 0.36, 0.68, 0.02);
    rod(arm, main, [0, 0, 0], [s * 0.13, -0.19, 0.29], 0.156);
    oval(arm, main, s * 0.13, -0.19, 0.29, 0.158, 0.154, 0.16);
    rod(arm, main, [s * 0.13, -0.19, 0.29], [-s * 0.027, -0.157, 0.56], 0.14);
    oval(arm, skin, -s * 0.08, -0.145, 0.635, 0.145, 0.097, 0.14);
    return arm;
  });
  const head = group(body, 0, 1.31, 0.025);
  const eyes = group(head, 0, -0.055, 0.55);
  round(head, skin, 0, 0, 0, 1.37, 1.18, 1.13, 0.47);
  oval(head, hair, 0, 0.25, -0.16, 0.76, 0.57, 0.619);
  oval(head, hair, 0, 0.42, -0.05, 0.765, 0.39, 0.625);
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.674, -0.05, 0.01, 0.126, 0.15, 0.116);
    oval(head, hair, s * 0.606, 0.22, 0.116, 0.14, 0.32, 0.264, -s * 0.2);
    oval(eyes, ink, s * 0.25, 0, 0.006, 0.057, 0.094, 0.037);
    oval(
      eyes,
      "#ffffff",
      s * 0.25 - 0.012,
      0.035,
      0.04,
      0.019,
      0.022,
      0.012,
      0,
      0,
      0,
      true,
    );
    oval(head, hair, s * 0.254, 0.113, 0.554, 0.098, 0.021, 0.018, s * 0.12);
    oval(
      head,
      "#ed826d",
      s * 0.39,
      -0.188,
      0.51,
      0.095,
      0.037,
      0.032,
      0,
      0,
      s * 0.31,
    );
    if (i === 4 || i === 5)
      ring(head, ink, s * 0.247, -0.058, 0.596, 0.185, 0.024);
  }
  if (i === 4 || i === 5)
    round(head, ink, 0, -0.043, 0.6, 0.14, 0.034, 0.031, 0.014);
  oval(head, skin, 0, -0.146, 0.57, 0.05, 0.042, 0.048);
  for (let n = -3; n <= 3; n++)
    oval(
      head,
      "#813942",
      n * 0.026,
      -0.264 + 0.003 * n * n,
      0.538,
      0.021,
      0.015,
      0.018,
    );
  if (i === 4) {
    oval(head, hair, 0, -0.49, 0.266, 0.51, 0.128, 0.197);
    for (const s of [-1, 1])
      oval(head, hair, s * 0.38, -0.42, 0.328, 0.195, 0.087, 0.116, s * 0.46);
  }
  // Different silhouettes, from a swept fringe to double buns.
  if (i === 1 || i === 3 || i === 5) {
    round(head, hair, 0, -0.05, -0.345, 1.56, 1.52, 0.77, 0.36);
    for (const s of [-1, 1]) {
      oval(head, hair, s * 0.64, -0.11, 0.09, 0.142, 0.56, 0.32, -s * 0.14);
      if (i === 5) oval(head, shade, s * 0.62, 0.58, -0.19, 0.294, 0.293, 0.29);
    }
    if (i === 3) {
      oval(head, hair, 0.34, 0.76, -0.345, 0.39, 0.375, 0.362);
      ring(head, gold, 0.335, 0.637, -0.34, 0.29, 0.047, 1.57);
    }
  }
  if (i === 2) {
    for (let k = 0; k < 10; k++) {
      const a = k * 0.628;
      oval(
        head,
        k % 2 ? hair : shade,
        0.55 * Math.cos(a),
        0.503 + 0.066 * Math.sin(k * 4),
        0.42 * Math.sin(a),
        0.245,
        0.24,
        0.226,
      );
    }
  } else {
    const sign = i === 1 || i === 4 ? -1 : 1;
    oval(
      head,
      hair,
      -0.23 * sign,
      0.43,
      0.393,
      0.492,
      0.231,
      0.218,
      0.45 * sign,
    );
    oval(
      head,
      hair,
      0.389 * sign,
      0.421,
      0.34,
      0.323,
      0.225,
      0.219,
      -0.58 * sign,
    );
    oval(
      head,
      shade,
      -0.244 * sign,
      0.545,
      0.493,
      0.313,
      0.082,
      0.097,
      0.39 * sign,
    );
    if (i === 0 || i === 4)
      oval(head, hair, 0.02, 0.7, 0.154, 0.47, 0.2, 0.353, 0.21);
  }
  if (i === 0 || i === 2 || i === 5) {
    ring(head, main, 0, 0.133, -0.048, 0.754, 0.057);
    for (const s of [-1, 1]) {
      oval(head, ink, s * 0.734, -0.035, 0.014, 0.146, 0.253, 0.232);
      oval(head, main, s * 0.803, -0.035, 0.018, 0.116, 0.216, 0.194);
      oval(head, ivory, s * 0.897, -0.035, 0.022, 0.019, 0.099, 0.081);
    }
    if (i === 2) {
      rod(head, ink, [0.775, -0.1, 0.1], [0.45, -0.22, 0.61], 0.025);
      oval(head, ink, 0.426, -0.22, 0.61, 0.081, 0.055, 0.055);
    }
  } else if (i === 1) {
    for (const a of [0, Math.PI / 2])
      round(
        head,
        main,
        0.48,
        0.35,
        0.541,
        0.065,
        0.261,
        0.067,
        0.03,
        a,
        0,
        0,
        true,
      );
  }
  return {
    head,
    update(t: number, working: boolean, sleeping: boolean, reading: boolean) {
      const time = t + i * 1.79;
      const breathe = Math.sin(time * 2.4);
      const lift = reading ? 1 : 0;
      body.position.y = 0.64 + breathe * 0.019;
      head.rotation.x =
        (sleeping ? 0.21 : working ? -0.055 : -0.18) -
        lift * 0.145 +
        0.033 * Math.sin(time * 1.7);
      head.rotation.y =
        (working ? 0.15 : 0.21) * Math.sin(time * 0.95) +
        Math.sin(i * 4) * 0.08;
      head.rotation.z = 0.036 * Math.cos(time * 1.46) + lift * 0.089;
      eyes.scale.y = sleeping
        ? 0.1
        : Math.max(0.08, Math.min(1, Math.abs((time % 4.28) - 2.3) * 12));
      arms.forEach((arm, j) => {
        arm.rotation.x = working
          ? Math.sin(time * 13 + j * 3) * 0.094
          : Math.sin(time * 2 + j) * 0.021;
      });
    },
  };
}
