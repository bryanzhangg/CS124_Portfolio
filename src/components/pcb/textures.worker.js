import { design } from "./layout.js";

// Plotting the mask, bump map and component shadows involves millions of
// pixels. Transfer the finished images while the split flaps run on the page.
self.onmessage = ({ data: portrait }) => {
  const board = design(portrait);
  const layers = ["mask", "relief", "occlusion"];
  const images = layers.map((key) => {
    const image = board[key].transferToImageBitmap();
    board[key] = image;
    return image;
  });
  self.postMessage(board, images);
};
