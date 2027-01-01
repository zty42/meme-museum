// Use actual geometry: a tall viewport can contain several fully visible cards.
export function centeredCard(visible: Iterable<HTMLElement>, width: number, height: number) {
  let best: HTMLElement | undefined;
  let distance = Infinity;
  for (const card of visible) {
    if (card.hidden) continue;
    const rect = card.getBoundingClientRect();
    const dy = rect.top + rect.height / 2 - height / 2;
    if (!rect.height || Math.abs(dy) > height / 4) continue;
    const dx = rect.left + rect.width / 2 - width / 2;
    const score = dx * dx + dy * dy;
    if (score < distance || (score === distance && rect.left < width / 2)) {
      best = card;
      distance = score;
    }
  }
  return best;
}

export function enablePlayback(cards: HTMLElement[], followScroll = false) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none) and (pointer: coarse)');
  let active: HTMLElement | undefined;

  function stop(card: HTMLElement) {
    if (card === active) active = undefined;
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

  function getVideo(card: HTMLElement) {
    const frame = card.querySelector<HTMLElement>('.artwork-frame')!;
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

  function start(card: HTMLElement) {
    if (reduced.matches || document.hidden || active === card) return;
    if (active) stop(active);
    active = card;
    card.dataset.playing = 'true';
    const video = getVideo(card);
    video.play().catch(() => {
      if (video.isConnected && video.paused) stop(card);
    });
  }

  for (const card of cards) {
    const frame = card.querySelector<HTMLElement>('.artwork-frame')!;
    const link = card.querySelector('a')!;
    const img = frame.querySelector('img');

    function fallback() {
      img?.remove();
      getVideo(card).style.opacity = '';
    }
    img?.addEventListener('error', fallback, { once: true });
    if (!img || (img.complete && !img.naturalWidth)) fallback();
    card.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') start(card); });
    card.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') stop(card); });
    link.addEventListener('focus', () => { if (!touch.matches && link.matches(':focus-visible')) start(card); });
    link.addEventListener('blur', () => { if (!touch.matches) stop(card); });
  }

  const visible = new Set<HTMLElement>();
  let pending = 0;
  function refresh() {
    if (!followScroll || !touch.matches || reduced.matches || document.hidden || pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      const next = centeredCard(visible, innerWidth, innerHeight);
      if (next) start(next);
      else if (active) stop(active);
    });
  }

  const observer = followScroll && new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target as HTMLElement;
      if (entry.isIntersecting) visible.add(card);
      else visible.delete(card);
    }
    refresh();
  });

  function configure() {
    if (active) stop(active);
    cancelAnimationFrame(pending);
    pending = 0;
    if (!observer) return;
    observer.disconnect();
    visible.clear();
    window.removeEventListener('scroll', refresh);
    window.removeEventListener('resize', refresh);
    if (!touch.matches || reduced.matches || document.hidden) return;
    for (const card of cards) observer.observe(card);
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh);
  }

  touch.addEventListener('change', configure);
  reduced.addEventListener('change', configure);
  document.addEventListener('visibilitychange', configure);
  configure();
  return { stop, refresh };
}
