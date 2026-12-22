import { useLayoutEffect, useRef } from "react";
import Footer from "../Footer";
import fsaeCar, { CAR_COLUMNS, CAR_ROWS, CAR_LETTER_SPACING, CAR_LINE_HEIGHT } from "../../data/fsaeCar";
import TILES from "../../data/contact";
import { stopGlide, isJumping } from "../../scroll";

const CSS = `
  .contact-scroll-track {
    scroll-margin-top: var(--nav-height);
    position: relative;
  }

  .contact-ending {
    position: sticky;
    display: flex;
    flex-direction: column;
  }

  .contact-viewport-probe {
    position: absolute;
    height: 100dvh;
    width: 0;
    visibility: hidden;
    pointer-events: none;
  }

  #contact {
    position: relative;
    height: auto;
    overflow: visible;
    isolation: isolate;
    z-index: 1;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    padding: 0;
  }

  .contact-content {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    gap: clamp(1rem, 3.6dvh, 2.25rem);
    padding: clamp(1.5rem, 5.3dvh, 3rem) var(--title-inset) clamp(0.75rem, 2.8dvh, 2rem);
  }

  .contact-car {
    position: absolute;
    bottom: 3px;
    inset-inline: var(--title-inset);
    margin: 0;
    overflow: hidden;
    clip-path: inset(100% 0 0);
    opacity: 0;
    pointer-events: none;
    user-select: none;
  }

  .contact-car pre {
    width: max-content;
    margin: 0 auto;
    color: #242424;
    font-family: 'B612 Mono', 'Courier New', monospace;
    font-weight: 400;
    font-size: 1px;
    font-variant-ligatures: none;
    font-kerning: none;
    white-space: pre;
    letter-spacing: ${CAR_LETTER_SPACING}em;
    line-height: ${CAR_LINE_HEIGHT};
  }

  .contact-footer-divider {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: #24242455;
    pointer-events: none;
  }

  #contact::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: #e2dfd8;
    clip-path: polygon(0 0, calc(100% - var(--section-cut)) 0, 100% var(--section-cut), 100% 100%, 0 100%);
    pointer-events: none;
  }

  .contact-label {
    margin: 0;
    color: #191919;
    text-wrap: balance;
  }

  /* ── Tile row ─────────────────────────────────── */
  .contact-tiles-wrapper {
    display: flex;
    align-items: flex-start;
  }

  .contact-tiles {
    display: flex;
    align-items: flex-start;
    gap: 2rem;
    width: 100%;
  }

  .contact-tile {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 1rem;
    text-decoration: none;
  }

  /* Bracket corners */
  .ct-br {
    position: absolute;
    width: 10px;
    height: 10px;
    border-style: solid;
    border-color: #505050;
    transition: border-color 0.25s ease;
  }
  .ct-br-tl { top: 0; left: 0; border-width: 1px 0 0 1px; }
  .ct-br-tr { top: 0; right: 0; border-width: 1px 1px 0 0; }
  .ct-br-bl { bottom: 0; left: 0; border-width: 0 0 1px 1px; }
  .ct-br-br { bottom: 0; right: 0; border-width: 0 1px 1px 0; }

  .contact-tile:hover .ct-br { border-color: #888; }

  /* Tile text */
  .contact-tile-label {
    font-family: var(--font-title);
    font-size: 0.65rem;
    letter-spacing: 0.22em;
    color: #505050;
    text-transform: uppercase;
    margin-bottom: 0.5rem;
  }

  .contact-tile-value {
    font-family: var(--font-title);
    font-size: 0.8rem;
    letter-spacing: 0.08em;
    color: #191919;
    overflow-wrap: anywhere;
    text-transform: uppercase;
    transition: color 0.2s ease;
  }

  .contact-tile:hover .contact-tile-label { color: #555; }
  .contact-tile:hover .contact-tile-value { color: #514d46; }
  .contact-tile:focus-visible { outline: 2px solid #514d46; outline-offset: 4px; }

  @media (max-width: 1024px) {
    .contact-tiles { gap: 1rem; }
    .contact-tile { padding: 0.75rem; }
    .contact-tile-value {
      font-size: clamp(0.65rem, 1.25vw, 0.8rem);
      letter-spacing: 0.04em;
    }
  }

  @media (max-width: 768px) {
    .contact-content { padding-top: 2.5rem; }
    .contact-tiles {
      flex-direction: column;
      align-items: stretch;
    }
    .contact-tile {
      flex: 0 0 auto;
      padding: clamp(0.75rem, 2.4dvh, 1rem);
    }
    .contact-tile-value { font-size: 0.8rem; letter-spacing: 0.08em; }
  }

  @media (max-width: 355px) {
    .contact-label { letter-spacing: normal; }
    .contact-tile-value { font-size: 0.75rem; }
  }

  @media (max-width: 768px) and (max-height: 530px) {
    .contact-content { padding-block: 1rem 0.5rem; }
    .contact-tiles { gap: 0.5rem; }
    .contact-tile { padding: 0.5rem; }
    .contact-tile-label { letter-spacing: 0.08em; }
    .contact-tile-value { font-size: clamp(0.625rem, 2vw, 0.8rem); letter-spacing: 0.025em; }
  }

  @media (min-width: 568px) and (max-width: 768px) and (max-height: 530px) {
    .contact-tiles { flex-direction: row; }
    .contact-tile { flex: 1 1 auto; }
    .contact-tile-value { font-size: 1.65vw; }
  }

  @media (max-width: 567px) and (max-height: 530px) {
    .contact-tile {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .contact-tile-label { margin: 0; }
  }
`;

export default function Contact() {
  const trackRef = useRef(null);
  const endingRef = useRef(null);
  const sectionRef = useRef(null);
  const contentRef = useRef(null);
  const carRef = useRef(null);
  const artRef = useRef(null);
  const viewportRef = useRef(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const ending = endingRef.current;
    const footer = ending.querySelector(".site-footer");
    const section = sectionRef.current;
    const content = contentRef.current;
    const car = carRef.current;
    const art = artRef.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const context = document.createElement("canvas").getContext("2d");
    let metrics;
    let frame = 0;
    let disposed = false;
    let previousProgress = -1;
    let pauseConsumed = false;
    let holdUntil = 0;
    let holdY = 0;
    let previousY = window.scrollY;
    let touchY = null;

    function onNavigate(event) {
      // A direct URL or Jump should go straight to the pinned contact header.
      holdUntil = 0;
      if (event.detail === "contact") pauseConsumed = true;
    }

    function beginPause(y) {
      stopGlide();
      pauseConsumed = true;
      holdY = y;
      holdUntil = performance.now() + 360;
      window.scrollTo({ top: y, behavior: "instant" });
    }

    function stopAtOriginalEnd(event, delta) {
      if (!metrics || preference.matches) return;
      if (delta < 0) {
        holdUntil = 0;
        return;
      }
      if (delta === 0) return;
      if (performance.now() < holdUntil) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      if (pauseConsumed) return;
      const remaining = track.getBoundingClientRect().top + metrics.baseHeight - metrics.viewportHeight;
      // Freeze the whole viewport briefly, without pinning any earlier section.
      if (remaining >= 0 && delta >= remaining && event.cancelable) {
        event.preventDefault();
        beginPause(window.scrollY + remaining);
      }
    }

    function onWheel(event) {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? metrics?.viewportHeight ?? 1 : 1;
      stopAtOriginalEnd(event, event.deltaY * unit);
    }

    function onTouchStart(event) {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
    }

    function onTouchMove(event) {
      if (touchY === null || event.touches.length !== 1) return;
      const nextY = event.touches[0].clientY;
      const delta = touchY - nextY;
      touchY = nextY;
      stopAtOriginalEnd(event, delta);
    }

    function onKeyDown(event) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
          event.target.closest?.('input, textarea, select, button, [contenteditable="true"]')) return;
      const page = metrics?.viewportHeight ?? window.innerHeight;
      const delta = event.key === "ArrowDown" ? 40
        : event.key === "PageDown" || (event.key === " " && !event.shiftKey) ? page * 0.9
        : event.key === "End" ? Infinity
        : ["ArrowUp", "PageUp", "Home"].includes(event.key) || (event.key === " " && event.shiftKey) ? -1 : 0;
      stopAtOriginalEnd(event, delta);
    }

    function update() {
      frame = 0;
      if (!metrics || preference.matches) return;
      const { baseHeight, growth, viewportHeight, revealTravel } = metrics;
      const stopY = window.scrollY + track.getBoundingClientRect().top + baseHeight - viewportHeight;
      // Catch touch inertia and scrollbar/keyboard crossings as well as wheels.
      if (!pauseConsumed && previousY < stopY && window.scrollY >= stopY) {
        if (isJumping()) pauseConsumed = true;
        else beginPause(stopY);
      }
      if (performance.now() < holdUntil && window.scrollY > holdY) {
        window.scrollTo({ top: holdY, behavior: "instant" });
      }
      previousY = window.scrollY;
      const distance = window.scrollY - stopY;
      if (pauseConsumed && distance < -viewportHeight * 0.6) {
        pauseConsumed = false;
      }
      // Contact scrolls normally to its full height before any drawing starts.
      // Only the final reveal has a sticky runway; earlier sections stay put.
      const progress = distance >= growth + revealTravel - 1 ? 1
        : Math.max(0, (distance - growth) / revealTravel);
      if (progress === previousProgress) return;
      previousProgress = progress;
      const eased = 1 - (1 - progress) ** 2;
      const edge = eased * 108;
      const mask = `linear-gradient(to top, #000 ${Math.max(0, edge - 8)}%, transparent ${edge}%)`;
      car.style.clipPath = `inset(${Math.max(0, 100 - edge)}% 0 0)`;
      car.style.maskImage = mask;
      car.style.webkitMaskImage = mask;
      car.style.opacity = `${Math.min(1, eased * 1.2)}`;
    }

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      if (disposed) return;
      const viewportHeight = viewportRef.current.offsetHeight;
      const navHeight = document.querySelector(".site-nav")?.getBoundingClientRect().height ?? 56;
      const fullHeight = Math.max(1, viewportHeight - navHeight);
      const footerHeight = footer.getBoundingClientRect().height;
      const contactHeight = Math.max(1, fullHeight - footerHeight);
      const naturalContentHeight = content.getBoundingClientRect().height;
      const baseContactHeight = Math.min(naturalContentHeight, contactHeight);
      const baseHeight = baseContactHeight + footerHeight;
      context.font = `100px ${getComputedStyle(art).fontFamily}`;
      const glyphWidth = context.measureText("@").width / 100;
      const widthFontSize = car.clientWidth * 0.99 / (CAR_COLUMNS * (glyphWidth + CAR_LETTER_SPACING));
      const carSpace = Math.max(0, contactHeight - baseContactHeight - 16);
      // Fit both axes proportionally instead of making Contact taller than
      // the space below the navbar on short or wide displays.
      const fontSize = Math.min(widthFontSize, carSpace / (CAR_ROWS * CAR_LINE_HEIGHT));
      art.style.fontSize = `${fontSize}px`;
      const growth = fullHeight - baseHeight;
      const revealTravel = Math.max(480, Math.min(900, viewportHeight * 0.9));
      metrics = { baseHeight, growth, viewportHeight, revealTravel };
      previousProgress = -1;
      ending.style.height = `${fullHeight}px`;
      section.style.height = `${contactHeight}px`;
      // Keep links accessible even when zoom or a very short display makes
      // the contact text itself taller than the available page height.
      section.style.overflowY = naturalContentHeight > contactHeight ? "auto" : "visible";

      if (preference.matches) {
        track.style.height = `${fullHeight}px`;
        ending.style.position = "relative";
        ending.style.top = "0px";
        car.style.clipPath = "none";
        car.style.maskImage = "none";
        car.style.webkitMaskImage = "none";
        car.style.opacity = "1";
      } else {
        track.style.height = `${fullHeight + revealTravel}px`;
        ending.style.position = "sticky";
        ending.style.top = `${navHeight}px`;
        update();
      }
    }

    let observedWidth;
    let observedContentHeight;
    let observedViewportHeight;
    let observedFooterHeight;
    const observer = new ResizeObserver(() => {
      const width = track.clientWidth;
      const height = content.getBoundingClientRect().height;
      const viewportHeight = viewportRef.current.offsetHeight;
      const footerHeight = footer.getBoundingClientRect().height;
      if (width !== observedWidth || height !== observedContentHeight || viewportHeight !== observedViewportHeight || footerHeight !== observedFooterHeight) {
        observedWidth = width;
        observedContentHeight = height;
        observedViewportHeight = viewportHeight;
        observedFooterHeight = footerHeight;
        measure();
      }
    });
    observer.observe(track);
    observer.observe(content);
    observer.observe(viewportRef.current);
    observer.observe(footer);
    window.addEventListener("portfolio-navigate", onNavigate);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("resize", measure);
    preference.addEventListener("change", measure);
    measure();
    document.fonts.ready.then(measure);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("portfolio-navigate", onNavigate);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", measure);
      preference.removeEventListener("change", measure);
    };
  }, []);

  return (
    <>
      <style>{CSS}</style>
      <div className="contact-scroll-track" ref={trackRef}>
        <span className="contact-viewport-probe" ref={viewportRef} aria-hidden="true" />
        <div className="contact-ending" ref={endingRef}>
          <section id="contact" ref={sectionRef} aria-labelledby="contact-title">
            <div className="contact-content" ref={contentRef}>
              <h2 id="contact-title" className="contact-label">Get in Touch</h2>
              <div className="contact-tiles-wrapper">
                <div className="contact-tiles">
                  {TILES.map(({ label, value, href }) => (
                    <a key={label} className="contact-tile" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                      <span className="ct-br ct-br-tl" />
                      <span className="ct-br ct-br-tr" />
                      <span className="ct-br ct-br-bl" />
                      <span className="ct-br ct-br-br" />
                      <span className="contact-tile-label">{label}</span>
                      <span className="contact-tile-value">{value}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
            <figure className="contact-car" ref={carRef} aria-hidden="true">
              <pre ref={artRef}>{fsaeCar}</pre>
            </figure>
            <div className="contact-footer-divider" aria-hidden="true" />
          </section>
          <Footer />
        </div>
      </div>
    </>
  );
}
