export function enablePlayback(cards: HTMLElement[]) {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const preloadedGifs = new Set<string>();
  // --- Hover GIF playback ---
  function startPlayback(card: HTMLElement) {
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
    if (card.dataset.hasPoster !== 'true') return;
    const posterUrl = card.dataset.poster;
    const img = card.querySelector<HTMLImageElement>('.artwork-img');
    if (!posterUrl || !img) return;

    delete card.dataset.playing;
    img.src = posterUrl;
  }

  for (const card of cards) {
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
