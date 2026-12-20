import Lenis from "lenis";

export const motion = matchMedia("(prefers-reduced-motion: reduce)");
export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
let smooth;
const listeners = new Set();

export function onGlide(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function isJumping() {
  return Boolean(smooth?.isScrolling && smooth.userData?.section);
}

export function stopGlide() {
  if (smooth?.isScrolling === "smooth") smooth.reset();
}

export function movePage(target, immediate = false) {
  const section = typeof target !== "number";
  if (smooth) {
    stopGlide();
    smooth.scrollTo(target, {
      immediate,
      duration: section ? 0.76 : 0.6,
      easing: (t) => 1 - (1 - t) ** 3,
      userData: { section },
    });
  } else {
    const behavior = immediate || motion.matches ? "instant" : "smooth";
    if (section) target.scrollIntoView({ block: "start", behavior });
    else window.scrollTo({ top: target, behavior });
  }
}

export function jumpTo(id, immediate = false) {
  const destination = document.getElementById(id);
  if (!destination) return;
  window.dispatchEvent(new CustomEvent("portfolio-navigate", { detail: id }));
  movePage(destination.closest(".contact-scroll-track") ?? destination, immediate);
  destination.tabIndex = -1;
  destination.focus({ preventScroll: true });
}

// Horizontal trackpad input shares the wheel's target, bounded by the pinned strip.
export function glideGallery(delta, start, end) {
  if (smooth && (smooth.targetScroll - scrollY) * delta < 0) stopGlide();
  const position = clamp((smooth?.targetScroll ?? scrollY) + delta, start, end);
  if (smooth) smooth.scrollTo(position, { programmatic: false, lerp: 0.125 });
  else movePage(position, true);
}

export function setupScroll() {
  const configure = () => {
    smooth?.destroy();
    smooth = null;
    if (motion.matches) return;
    smooth = new Lenis({
      autoRaf: true,
      lerp: 0.125,
      smoothWheel: true,
      smoothKeyboard: true,
      syncTouch: false,
      allowNestedScroll: true,
      virtualScroll({ event, deltaX, deltaY }) {
        if (event.defaultPrevented || event.ctrlKey || Math.abs(deltaX) > Math.abs(deltaY)) return false;
        if (event.type === "wheel" && (smooth.targetScroll - smooth.animatedScroll) * deltaY < 0) stopGlide();
      },
    });
    smooth.on("scroll", (state) => {
      if (state.isScrolling === "smooth") listeners.forEach((render) => render());
    });
  };
  const key = (event) => {
    if (event.key === "Tab" || event.key === "Escape") stopGlide();
  };
  window.addEventListener("pointerdown", stopGlide, true);
  window.addEventListener("keydown", key);
  motion.addEventListener("change", configure);
  configure();
  return () => {
    window.removeEventListener("pointerdown", stopGlide, true);
    window.removeEventListener("keydown", key);
    motion.removeEventListener("change", configure);
    smooth?.destroy();
    smooth = null;
  };
}
