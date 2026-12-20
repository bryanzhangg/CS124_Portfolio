import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { featured, number } from "../../data/featured";
import { glassPath } from "../glassPath";
import ProjectArt from "../ProjectArt";
import { mountGallery } from "./gallery";
import "./Projects.css";

function Arrow({ direction }) {
  const previous = direction === -1;
  return (
    <button
      type="button"
      className="bracket-button"
      id={previous ? "prev" : "next"}
      aria-label={previous ? "Previous projects" : "Next projects"}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `scaleX(${direction})` }}>
        <path d="M2 12H22M14 4L22 12L14 20" />
      </svg>
    </button>
  );
}

export default function Projects() {
  const gallery = useRef(null);
  useLayoutEffect(() => mountGallery(gallery.current), []);
  return (
    <div id="projects" ref={gallery} aria-labelledby="projectTitle" role="region">
      <div id="pinned">
        <div className="display">
          <div className="title-rail">
            <h2 id="projectTitle">
              Projects<span aria-hidden="true">Projects</span>
            </h2>
          </div>
          <div
            id="viewport"
            tabIndex={0}
            role="group"
            aria-label="Project gallery. Use the left and right arrow keys to browse."
          >
            <div id="strip">
              {featured.map((project, i) => (
                <Link key={project.slug} to={project.path} className="project">
                  <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
                    <defs>
                      <clipPath id={"cut" + i} clipPathUnits="objectBoundingBox">
                        <path d={glassPath(1)} />
                      </clipPath>
                    </defs>
                  </svg>
                  <span className="glass" style={{ clipPath: `url(#cut${i})` }}>
                    <ProjectArt project={project} />
                  </span>
                  <span className="card-caption">
                    <small>
                      <b aria-hidden="true">{number(i + 1)}</b>
                      {project.category}
                    </small>
                    <strong>{project.name}</strong>
                    <i aria-hidden="true">↗</i>
                  </span>
                  <span className="corners" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="transport">
          <output id="pageNumber" aria-hidden="true">
            01
          </output>
          <input type="range" id="seek" min="0" max="1000" defaultValue="0" aria-label="Gallery position" />
          <span className="total">{number(featured.length)}</span>
          <div className="gallery-controls" role="group" aria-label="Project controls">
            <button
              type="button"
              className="project-filter bracket-button"
              disabled
              aria-label="Filter by category"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 6H22M5 12H19M9 18H15" />
              </svg>
            </button>
            <Arrow direction={-1} />
            <Arrow direction={1} />
          </div>
        </div>
      </div>
    </div>
  );
}
