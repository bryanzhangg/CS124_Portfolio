const W = 1380,
  H = 820;
const portraitMode = () => innerWidth / (innerHeight - 56) < 0.88;
const outline = [
  [1, 39],
  [39, 1],
  [1341, 1],
  [1379, 39],
  [1379, 393],
  [1359, 413],
  [1359, 468],
  [1379, 488],
  [1379, 781],
  [1341, 819],
  [39, 819],
  [1, 781],
  [1, 488],
  [20, 469],
  [20, 415],
  [1, 396],
];
const mounts = [
  [61, 61],
  [1319, 61],
  [61, 759],
  [1319, 759],
];
const ink = "#ecebe0",
  tin = "#b7babc";
const segs = {
  A: "0a306a 1757",
  B: "0a005061645505 5566695a0a",
  C: "61501001091a5a69",
  D: "000a4a69614000",
  E: "60000a6a 0555",
  F: "60000a 0555",
  G: "61501001091a5a696636",
  H: "000a 606a 0565",
  I: "1050 303a 1a5a",
  J: "1060695a1a0907",
  K: "000a 6006 246a",
  L: "000a6a",
  M: "0a0035606a",
  N: "0a006a60",
  O: "105061695a1a090110",
  P: "0a005061645505",
  Q: "105061685a1a090110 476a",
  R: "0a005061645505 356a",
  S: "6150100103144566695a1a09",
  T: "0060 303a",
  U: "00091a5a6960",
  V: "003a60",
  W: "001a355a60",
  X: "006a 600a",
  Y: "003560 353a",
  Z: "00600a6a",
  0: "105061695a1a090110 0961",
  1: "12303a 1a5a",
  2: "0110506163090a6a",
  3: "0060255466695a1a09",
  4: "5a50 500767",
  5: "6000045466695a1a09",
  6: "60502002091a5a6966551506",
  7: "00601a",
  8: "105061635515030110 155566695a1a090615",
  9: "0a4a696150100104155564",
  "-": "0565",
  "+": "0565 3238",
  "/": "0a60",
  _: "0a6a",
  ".": "393a",
  ":": "3233 3738",
  ">": "00650a",
  "<": "60056a",
  "=": "0363 0767",
  "#": "206a 400a 0363 0767",
};
// Board artwork is plotted with rounded, constant-width strokes in board coordinates.
function legend(p, text, x, y, h, opts = {}) {
  const { color = ink, weight = 0.115, angle = 0, tracking = 2.95 } = opts;
  const step = 6 + tracking;
  p.save();
  p.translate(x, y);
  p.rotate(angle);
  p.scale(h / 10, h / 10);
  p.strokeStyle = color;
  p.lineWidth = weight * 10;
  p.lineCap = p.lineJoin = "round";
  p.translate(-((text.length - 1) * step + 6) / 2, -5);
  for (const char of text) {
    for (const s of (segs[char] || "").split(" ")) {
      if (!s) continue;
      p.beginPath();
      for (let i = 0; i < s.length; i += 2) {
        const a = parseInt(s[i], 16),
          b = parseInt(s[i + 1], 16);
        if (!i) p.moveTo(a, b);
        else p.lineTo(a, b);
      }
      p.stroke();
    }
    p.translate(step, 0);
  }
  p.restore();
}
function surface(w = W, h = H, d = 2) {
  const c =
    typeof document === "undefined" ? new OffscreenCanvas(w * d, h * d) : document.createElement("canvas");
  c.width = w * d;
  c.height = h * d;
  const p = c.getContext("2d");
  p.scale(d, d);
  return p;
}
function line(p, points, color, width = 2, fill = false) {
  p.beginPath();
  points.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.lineJoin = p.lineCap = "round";
  if (fill) {
    p.fillStyle = color;
    p.fill();
  } else {
    p.lineWidth = width;
    p.strokeStyle = color;
    p.stroke();
  }
}
function ring(p, x, y, r, color, stroke = 0) {
  p.beginPath();
  p.arc(x, y, r, 0, Math.PI * 2);
  if (stroke) {
    p.strokeStyle = color;
    p.lineWidth = stroke;
    p.stroke();
  } else {
    p.fillStyle = color;
    p.fill();
  }
}
function box(p, x, y, w, h, color, r = 0, border = 0) {
  p.beginPath();
  p.roundRect(x - w / 2, y - h / 2, w, h, r);
  if (border) {
    p.strokeStyle = color;
    p.lineWidth = border;
    p.stroke();
  } else {
    p.fillStyle = color;
    p.fill();
  }
}
function rng(seed = 124) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
function grain(p, w, h, amount) {
  const random = rng();
  const data = p.getImageData(0, 0, w, h),
    a = data.data;
  for (let i = 0; i < a.length; i += 4) {
    const d = (random() + random() - 1) * amount;
    a[i] += d;
    a[i + 1] += d;
    a[i + 2] += d;
  }
  p.putImageData(data, 0, 0);
}

export { W, H, portraitMode, outline, mounts, ink, tin, legend, surface, line, ring, box, grain };
