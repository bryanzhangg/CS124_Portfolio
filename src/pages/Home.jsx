import { useCallback, useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import "./Home.css";
import Board from "../components/pcb/Board";
import About from "../components/sections/About";
import Experience from "../components/sections/Experience";
import Projects from "../components/sections/Projects";
import Contact from "../components/sections/Contact";
import useSectionNotches from "../components/useSectionNotches";
import { jumpTo, setupScroll } from "../scroll";
import experience from "../data/experience";
import { featured, headshot } from "../data/featured";

let assets;
function warmAssets() {
  if (!assets) {
    const urls = new Set(
      [headshot, ...featured.map((p) => p.cover), ...experience.map((r) => r.logo)].filter(Boolean),
    );
    const images = [...urls].map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode();
    });
    assets = Promise.allSettled([
      ...images,
      document.fonts.load('400 32px "B612 Mono"'),
      document.fonts.load("600 18px Orbitron"),
      document.fonts.load("700 48px Orbitron"),
      document.fonts.ready,
    ]);
  }
  return assets;
}

export default function Home({ loading, onReady }) {
  useSectionNotches();
  const { hash, key } = useLocation();
  const boardReady = useCallback(() => {
    warmAssets().then(onReady);
  }, [onReady]);

  useLayoutEffect(setupScroll, []);
  useLayoutEffect(() => {
    if (hash) jumpTo(hash.slice(1), true);
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [hash, key]);
  useEffect(() => {
    const loaded = warmAssets();
    if (!loading || !hash) return;
    // Font loading can change the height of sections above the reload target.
    let active = true;
    loaded.then(() => {
      if (active) jumpTo(hash.slice(1), true);
    });
    return () => {
      active = false;
    };
  }, [hash, loading]);

  return (
    <main className="portfolio-home">
      <h1 className="screen-reader-only">
        Bryan Zhang — Electrical Engineering and Computer Science at UIUC
      </h1>
      <Board loading={loading} onReady={boardReady} />
      <Projects />
      <Experience />
      <About />
      <Contact />
    </main>
  );
}
