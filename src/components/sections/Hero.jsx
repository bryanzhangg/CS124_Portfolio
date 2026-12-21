import { useLayoutEffect, useEffect, useState, useRef } from "react";
import { motion } from "../../scroll";
import "./Hero.css";

const cycleMs = 60;
const staggerMs = 80;
const holdMs = 520;
const skipKeys = ["Tab", "Escape", "Enter", " ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"];
const flips = Array.from({ length: 10 }, (_, i) => i + 1);
const rows = [
  { text: "BRYAN ZHANG", line: 0, delay: 200 },
  { text: "EE + CS @ UIUC", line: 2, delay: 600 },
];
const compactRows = [
  { text: "BRYAN", line: 0, delay: 200 },
  { text: "ZHANG", line: 1, delay: 200 },
  { text: "EE + CS", line: 3, delay: 600 },
  { text: "@ UIUC", line: 4, delay: 600 },
];
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function Tile({ row, col }) {
  const char = row?.text[col];
  if (!char || char === " ") return <span className="flap-tile" />;
  const delay = row.delay + col * staggerMs;
  return (
    <span className="flap-tile">
      {flips.map((step) => (
        <span
          key={step}
          className="flap-face"
          style={{ "--at": delay + step * cycleMs + "ms" }}
          data-letter={
            step === flips.length ? char : letters[(col * 7 + row.line * 5 + step * 13) % letters.length]
          }
        />
      ))}
    </span>
  );
}

export default function Hero({ ready, dismiss }) {
  const grid = useRef(null);
  const [size, setSize] = useState({ cols: 0, count: 0 });
  const [played, setPlayed] = useState(false);
  const [timeout, setTimeoutReached] = useState(false);
  const lifting = played && (ready || timeout);
  const { cols, count } = size;
  const lines = cols < 14 ? compactRows : rows;

  useLayoutEffect(() => {
    const el = grid.current;
    function measure() {
      const w = innerWidth;
      const small = w <= 768;
      const tileWidth = small ? w * 0.11 : Math.min(88, Math.max(32, w * 0.055));
      const tileHeight = small
        ? Math.min(100, Math.max(52, w * 0.15))
        : Math.min(120, Math.max(44, w * 0.075));
      const cols = Math.max(7, Math.floor((el.clientWidth - 3) / (tileWidth + 3)));
      const count = Math.max(cols < 14 ? 5 : 3, Math.floor((el.clientHeight + 8) / (tileHeight + 14)));
      setSize((old) => (old.cols === cols && old.count === count ? old : { cols, count }));
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // The first flip starts after one cycle. Let the final flap settle before the hold.
    const lastColumn = Math.max(...lines.map(({ text, delay }) => delay + (text.length - 1) * staggerMs));
    const settled = motion.matches ? 0 : lastColumn + (flips.length + 1) * cycleMs;
    const hold = setTimeout(() => setPlayed(true), settled + holdMs);
    return () => clearTimeout(hold);
  }, [lines]);

  useEffect(() => {
    // A failed asset or a stalled GPU must never lock the visitor out.
    const limit = setTimeout(() => setTimeoutReached(true), 4500);
    const onKeyDown = (event) => {
      if (skipKeys.includes(event.key)) dismiss();
    };
    // Restoring a scroll position or section link on reload is not a user skip.
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("wheel", dismiss, { passive: true });
    window.addEventListener("popstate", dismiss);
    window.addEventListener("keydown", onKeyDown);
    motion.addEventListener("change", dismiss);
    return () => {
      clearTimeout(limit);
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("wheel", dismiss);
      window.removeEventListener("popstate", dismiss);
      window.removeEventListener("keydown", onKeyDown);
      motion.removeEventListener("change", dismiss);
    };
  }, [dismiss]);

  const start = Math.floor((count - lines.at(-1).line - 1) / 2);
  return (
    <section
      id="hero"
      aria-hidden="true"
      className={lifting ? "lifting" : ""}
      onAnimationEnd={(e) => {
        if (e.animationName === "lift-hero") dismiss();
      }}
    >
      <div className="board-frame">
        <div
          className="board-grid"
          ref={grid}
          style={{
            "--cycle": cycleMs + "ms",
            gridTemplateColumns: `repeat(${cols || 1}, 1fr)`,
            gridTemplateRows: `repeat(${count || 1}, 1fr)`,
          }}
        >
          {Array.from({ length: cols * count }, (_, i) => {
            const col = i % cols,
              line = Math.floor(i / cols) - start;
            return <Tile key={i} col={col} row={lines.find((row) => row.line === line)} />;
          })}
        </div>
      </div>
    </section>
  );
}
