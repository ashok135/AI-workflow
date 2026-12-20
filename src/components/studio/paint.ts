import type { NodeId } from "@/types/workforce";

export const seats = ["vm2", "oracle", "vm3", "vm1", "boss", "vm4"] as const;
export const names = {
  boss: "Ashok",
  oracle: "Nila",
  vm1: "Assistant",
  vm2: "Video",
  vm3: "YouTube",
  vm4: "n8n",
};
export const colors = [
  "#c196ff",
  "#50efca",
  "#ff788d",
  "#ffb655",
  "#6daaff",
  "#f38ad2",
];
export function desk(i: number, narrow: boolean) {
  return narrow
    ? [77 + (i % 2) * 146, 150 + Math.floor(i / 2) * 111]
    : [135 + (i % 3) * 165, 151 + Math.floor(i / 3) * 109];
}
const ink = "#121329",
  wood = "#a55a42",
  gold = "#ffca76",
  white = "#fff7d3";
export function paint(c: CanvasRenderingContext2D, narrow: boolean) {
  const w = c.canvas.width,
    h = c.canvas.height;
  const r = (x: number, y: number, a: number, b: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), a, b);
  };
  function box(
    x: number,
    y: number,
    a: number,
    b: number,
    col: string,
    edge = ink,
  ) {
    r(x, y, a, b, edge);
    r(x + 1, y + 1, a - 2, b - 2, col);
  }
  function oval(x: number, y: number, a: number, b: number, color: string) {
    for (let i = -b; i <= b; i++) {
      const dx = Math.round(a * Math.sqrt(1 - (i * i) / (b + 0.3) ** 2));
      r(x - dx, y + i, 2 * dx + 1, 1, color);
    }
  }
  function glow(x: number, y: number, size: number, col: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, col);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }
  function plant(x: number, y: number, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    oval(0, 0, 10, 3, "#18112666");
    box(-6, -11, 13, 12, "#ad5340");
    box(-8, -13, 17, 4, "#f49c60");
    r(-5, -9, 3, 8, "#e28054");
    r(-7, -12, 8, 1, "#ffd398");
    for (let j = 0; j < 7; j++) {
      const a = (j - 3) * 0.4,
        len = [13, 16, 11, 20, 14, 17, 12][j];
      for (let i = 0; i < len; i++) {
        const x = Math.round(Math.sin(a) * i),
          y = -13 - i * Math.cos(a) - 3 * Math.sin((i / len) * Math.PI);
        const d = Math.round(2.6 * Math.sin((i / len) * Math.PI));
        r(x - d, y, d * 2 + 1, 3, ["#115452", "#117566", "#228a62"][j % 3]);
        r(x - d, y, d + 1, 1, j % 2 ? "#6acc7e" : "#39b88b");
      }
    }
    c.restore();
  }
  function books(x: number, y: number, n: number) {
    for (let j = 0; j < n; j++) {
      const a = 7 + ((j * 7) % 6);
      box(x + j * 5, y - a, 6, a + 1, colors[j % 6]);
      r(x + j * 5 + 1, y - a + 2, 3, 1, white);
    }
  }
  function lamp(x: number, y: number) {
    r(x - 1, 0, 2, y, ink);
    box(x - 3, y, 6, 4, wood);
    for (let i = 0; i < 5; i++)
      r(x - 4 - i, y + 3 + i, 9 + i * 2, 1, "#30223a");
    r(x - 8, y + 8, 17, 2, gold);
    oval(x, y + 10, 3, 2, white);
    glow(x, y + 12, 35, "#ffab4490");
  }
  function background() {
    let seed = 198;
    const rnd = (n: number) => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor((seed / 2147483647) * n);
    };
    r(0, 0, w, h, ink);
    r(0, 82, w, h - 82, "#5c3346");
    for (let y = 82; y < h - 7; y += 10) {
      for (let x = -rnd(54); x < w; x += 54) {
        r(x, y, 53, 9, ["#754354", "#834a52", "#8f5152", "#804552"][rnd(4)]);
        r(x, y, 53, 1, "#ad6258");
        r(x + rnd(30), y + 4, rnd(20), 1, "#632e4455");
      }
    }

    r(0, h - 8, w, 8, "#301f39");
    r(0, h - 8, w, 2, "#e58960");
    r(0, 0, w, 92, "#272344");
    r(0, 85, w, 5, "#593446");
    const margin = narrow ? 8 : 85;
    c.save();
    c.beginPath();
    c.rect(margin, 5, w - 2 * margin, 74);
    c.clip();
    const sky = c.createLinearGradient(0, 0, 0, 75);
    sky.addColorStop(0, "#211950");
    sky.addColorStop(0.48, "#7954c9");
    sky.addColorStop(0.79, "#fc829b");
    sky.addColorStop(1, "#ffa45a");
    c.fillStyle = sky;
    c.fillRect(0, 0, w, 80);
    for (let i = 0; i < 130; i++) r(rnd(w), rnd(46), 1, 1, white);
    for (let i = 0; i < 33; i++)
      r(rnd(w), 32 + rnd(24), 12 + rnd(42), 1 + rnd(3), "#ff98ce4d");
    const moon = Math.round(w * 0.625);
    glow(moon, 27, 45, "#ffd3af88");
    oval(moon, 27, 12, 12, "#ffefbb");
    for (let layer = 0; layer < 3; layer++) {
      for (let x = 0; x < w;) {
        const b = 8 + rnd(18),
          y = 35 + layer * 11 + rnd(19) - (rnd(6) === 1 ? 17 : 0);
        const color = ["#5d4594", "#352f70", "#1c204b"][layer];
        r(x, y, b, 80 - y, color);
        r(x + 2, y - 3, b - 6, 3, color);
        if (rnd(3) === 1) {
          r(x + 5, y - 12, 1, 10, color);
          r(x + 5, y - 12, 1, 1, "#ff7581");
        }
        for (let j = 2; j < b - 2; j += 4)
          for (let i = y + 3; i < 80; i += 5)
            if (rnd(3) === 1)
              r(
                x + j,
                i,
                2,
                2,
                ["#fbb586", "#e286ba", "#80bcff", "#8c72dd"][rnd(4)],
              );
        x += b + 1;
      }
    }
    c.restore();
    for (let i = 0; i <= (narrow ? 4 : 8); i++) {
      const x = margin + (i * (w - 2 * margin)) / (narrow ? 4 : 8);
      r(x - 2, 3, 5, 79, ink);
      r(x - 1, 4, 1, 74, "#564475");
    }
    r(margin, 15, w - margin * 2, 2, ink);
    box(margin - 3, 78, w - margin * 2 + 6, 7, wood);
    r(margin - 2, 79, w - margin * 2 + 4, 1, gold);
    for (const x of [margin + 17, w - margin - 17]) lamp(x, 17);
    if (!narrow) {
      for (const x of [8, w - 77]) {
        box(x, 7, 69, 77, "#432844");
        for (let j = 0; j < 3; j++) {
          const y = 31 + j * 23;
          box(x + 3, y - 20, 63, 21, "#211d38");
          books(x + (j === 1 ? 26 : 6), y - 1, j === 1 ? 7 : 6);
          plant(x + (j === 1 ? 13 : 50), y - 2, 0.58);
          r(x + 2, y, 65, 2, "#bb7456");
        }
      }
      for (const x of [194, 405]) lamp(x, 23);
      // Server cabinet and the coffee station.
      box(8, 100, 43, 71, "#3e415e");
      r(11, 102, 36, 3, "#656b89");
      for (let j = 0; j < 6; j++) {
        box(11, 108 + j * 10, 37, 9, "#222640");
        for (let k = 0; k < 6; k++)
          r(15 + k * 3, 111 + j * 10, 1, 3, "#626282");
      }
      plant(32, 102, 1.15);
      box(w - 57, 119, 53, 47, "#9e554b");
      box(w - 59, 114, 57, 10, "#e8a564");
      for (let j = 0; j < 2; j++) {
        box(w - 55 + j * 25, 126, 24, 38, "#743c46");
        r(w - 48 + j * 25, 131, 9, 2, gold);
      }
      box(w - 53, 91, 32, 28, "#4b4f69");
      box(w - 50, 98, 26, 19, ink);
      r(w - 48, 93, 10, 2, "#5cf6de");
      r(w - 41, 100, 8, 5, "#b8a7ce");
      r(w - 42, 109, 10, 7, white);
      plant(w - 11, 118, 0.62);
      // Low lounge sofa with contrasting cushions.
      oval(w - 31, 266, 30, 6, "#291a3a88");
      box(w - 48, 188, 42, 78, "#206069");
      box(w - 23, 189, 17, 76, "#23817d");
      for (let j = 0; j < 2; j++) {
        box(w - 51, 195 + j * 32, 36, 32, "#38ac94");
        r(w - 49, 197 + j * 32, 3, 28, "#60d8ae");
        box(w - 35, 201 + j * 32, 17, 18, j ? gold : "#ff826a");
      }
      for (const y of [187, 256]) box(w - 53, y, 48, 11, "#26887f");
      plant(30, 248, 1.87);
      plant(w - 28, 303, 1.35);
      box(8, 279, 45, 26, "#442f48");
      books(12, 301, 7);
      r(9, 280, 43, 3, "#da8361");
    }
    r(0, 0, w, 4, ink);
    r(0, 0, 4, h, ink);
    r(w - 4, 0, 4, h, ink);
    for (const x of [w * 0.25, w * 0.75]) glow(x, 94, 95, "#ffac602e");
    for (let i = 0; i < 6; i++) {
      const [x, y] = desk(i, narrow);
      oval(x, y + 6, 64, 24, "#23193266");
      box(x - 62, y - 14, 124, 44, "#322444", "#49304a");
      box(x - 59, y - 12, 118, 40, "#343054", colors[i] + "aa");
      for (let j = -55; j < 58; j += 5)
        r(x + j, y + 24, 2, 2, colors[i] + "88");
      for (const dx of [-45, 38]) box(x + dx, y, 8, 19, "#53324a");
      box(x - 21, y - 42, 43, 45, "#24233e");
      r(x - 18, y - 41, 37, 3, colors[i]);
    }
  }
  function worker(
    i: number,
    t: number,
    working: boolean,
    reading: boolean,
    sleep: boolean,
  ) {
    const [x, y] = desk(i, narrow),
      accent = colors[i];
    const time = t + i * 2.3;
    c.save();
    c.translate(x, y);
    const bob = Math.round(Math.sin(time * 2) * (working ? 1.6 : 1));
    const skin = [
      "#efaa77",
      "#ffc69a",
      "#b87556",
      "#f3a875",
      "#bf7954",
      "#ffcc9e",
    ][i];
    const hair = [
      "#442653",
      "#21203f",
      "#41243a",
      "#8a4436",
      "#232038",
      "#593362",
    ][i];
    const shine = [
      "#a96cdb",
      "#53528c",
      "#995052",
      "#f09055",
      "#484461",
      "#c174b6",
    ][i];
    box(-16, -28, 33, 21, accent);
    r(-4, -26, 9, 13, white);
    r(0, -24, 2, 8, ink);
    c.save();
    c.translate(
      Math.round(Math.sin(time * 0.9) * 1.3),
      bob - (reading ? 4 : 0) + (sleep ? 3 : 0),
    );
    if (i === 1 || i === 3 || i === 5) {
      box(-17, -48, 35, 25, hair);
      if (i === 3) oval(11, -53, 8, 7, hair);
    }
    box(-13, -49, 27, 25, skin);
    r(-10, -25, 21, 2, skin);
    for (const d of [-1, 1]) {
      r(d * 13 - 1, -38, 3, 7, skin);
      r(d * 8 - 2, -32, 5, 2, "#de755f");
      const blink = time % 4.1 < 0.14 || sleep;
      r(
        d * 6 - 1,
        -37 + (blink ? 2 : 0) - (reading ? 2 : 0),
        3,
        blink ? 1 : 5,
        ink,
      );
      if (!blink) r(d * 6 - 1, -37 - (reading ? 2 : 0), 1, 1, white);
      if (i === 4 || i === 5) {
        r(d * 6 - 5, -39, 11, 1, ink);
        r(d * 6 - 5, -32, 11, 1, ink);
        r(d * 6 - 5, -39, 1, 7, ink);
        r(d * 6 + 5, -39, 1, 7, ink);
        r(-1, -37, 3, 1, ink);
      }
    }
    r(-2, -29, 5, 1, ink);
    if (i === 4) {
      r(-10, -28, 2, 3, hair);
      r(9, -28, 2, 3, hair);
      r(-9, -26, 19, 3, hair);
    }
    r(-15, -49, 31, 8, hair);
    r(-12, -52, 25, 5, hair);
    r(-8, -54, 16, 3, hair);
    r(-15, -43, 4, 7, hair);
    r(12, -43, 4, 7, hair);
    for (let j = 0; j < 4; j++) {
      r(-12 + j * 6, -43, 4, [3, 1, 2, 5][(i + j) % 4], hair);
      r(-10 + j * 5, -50 + (j === 0 ? 2 : 0), 4, 2, shine);
    }
    if (i === 0 || i === 2 || i === 5) {
      r(-13, -55, 27, 2, accent);
      r(-15, -53, 3, 3, accent);
      r(13, -53, 3, 3, accent);
      for (const d of [-1, 1]) {
        r(d * 15 - 1, -51, 3, 15, accent);
        box(d * 16 - 3, -41, 7, 12, accent);
        r(d * 16 - 2, -38, 4, 6, hair);
      }
    } else if (i === 1) {
      r(8, -47, 8, 2, accent);
      r(11, -50, 2, 8, white);
    }
    c.restore();
    // Desk, keyboard and animated hands.
    box(-53, -17, 107, 25, wood);
    r(-51, -16, 103, 17, "#eea867");
    r(-51, -16, 103, 2, "#ffda8f");
    r(-51, 0, 103, 2, "#ffce7e");
    r(-51, 4, 103, 2, "#7c4142");
    box(-17, -14, 35, 9, "#4d4764");
    for (let j = -14; j < 16; j += 4) r(j, -12, 3, 2, "#aaa5c0");
    for (const d of [-1, 1]) {
      const lift = working ? Math.round(2 * Math.sin(time * 12 + d)) : 0;
      box(d * 13 - 5, -20 + lift, 11, 9, accent);
      box(d * 10 - 4, -16 + lift, 9, 6, skin);
    }
    const side = i % 2 ? 1 : -1;
    const mx = side * 28;
    box(mx - 9, -7, 19, 5, ink);
    box(mx - 2, -14, 5, 10, "#66647b");
    box(mx - 17, -32, 35, 22, "#363852");
    r(mx - 15, -30, 31, 2, "#686888");
    r(mx - 15, -13, 31, 1, accent);
    if (working) {
      // Moving scan line shows activity, not an invented completion percentage.
      for (let row = 0; row < 4; row++) {
        r(mx - 12, -26 + row * 3, [15, 22, 11, 18][row], 1, white);
      }
      r(mx - 13, -27 + Math.floor(time * 9) % 12, 26, 2, accent);
    } else {
      r(mx - 3, -24, 6, 6, accent);
      r(mx - 1, -23, 2, 4, white);
    }
    glow(mx, -15, 20, accent + "44");
    if (i % 3 === 0) plant(-side * 41, -5, 0.65);
    else {
      const cup = -side * 38;
      box(cup + 3, -13, 7, 7, wood);
      box(cup - 5, -15, 12, 11, i === 1 ? white : accent);
      r(cup - 3, -14, 8, 2, wood);
      for (let j = 0; j < 3; j++)
        r(
          cup + 2 * Math.sin(time * 3 + j),
          -19 - j * 3 + Math.sin(time * 2),
          2,
          2,
          "#fff8dfaa",
        );
    }
    if (i === 2 || i === 3) {
      r(-side * 26 - 6, -12, 11, 8, white);
      r(-side * 26 - 4, -10, 7, 1, wood);
    }
    if (reading) glow(0, -38, 36, "#ffda6244");
    c.restore();
  }
  function cat(t: number) {
    const range = narrow ? 115 : 205;
    const x = w / 2 + Math.cos(t * 0.34) * range;
    c.save();
    c.translate(Math.round(x), h - 13);
    c.scale(Math.sin(t * 0.34) > 0 ? -1 : 1, 1);
    oval(0, 1, 16, 3, "#22193277");
    for (let j = 0; j < 9; j++)
      r(
        -11 - j,
        -7 - j * 0.84 + Math.sin(t * 4 + j * 0.25) * 2,
        3,
        4,
        "#ffa14e",
      );
    for (const d of [-1, 1])
      r(d * 7 - 2, -3, 5, 4 + Math.round(Math.sin(t * 14) * d), white);
    box(-12, -11, 22, 10, "#ff994c");
    r(-7, -10, 2, 4, wood);
    r(-2, -10, 2, 4, wood);
    box(2, -16, 15, 13, "#ffb359");
    r(3, -19, 4, 5, "#ffb359");
    r(12, -19, 4, 5, "#ffb359");
    r(6, -12, 2, 3, ink);
    r(13, -12, 2, 3, ink);
    r(8, -8, 6, 4, white);
    r(10, -8, 2, 1, ink);
    c.restore();
  }
  const base = document.createElement("canvas");
  base.width = w;
  base.height = h;
  background();
  base.getContext("2d")!.drawImage(c.canvas, 0, 0);
  return (
    t: number,
    status: Partial<Record<NodeId, string>>,
    reading?: NodeId,
  ) => {
    c.drawImage(base, 0, 0);
    for (let i = 0; i < 10; i++) {
      const x =
        ((i * 47 + 13 * t) % (w - 2 * (narrow ? 12 : 90))) + (narrow ? 12 : 90);
      r(x, 9 + ((i * 13) % 25), 2, 1, "#ffffe7");
    }
    if (!narrow)
      for (let i = 0; i < 6; i++)
        r(
          38,
          111 + i * 10,
          5,
          2,
          Math.sin(t * 4 + i) > 0 ? colors[i] : "#57516f",
        );
    seats.forEach((id, i) =>
      worker(
        i,
        t,
        status[id] === "working",
        id === reading,
        status[id] === "sleeping",
      ),
    );
    cat(t);
  };
}
