import { GIFEncoder, quantize, applyPalette } from 'gifenc/dist/gifenc.esm.js';

const gif = GIFEncoder();
self.onmessage = ({ data: { pixels, width, height, delay, last } }) => {
  const palette = quantize(pixels, 256);
  gif.writeFrame(applyPalette(pixels, palette), width, height, { palette, delay, repeat: 0 });
  if (!last) return self.postMessage(null);
  gif.finish();
  const bytes = gif.bytes();
  self.postMessage(bytes, [bytes.buffer]);
};
