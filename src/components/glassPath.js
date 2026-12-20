// The convex silhouette has a shallow bow on all four sides. Flatten the bow
// and the corner radius together so the last frame is a true rectangle.
export function glassPath(strength) {
  const c = 0.042 * strength,
    x = 0.012 * strength,
    y = 0.021 * strength;
  return (
    "M " +
    (x + c) +
    " " +
    y +
    " Q .5 " +
    -y +
    " " +
    (1 - x - c) +
    " " +
    y +
    " Q " +
    (1 - x) +
    " " +
    y +
    " " +
    (1 - x) +
    " " +
    (y + c) +
    " Q " +
    (1 + x) +
    " .5 " +
    (1 - x) +
    " " +
    (1 - y - c) +
    " Q " +
    (1 - x) +
    " " +
    (1 - y) +
    " " +
    (1 - x - c) +
    " " +
    (1 - y) +
    " Q .5 " +
    (1 + y) +
    " " +
    (x + c) +
    " " +
    (1 - y) +
    " Q " +
    x +
    " " +
    (1 - y) +
    " " +
    x +
    " " +
    (1 - y - c) +
    " Q " +
    -x +
    " .5 " +
    x +
    " " +
    (y + c) +
    " Q " +
    x +
    " " +
    y +
    " " +
    (x + c) +
    " " +
    y +
    "Z"
  );
}
