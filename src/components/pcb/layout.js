import { W, H, outline, mounts, ink, legend, surface, line, ring, box, grain } from "./silk.js";
import { sections } from "../../data/featured.js";
import { atPadEdge, padRadius } from "./geometry.js";

export function design(portrait) {
  const mask = surface(),
    relief = surface(),
    print = surface(),
    pads = surface(),
    occlusion = surface(W, H, 1);
  occlusion.fillStyle = "#fff";
  occlusion.fillRect(0, 0, W, H);
  const parts = [],
    traces = [],
    labels = [],
    holes = [],
    leds = [],
    routes = [],
    vias = [],
    terminals = new Set();
  const angle = portrait ? -Math.PI / 2 : 0;
  const letter = (s, x, y, h = 12, opts) => legend(print, s, x, y, h, opts);
  function title(g, land, port) {
    const name = sections[g].toUpperCase(),
      height = portrait ? 28 : 27;
    const [x, y, bx, by, z] = portrait ? port : land;
    const length = height * (name.length * 0.895);
    const w = portrait ? height + 16 : length + 16,
      h = portrait ? length + 16 : height + 16;
    labels[g] = { g, x, y, bx, by, z, w, h, name, height, angle };
  }
  const base = mask.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "#141619");
  base.addColorStop(0.53, "#0e1013");
  base.addColorStop(1, "#181a1b");
  mask.fillStyle = base;
  mask.fillRect(0, 0, W, H);
  relief.fillStyle = "#606060";
  relief.fillRect(0, 0, W, H);
  const key = ([x, y]) => x.toFixed(3) + "/" + y.toFixed(3);
  function terminal(x, y) {
    terminals.add(key([x, y]));
    return [x, y];
  }
  function via(x, y, r = 2.6, exposed = false) {
    vias.push([x, y, r, exposed]);
    return terminal(x, y);
  }
  // All top copper is drawn from registered terminals to other pads or vias.
  // Intermediate vertices are only bends. Inner-layer continuations stop at vias.
  function copper(start, end, width = 2.6, ...vertices) {
    if (!terminals.has(key(start)) || !terminals.has(key(end))) throw Error("Missing terminal");
    const pts = [start, ...vertices, end].filter((p, j, all) => j === 0 || key(p) !== key(all[j - 1]));
    routes.push({ pts, width });
    return pts;
  }
  function point(g, i, x, y, end, vertices) {
    const center = [x, y];
    const edge = atPadEdge(center, vertices[0]);
    const pts = copper(terminal(...edge), end, 4.6, ...vertices);
    traces.push({ g, i, pts, center });
    ring(pads, x, y, 16, "#0a0b0d");
    ring(pads, x, y, 13, "#c7cbcf");
    ring(relief, x, y, 13, "#bfbfbf");
    ring(print, x, y, padRadius, ink, 1.55);
  }
  function pad(x, y, w, h) {
    terminal(x, y);
    box(pads, x, y, w + 2, h + 2, "#0b0c0e", 2);
    box(pads, x, y, w, h, "#a7a9ae", 2);
    box(relief, x, y, w, h, "#b5b5b5", 2);
  }
  function mark(x, y, w, h, len = 12) {
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = x + (a * w) / 2,
          v = y + (b * h) / 2;
        line(
          print,
          [
            [u - a * len, v],
            [u, v],
            [u, v - b * len],
          ],
          ink,
          1.5,
        );
      }
  }
  function cast(x, y, w, h, z, r = 2) {
    // Mask the specular reflection as well as the diffuse color beneath parts.
    occlusion.save();
    for (const [opacity, blur, offset] of [
      [0.83, 3, 0.05],
      [0.6, z * 0.43, 0.28],
      [0.36, z * 0.27, 0.53],
    ]) {
      occlusion.shadowColor = "rgba(0,0,0," + opacity + ")";
      occlusion.shadowBlur = blur;
      occlusion.shadowOffsetX = z * offset * 0.7;
      occlusion.shadowOffsetY = z * offset;
      box(occlusion, x, y, w + 0.9, h + 0.9, "#111", r);
    }
    occlusion.restore();
  }
  function part(type, x, y, w, h, z, extra = {}) {
    cast(x, y, w, h, z, Math.min(w, h) * 0.09);
    parts.push({ type, x, y, w, h, z, ...extra });
  }
  function smd(x, y, vertical = false, kind = "cap", scale = 1) {
    const w = (vertical ? 10 : 20) * scale,
      h = (vertical ? 20 : 10) * scale;
    for (const sign of [-1, 1])
      pad(
        x + (vertical ? 0 : sign * 8.8 * scale),
        y + (vertical ? sign * 8.8 * scale : 0),
        (vertical ? 11 : 7) * scale,
        (vertical ? 7 : 11) * scale,
      );
    part(kind, x, y, w, h, 7 * scale, { vertical });
  }
  function chip(x, y, w, h, n, pitch, foot, kind = "so", depth = 21) {
    const four = kind !== "so";
    for (const side of [-1, 1])
      for (let k = 0; k < n; k++) {
        const q = (k - (n - 1) * 0.5) * pitch;
        pad(x + side * (w / 2 + foot * 0.66), y + q, foot * 1.25, pitch * 0.63);
        if (four) pad(x + q, y + side * (h / 2 + foot * 0.66), pitch * 0.63, foot * 1.25);
      }
    if (kind === "lqfp") {
      // Occlusion below the elevated package and under its gull-wing contacts.
      cast(x + 3, y + 4, w + 10, h + 10, depth * 0.81, 6);
      for (const sign of [-1, 1]) {
        cast(x + sign * (w / 2 + 8), y, 15, h - 9, 9, 2);
        cast(x, y + sign * (h / 2 + 8), w - 9, 15, 9, 2);
      }
    }
    mark(x, y, w + foot * 2 + 7, h + (four ? foot * 2 : 0) + 10, 9);
    if (kind === "so" && x < 500) ring(print, x + w / 2 + foot + 10, y + h / 2 - 1, 3.4, ink);
    else ring(print, x - w / 2 - foot - 10, y - h / 2 + 1, 3.4, ink);
    part(kind, x, y, w, h, depth, { n, pitch, foot });
  }
  function header(x, y, n, m, pitch = 22, shroud = false) {
    const w = n * pitch,
      h = m * pitch;
    mark(x, y, w + 10, h + 10);
    part("header", x, y, w, h, shroud ? 35 : 23, { n, m, pitch, shroud });
  }

  function lamp(g, x, y) {
    leds[g] = [x, y];
    part("led", x, y, 21, 11, 7, { g });

    for (const s of [-1, 1]) copper(terminal(x + s * 8, y), via(x + s * 18, y + s * 10), 2);
  }
  function screw(x, y) {
    holes.push([x, y, 20]);
    ring(pads, x, y, 36, "#0a0a0a");
    ring(pads, x, y, 33, "#c3c7cb");
    ring(pads, x, y, 21, "#cd9647", 2);
    ring(print, x, y, 38, ink, 1.5);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      via(x + 27 * Math.cos(a), y + 27 * Math.sin(a), 2.6, true);
    }
  }
  for (const m of mounts) screw(...m);
  for (let x = 117; x < 1281; x += 23.4) {
    via(x, 22, 2.5);
    via(x, 798, 2.5);
  }
  for (let y = 118; y < 718; y += 23.4)
    if (y < 390 || y > 497) {
      via(22, y, 2.5);
      if (y < 532) via(1358, y, 2.5);
    }
  // CANH / CANL test points, a termination resistor and a bypass capacitor per channel.
  [235, 409, 583].forEach((y, k) => {
    const x = 272;
    chip(x, y, 70, 86, 4, 18, 18);

    smd(167, y, true, "res", 1.1);

    for (const s of [-1, 1]) {
      const off = y + s * 37,
        pinY = y + s * 9;
      point(
        0,
        k * 2 + (s > 0 ? 1 : 0),
        91,
        off,
        [x - 35 - 18 * 0.66, pinY],
        [
          [125, off],
          [153, pinY],
        ],
      );
      copper([x - 35 - 18 * 0.66, y + s * 27], via(191, y + s * 51), 2.4, [215, y + s * 27]);
      const dx = k === 1 ? 0 : k === 0 ? 1 : -1;
      for (const j of [9, 27]) {
        const a = y + s * j,
          e = dx * 48,
          bend = 354 + s * j * dx * 0.34;
        const end = via(433 + (j === 9 ? 0 : 17), a + e);
        copper(
          [x + 35 + 18 * 0.66, a],
          end,
          2.85,
          ...(dx
            ? [
                [bend, a],
                [bend + 48, a + e],
              ]
            : []),
        );
      }
    }
    smd(x + 54, y - 56, false, "cap", 0.92);
    copper(terminal(x + 62, y - 56), via(x + 81, y - 56), 2.6);
    copper(terminal(x + 46, y - 56), via(x + 34, y - 68), 2.6);
  });
  lamp(0, 131, 128);
  title(0, [286, 128, 272, 235, 23], [407, 406, 272, 409, 23]);

  // 128-lead LQFP. Each fan-out starts at its own footprint pad. The inner
  // pairs turn last, allowing the outer pairs to escape without crossing.
  const mx = 670,
    my = 400,
    side = 178,
    reach = side / 2 + 19 * 0.66;
  chip(mx, my, side, side, 32, 5.36, 19, "lqfp", 32);

  for (const [nx, ny] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const xy = (a, b) => [mx + nx * a - ny * b, my + ny * a + nx * b];
    for (let j = 0; j < 32; j++) {
      // Unused GPIO pins still have solder lands, but no outgoing trace.
      if (ny !== 0) {
        if (j > 4 && j < 27) continue;
      } else if (![0, 1, 4, 5, 6, 11, 12, 16, 17, 22, 23, 27, 30, 31].includes(j)) continue;
      const k = j - 15.5,
        v = k * 5.36,
        ext = Math.sign(k) * (5 + 1.77 * Math.abs(k));
      const turn = 113 + (15.5 - Math.abs(k)) * 1.95;
      const len = 157 + ((j < 16 ? 31 - j : j) % 2) * 10;
      copper(
        xy(reach, v),
        via(...xy(len, v + ext), 2.18),
        2.05,
        xy(turn, v),
        xy(turn + Math.abs(ext), v + ext),
      );
    }
  }
  function decouple(x, y, vertical, n, step = 16, kind = "cap", scale = 0.82) {
    for (let j = 0; j < n; j++) {
      const u = x + (!vertical ? 0 : j * step),
        v = y + (vertical ? 0 : j * step);
      smd(u, v, vertical, kind, scale);
      for (const s of [-1, 1]) {
        const axis = (l) => [u + (vertical ? 0 : s * l), v + (vertical ? s * l : 0)];
        copper(terminal(...axis(8.8 * scale)), via(...axis(19.6 * scale), 2.25), 2.4);
      }
    }
  }
  decouple(474, 331, false, 4);
  decouple(474, 437, false, 3);
  decouple(571, 204, true, 4, 16);
  decouple(722, 204, true, 4, 16);
  decouple(561, 592, true, 4, 16);
  part("crystal", 775, 591, 71, 29, 10);
  smd(724, 591, true, "cap", 0.85);
  smd(826, 591, true, "cap", 0.85);
  for (const s of [-1, 1]) {
    copper(terminal(775 + s * 25, 584), terminal(775 + s * 51, 584), 2.25);
    copper(terminal(775 + s * 51, 598), via(775 + s * 51, 617), 2.3);
  }

  title(2, [670, 254, 670, 400, 34], [670, 601, 670, 400, 34]);
  lamp(2, 543, 208);
  // Step-down stage, wide switch node to the shielded inductor, matched
  // bypass pairs and a pair of output cans. Test taps terminate on vias.
  const ux = 947,
    uy = 241,
    pitch = 8.5;
  chip(ux, uy, 59, 60, 6, pitch, 7, "qfn", 11);

  part("inductor", 1064, 241, 111, 106, 55);
  mark(1064, 241, 123, 119, 11);
  for (let j = 0; j < 6; j++) {
    const delta = (j - 2.5) * pitch;
    const left = [ux - 29.5 - 7 * 0.66, uy + delta],
      right = [ux + 29.5 + 7 * 0.66, uy + delta];
    copper(left, via(884 - (j % 2) * 9, uy + delta), 3);
    if (j === 2 || j === 3) copper(right, terminal(1015, uy + delta), 7.6);
    else copper(right, via(995, uy + delta), 2.5);
    for (const s of [-1, 1]) {
      const h = uy + s * (30 + 7 * 0.66);
      copper([ux + delta, h], via(ux + delta, uy + s * (50 + 8 * (j % 2))), 2.45);
    }
  }
  for (const s of [-1, 1]) {
    const y = 249 + s * 43;
    part("can", 1174, y, 55, 55, 70);
    ring(print, 1174, y, 32, ink, 1.35);

    copper(terminal(1113, uy + s * 7), terminal(1150, y), 11, [1123, uy + s * 7], [1150, uy + s * 34]);
    copper(terminal(1196, y), via(1211, y, 3.2), 6);
  }
  for (let i = 0; i < 4; i++) {
    const y = 150 + i * 65,
      endY = y + (i < 2 ? 16 : -16);
    point(1, i, 1283, y, via(1220, endY, 3.5, true), [
      [1256, y],
      [1240, endY],
    ]);
  }
  decouple(945, 333, true, 5, 22, "cap", 1.12);
  decouple(1083, 332, true, 3, 17, "res");
  title(1, [1064, 122, 1064, 241, 56], [855, 222, 1064, 241, 56]);
  lamp(1, 1220, 122);

  // USB-C connector and an eight-lead interface. Signal routes start at
  // the connector's individual contacts and terminate on pads or plated vias.
  part("usb", 1323, 620, 128, 166, 59);
  mark(1306, 620, 125, 180, 12);
  chip(1162, 620, 54, 68, 4, 14, 14, "so", 12);

  for (let i = 0; i < 12; i++) {
    const y = 620 + (i - 5.5) * 7.7;
    const pin = terminal(1252, y);
    if (i >= 4 && i <= 7) {
      const q = 620 + (i - 5.5) * 14,
        d = Math.abs(q - y);
      copper(pin, [1189 + 14 * 0.66, q], 2.65, [1218 + d, y], [1218, q]);
    } else copper(pin, via(1241 - (i % 2) * 5, y), 2.45);
  }
  for (let i = 0; i < 4; i++) {
    const y = 599 + 14 * i,
      x = 1051 - 9 * i;
    copper([1135 - 14 * 0.66, y], via(909, y - 62), 3.25, [x, y], [x - 62, y - 62]);
  }
  decouple(1136, 695, true, 4, 18, "cap", 0.9);
  decouple(1221, 543, false, 2, 17, "res", 0.8);
  title(3, [1160, 480, 1323, 620, 58], [1106, 463, 1323, 620, 58]);
  lamp(3, 1281, 480);

  // Debug and expansion headers. Their pins are plated through-holes.
  function breakout(x, y, n, pitch, shroud, sign) {
    header(x, y, n, 2, pitch, shroud);

    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) * 0.5) * pitch,
        v = y + pitch * 0.5 * sign;
      const offset = i < n / 2 ? -13 : 13;
      const a = y + sign * 32,
        b = a + 13 * sign;
      copper(terminal(u, v), via(u + offset, b + sign * 11), 2.55, [u, a], [u + offset, b]);
    }
  }
  breakout(670, 71, 12, 19, true, 1);
  // The tactile key and debug header exchange footprints in portrait mode.
  const keyX = portrait ? 950 : 237,
    headerX = portrait ? 237 : 950;
  breakout(headerX, 714, 6, 20, false, 1);
  part("switch", keyX, 714, 76, 76, 36);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const y = 714 + 21 * t;
      pad(keyX + s * 43, y, 14, 11);
      copper([keyX + s * 43, y], via(keyX + s * 61, y + 11 * t), 3, [keyX + s * 50, y]);
    }
  title(4, [372, 714, keyX, 714, 39], [1049, 715, keyX, 714, 39]);
  // Section captions are drawn separately from the two printed signature lines.
  letter("BRYAN ZHANG", 668, 696, 20, { tracking: 3.5 });
  letter("EE + CS / UIUC", 668, 731, 13);

  for (const { pts, width } of routes) {
    line(mask, pts, "#06080a", width + 2.4);
    line(mask, pts, width > 6 ? "#22262a" : "#272a2d", width);
    line(relief, pts, "#999999", width + 0.75);
  }
  for (const [x, y, r, bright] of vias) {
    ring(pads, x, y, r + 1.15, "#08090b");
    ring(pads, x, y, r, bright ? "#c6ccd1" : r === 2.6 ? "#8c9094" : "#676a6e");
    ring(pads, x, y, r * 0.61, "#070809");
    ring(relief, x, y, r + 0.9, "#858585");
    ring(relief, x, y, r * 0.66, "#141414");
  }
  grain(mask, mask.canvas.width, mask.canvas.height, 8);
  mask.drawImage(pads.canvas, 0, 0, W, H);
  mask.drawImage(print.canvas, 0, 0, W, H);
  for (const p of [mask, relief]) {
    p.save();
    p.globalCompositeOperation = "destination-in";
    line(p, outline, "#fff", 0, true);
    p.globalCompositeOperation = "destination-out";
    for (const [x, y, r] of holes) ring(p, x, y, r, "#fff");
    p.restore();
  }
  return {
    mask: mask.canvas,
    relief: relief.canvas,
    occlusion: occlusion.canvas,
    parts,
    holes,
    labels,
    traces,
    leds,
    portrait,
    routes,
    vias,
  };
}
