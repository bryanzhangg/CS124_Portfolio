// Each exposed test pad has a circular silk outline. Keep its center for
// the metal land, and clip both the mask and lit path to the same ring.
export const padRadius = 18.7;

export function atPadEdge([x, y], [u, v]) {
  const scale = padRadius / Math.hypot(u - x, v - y);
  return [x + (u - x) * scale, y + (v - y) * scale];
}
