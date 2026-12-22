import { useLayoutEffect } from "react";

// Both desktop corners use the original Contact heading and divider proportions.
export default function useSectionNotches() {
  useLayoutEffect(() => {
    const home = document.querySelector(".portfolio-home");
    const divider = home.querySelector(".contact-divider");
    const contact = home.querySelector("#contact");

    function measure() {
      // Align the Contact hairline to a device pixel even at fractional heading sizes.
      const ratio = window.devicePixelRatio || 1;
      const offset = parseFloat(divider.style.getPropertyValue("--divider-pixel-offset")) || 0;
      const top = divider.getBoundingClientRect().top - offset;
      divider.style.setProperty("--divider-pixel-offset", Math.round(top * ratio) / ratio - top + "px");

      const depth = divider.getBoundingClientRect().bottom - contact.getBoundingClientRect().top;
      const base = Math.min(88, Math.max(32, window.innerWidth * 0.06));
      home.style.setProperty("--section-cut", Math.round((base + depth) / 2) + "px");
    }

    const observer = new ResizeObserver(measure);
    observer.observe(contact);
    observer.observe(divider);
    measure();
    return () => observer.disconnect();
  }, []);
}
