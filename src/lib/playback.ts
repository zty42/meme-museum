export function enablePlayback(cards: HTMLElement[]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function stop(card: HTMLElement) {
    delete card.dataset.playing;
    const video = card.querySelector('video');
    if (!video) return;
    video.pause();
    if (!card.querySelector('img')) {
      video.currentTime = 0;
      return;
    }
    video.remove();
    video.removeAttribute('src');
    video.load();
  }

  for (const card of cards) {
    const frame = card.querySelector<HTMLElement>('.artwork-frame')!;
    const link = card.querySelector('a')!;
    const img = frame.querySelector('img');

    function getVideo() {
      const existing = frame.querySelector('video');
      if (existing) return existing;
      const video = document.createElement('video');
      video.muted = video.loop = video.playsInline = true;
      video.setAttribute('aria-hidden', 'true');
      if (frame.querySelector('img')) video.style.opacity = '0';
      video.onplaying = () => { video.style.opacity = ''; };
      video.onerror = () => {
        video.remove();
        delete card.dataset.playing;
        if (!frame.querySelector('img')) frame.classList.add('image-fallback');
      };
      video.src = card.dataset.video!;
      frame.append(video);
      return video;
    }

    function start() {
      if (reduced.matches) return;
      card.dataset.playing = 'true';
      const video = getVideo();
      video.play().catch(() => {
        if (video.isConnected && video.paused) stop(card);
      });
    }
    function fallback() {
      img?.remove();
      getVideo().style.opacity = '';
    }
    img?.addEventListener('error', fallback, { once: true });
    if (!img || (img.complete && !img.naturalWidth)) fallback();
    card.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') start(); });
    card.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') stop(card); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) start(); });
    link.addEventListener('blur', () => stop(card));
  }
  return stop;
}
