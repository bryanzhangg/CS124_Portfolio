import { useLayoutEffect } from "react";

// Blend the original responsive corner size with the receiving divider's
// depth. One length for both axes preserves the 45-degree angle.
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
    const horizontalDividers = Array.from(document.querySelectorAll(".experience-divider, .contact-divider"));
    function measure() {
      if (disposed) return;
      // Fractional heading heights can put an otherwise identical 1px rule
      // between device pixels, spreading its color across two faint rows.
      const ratio = window.devicePixelRatio || 1;
      horizontalDividers.forEach(divider => {
        const previousOffset = parseFloat(divider.style.getPropertyValue("--divider-pixel-offset")) || 0;
        const top = divider.getBoundingClientRect().top - previousOffset;
        const offset = Math.round(top * ratio) / ratio - top;
        divider.style.setProperty("--divider-pixel-offset", `${offset}px`);
      });
      transitions.forEach(({ owner, section, divider, variable }) => {
        if (!owner || !section || !divider) return;
        const depth = divider.getBoundingClientRect().bottom - section.getBoundingClientRect().top;
        const originalSize = Math.min(88, Math.max(32, window.innerWidth * 0.06));
        const size = (originalSize + Math.max(0, depth)) / 2;
        owner.style.setProperty(variable, `${size}px`);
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
      horizontalDividers.forEach(divider => divider.style.removeProperty("--divider-pixel-offset"));
    };
  }, []);
}
