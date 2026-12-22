import { clamp, motion } from "../../scroll";

// Within each group the symbols have similar visual weight, so a swap preserves the shading.
const groups = [" .:", ".:'`", ":;!,", "-~=+", "/|lI", "vrxci", "suzon", "aCkXY", "OQKZAD", "XHWNM", "%@#&W"];
const shades = groups.length * 4;
const background = "#050505";

function smooth(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

// Rasterize the character set once per cell size. Animation only copies changed cells.
function makeAtlas(width, height) {
  const atlas = document.createElement("canvas");
  atlas.width = width * Math.max(...groups.map((group) => group.length));
  atlas.height = height * shades;
  const ctx = atlas.getContext("2d", { alpha: false });
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  ctx.font = `${width * 1.64}px "B612 Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ctx.strokeStyle = "#efe9dc";
  for (let row = 0; row < shades; row++) {
    const chars = groups[Math.floor(row / 4)];
    const light = clamp((row + 0.5) / 38 - 0.225);
    ctx.globalAlpha = Math.min(1, 0.14 + light);
    ctx.lineWidth = 0.168 * width * light;
    for (let i = 0; i < chars.length; i++) {
      const x = (i + 0.5) * width;
      const y = (row + 0.51) * height;
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * width, row * height, width, height);
      ctx.clip();
      ctx.fillText(chars[i], x, y, width);
      if (light > 0.09) ctx.strokeText(chars[i], x, y, width);
      ctx.restore();
    }
  }
  return atlas;
}

function drawPortrait(canvas, photo) {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;
  const density = Math.min(2, 3200 / Math.max(box.width, box.height));
  canvas.width = Math.round(box.width * density);
  canvas.height = Math.round(box.height * density);
  const width = Math.max(5, Math.round(density * 3.5 * (box.width / 400) ** 0.53));
  const height = Math.round(width * 1.47);
  const atlas = makeAtlas(width, height);

  // Sample the exact crop displayed by CSS at one pixel per character.
  const image = photo.getBoundingClientRect();
  const scale = photo.naturalWidth / image.width;
  const left = (box.left - image.left) * scale;
  const top = (box.top - image.top) * scale;
  const dx = (width * scale) / density;
  const dy = (height * scale) / density;
  const sample = document.createElement("canvas");
  sample.width = Math.ceil(canvas.width / width);
  sample.height = Math.ceil(canvas.height / height);
  const { width: cols, height: rows } = sample;
  const sampler = sample.getContext("2d");
  sampler.imageSmoothingQuality = "high";
  sampler.drawImage(photo, left, top, cols * dx, rows * dy, 0, 0, cols, rows);
  const pixels = sampler.getImageData(0, 0, cols, rows).data;
  const luma = new Float32Array(rows * cols);
  for (let i = 0; i < luma.length; i++) {
    const k = i * 4;
    luma[i] = 0.26 * pixels[k] + 0.63 * pixels[k + 1] + 0.11 * pixels[k + 2];
  }

  const cells = [];
  function paint(cell, index) {
    cell.index = index;
    ctx.drawImage(atlas, index * width, cell.shade * height, width, height, cell.x, cell.y, width, height);
  }
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const stacked = getComputedStyle(canvas).getPropertyValue("--stacked").trim() === "1";
  for (let i = 0; i < luma.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const px = left + (col + 0.5) * dx;
    const py = top + (row + 0.5) * dy;
    // Weight the face and shoulders more heavily than the trees behind Bryan.
    const distance = Math.hypot((px - 360) / 137, (py - 452) / 165);
    const face = 1 - smooth((distance - 0.7) / 0.55);
    const shoulder = smooth((py - 556) / 115) * (1 - smooth((Math.abs(px - 364) - 205) / 100));
    const foreground = Math.max(face, shoulder);
    const green = smooth((pixels[i * 4 + 1] - pixels[i * 4] - 1) / 17);
    const mid = luma[i];
    const blur = (luma[i - 1] + luma[i + 1] + luma[i - cols] + luma[i + cols]) / 4 || mid;
    const strength = clamp((mid + (mid - blur) * 0.66 * face - 6) / 220);
    const light = strength ** 0.76 * (0.53 + 0.48 * foreground) * (1 - 0.22 * green * (1 - face));
    const tone = clamp(light * (1 - 0.62 * smooth((py - 685) / 110) * (1 - foreground)));
    const fade = stacked ? smooth((row / rows - 0.69) / 0.32) : smooth((col / cols - 0.61) / 0.4);
    if (tone < 0.04 || Math.random() < fade * 0.8 + (1 - foreground) * 0.1) continue;
    const shade = Math.min(shades - 1, Math.floor((tone + 0.225) * 38));
    const count = groups[Math.floor(shade / 4)].length;
    const cell = { x: col * width, y: row * height, shade, count, face };
    cells.push(cell);
    paint(cell, Math.floor(Math.random() * count));
  }

  return function shuffle() {
    for (let i = 0; i < Math.floor(cells.length * 0.05); i++) {
      const cell = cells[Math.floor(Math.random() * cells.length)];
      if (Math.random() < cell.face * 0.68) continue;
      paint(cell, (cell.index + 1 + Math.floor(Math.random() * (cell.count - 1))) % cell.count);
    }
  };
}

export function mountPortrait(button) {
  const canvas = button.querySelector("canvas");
  const photo = button.querySelector(".portrait-photo");
  const controller = new AbortController();
  const { signal } = controller;
  let shuffle, timer, resizeFrame, pointerFrame, hideTimer;
  let visible = false;
  let x, y, targetX, targetY, previousTime;

  function updateAnimation() {
    clearInterval(timer);
    if (visible && shuffle && !document.hidden && !motion.matches) timer = setInterval(shuffle, 115);
  }
  function compose() {
    shuffle = drawPortrait(canvas, photo);
    button.toggleAttribute("data-ready", Boolean(shuffle));
    button.disabled = !shuffle;
    updateAnimation();
  }
  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(compose);
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  });
  visibility.observe(button);
  document.addEventListener("visibilitychange", updateAnimation, { signal });
  motion.addEventListener("change", updateAnimation, { signal });
  Promise.all([photo.decode(), document.fonts.load('400 16px "B612 Mono"')])
    .then(() => {
      if (!signal.aborted) resize.observe(button);
    })
    .catch(() => {
      // The unmasked photograph remains available if the font or canvas cannot load.
      if (!signal.aborted) button.disabled = true;
    });

  function follow(time) {
    const dt = previousTime ? time - previousTime : 17;
    const amount = motion.matches ? 1 : 1 - Math.exp(-dt / 44);
    x += (targetX - x) * amount;
    y += (targetY - y) * amount;
    photo.style.setProperty("--x", x + "px");
    photo.style.setProperty("--y", y + "px");
    previousTime = time;
    pointerFrame = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.1 ? requestAnimationFrame(follow) : 0;
  }
  function point(event) {
    if (event.pointerType === "touch" || button.ariaPressed === "true") return;
    const rect = photo.getBoundingClientRect();
    targetX = event.clientX - rect.left;
    targetY = event.clientY - rect.top;
    if (!button.hasAttribute("data-hover")) {
      x = targetX;
      y = targetY;
      previousTime = 0;
      button.setAttribute("data-hover", "");
    }
    if (!pointerFrame) pointerFrame = requestAnimationFrame(follow);
  }
  function leave() {
    button.removeAttribute("data-hover");
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }
  function hide() {
    clearTimeout(hideTimer);
    button.ariaPressed = "false";
    leave();
  }
  button.addEventListener("pointerenter", point, { signal });
  button.addEventListener("pointermove", point, { signal });
  button.addEventListener("pointerleave", leave, { signal });
  button.addEventListener(
    "click",
    (event) => {
      if (button.ariaPressed === "true") return hide();
      if (event.detail && button.hasAttribute("data-hover")) return;
      leave();
      photo.style.removeProperty("--x");
      photo.style.removeProperty("--y");
      button.ariaPressed = "true";
      if (event.detail) hideTimer = setTimeout(hide, 3200);
    },
    { signal },
  );
  button.addEventListener("blur", hide, { signal });
  button.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") hide();
    },
    { signal },
  );

  return () => {
    controller.abort();
    resize.disconnect();
    visibility.disconnect();
    clearInterval(timer);
    cancelAnimationFrame(resizeFrame);
    hide();
  };
}
