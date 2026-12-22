import { Fragment, useLayoutEffect, useRef, useState } from "react";
import experience from "../../data/experience";
import { number } from "../../data/featured";
import { clamp, movePage } from "../../scroll";
import SectionTitle from "./SectionTitle";
import "./Experience.css";

function ExperienceSheet({ entry, index, count, selected }) {
  const { id, organization, logo, period, location, description, highlights = [], status } = entry;
  return (
    <article
      className="experience-sheet"
      id={`sheet-${id}`}
      aria-labelledby={`role-${id}`}
      hidden={!selected}
    >
      <div className="sheet-content">
        <header className="sheet-header">
          {logo && <img className="sheet-logo" src={logo} alt={organization} />}
          <div className="sheet-meta">
            <span>{period}</span>
            <span>{location}</span>
          </div>
        </header>
        <ul className="sheet-description">
          {description && <li>{description}</li>}
          {highlights.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <footer className="sheet-footer">
          <span>{status}</span>
          <span>
            {number(index + 1)} / {number(count)}
          </span>
        </footer>
      </div>
    </article>
  );
}

export default function Experience() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const range = useRef({ start: 0, travel: 1 });
  const [active, setActive] = useState(0);
  const count = experience.length;

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    let lastProgress;
    function update() {
      const { start, travel } = range.current;
      const progress = clamp((window.scrollY - start) / travel);
      if (progress === lastProgress) return;
      lastProgress = progress;
      stage.style.setProperty("--fill", progress * 100 + "%");
      setActive(Math.min(count - 1, Math.floor(progress * count)));
    }
    function measure() {
      range.current = {
        start: section.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(stage).top),
        travel: Math.max(1, section.offsetHeight - stage.offsetHeight),
      };
      update();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(stage);
    // The horizontal gallery changes the start of this section as its cards resize.
    observer.observe(section.parentElement);
    window.addEventListener("scroll", update, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [count]);

  function select(index) {
    const { start, travel } = range.current;
    // Land at the center of the chosen interval, without flashing intervening roles.
    movePage(start + ((index + 0.5) / count) * travel, true);
  }

  return (
    <section
      id="experience"
      ref={sectionRef}
      aria-labelledby="experience-title"
      style={{ "--role-count": count }}
    >
      <div className="experience-stage" ref={stageRef}>
        <SectionTitle id="experience-title">Experience</SectionTitle>
        <div className="experience-records">
          {experience.map((entry, index) => (
            <Fragment key={entry.id}>
              <button
                type="button"
                className="experience-card"
                id={`role-${entry.id}`}
                aria-expanded={active === index}
                aria-controls={`sheet-${entry.id}`}
                onClick={() => select(index)}
              >
                <span className="experience-organization">{entry.organization}</span>
                <span className="experience-role">{entry.role}</span>
              </button>
              <ExperienceSheet entry={entry} index={index} count={count} selected={active === index} />
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
