// GIF delays are centiseconds. Round boundaries so errors don't accumulate.
export function framePlan(duration: number, timestamps: number[], fps = 15) {
  if (!(duration > 0 && Number.isFinite(duration))) throw new Error('Invalid video duration');
  const count = Math.max(1, Math.round(duration * Math.min(15, fps)));
  const starts = timestamps.length && timestamps.length <= count
    ? timestamps
    : Array.from({ length: count }, (_, i) => i * duration * 1000 / count);
  return starts.map((start, i) => {
    const end = starts[i + 1] ?? duration * 1000;
    return {
      // Seek inside each frame to avoid rounding onto the preceding one.
      time: (start + end) / 2000,
      delay: 10 * (Math.round(end / 10) - Math.round(start / 10)),
    };
  });
}

function waitFor(target: EventTarget, event: string, action: () => void) {
  return new Promise<Event>((resolve, reject) => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => finish(), 15000);
    function finish(e?: Event) {
      clearTimeout(timer);
      controller.abort();
      if (e?.type === event) resolve(e);
      else reject(new Error(`Failed waiting for ${event}`));
    }
    target.addEventListener(event, finish, { signal });
    target.addEventListener('error', finish, { signal });
    action();
  });
}

export async function encodeGif(source: HTMLVideoElement, progress: (percent: number) => void) {
  // Seek independently so exporting never interrupts playback.
  const video = document.createElement('video');
  video.muted = video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.preload = 'auto';
  const worker = new Worker(new URL('./gif.worker.js', import.meta.url), { type: 'module' });
  try {
    await waitFor(video, 'loadeddata', () => { video.src = source.src; });
    const width = video.videoWidth;
    const height = video.videoHeight;
    const frames = framePlan(video.duration, JSON.parse(source.dataset.times || '[]'), Number(source.dataset.fps || 15));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    for (const [i, { time, delay }] of frames.entries()) {
      await waitFor(video, 'seeked', () => { video.currentTime = time; });
      ctx.drawImage(video, 0, 0);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      const last = i === frames.length - 1;
      // One transferable buffer in flight bounds memory even for longer clips.
      const reply = await waitFor(worker, 'message', () => {
        worker.postMessage({ pixels, width, height, delay, last }, [pixels.buffer]);
      });
      progress(Math.round(100 * (i + 1) / frames.length));
      if (last) return new Blob([(reply as MessageEvent).data], { type: 'image/gif' });
    }
    throw new Error('Empty video');
  } finally {
    worker.terminate();
    video.removeAttribute('src');
    video.load();
  }
}
