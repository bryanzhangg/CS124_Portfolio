import { clamp, motion, movePage, glideGallery, onGlide } from "../../scroll";
import { number as num } from "../../data/featured";
import { glassPath } from "../glassPath";

// A CSS pixel of sideways travel takes 1.45 pixels of vertical scrolling.
// The slider, arrow buttons and direct links use the same conversion.
const pace = 1.45;
export function mountGallery(gallery) {
  const $ = (id) => gallery.querySelector("#" + id);
  const nav = document.querySelector(".site-nav");
  const home = gallery.closest(".portfolio-home");
  const titles = home.querySelectorAll(".section-title");
  const strip = $("strip"),
    pinned = $("pinned"),
    view = $("viewport");
  const narrow = matchMedia("(max-width:800px),(max-aspect-ratio:10/11)");
  const seek = $("seek"),
    prev = $("prev"),
    next = $("next");

  const controller = new AbortController();
  const listen = (node, type, fn, options) =>
    node.addEventListener(type, fn, { ...options, signal: controller.signal });
  const outlineGlass = (path, strength) => path.setAttribute("d", glassPath(strength));
  let travel = 0,
    offset = 0,
    pinTop = 0,
    stops = [],
    compact = false,
    stats = [],
    scheduled = 0,
    activeFill = 0,
    enterTime = 0;
  const curveMs = 300;

  const cards = Array.from(strip.children);
  cards.forEach((b, i) => {
    b.cut = b.querySelector("path");
    b.flat = 0;
    b.edge = 0;
    outlineGlass(b.cut, 1);
    function select(on) {
      if (on === b.classList.contains("on")) return;
      b.classList.toggle("on", on);
      const start = performance.now(),
        before = b.flat;
      cancelAnimationFrame(b.tween);
      function tick(t) {
        const k = motion.matches ? 1 : 1 - Math.pow(1 - clamp((t - start) / curveMs), 3);
        b.flat = before + (Number(on) - before) * k;
        outlineGlass(b.cut, (1 - b.flat) * (0.77 + b.edge * 0.55));
        if (k < 1) b.tween = requestAnimationFrame(tick);
      }
      tick(start);
    }
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse" && !scrolling) select(true);
    };
    b.onpointermove = (e) => {
      if (e.pointerType === "mouse" && !scrolling) select(true);
    };
    b.onpointerdown = (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") select(true);
    };
    b.onpointercancel = () => select(false);
    b.onpointerleave = () => {
      if (!b.matches(":focus-visible")) select(false);
    };
    b.onfocus = () => {
      if (!b.matches(":focus-visible")) return;
      select(true);
      const item = stats[i];
      if (item && (item.left < offset || item.left + item.w > offset + view.clientWidth))
        toOffset(item.left - (compact ? innerWidth * 0.06 : 19), true);
    };
    b.onblur = () => select(false);

    b.unselect = () => select(false);
  });
  let scrolling = false,
    still;
  function scrolled() {
    if (!scrolling) {
      scrolling = true;
      cards.forEach((b) => {
        if (!b.matches(":focus-visible")) b.unselect();
      });
    }
    clearTimeout(still);
    still = setTimeout(() => {
      scrolling = false;
    }, 110);
    queue();
  }
  function queue() {
    if (!scheduled) scheduled = requestAnimationFrame(paintGallery);
  }
  function paintGallery(t) {
    scheduled = 0;
    const vw = view.clientWidth,
      inFrame = gallery.getBoundingClientRect().top < innerHeight * 0.79;
    offset = clamp(compact ? view.scrollLeft : (scrollY - pinTop) / pace, 0, travel);
    if (!compact) strip.style.transform = "translate3d(" + -offset + "px,0,0)";
    const f = offset / (travel || 1);
    seek.value = Math.round(f * 1000);
    seek.style.setProperty("--progress", 100 * f + "%");
    prev.disabled = offset < 2;
    next.disabled = offset > travel - 2;
    view.style.maskImage =
      "linear-gradient(90deg,transparent,black " +
      Math.min(offset * 0.35, 32) +
      "px,black calc(100% - " +
      Math.min((travel - offset) * 0.4, 48) +
      "px),transparent)";
    cards[2].style.setProperty("--aircraft-x", 49 - 13 * clamp((offset - stats[2].left + 60) / 200) + "%");
    cards[2].style.setProperty("--avoid", (compact ? 0 : Math.max(0, offset - stats[2].left + 24)) + "px");
    if (inFrame && !enterTime) enterTime = t;
    if (!inFrame && enterTime) {
      enterTime = 0;
      activeFill = 0;
    }
    if (inFrame) activeFill = motion.matches ? 1 : 1 - Math.pow(1 - clamp((t - enterTime) / 680), 3);
    const fill = 0.127 * activeFill + f * 0.873;
    pinned.style.setProperty("--fill", fill * 100 + "%");
    if (inFrame && activeFill < 1) queue();
    let leading = 1;
    stats.forEach(({ left, w }, i) => {
      const b = cards[i],
        x = left - offset;
      if (x + w * 0.68 < 0) leading = i + 2;
      const dist = clamp((Math.abs((x + w / 2) / vw - 0.5) - 0.19) / 0.37);
      const edge = motion.matches ? 0 : dist * dist * (3 - 2 * dist);
      if (Math.abs(edge - b.edge) > 0.002 || !b.drawn) {
        b.drawn = true;
        b.edge = edge;
        b.style.setProperty("--edge", edge);
        outlineGlass(b.cut, (1 - b.flat) * (0.77 + edge * 0.55));
      }
    });
    const number = num(f > 0.995 ? cards.length : Math.min(cards.length, leading));
    if ($("pageNumber").textContent !== number) $("pageNumber").textContent = number;
  }
  function measure() {
    compact = narrow.matches;
    const w = pinned.clientWidth,
      h = pinned.clientHeight,
      area = view.clientWidth - 19;
    const height = compact
      ? Math.max(144, Math.min(h * 0.72, w * 1.46, h - 137))
      : Math.max(190, Math.min(0.77 * h, area * 0.467, h - 105));
    pinned.style.setProperty("--height", height + "px");
    if (!compact) {
      const first = Math.max(area * 0.335, height * 0.754),
        feature = Math.max(area * 0.505, height * 1.155);
      const third = Math.max(area * 0.231, height * 0.494);
      pinned.style.setProperty("--first", first + "px");
      pinned.style.setProperty("--feature", feature + "px");
      pinned.style.setProperty("--third", third + "px");
      // Size both vertical headings from the gallery, allowing the longer title to fit the viewport.
      home.style.setProperty("--section-label", "100px");
      const longest = Math.max(...Array.from(titles, (title) => title.offsetWidth));
      const label = Math.min((height * 100) / $("projectTitle").offsetWidth, (h * 94) / longest, w * 0.09);
      home.style.setProperty("--section-label", label + "px");
      view.scrollLeft = 0;
    } else strip.style.transform = "none";
    stats = cards.map((b) => ({ left: b.offsetLeft, w: b.offsetWidth }));
    travel = Math.max(
      0,
      compact
        ? view.scrollWidth - view.clientWidth
        : strip.offsetWidth - view.clientWidth + Math.max(27, w * 0.038),
    );
    gallery.style.height = pinned.clientHeight + (compact ? 0 : travel * pace) + "px";
    pinTop = gallery.getBoundingClientRect().top + scrollY - nav.offsetHeight;
    stops = compact
      ? [0, stats[2].left - stats[0].left, travel]
      : [0, Math.min(stats[2].left - 19, travel * 0.59), travel];
    queue();
  }
  function toOffset(target, immediate = false) {
    const pos = clamp(target, 0, travel),
      behavior = immediate || motion.matches ? "instant" : "smooth";
    if (compact) view.scrollTo({ left: pos, behavior });
    else movePage(pinTop + pos * pace, immediate);
  }
  function stepPage(d) {
    const choices = d > 0 ? stops.slice() : stops.slice().reverse();
    const target = choices.find((t) => d * (t - offset) > 3);
    if (target !== undefined) toOffset(target);
  }

  listen(prev, "click", () => stepPage(-1));
  listen(next, "click", () => stepPage(1));
  listen(seek, "input", () => toOffset((+seek.value * travel) / 1000, true));
  listen(view, "keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      stepPage(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  listen(
    view,
    "wheel",
    (e) => {
      const delta = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
      if (compact || e.ctrlKey || !delta || (!e.shiftKey && Math.abs(delta) < Math.abs(e.deltaY))) return;
      if (scrollY < pinTop - 1 || scrollY > pinTop + travel * pace + 1) return;
      e.preventDefault();
      glideGallery(delta, pinTop, pinTop + travel * pace);
    },
    { passive: false },
  );
  listen(window, "scroll", scrolled, { passive: true });
  listen(view, "scroll", scrolled, { passive: true });
  listen(motion, "change", queue);
  const unsubscribe = onGlide(() => {
    if (compact || offset === clamp((scrollY - pinTop) / pace, 0, travel)) return;
    cancelAnimationFrame(scheduled);
    paintGallery(performance.now());
  });
  const observer = new ResizeObserver(measure);
  observer.observe(pinned);
  document.fonts.ready.then(() => {
    if (!controller.signal.aborted) measure();
  });
  measure();
  return () => {
    controller.abort();
    observer.disconnect();
    unsubscribe();
    cancelAnimationFrame(scheduled);
    clearTimeout(still);
    cards.forEach((b) => {
      cancelAnimationFrame(b.tween);
      b.onpointerenter =
        b.onpointermove =
        b.onpointerdown =
        b.onpointercancel =
        b.onpointerleave =
        b.onfocus =
        b.onblur =
          null;
    });
  };
}
