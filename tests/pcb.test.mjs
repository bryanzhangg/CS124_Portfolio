import test from "node:test";
import assert from "node:assert/strict";
import { design } from "../src/components/pcb/layout.js";
import { padRadius } from "../src/components/pcb/geometry.js";
import { featured } from "../src/data/featured.js";
import roles from "../src/data/experience.js";

// Layout produces a net of copper routes as well as drawing the board.
// Stub raster operations so these geometric checks also run without a GPU.
function draw(portrait) {
  const ctx = { createLinearGradient: () => ({ addColorStop() {} }), getImageData: () => ({ data: [] }) };
  const fake = new Proxy(ctx, { get: (o, k) => o[k] || (() => {}) });
  const doc = {
    createElement() {
      return {
        getContext() {
          return fake;
        },
      };
    },
  };

  const original = globalThis.document;
  globalThis.document = doc;
  try {
    return design(portrait);
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}
function segmentDistance(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax,
    dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

function intersect(a, b, c, d) {
  const cross = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
  return Math.min(
    segmentDistance(...a, c, d),
    segmentDistance(...b, c, d),
    segmentDistance(...c, a, b),
    segmentDistance(...d, a, b),
  );
}
for (const portrait of [false, true]) {
  test("PCB test pad endpoints and copper clearance, " + (portrait ? "portrait" : "landscape"), () => {
    const result = draw(portrait);
    const { routes, labels, traces, parts } = result;
    labels.forEach((l, i) => {
      assert.equal(l.g, i);
      assert.ok(
        parts.some((p) => p.x === l.bx && p.y === l.by),
        "Marker lacks a component",
      );
      const touch = parts.filter(
        (p) => Math.abs(p.x - l.x) < (p.w + l.w - 14) / 2 && Math.abs(p.y - l.y) < (p.h + l.h - 14) / 2,
      );
      assert.equal(touch.length, 0, "Ink intersects a component in " + l.g);
    });
    assert.equal(labels.length, 5);
    assert.equal(traces.length, featured.length + roles.length);
    for (const [g, items] of [featured, roles].entries()) {
      for (const i of items.keys()) {
        const trace = traces.find((t) => t.g === g && t.i === i);
        assert.ok(trace, "Missing test pad " + g + "/" + i);
        assert.ok(
          routes.some((route) => route.pts === trace.pts),
          "Lighting and copper paths must coincide",
        );
        const {
          center: [x, y],
          pts,
        } = trace;
        const [u, v] = pts[0];
        assert.ok(Math.abs(Math.hypot(x - u, y - v) - padRadius) < 0.001, "Trace misses the outer ring");
        for (let j = 1; j < pts.length; j++) {
          assert.ok(
            segmentDistance(x, y, pts[j - 1], pts[j]) >= padRadius - 0.001,
            "Trace crosses the metal pad",
          );
        }
      }
    }
    const key = labels[4];
    assert.ok(portrait ? key.by > 600 && key.bx > 850 : key.by > 600 && key.bx < 400);
    assert.equal(new Set(labels.map((l) => l.bx + "/" + l.by)).size, 5);
    const segs = routes.flatMap(({ pts, width }, i) =>
      pts.slice(1).map((p, j) => ({ i, w: width, a: pts[j], b: p })),
    );
    let crossings = 0,
      minor = 0;
    for (const { a, b, i, w } of segs) {
      const x = Math.abs(a[0] - b[0]),
        y = Math.abs(a[1] - b[1]);
      assert.ok(
        x < 0.01 || y < 0.01 || Math.abs(x - y) < 0.01,
        "Non-45-degree corner " + JSON.stringify([a, b]),
      );
      for (const { a: c, b: d, i: k, w: m } of segs) {
        if (k <= i) continue;
        const clearance = intersect(a, b, c, d) - (w + m) / 2;
        if (clearance < -0.01) {
          if (crossings++ < 5) console.log("crossing", i, k, a, b, c, d);
        } else if (clearance < 0.6) {
          minor++;
          if (!portrait && minor < 7) console.log("close", i, k, a, b, c, d);
        }
      }
    }
    let shorts = 0;
    for (const [x, y, r] of result.vias) {
      for (const { a, b, i, w } of segs) {
        const pts = routes[i].pts;
        if ([pts[0], pts.at(-1)].some(([u, v]) => u === x && v === y)) continue;
        const dist = segmentDistance(x, y, a, b);
        if (dist < r + w / 2 + 0.4) {
          shorts++;
          if (shorts < 7 && !portrait) console.log("via conflict", x, y, i, a, b);
        }
      }
    }
    assert.equal(crossings, 0);
    assert.equal(minor, 0);
    assert.equal(shorts, 0);
  });
}
