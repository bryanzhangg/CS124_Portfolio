import { portraitMode } from "./silk";

// A null result selects the synchronous canvas path (older Safari, blocked
// workers, or a tab whose orientation changed while drawing).
export function prepareTextures(signal) {
  if (!window.OffscreenCanvas || !window.Worker) return null;
  return new Promise((resolve) => {
    let worker, timer;
    const finish = (board = null) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker?.terminate();
      resolve(board);
    };
    const abort = () => finish();
    try {
      worker = new Worker(new URL("./textures.worker.js", import.meta.url), { type: "module" });
      worker.onmessage = ({ data: board }) => {
        // CanvasTexture and the flat renderer share upright canvas sources.
        // WebGL does not apply its usual vertical flip to ImageBitmaps.
        for (const key of ["mask", "relief", "occlusion"]) {
          const image = board[key],
            canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("bitmaprenderer");
          if (context) context.transferFromImageBitmap(image);
          else canvas.getContext("2d").drawImage(image, 0, 0);
          image.close();
          board[key] = canvas;
        }
        finish(board);
      };
      worker.onerror = abort;
      worker.onmessageerror = abort;
      signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(abort, 2800);
      worker.postMessage(portraitMode());
    } catch {
      finish();
    }
  });
}
