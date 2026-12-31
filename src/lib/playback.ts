export function guardImage(img: HTMLImageElement, fallback?: string, card?: HTMLElement) {
  function recover() {
    // A cached failure can happen before the module attaches its listener.
    if (!img.complete || img.naturalWidth) return;
    if (card) {
      card.dataset.hasPoster = 'false';
      delete card.dataset.playing;
    }
    if (fallback && img.getAttribute('src') !== fallback) {
      img.src = fallback;
      fallback = undefined;
      return;
    }
    const label = document.createElement('span');
    label.className = 'image-fallback';
    label.setAttribute('aria-hidden', 'true');
    img.replaceWith(label);
  }
  img.addEventListener('error', recover);
  recover();
}

export function enablePlayback(cards: HTMLElement[]) {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const preloadedGifs = new Set<string>();
  // --- Hover GIF playback ---
  function startPlayback(card: HTMLElement) {
    const video = card.querySelector<HTMLVideoElement>('video');
    if (video) {
      card.dataset.playing = 'true';
      void video.play().catch(() => delete card.dataset.playing);
      return;
    }
    if (card.dataset.hasPoster !== 'true') return;
    const gifUrl = card.dataset.gif;
    const img = card.querySelector<HTMLImageElement>('.artwork-img');
    if (!gifUrl || !img) return;

    card.dataset.playing = 'true';
    if (preloadedGifs.has(gifUrl)) {
      img.src = gifUrl;
      return;
    }

    const loader = new Image();
    loader.onload = () => {
      preloadedGifs.add(gifUrl);
      if (card.dataset.playing === 'true') {
        img.src = gifUrl;
      }
    };
    loader.src = gifUrl;
  }

  function stopPlayback(card: HTMLElement) {
    const video = card.querySelector<HTMLVideoElement>('video');
    if (video) {
      video.pause();
      delete card.dataset.playing;
      return;
    }
    if (card.dataset.hasPoster !== 'true') return;
    const posterUrl = card.dataset.poster;
    const img = card.querySelector<HTMLImageElement>('.artwork-img');
    if (!posterUrl || !img) return;

    delete card.dataset.playing;
    img.src = posterUrl;
  }

  for (const card of cards) {
    const image = card.querySelector<HTMLImageElement>('.artwork-img');
    if (image) guardImage(image, card.dataset.gif, card);
    const trigger = card.querySelector<HTMLAnchorElement>('.cell-button');

    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || reducedMotionQuery.matches) return;
      startPlayback(card);
    });

    card.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') return;
      stopPlayback(card);
    });

    trigger?.addEventListener('focus', () => {
      if (reducedMotionQuery.matches) return;
      startPlayback(card);
    });

    trigger?.addEventListener('blur', () => {
      stopPlayback(card);
    });
  }

  return stopPlayback;
}
