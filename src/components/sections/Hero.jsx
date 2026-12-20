import { useLayoutEffect, useEffect, useState, useRef } from "react";
import { motion } from "../../scroll";
import "./Hero.css";

const rows = [
  ["BRYAN ZHANG", 0],
  ["EE + CS @ UIUC", 2],
];
const compactRows = [
  ["BRYAN", 0],
  ["ZHANG", 1],
  ["EE + CS", 3],
  ["@ UIUC", 4],
];
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function Tile({ char, col, line }) {
  if (!char || char === " ") return <span className="flap-tile" />;
  const delay = 130 + line * 95 + col * 30;
  return (
    <span className="flap-tile">
      {[0, 1, 2, 3].map((step) => (
        <span
          key={step}
          className="flap-face"
          style={{ "--at": delay + step * 65 + "ms" }}
          data-letter={step === 3 ? char : letters[(col * 7 + line * 5 + step * 13) % letters.length]}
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
    const hold = setTimeout(() => setPlayed(true), 1490);
    // A failed asset or a stalled GPU must never lock the visitor out.
    const limit = setTimeout(() => setTimeoutReached(true), 4500);
    const skip = () => dismiss();
    const keys = (event) => {
      if (["Tab", "Escape", "Enter", " "].includes(event.key)) skip();
    };
    window.addEventListener("portfolio-navigate", skip);
    window.addEventListener("scroll", skip, { passive: true });
    window.addEventListener("keydown", keys);
    motion.addEventListener("change", skip);
    return () => {
      clearTimeout(hold);
      clearTimeout(limit);
      window.removeEventListener("portfolio-navigate", skip);
      window.removeEventListener("scroll", skip);
      window.removeEventListener("keydown", keys);
      motion.removeEventListener("change", skip);
    };
  }, [dismiss]);

  const { cols, count } = size;
  const lines = cols < 14 ? compactRows : rows;
  const start = Math.floor((count - lines.at(-1)[1] - 1) / 2);
  return (
    <section
      id="hero"
      aria-hidden="true"
      className={lifting ? "lifting" : ""}
      onPointerDown={dismiss}
      onAnimationEnd={(e) => {
        if (e.animationName === "lift-hero") dismiss();
      }}
    >
      <div className="board-frame">
        <div
          className="board-grid"
          ref={grid}
          style={{
            gridTemplateColumns: `repeat(${cols || 1}, 1fr)`,
            gridTemplateRows: `repeat(${count || 1}, 1fr)`,
          }}
        >
          {Array.from({ length: cols * count }, (_, i) => {
            const col = i % cols,
              line = Math.floor(i / cols) - start;
            const value = lines.find(([, offset]) => offset === line)?.[0];
            return <Tile key={i} col={col} line={line} char={value?.[col]} />;
          })}
        </div>
      </div>
    </section>
  );
}
