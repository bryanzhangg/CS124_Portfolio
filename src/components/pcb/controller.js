import { featured as work } from "../../data/featured";
import roles from "../../data/experience";
import { clamp, motion } from "../../scroll";
import { portraitMode } from "./silk";
import { design } from "./layout";
import { boardSize, createScene, flatScene } from "./scene";

// Only the model, projected controls and morph use the frame loop.
// React owns the section links and the content of each slide.
export function mountBoard(root, showSlide, onReady, prepared) {
  const $ = (id) => root.querySelector("#" + id);
  const host = $("mount"),
    scope = $("scope"),
    markers = Array.from(host.querySelectorAll(".hot"));
  const controller = new AbortController();
  const listen = (node, type, fn, options) =>
    node.addEventListener(type, fn, { ...options, signal: controller.signal });
  let ready = false;
  let pcb,
    layout,
    active = null,
    slide = 0,
    paused = false,
    cycle = 0,
    linger = 0,
    hoverTimer = 0,
    suppress = false;
  const countOf = (g) => (g === 0 ? work.length : g === 1 ? roles.length : 1);
  const pause = () => {
    clearTimeout(cycle);
    paused = true;
  };
  function cycleSoon() {
    clearTimeout(cycle);
    if (active && countOf(active.g) > 1 && !paused && !document.hidden)
      cycle = setTimeout(() => setSlide(slide + 1), 4300);
  }
  function manual(index) {
    if (!active || countOf(active.g) < 2) return;
    pause();
    setSlide(index);
  }

  listen($("prevSlide"), "click", () => manual(slide - 1));
  listen($("nextSlide"), "click", () => manual(slide + 1));
  function setSlide(index, animate = true) {
    if (!active) return;
    const g = active.g,
      n = countOf(g);
    slide = (index + n) % n;
    showSlide({ group: g, index: slide });
    const picture = $("picture");
    if (animate && !motion.matches) {
      picture.getAnimations().forEach((a) => a.cancel());
      picture.animate([{ opacity: 0.24 }, { opacity: 1 }], { duration: 230, easing: "ease-out" });
    }
    pcb.illuminate({ g, i: slide });
    cycleSoon();
  }
  function cancelExit() {
    clearTimeout(linger);
    clearTimeout(hoverTimer);
  }
  // Leave the interactive area stationary. The visible frame tracks the live
  // projected component so reversing midway also lands on a tilting board.
  const chassis = scope.querySelector(".chassis"),
    frame = $("morph"),
    jump = $("jump");
  const cross = frame.querySelector(".plus"),
    glass = scope.querySelector(".tube");
  let source = null,
    amount = 0,
    animation = 0;
  function drawMorph(t) {
    const m = source.getBoundingClientRect(),
      box = scope.getBoundingClientRect();
    const w = box.width,
      h = chassis.offsetHeight;
    const phase = clamp(t / 0.88),
      p = phase * phase * (3 - 2 * phase);
    const x = (m.left - box.left) * (1 - p),
      y = (m.top - box.top) * (1 - p);
    const width = m.width + (w - m.width) * p,
      height = m.height + (h - m.height) * p;
    const shift = "translate3d(" + x + "px," + y + "px,0)";
    Object.assign(frame.style, { transform: shift, width: width + "px", height: height + "px" });
    frame.style.setProperty("--cross", m.width / 2 + "px");
    scope.style.setProperty("--shade", clamp((t - 0.35) / 0.5));
    frame.style.setProperty("--silver", clamp(t / 0.3) * 100 + "%");
    frame.style.opacity = 1 - clamp((t - 0.79) / 0.21) * 0.45;
    cross.style.opacity = 1 - clamp(t / 0.21);
    chassis.style.transform = t === 1 ? "none" : shift + " scale(" + width / w + "," + height / h + ")";
    chassis.style.opacity = clamp((t - 0.07) / 0.3);
    glass.style.opacity = $("rail").style.opacity = clamp((t - 0.39) / 0.44);
    const reveal = clamp((t - 0.72) / 0.28);
    jump.style.opacity = reveal;
    jump.style.transform = "translateY(" + (-6 + 6 * reveal) + "px)";
  }
  function retire() {
    cancelAnimationFrame(animation);
    source?.classList.remove("unfolded");
    source = null;
    amount = 0;
    scope.hidden = true;
    host.style.transform = "";
  }
  function morph(open) {
    cancelAnimationFrame(animation);
    const from = amount,
      to = open ? 1 : 0,
      start = performance.now();
    const duration = motion.matches ? 0 : Math.abs(to - from) * (open ? 340 : 265);
    function paint(now) {
      const t = duration ? clamp((now - start) / duration) : 1;
      amount = from + (to - from) * t;
      drawMorph(amount);
      if (t < 1) animation = requestAnimationFrame(paint);
      else if (!open) retire();
    }
    paint(start);
  }
  function fold(animated = true, restore = false) {
    cancelExit();
    clearTimeout(cycle);
    if (!active) {
      if (!animated && source) retire();
      return;
    }
    const old = source;
    active = null;
    old.setAttribute("aria-expanded", "false");
    pcb.illuminate(null);
    scope.style.pointerEvents = "none";
    scope.inert = true;
    if (animated) morph(false);
    else retire();
    if (restore) {
      suppress = true;
      old.focus({ preventScroll: true });
      suppress = false;
    }
  }
  function delayedFold(e) {
    // Repositioning a keyboard-opened scope can fire pointerleave at the old location.
    if (e.pointerType !== "mouse" || active?.via === "keyboard") return;
    cancelExit();
    if (active) linger = setTimeout(() => fold(), 175);
  }
  function placeScope(g) {
    const r = root.getBoundingClientRect(),
      b = markers[g].getBoundingClientRect();
    const x = b.left + b.width / 2 - r.left,
      y = b.top + b.height / 2 - r.top;
    const above = g >= 3,
      gap = b.height / 2 + 10;
    const room = (above ? y : r.height - y) - gap - 11;
    const maxWidth = clamp(boardSize(r.width, r.height, layout.portrait).width * 0.296, 277, 394);
    const minWidth = layout.portrait ? clamp(r.width * 0.64, 216, 264) : 216;
    const width = Math.min(
      maxWidth,
      r.width - 24,
      Math.max(Math.min(minWidth, (r.height - 78) / 0.64), (room - 50) / 0.64),
    );
    scope.style.width = Math.floor(width) + "px";
    const h = scope.offsetHeight;
    // Leave the corresponding row of test pads visible beside the display.
    const bias = layout.portrait ? 0 : [0.16, -0.056, 0, -0.22, 0][g];
    const left = clamp(x - width * (0.5 - bias), 12, r.width - width - 12);
    const natural = y + (above ? -h - gap : gap);
    const top = clamp(natural, 9, r.height - h - 9);
    // On compact portrait screens the power stage sits low on the board.
    // Make room for the screen underneath it while keeping its key visible.
    if (Math.abs(top - natural) > 1) host.style.transform = "translateY(" + (top - natural) + "px)";
    Object.assign(scope.style, { left: Math.round(left) + "px", top: Math.round(top) + "px" });
  }
  function expand(g, via) {
    if (root.inert || document.querySelector(".nav-mobile-menu.open")) return;
    cancelExit();
    if (active?.g === g) return;
    const reversing = source === markers[g];
    if (!reversing) fold(false);
    active = { g, via };
    paused = motion.matches;
    source = markers[g];
    source.setAttribute("aria-expanded", "true");
    source.classList.add("unfolded");
    scope.dataset.group = g;
    scope.hidden = false;
    scope.inert = false;
    scope.style.pointerEvents = "auto";
    if (reversing) {
      pcb.illuminate({ g, i: slide });
      cycleSoon();
    } else {
      setSlide(0, false);
      placeScope(g);
    }
    morph(true);
  }
  function trackMarkers() {
    if (!pcb || !markers.length) return;
    if (!ready) {
      ready = true;
      onReady();
    }
    const box = host.getBoundingClientRect();
    const positions = layout.labels.map((l) => pcb.position(l.bx, l.by, l.z));
    positions.forEach(([u, v], i) => {
      markers[i].style.transform =
        "translate3d(" + (u - box.left) + "px," + (v - box.top) + "px,0) translate(-50%,-50%)";
    });
  }
  function controls() {
    markers.forEach((button, g) => {
      listen(button, "pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        cancelExit();
        if (active?.g === g) active.via = "pointer";
        else hoverTimer = setTimeout(() => expand(g, "pointer"), 65);
      });
      listen(button, "pointerleave", delayedFold);
      listen(button, "focus", () => {
        if (!suppress && button.matches(":focus-visible")) expand(g, "keyboard");
      });
      listen(button, "click", (e) => {
        if (e.pointerType === "touch" && active?.g === g && active.via === "touch") {
          fold();
          return;
        }
        expand(g, e.detail === 0 ? "keyboard" : e.pointerType);
        if (e.detail === 0) $("crt").focus({ preventScroll: true });
      });
    });
  }
  listen(host, "pointermove", (e) => {
    if (e.pointerType !== "mouse" || root.inert || !pcb) return;
    const b = host.getBoundingClientRect();
    pcb.tilt(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1);
  });
  listen(root, "pointerleave", (e) => {
    if (e.pointerType === "mouse") {
      pcb?.tilt(0, 0);
      delayedFold(e);
    }
  });
  listen(document, "pointerdown", (e) => {
    if (!e.target.closest("#scope,.hot")) fold();
  });
  listen(scope, "pointerenter", (e) => {
    cancelExit();
    if (active && e.pointerType === "mouse") active.via = "pointer";
  });
  listen(scope, "pointerleave", delayedFold);
  listen(scope, "focusin", cancelExit);
  listen(root, "focusout", (e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) fold();
  });

  let touchX = null;
  listen(
    $("crt"),
    "touchstart",
    (e) => {
      touchX = e.touches[0].clientX;
    },
    { passive: true },
  );
  listen(
    $("crt"),
    "touchend",
    (e) => {
      if (touchX === null || !active || active.g > 1) return;
      const delta = e.changedTouches[0].clientX - touchX;
      if (Math.abs(delta) > 34) {
        e.preventDefault();
        manual(slide + (delta < 0 ? 1 : -1));
      }
      touchX = null;
    },
    { passive: false },
  );
  listen(document, "keydown", (e) => {
    if (!active) return;
    if (e.key === "Escape") fold(true, true);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      manual(slide + (e.key === "ArrowRight" ? 1 : -1));
    }
    if (e.key === " " && e.target === $("crt") && active.g < 2) {
      e.preventDefault();
      paused = !paused;
      cycleSoon();
    }
  });
  listen(window, "portfolio-navigate", () => fold(false));
  listen(document, "visibilitychange", cycleSoon);
  listen(window, "scroll", () => fold(false), { passive: true });
  listen(window, "blur", () => fold(false));

  function field() {
    const canvas = $("dots"),
      p = canvas.getContext("2d");
    let x = -1000,
      y = -1000,
      dx = x,
      dy = y,
      strength = 0,
      target = 0,
      w = 0,
      h = 0,
      frame = 0;
    function draw() {
      frame = 0;
      x += (dx - x) * 0.32;
      y += (dy - y) * 0.32;
      strength += (target - strength) * 0.22;
      p.clearRect(0, 0, w, h);
      const step = w < 600 ? 14 : 18;
      p.fillStyle = "rgba(193,183,166,.235)";
      p.beginPath();
      for (let a = (w / 2) % step; a < w; a += step)
        for (let b = (h / 2) % step; b < h; b += step) {
          const u = a - x,
            v = b - y,
            t = Math.max(0, 1 - (u * u + v * v) / 19500);
          const k = strength * t * t;
          const px = a + u * k * 0.38,
            py = b + v * k * 0.38,
            r = 0.83 + 0.82 * k;
          p.moveTo(px + r, py);
          p.arc(px, py, r, 0, 6.284);
        }
      p.fill();
      if (Math.abs(x - dx) + Math.abs(y - dy) > 0.3 || Math.abs(strength - target) > 0.003) queueDots();
    }
    function queueDots() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(() => {
      const dpr = Math.min(2, devicePixelRatio);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      p.scale(dpr, dpr);
      queueDots();
    });
    observer.observe(canvas);
    listen(root, "pointermove", (e) => {
      if (motion.matches || e.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      dx = e.clientX - box.x;
      dy = e.clientY - box.y;
      if (!target) {
        x = dx;
        y = dy;
      }
      target = 1;
      queueDots();
    });
    listen(root, "pointerleave", () => {
      target = 0;
      queueDots();
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }

  const clearField = field();
  layout = prepared?.portrait === portraitMode() ? prepared : design(portraitMode());
  function fallback() {
    pcb?.dispose();
    host.dataset.mode = "flat";
    pcb = flatScene(host, layout);
    pcb.resize(layout);
    trackMarkers();
  }
  try {
    pcb = createScene(host, layout, trackMarkers);
    host.dataset.mode = "3d";
    listen(host.querySelector("canvas"), "webglcontextlost", fallback, { once: true });
  } catch (error) {
    console.warn("Using the 2D PCB renderer", error);
    fallback();
  }
  controls();
  let size = "";
  function resize() {
    const dimensions = host.clientWidth + "x" + host.clientHeight;
    if (size === dimensions) return;
    size = dimensions;
    fold(false);
    if (layout.portrait !== portraitMode()) layout = design(portraitMode());
    pcb.resize(layout);
    if (host.dataset.mode === "flat") trackMarkers();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  listen(motion, "change", () => {
    if (motion.matches) {
      pcb.tilt(0, 0);
      fold(false);
    }
  });
  return () => {
    controller.abort();
    observer.disconnect();
    clearField();
    fold(false);
    pcb.dispose();
  };
}
