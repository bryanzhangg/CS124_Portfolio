import { useLayoutEffect, useRef, useState } from "react";
import experience from "../../data/experience";
import ExpandableContent from "../ExpandableContent";
import "./Experience.css";

const visibleExperience = experience.filter(entry => entry.status !== "past");
const pastExperience = experience.filter(entry => entry.status === "past");

export default function Experience() {
  const [expanded, setExpanded] = useState(false);
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const headings = section.querySelectorAll(".experience-role-heading");
    function alignLogos() {
      headings.forEach(heading => {
        if (!heading.offsetHeight) return;
        const entry = heading.closest(".experience-entry");
        const size = Math.max(54, heading.offsetHeight - 14);
        entry.style.setProperty("--entry-logo-size", `${size}px`);
        entry.style.setProperty("--entry-logo-top", `${heading.getBoundingClientRect().top - entry.getBoundingClientRect().top + (heading.offsetHeight - size) / 2}px`);
      });
      const firstEntry = section.querySelector(".experience-entry");
      if (firstEntry) {
        const logoTop = parseFloat(firstEntry.style.getPropertyValue("--entry-logo-top")) || 0;
        section.style.setProperty("--timeline-start", `${logoTop}px`);
      }
      const visibleHeadings = Array.from(headings).filter(heading => heading.offsetHeight && !heading.closest('[inert]'));
      const last = visibleHeadings.at(-1);
      section.style.setProperty("--timeline-control-size", `${Math.max(54, (last?.offsetHeight || 64) - 14)}px`);
    }
    const observer = new ResizeObserver(alignLogos);
    headings.forEach(heading => observer.observe(heading));
    observer.observe(section);
    alignLogos();
    return () => observer.disconnect();
  }, [expanded]);
  const renderEntry = ({ id, period, role, organization, logo, description, highlights = [], tags = [] }, index) => (
    <li key={id} className="experience-entry">
      <div className="experience-date">
        <span className="experience-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <span>{period}</span>
      </div>
      <span className="experience-node" aria-hidden="true">
        {logo && <img src={logo} alt="" loading="lazy" />}
      </span>
      <article className="experience-card">
        <span className="experience-corner experience-corner-tr" aria-hidden="true" />
        <span className="experience-corner experience-corner-bl" aria-hidden="true" />
        <div className="experience-role-heading">
          <span className="experience-organization">{organization}</span>
          <h3>{role}</h3>
        </div>
        {description && <p className="experience-description">{description}</p>}
        {highlights.length > 0 && (
          <ul className="experience-highlights">
            {highlights.map((highlight, i) => <li key={i}>{highlight}</li>)}
          </ul>
        )}
        {tags.length > 0 && (
          <ul className="experience-tags" aria-label="Skills and tools">
            {tags.map((tag, i) => <li key={i}>{tag}</li>)}
          </ul>
        )}
      </article>
    </li>
  );

  return (
    <section id="experience" className="experience-section" aria-labelledby="experience-title" ref={sectionRef}>
      <div className="experience-header">

        <h2 id="experience-title">EXPERIENCE</h2>
        <hr className="experience-divider" />
      </div>

      <ol className="experience-timeline" id="experience-timeline">
        {visibleExperience.map(renderEntry)}
        {pastExperience.length > 0 && (
          <li className="experience-more-entry">
            <ExpandableContent expanded={expanded} id="experience-extra">
              <ol className="experience-extra-list" start={visibleExperience.length + 1}>
                {pastExperience.map((entry, index) => renderEntry(entry, index + visibleExperience.length))}
              </ol>
            </ExpandableContent>
          </li>
        )}
        {pastExperience.length > 0 && (
          <li className={`experience-expand-entry${expanded ? " is-expanded" : ""}`}>
            <button
              className="experience-expand"
              aria-label={expanded ? "Hide past roles" : "Show past roles"}
              title={expanded ? "Show less" : "Show more"}
              aria-expanded={expanded}
              aria-controls="experience-extra"
              onClick={() => setExpanded(value => !value)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d={expanded ? "M12 20V4m-6 6 6-6 6 6" : "M12 4v16m-6-6 6 6 6-6"} />
              </svg>
            </button>
          </li>
        )}
      </ol>
    </section>
  );
}
