import { useLayoutEffect } from "react";

// Each corner reaches the receiving section's divider. Using one measured
// length for both axes preserves the 45-degree angle even with wrapped titles.
export default function useSectionNotches() {
  useLayoutEffect(() => {
    const transitions = [
      { owner: "#experience", section: "#experience", divider: ".experience-header", variable: "--experience-cut" },
      { owner: "#experience", section: "#projects", divider: ".projects-divider", variable: "--experience-exit-cut" },
      { owner: "#contact", section: "#contact", divider: ".contact-divider", variable: "--contact-cut" },
    ].map(config => ({
      ...config,
      owner: document.querySelector(config.owner),
      section: document.querySelector(config.section),
      divider: document.querySelector(config.divider),
    }));

    let disposed = false;
    function measure() {
      if (disposed) return;
      transitions.forEach(({ owner, section, divider, variable }) => {
        if (!owner || !section || !divider) return;
        const depth = divider.getBoundingClientRect().bottom - section.getBoundingClientRect().top;
        owner.style.setProperty(variable, `${Math.max(0, depth)}px`);
      });
    }

    const observer = new ResizeObserver(measure);
    transitions.forEach(({ section, divider }) => {
      if (section) observer.observe(section);
      if (divider) observer.observe(divider);
    });
    window.addEventListener("resize", measure);
    document.fonts.ready.then(measure);
    measure();
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("resize", measure);
      transitions.forEach(({ owner, variable }) => owner?.style.removeProperty(variable));
    };
  }, []);
}
