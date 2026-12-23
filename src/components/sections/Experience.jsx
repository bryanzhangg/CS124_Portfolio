import { Fragment, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import experience from "../../data/experience";
import { number } from "../../data/featured";
import { clamp, motion, movePage } from "../../scroll";
import SectionTitle from "./SectionTitle";
import "./Experience.css";

const narrowLayout = matchMedia("(max-width: 800px), (max-aspect-ratio: 10/11)");

function subscribeToLayout(update) {
  narrowLayout.addEventListener("change", update);
  return () => narrowLayout.removeEventListener("change", update);
}

function ExperienceTabs({ active, select }) {
  const stripRef = useRef(null);

  useLayoutEffect(() => {
    const strip = stripRef.current;
    const tab = strip.children[active];
    function updateEdges() {
      strip.toggleAttribute("data-left", strip.scrollLeft > 1);
      strip.toggleAttribute("data-right", strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1);
    }
    function centerTab() {
      // Only move the strip. scrollIntoView would also move the pinned page.
      strip.scrollTo({
        left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2,
        behavior: motion.matches ? "instant" : "smooth",
      });
      updateEdges();
    }
    centerTab();
    strip.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", centerTab);
    return () => {
      strip.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", centerTab);
    };
  }, [active]);

  function navigate(event, index) {
    const count = experience.length;
    const next = {
      ArrowLeft: (index + count - 1) % count,
      ArrowRight: (index + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    stripRef.current.children[next].focus({ preventScroll: true });
    select(next);
  }

  return (
    <div className="experience-tabs" role="tablist" aria-label="Employers" ref={stripRef}>
      {experience.map(({ id, organization, logo }, index) => (
        <button
          type="button"
          className="experience-tab bracket-button"
          key={id}
          id={`role-${id}`}
          role="tab"
          aria-label={organization}
          aria-selected={active === index}
          aria-controls={`sheet-${id}`}
          tabIndex={active === index ? 0 : -1}
          onClick={() => select(index)}
          onKeyDown={(event) => navigate(event, index)}
        >
          {logo ? <img src={logo} alt="" /> : organization.slice(0, 2)}
        </button>
      ))}
    </div>
  );
}

function ExperienceSheet({ entry, index, count, selected, previous, narrow }) {
  const {
    id,
    organization,
    role,
    logo,
    period,
    location,
    description,
    highlights = [],
    tags,
    status,
  } = entry;
  return (
    <article
      className="experience-sheet"
      id={`sheet-${id}`}
      role={narrow ? "tabpanel" : undefined}
      aria-labelledby={`role-${id}`}
      hidden={!selected}
    >
      <div className="sheet-content" tabIndex={narrow ? 0 : undefined}>
        <div className="sheet-copy">
          <header className="sheet-header">
            {narrow ? (
              <>
                <h3 className="experience-organization">{organization}</h3>
                <p className="experience-role">{role}</p>
              </>
            ) : (
              logo && <img className="sheet-logo" src={logo} alt={organization} />
            )}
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
          {tags?.length > 0 && (
            <div className="sheet-tools">
              <strong>Tools</strong>
              <span>{tags.join(" / ")}</span>
            </div>
          )}
        </div>
        <footer className="sheet-footer">
          <span>{status}</span>
          <span className="sheet-counter">
            <span className="sheet-digit" data-previous={number(previous + 1)}>
              {number(index + 1)}
            </span>
            {" / "}
            {number(count)}
          </span>
        </footer>
      </div>
    </article>
  );
}

export default function Experience() {
  const narrow = useSyncExternalStore(subscribeToLayout, () => narrowLayout.matches);
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const range = useRef({ start: 0, travel: 1 });
  const [{ active, previous }, setSelection] = useState({ active: 0, previous: 0 });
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
      const next = Math.min(count - 1, Math.floor(progress * count));
      setSelection((current) =>
        next === current.active ? current : { previous: current.active, active: next },
      );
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
        <div
          className="experience-records"
          style={{ "--from-row": previous - active }}
          data-direction={active < previous ? "up" : "down"}
        >
          {narrow && <ExperienceTabs active={active} select={select} />}
          {experience.map((entry, index) => (
            <Fragment key={entry.id}>
              {!narrow && (
                <button
                  type="button"
                  className="experience-card"
                  id={`role-${entry.id}`}
                  aria-expanded={active === index}
                  aria-controls={`sheet-${entry.id}`}
                  onClick={() => select(index)}
                >
                  <span className="experience-index" aria-hidden="true">
                    {number(index + 1)}
                    {active === index && <span className="experience-cursor bracket-button" />}
                  </span>
                  <span className="experience-label">
                    <span className="experience-organization">{entry.organization}</span>
                    <span className="experience-role">{entry.role}</span>
                  </span>
                </button>
              )}
              <ExperienceSheet
                entry={entry}
                narrow={narrow}
                index={index}
                count={count}
                selected={active === index}
                previous={previous}
              />
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
