import { useState, useEffect, useRef, useLayoutEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { sections } from "../data/featured";
import { jumpTo, clamp } from "../scroll";

const CSS = `
  .site-nav {
    position: fixed;
    top: 0; left: 0; right: 0;
    z-index: 100;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.85rem 0 1.5rem;
    background: linear-gradient(180deg, #141414 0%, #0e0e0e 100%);
    border-bottom: 0;
    font-family: var(--font-title);
    font-weight: 500;
    font-size: clamp(0.75rem, 1.6vw, 1rem);
    height: var(--nav-height);
    letter-spacing: 0.04em;
    color: #d4cfc6;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
  }

  .nav-progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background: var(--accent);
    transform: scaleX(0);
    transform-origin: left;
    pointer-events: none;
  }

  .nav-left {
    position: relative;
    display: flex;
    align-items: center;
    padding: 0.125rem 0.65rem 0.125rem 0;
    text-decoration: none;
    color: inherit;
    cursor: pointer;
    transition: color 140ms ease-out;
  }

  .nav-initials {
    font-family: inherit;
    font-weight: 500;
    font-size: 2.5rem;
    letter-spacing: -0.035em;
    line-height: 1;
    color: inherit;
    display: inline-flex;
    align-items: baseline;
    transform: skewX(-8deg);
  }

  .nav-initials-separator {
    display: inline-block;
    width: 0.4em;
    height: 0.08em;
    margin: 0 0.06em;
    background: currentColor;
    transform: translateY(0.08em);
  }

  /* ── Desktop nav links ─────────────────────────── */
  .nav-links {
    display: flex;
    align-items: center;
    gap: 1rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .nav-links a,
  .nav-mobile-links a {
    position: relative;
    display: inline-block;
    padding: 0.5rem 0.65rem;
    text-decoration: none;
    color: inherit;
    white-space: nowrap;
    transition: color 140ms ease-out;
  }

  .nav-links a::before,
  .nav-mobile-links a::before,
  .nav-hamburger::before {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      linear-gradient(currentColor, currentColor) top left / 6px 1px no-repeat,
      linear-gradient(currentColor, currentColor) top left / 1px 6px no-repeat,
      linear-gradient(currentColor, currentColor) top right / 6px 1px no-repeat,
      linear-gradient(currentColor, currentColor) top right / 1px 6px no-repeat,
      linear-gradient(currentColor, currentColor) bottom left / 6px 1px no-repeat,
      linear-gradient(currentColor, currentColor) bottom left / 1px 6px no-repeat,
      linear-gradient(currentColor, currentColor) bottom right / 6px 1px no-repeat,
      linear-gradient(currentColor, currentColor) bottom right / 1px 6px no-repeat;
    opacity: 0;
    transform: scale(1.12, 1.2);
    transition: opacity 140ms ease-out, transform 140ms ease-out;
  }

  .nav-left:is(:hover, :focus-visible),
  .nav-links a:is(:hover, :focus-visible),
  .nav-mobile-links a:is(:hover, :focus-visible),
  .nav-hamburger:is(:hover, :focus-visible) {
    color: #eeeae3;
  }

  .nav-links a:is(:hover, :focus-visible)::before,
  .nav-mobile-links a:is(:hover, :focus-visible)::before,
  .nav-hamburger:is(:hover, :focus-visible)::before {
    opacity: 1;
    transform: scale(1);
  }

  /* ── Hamburger button (hidden on desktop) ──────── */
  .nav-hamburger {
    position: relative;
    display: none;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    background: none;
    border: none;
    padding: 0.4rem;
    cursor: pointer;
    color: #d4cfc6;
    flex-shrink: 0;
    transition: color 140ms ease-out;
  }

  .nav-hamburger span {
    display: block;
    width: 20px;
    height: 1.5px;
    background: currentColor;
    transition: transform 0.22s ease, opacity 0.18s ease;
    transform-origin: center;
  }

  .nav-hamburger.open span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); }
  .nav-hamburger.open span:nth-child(2) { opacity: 0; transform: scaleX(0); }
  .nav-hamburger.open span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); }

  /* ── Mobile dropdown ───────────────────────────── */
  .nav-mobile-menu {
    display: none;
    position: fixed;
    top: var(--nav-height);
    left: 0; right: 0;
    border-top: 1px solid #333;
    padding: 1.2rem 1rem 1.4rem;
    z-index: 99;
    opacity: 0;
    visibility: hidden;
    transform: translateY(-6px);
    transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s;
    font-family: var(--font-title);
    font-weight: 500;
    letter-spacing: 0.04em;
    color: #d4cfc6;
  }

  .nav-mobile-menu.open {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
  }

  .nav-mobile-links {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
  }

  .nav-mobile-links a {
    font-size: 0.85rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .nav-left,
    .nav-links a,
    .nav-mobile-links a,
    .nav-hamburger,
    .nav-links a::before,
    .nav-mobile-links a::before,
    .nav-hamburger::before {
      transition: none;
    }
  }

  /* ── Mobile overrides ──────────────────────────── */
  @media (max-width: 820px) {
    .site-nav, .nav-mobile-menu {
      background: #111;
    }
    .site-nav {
      padding: 0 0.6rem 0 1rem;
    }
    .nav-links {
      display: none;
    }
    .nav-hamburger {
      display: flex;
    }
    .nav-mobile-menu {
      display: block;
    }
  }
`;

export default function Navbar() {
  const { pathname } = useLocation();
  const onHome = pathname === "/";
  const bar = useRef(null);
  useLayoutEffect(() => {
    function update() {
      const distance = document.documentElement.scrollHeight - innerHeight;
      bar.current.style.transform = `scaleX(${distance > 0 ? clamp(scrollY / distance) : 0})`;
    }
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    function close() {
      setMenuOpen(false);
    }
    window.addEventListener("scroll", close, { passive: true, once: true });
    return () => window.removeEventListener("scroll", close);
  }, [menuOpen]);

  function handleClick(e, id) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (onHome && id !== "tldr") {
      e.preventDefault();
      jumpTo(id);
    }
    setMenuOpen(false);
  }

  const links = sections.map((label) => {
    const id = label.toLowerCase();
    return (
      <li key={id}>
        <Link
          to={id === "tldr" ? "/tldr" : "/#" + id}
          aria-current={id === "tldr" && pathname === "/tldr" ? "page" : undefined}
          onClick={(e) => handleClick(e, id)}
        >
          {label.toUpperCase()}
        </Link>
      </li>
    );
  });

  return (
    <>
      <style>{CSS}</style>
      <nav className="site-nav">
        <span className="nav-progress" ref={bar} aria-hidden="true" />
        <Link
          className="nav-left"
          to="/"
          aria-label="Bryan Zhang — home"
          onClick={(e) => handleClick(e, "hardware")}
        >
          <span className="nav-initials" aria-hidden="true">
            B<span className="nav-initials-separator" />Z
          </span>
        </Link>

        <ul className="nav-links">{links}</ul>

        <button
          className={`nav-hamburger${menuOpen ? " open" : ""}`}
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-links"
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      <div id="mobile-links" inert={!menuOpen} className={`nav-mobile-menu${menuOpen ? " open" : ""}`}>
        <ul className="nav-mobile-links">{links}</ul>
      </div>
    </>
  );
}
