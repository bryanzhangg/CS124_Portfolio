import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { featured, number, sections, headshot } from "../../data/featured";
import roles from "../../data/experience";
import { jumpTo } from "../../scroll";
import { glassPath } from "../glassPath";
import { prepareTextures } from "./prepare";
import ProjectArt from "../ProjectArt";
import "./Board.css";

// Segments run clockwise from the top, with the centre bar last.
const bars = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
const segments = [
  "M3 1H14L12 3H5Z",
  "M15 2V14L13 13V4Z",
  "M15 16V28L13 26V17Z",
  "M3 29L5 27H12L14 29Z",
  "M2 16L4 17V26L2 28Z",
  "M2 2L4 4V13L2 14Z",
  "M3 15L5 14H12L14 15L12 16H5Z",
];
const signals = [
  "M2 29H10V11H26V29H42V11H50",
  "M2 20H10L15 17L19 24L24 6L29 33L34 18L38 20H50",
  "M2 20C10 -1 18 -1 26 20S42 41 50 20",
  "M2 20H8L12 15L16 25L20 8L24 32L28 8L32 32L36 15L40 25L44 20H50",
  "M2 30L18 10V30L34 10V30L50 10",
];

function link(group) {
  if (group === 4) return { to: "/tldr" };
  const id = sections[group].toLowerCase();
  return {
    to: "/#" + id,
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      jumpTo(id);
    },
  };
}

export default function Board({ onReady, loading }) {
  const root = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [{ group, index }, setSlide] = useState({ group: 0, index: 0 });
  useEffect(() => {
    let disposed = false,
      teardown,
      frame;
    const controller = new AbortController();
    // Fetch the renderer immediately. Build the GPU resources during the
    // static hold so shader compilation cannot stall the cascading letters.
    const renderer = import("./controller");
    const cascade = new Promise((resolve) => {
      frame = requestAnimationFrame(() => {
        const flips = document.getElementById("hero")?.getAnimations({ subtree: true }) ?? [];
        Promise.allSettled(flips.filter((a) => a.animationName === "flip-down").map((a) => a.finished)).then(
          resolve,
        );
      });
    });
    Promise.all([renderer, cascade, prepareTextures(controller.signal)])
      .then(([{ mountBoard }, , layout]) => {
        if (disposed) return;
        teardown = mountBoard(
          root.current,
          setSlide,
          () => {
            setReady(true);
            onReady();
          },
          layout,
        );
      })
      .catch((error) => {
        if (disposed) return;
        console.error("PCB unavailable", error);
        setFailed(true);
        onReady();
      });
    return () => {
      disposed = true;
      controller.abort();
      cancelAnimationFrame(frame);
      teardown?.();
    };
  }, [onReady]);
  const project = featured[index],
    role = roles[index];
  const count = group === 0 ? featured.length : group === 1 ? roles.length : 1,
    multi = count > 1;
  const name =
    group === 0
      ? project.name
      : group === 1
        ? role.organization
        : ["", "", "Bryan Zhang", "Get in touch", "TLDR"][group];
  const category =
    group === 1 ? role.period : group === 3 ? "Contact" : group === 4 ? "Quick overview" : null;
  return (
    <section
      ref={root}
      id="hardware"
      inert={loading || (!ready && !failed)}
      aria-label="Interactive circuit board"
    >
      {failed ? (
        <div className="board-fallback">
          {sections.map((label, i) => (
            <Link key={label} {...link(i)} className="bracket-button">
              {label}
            </Link>
          ))}
        </div>
      ) : null}
      <canvas id="dots" aria-hidden="true"></canvas>
      <div id="mount" role="group" aria-label="Choose a circuit to preview a section">
        {sections.map((label, g) => (
          <button
            key={label}
            type="button"
            className="bracket-button hot"
            data-circuit={g}
            aria-label={"Preview " + label}
            aria-controls="scope"
            aria-expanded="false"
          >
            <span className="plus" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div id="scope" role="group" aria-label="Section preview" hidden>
        <div className="chassis">
          <div className="tube">
            <svg className="contour" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <clipPath id="monitorShape" clipPathUnits="objectBoundingBox">
                  <path d={glassPath(1)} />
                </clipPath>
              </defs>
              <path d={glassPath(1)} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" />
            </svg>
            <Link
              id="crt"
              {...(group === 0 ? { to: project.path } : link(group))}
              aria-label={"Open " + name}
            >
              <span id="picture">
                {group === 0 ? (
                  <ProjectArt project={project} />
                ) : group === 1 ? (
                  <img className="company" data-role={role.id} src={role.logo} alt="" />
                ) : group === 2 ? (
                  <img className="face" src={headshot} alt="Bryan Zhang" />
                ) : (
                  <svg
                    className="symbol"
                    aria-hidden="true"
                    viewBox="0 0 240 176"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    {group === 3 ? (
                      <>
                        <rect x="50" y="46" width="140" height="88" rx="3" />
                        <path d="M51 48L120 100L189 48M51 132L104 88M189 132L136 88" />
                      </>
                    ) : (
                      <path d="M69 29H143L171 57V148H69ZM143 29V57H171M85 77H153M85 94H153M85 111H125" />
                    )}
                  </svg>
                )}
              </span>
              <span id="legend">
                {category && <small id="overline">{category}</small>}
                <strong>{name}</strong>
              </span>
            </Link>
          </div>
          <div id="rail">
            <div
              id="readout"
              role="img"
              aria-label={multi ? `Slide ${index + 1} of ${count}` : `Channel ${group + 1}`}
            >
              <svg id="digits" viewBox="0 0 38 30" aria-hidden="true">
                {[...number(multi ? index + 1 : group + 1)].map((digit, i) => (
                  <g key={i} transform={`translate(${i * 20} 0)`}>
                    {segments.map((path, k) => (
                      <path
                        key={path}
                        fill="currentColor"
                        opacity={bars[digit].includes("abcdefg"[k]) ? 1 : 0.12}
                        d={path}
                      />
                    ))}
                  </g>
                ))}
              </svg>
              <small id="range">{multi ? "/ " + number(count) : "CH"}</small>
            </div>
            <svg id="signal" viewBox="0 0 52 40" aria-hidden="true" fill="none">
              <path
                className="graticule"
                d="M2 4H50M2 12H50M2 20H50M2 28H50M2 36H50M2 4V36M10 4V36M18 4V36M26 4V36M34 4V36M42 4V36M50 4V36"
              />
              <path className="axes" d="M2 20H50M26 4V36" />
              <path
                d={signals[group]}
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
            <div id="tuning" hidden={!multi} role="group" aria-label="Change slide">
              <button id="prevSlide" type="button" aria-label="Previous slide">
                <svg viewBox="0 0 10 16" aria-hidden="true">
                  <path d="M8 2L2 8L8 14" />
                </svg>
              </button>
              <button id="nextSlide" type="button" aria-label="Next slide">
                <svg viewBox="0 0 10 16" aria-hidden="true">
                  <path d="M2 2L8 8L2 14" />
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div id="morph" className="bracket-button" aria-hidden="true">
          <span className="plus"></span>
        </div>
        <Link id="jump" {...link(group)} className="bracket-button">
          Jump
        </Link>
      </div>
    </section>
  );
}
