import { useState } from "react";
import ProjectCard from "../ProjectCard";
import ExpandableContent from "../ExpandableContent";
import projects from "../../data/projects";


const CSS = `
  #projects {
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 3rem 9rem 2.5rem;
    height: auto;
    overflow: visible;
  }

  /* ── Section inner (above stars) ─────────────── */
  .projects-inner {
    position: relative;
    z-index: 1;
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: visible;
  }

  /* ── Section header ───────────────────────────── */
  .projects-label {
    line-height: 1.1;
    flex-shrink: 0;
    font-size: clamp(2.5rem, 5.2vw, 4.7rem);
    font-weight: 700;
    letter-spacing: -0.02em;
    margin: 0;
    color: #e0d8cc;
  }

  .projects-divider {
    height: 1px;
    background: var(--section-divider-dark);
    border: none;
    margin: 1rem 0 1.2rem;
  }

  /* ── 2×2 grid ─────────────────────────────────── */
  .projects-grid {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
    overflow: visible;
  }

  .projects-extra .projects-grid {
    padding-top: 1rem;
  }

  /* Half-width cards; center an unpaired final card without resizing it. */
  .projects-grid > .project-card {
    grid-column: span 2;
    min-width: 0;
  }

  .projects-grid > .project-card:last-child:nth-child(odd) {
    grid-column: 2 / span 2;
  }

  /* ── Card ─────────────────────────────────────── */
  .project-card {
    position: relative;
    display: flex;
    flex-direction: column;
    text-decoration: none;
    background: transparent;
    padding: 4px;
    box-sizing: border-box;
    overflow: visible;
  }

  .project-card:focus-visible { outline: 2px solid #e0d8cc; outline-offset: 4px; }

  .project-card-image {
    flex: 0 0 auto;
    aspect-ratio: 16 / 9;
    position: relative;
    background: #111; /* placeholder until image is set */
    overflow: hidden;
  }

  .project-card-image img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: filter 0.25s ease;
  }

  .project-card-title-box {
    position: absolute;
    bottom: 0.75rem;
    left: 0.75rem;
    max-width: calc(100% - 4rem);
    box-sizing: border-box;
    padding: 0.65rem 0.85rem;
  }

  .project-card-title {
    font-family: var(--font-title);
    font-size: clamp(1rem, 1.35vw, 1.25rem);
    font-weight: 600;
    line-height: 1.3;
    color: #e2dfd8;
    text-shadow: 0 2px 8px rgba(0,0,0,0.7);
    margin: 0;
    letter-spacing: 0.045em;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  .project-card-title-box .pc-br {
    width: 8px;
    height: 8px;
    border-color: rgba(226,223,216,0.6);
  }

  .pc-br {
    position: absolute;
    width: 14px;
    height: 14px;
    border-style: solid;
    border-color: #484848;
    z-index: 2;
    pointer-events: none;
    transition: border-color 0.25s ease, transform 0.25s ease;
  }
  .pc-br-tl { top: 0; left: 0; border-width: 1.5px 0 0 1.5px; }
  .pc-br-tr { top: 0; right: 0; border-width: 1.5px 1.5px 0 0; }
  .pc-br-bl { bottom: 0; left: 0; border-width: 0 0 1.5px 1.5px; }
  .pc-br-br { bottom: 0; right: 0; border-width: 0 1.5px 1.5px 0; }

  .project-card:is(:hover, :focus-visible) > .pc-br { border-color: #e2dfd8; }
  .project-card:is(:hover, :focus-visible) > .pc-br-tl { transform: translate(4px, 4px); }
  .project-card:is(:hover, :focus-visible) > .pc-br-tr { transform: translate(-4px, 4px); }
  .project-card:is(:hover, :focus-visible) > .pc-br-bl { transform: translate(4px, -4px); }
  .project-card:is(:hover, :focus-visible) > .pc-br-br { transform: translate(-4px, -4px); }
  .project-card:is(:hover, :focus-visible) .project-card-image img { filter: brightness(1.08); }

  .project-card-image::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(255,255,255,0.025);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.25s ease;
  }
  .project-card:is(:hover, :focus-visible) .project-card-image::after { opacity: 1; }

  .project-card-arrow {
    position: absolute;
    right: 1rem;
    bottom: 1.4rem;
    width: clamp(1rem, 1.35vw, 1.25rem);
    height: clamp(1rem, 1.35vw, 1.25rem);
    color: #e2dfd8;
    filter: drop-shadow(0 2px 4px #000);
    pointer-events: none;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.25s ease, transform 0.25s ease;
  }

  .project-card:is(:hover, :focus-visible) .project-card-arrow { opacity: 1; transform: translateY(0); }

  @media (hover: none) {
    .project-card-arrow { opacity: 1; transform: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .project-card .pc-br, .project-card-arrow, .project-card-image img, .project-card-image::after { transition: none; }
  }

  /* ── Image placeholder ────────────────────────── */
  .project-card-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .project-card-placeholder-inner {
    position: relative;
    padding: 0.5rem 0.9rem;
  }

  .ph-br {
    position: absolute;
    width: 8px;
    height: 8px;
    border-style: solid;
    border-color: #2e2e2e;
  }
  .ph-br-tl { top: 0; left: 0;  border-width: 1px 0 0 1px; }
  .ph-br-tr { top: 0; right: 0; border-width: 1px 1px 0 0; }
  .ph-br-bl { bottom: 0; left: 0;  border-width: 0 0 1px 1px; }
  .ph-br-br { bottom: 0; right: 0; border-width: 0 1px 1px 0; }

  .project-card-placeholder-text {
    font-family: 'B612 Mono', 'Courier New', monospace;
    font-size: 0.78rem;
    letter-spacing: 0.2em;
    color: #383838;
    text-transform: uppercase;
    user-select: none;
  }

  .projects-more {
    align-self: center;
    margin-top: 1.75rem;
    padding: 0.8rem 1.4rem;
    background: #0d0d0d;
    border: 0;
    color: #e0d8cc;
    font-family: var(--font-title);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    cursor: pointer;
    transition: border-color 0.2s ease, background 0.2s ease;
  }

  .projects-more:hover { border-color: #a19d96; background: #161616; }
  .projects-more:focus-visible { outline: 2px solid #e2dfd8; outline-offset: 4px; }

  @media (prefers-reduced-motion: reduce) {
    .projects-more { transition: none; }
  }

  @media (max-width: 768px) {
    #projects {
      padding: 2.5rem 1.5rem;
      height: auto;
      overflow: visible;
    }
    .projects-inner {
      overflow: visible;
    }
    .projects-grid {
      grid-template-columns: 1fr;
      grid-template-rows: auto;
      overflow: visible;
      gap: 1.5rem;
    }
    .projects-extra .projects-grid {
      padding-top: 1.5rem;
    }
    .projects-grid > .project-card,
    .projects-grid > .project-card:last-child:nth-child(odd) {
      grid-column: 1;
    }
    .project-card-image {
      flex: 0 0 auto;
      aspect-ratio: 16 / 9;
    }
  }
`;

export default function Projects() {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <style>{CSS}</style>
      <section id="projects">
        <div className="projects-inner">

          {/* TODO: update label text if desired */}
          <p className="projects-label">PROJECTS</p>
          <hr className="projects-divider" />

          <div className="projects-grid" id="projects-grid">
            {projects.slice(0, 4).map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
          {projects.length > 4 && (
            <ExpandableContent expanded={expanded} id="projects-extra" className="projects-extra">
              <div className="projects-grid">
                {projects.slice(4).map((project) => (
                  <ProjectCard key={project.slug} project={project} />
                ))}
              </div>
            </ExpandableContent>
          )}
          {projects.length > 4 && (
            <button
              className="projects-more bracket-button"
              aria-expanded={expanded}
              aria-controls="projects-extra"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "View less" : "View more"}
            </button>
          )}
        </div>

      </section>
    </>
  );
}
