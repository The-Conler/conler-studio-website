(() => {
  const grid = document.querySelector('.ov-grid');
  if (!grid) return;
  document.documentElement.classList.add('ov-js');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 800px)');
  const root = document.documentElement;
  const FILM_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  let active = null;

  const cursor = document.createElement('div');
  cursor.className = 'ov-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  const cursorLabel = document.createElement('p');
  cursorLabel.className = 'ov-cursor-label';
  cursor.appendChild(cursorLabel);
  document.body.appendChild(cursor);

  const backdrop = document.createElement('div');
  backdrop.className = 'ov-backdrop';
  backdrop.hidden = true;

  const chrome = document.createElement('div');
  chrome.className = 'ov-film-chrome';
  chrome.hidden = true;
  chrome.setAttribute('role', 'dialog');
  chrome.setAttribute('aria-modal', 'true');
  chrome.innerHTML = `<button class="ov-close" type="button" aria-label="Close video">Close<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="ov-controls"><span class="ov-film-title"></span><button class="ov-toggle" type="button">Pause</button></div>`;
  document.body.append(backdrop, chrome);
  const closeButton = chrome.querySelector('.ov-close');
  const toggleButton = chrome.querySelector('.ov-toggle');
  const filmTitle = chrome.querySelector('.ov-film-title');
  const controls = chrome.querySelector('.ov-controls');

  let pointerX = 0, pointerY = 0, hovered = null, cursorFrame = 0;

  function cursorText(tile) {
    if (!tile) return '';
    if (!active) return 'Play video';
    if (active.tile === tile && active.phase === 'open') return tile.film.paused ? 'Play' : 'Pause';
    return '';
  }
  function updateCursor() {
    const text = cursorText(hovered);
    if (text) cursorLabel.textContent = text;
    cursor.classList.toggle('is-visible', Boolean(text));
  }
  function moveCursor(e) {
    if (e.pointerType !== 'mouse') return;
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (!cursorFrame) cursorFrame = requestAnimationFrame(() => {
      cursorFrame = 0;
      cursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
    });
  }
  window.addEventListener('pointermove', moveCursor, { passive: true });
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') cursor.classList.add('is-pressed'); }, { passive: true });
  window.addEventListener('pointerup', () => cursor.classList.remove('is-pressed'), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { hovered = null; updateCursor(); });

  const tiles = [...grid.querySelectorAll('.ov-item')].map((item, index) => ({
    item, index,
    wrapper: item.querySelector('.ov-media'),
    inner: item.querySelector('.ov-inner'),
    loop: item.querySelector('.ov-loop'),
    film: item.querySelector('.ov-film'),
    trigger: item.querySelector('.ov-trigger'),
    caption: item.querySelector('.ov-caption-button'),
    visible: false,
    near: false
  }));

  function load(tile) {
    if (!tile.loop.getAttribute('src')) tile.loop.src = tile.loop.dataset.src;
  }
  function sync(tile) {
    const expanded = active && active.tile === tile;
    const shouldPlay = tile.visible && !active && !reduced.matches && !document.hidden;
    if (shouldPlay && !expanded) {
      load(tile);
      if (tile.loop.paused) tile.loop.play().catch(() => {});
    } else if (!(expanded && active.phase === 'opening' && tile.film.style.opacity !== '1')) {
      tile.loop.pause();
    }
  }
  function syncAll() { tiles.forEach(sync); }

  const keepLoaded = desktop.matches ? 9 : 3;
  tiles.forEach(tile => {
    tile.loop.muted = true;
    tile.film.muted = true;
    if (tile.index < keepLoaded && !reduced.matches) load(tile);
  });

  const proximity = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const tile = tiles.find(t => t.item === entry.target);
      tile.near = entry.isIntersecting;
      if (tile.near && !reduced.matches) load(tile);
    });
  }, { rootMargin: '100% 0px 100% 0px' });

  const playback = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const tile = tiles.find(t => t.wrapper === entry.target);
      tile.visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
      sync(tile);
    });
  }, { threshold: [0, 0.1] });

  function geometry(rect) {
    const w = window.innerWidth, h = window.innerHeight;
    const width = Math.min(w < 800 ? w - 32 : 0.8 * w, 0.8 * h * 16 / 9);
    const scale = width / rect.width;
    return {
      x: w / 2 - (rect.left + rect.width / 2),
      y: h / 2 - (rect.top + rect.height / 2),
      scale
    };
  }
  function setControls(rect) {
    const g = geometry(rect);
    const height = rect.height * g.scale;
    controls.style.top = `${window.innerHeight / 2 + height / 2}px`;
  }
  function positionInner(tile, rect) {
    Object.assign(tile.inner.style, {
      position: 'fixed',
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: 'auto'
    });
  }

  function stopScroll() {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
  }

  function openFilm(tile, opener) {
    if (active) return;
    stopScroll();
    tile.item.classList.add('ov-revealed');
    const rect = tile.inner.getBoundingClientRect();
    const g = geometry(rect);
    const title = tile.caption.querySelector('.ov-title').textContent.trim();
    active = {
      tile, opener, phase: 'opening',
      previousOverflow: root.style.overflow,
      previousBodyOverflow: document.body.style.overflow,
      animations: []
    };
    const current = active;
    root.classList.add('ov-locked');

    tile.inner.classList.add('is-expanded');
    positionInner(tile, rect);
    tile.trigger.setAttribute('aria-label', 'Pause');

    const film = tile.film;
    if (!film.getAttribute('src')) film.src = tile.loop.dataset.src;
    film.currentTime = 0;
    film.muted = true;
    film.style.opacity = '0';
    film.setAttribute('aria-hidden', 'false');

    let revealed = false;
    const reveal = () => {
      if (active !== current || current.phase === 'closing' || revealed) return;
      revealed = true;
      film.style.opacity = '1';
      if (reduced.matches) { tile.loop.pause(); return; }
      const fade = film.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' });
      fade.finished.then(() => {
        if (active === current && current.phase !== 'closing') tile.loop.pause();
      }).catch(() => {});
    };
    current.cancelReveal = () => {
      film.removeEventListener('playing', reveal);
      if (current.videoFrame && film.cancelVideoFrameCallback) film.cancelVideoFrameCallback(current.videoFrame);
    };
    if ('requestVideoFrameCallback' in film) current.videoFrame = film.requestVideoFrameCallback(reveal);
    else film.addEventListener('playing', reveal, { once: true });

    const playFull = () => {
      if (active === current && current.phase === 'opening') film.play().catch(() => {});
    };
    if (film.readyState >= 2) playFull();
    else {
      film.addEventListener('canplay', playFull, { once: true });
      film.play().catch(() => {});
    }
    syncAll();

    backdrop.hidden = false;
    chrome.hidden = false;
    chrome.setAttribute('aria-label', title);
    filmTitle.textContent = title;
    chrome.classList.remove('is-open');
    setControls(rect);
    void backdrop.offsetWidth;
    backdrop.classList.add('is-visible');
    chrome.classList.add('is-visible');

    const inertTargets = [document.querySelector('.navigation-01-header'), document.querySelector('footer'), ...document.querySelectorAll('.conler-social-rail')].filter(Boolean);
    current.inert = inertTargets.map(el => [el, el.inert]);
    inertTargets.forEach(el => { el.inert = true; });

    // Move the expanded tile's interaction above the dimming layer.
    const duration = reduced.matches ? 0 : 500;
    const end = `translate(${g.x}px, ${g.y}px) scale(${g.scale})`;
    tile.inner.style.transform = end;
    tile.inner.style.borderRadius = `${8 / g.scale}px`;
    const animation = tile.inner.animate([
      { transform: 'translate(0px, 0px) scale(1)', borderRadius: '0px' },
      { transform: end, borderRadius: `${8 / g.scale}px` }
    ], { duration, easing: FILM_EASE });
    current.animation = animation;
    animation.finished.then(() => {
      if (active !== current || current.phase !== 'opening') return;
      current.phase = 'open';
      chrome.classList.add('is-open');
      updatePlaybackControls();
      updateCursor();
    }).catch(() => {});
    updateCursor();
    closeButton.focus({ preventScroll: true });
  }

  function closeFilm() {
    if (!active || active.phase === 'closing') return;
    const current = active;
    const tile = current.tile;
    current.phase = 'closing';
    current.cancelReveal();

    const computed = getComputedStyle(tile.inner);
    const fromTransform = computed.transform;
    const fromRadius = computed.borderRadius;
    if (current.animation) current.animation.cancel();

    tile.film.pause();
    const filmOpacity = getComputedStyle(tile.film).opacity;
    tile.film.style.opacity = '0';
    const fade = tile.film.animate([{ opacity: filmOpacity }, { opacity: 0 }], {
      duration: reduced.matches ? 0 : 200,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)'
    });
    if (!reduced.matches && tile.visible) tile.loop.play().catch(() => {});

    backdrop.classList.remove('is-visible');
    chrome.classList.remove('is-visible', 'is-open');
    hovered = null;
    updateCursor();

    tile.inner.style.transform = 'translate(0px, 0px) scale(1)';
    tile.inner.style.borderRadius = '0px';
    const animation = tile.inner.animate([
      { transform: fromTransform === 'none' ? 'translate(0px, 0px) scale(1)' : fromTransform, borderRadius: fromRadius },
      { transform: 'translate(0px, 0px) scale(1)', borderRadius: '0px' }
    ], { duration: reduced.matches ? 0 : 500, easing: FILM_EASE });

    animation.finished.then(() => requestAnimationFrame(() => {
      if (active !== current) return;
      fade.cancel();
      tile.inner.classList.remove('is-expanded');
      ['position', 'top', 'left', 'width', 'height', 'zIndex', 'borderRadius', 'transform'].forEach(p => { tile.inner.style[p] = ''; });
      tile.film.currentTime = 0;
      tile.film.setAttribute('aria-hidden', 'true');
      tile.trigger.setAttribute('aria-label', 'Play video: ' + tile.caption.querySelector('.ov-title').textContent.trim());
      backdrop.hidden = true;
      chrome.hidden = true;
      current.inert.forEach(([el, value]) => { el.inert = value; });
      root.classList.remove('ov-locked');
      active = null;
      current.opener.focus({ preventScroll: true });
      syncAll();
      updateCursor();
    })).catch(() => {});
  }

  function toggleFilm() {
    if (!active || active.phase !== 'open') return;
    const film = active.tile.film;
    if (film.paused || film.ended) film.play().catch(() => {});
    else film.pause();
  }
  function updatePlaybackControls() {
    if (!active) return;
    const playing = !active.tile.film.paused && !active.tile.film.ended;
    toggleButton.textContent = playing ? 'Pause' : 'Play';
    active.tile.trigger.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    updateCursor();
  }

  tiles.forEach(tile => {
    proximity.observe(tile.item);
    playback.observe(tile.wrapper);
    tile.trigger.addEventListener('pointerenter', e => {
      moveCursor(e);
      if (e.pointerType === 'mouse') { hovered = tile; updateCursor(); }
    });
    tile.trigger.addEventListener('pointerleave', () => {
      if (hovered === tile) hovered = null;
      updateCursor();
    });
    tile.trigger.addEventListener('click', () => {
      if (active) { if (active.tile === tile) toggleFilm(); return; }
      openFilm(tile, tile.trigger);
    });
    tile.caption.addEventListener('click', () => openFilm(tile, tile.caption));
    ['play', 'pause', 'ended'].forEach(ev => tile.film.addEventListener(ev, () => {
      if (active && active.tile === tile) updatePlaybackControls();
    }));
    tile.loop.addEventListener('canplay', () => {
      if (!(active && active.tile === tile)) sync(tile);
    });
  });

  closeButton.addEventListener('click', closeFilm);
  backdrop.addEventListener('click', e => { if (e.target === backdrop) closeFilm(); });
  toggleButton.addEventListener('click', toggleFilm);

  document.addEventListener('keydown', e => {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); closeFilm(); return; }
    if (e.key === 'Tab') {
      const focusable = active.phase === 'open' ? [closeButton, toggleButton] : [closeButton];
      const i = focusable.indexOf(document.activeElement);
      e.preventDefault();
      const next = e.shiftKey ? (i <= 0 ? focusable.length - 1 : i - 1) : (i + 1) % focusable.length;
      focusable[next].focus({ preventScroll: true });
    }
  });

  window.addEventListener('resize', () => {
    if (!active || active.phase !== 'open') return;
    const tile = active.tile;
    const rect = tile.wrapper.getBoundingClientRect();
    const g = geometry(rect);
    positionInner(tile, rect);
    tile.inner.style.transform = `translate(${g.x}px, ${g.y}px) scale(${g.scale})`;
    tile.inner.style.borderRadius = `${8 / g.scale}px`;
    setControls(rect);
  });

  // Smooth wheel scrolling, using the reference's elapsed-time interpolation.
  // The page ends at the site footer so its links remain reachable.
  let scrollFrame = 0, target = 0, position = 0, lastTime = 0;
  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  function blocked() {
    return active || root.style.overflow === 'hidden' || document.body.style.overflow === 'hidden' ||
      getComputedStyle(root).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden';
  }
  function nestedScrollable(start, delta) {
    for (let el = start instanceof Element ? start : null; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.hasAttribute('data-lenis-prevent')) return true;
      const style = getComputedStyle(el);
      if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) {
        if ((delta < 0 && el.scrollTop > 0) || (delta > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
      }
    }
    return false;
  }
  function tick(now) {
    const dt = Math.min(0.064, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    target = Math.max(0, Math.min(maxScroll(), target));
    position += (target - position) * (1 - Math.exp(-60 * 0.115 * dt));
    if (Math.abs(target - position) < 0.5) position = target;
    window.scrollTo(0, position);
    if (position !== target) scrollFrame = requestAnimationFrame(tick);
    else scrollFrame = 0;
  }
  window.addEventListener('wheel', e => {
    if (blocked()) {
      if (active) e.preventDefault();
      stopScroll();
      return;
    }
    if (reduced.matches || e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (nestedScrollable(e.target, e.deltaY)) { stopScroll(); return; }
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
    e.preventDefault();
    if (!scrollFrame) {
      position = target = window.scrollY;
      lastTime = performance.now();
      scrollFrame = requestAnimationFrame(tick);
    }
    target = Math.max(0, Math.min(maxScroll(), target + delta));
  }, { passive: false });
  window.addEventListener('touchstart', stopScroll, { passive: true });
  window.addEventListener('pointerdown', e => { if (e.target === root) stopScroll(); }, { passive: true });
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopScroll();
  });
  window.addEventListener('scroll', () => {
    if (!active && hovered) {
      const el = document.elementFromPoint(pointerX, pointerY);
      const trigger = el && el.closest('.ov-trigger');
      hovered = tiles.find(t => t.trigger === trigger) || null;
      updateCursor();
    }
  }, { passive: true });

  reduced.addEventListener('change', syncAll);
  document.addEventListener('visibilitychange', syncAll);
  window.addEventListener('pagehide', () => {
    stopScroll();
    tiles.forEach(t => { t.loop.pause(); t.film.pause(); });
  });
  window.addEventListener('pageshow', syncAll);
})();
