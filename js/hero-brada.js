/* Home hero slideshow (Brada-style). Crossfade, clickable dots, autoplay
   paused for prefers-reduced-motion and while the tab is hidden.
   Scroll parallax copied from bradamedia.com: picture moves by -scroll * 0.06
   and fades out as the hero leaves (smoothstep over 95% of the viewport). */
(() => {
  'use strict';
  const hero = document.querySelector('[data-hero-brada]');
  if (!hero) return;

  const slides = Array.from(hero.querySelectorAll('.hero-brada__slide'));
  const dots = Array.from(hero.querySelectorAll('.hero-brada__dot'));
  const parallax = hero.querySelector('.hero-brada__parallax');
  const fadeEls = [hero.querySelector('.hero-brada__title'), hero.querySelector('.hero-brada__cap'), hero.querySelector('.hero-brada__dots')].filter(Boolean);
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const INTERVAL = 6000;
  let index = 0;
  let timer = null;

  const show = (next) => {
    next = (next + slides.length) % slides.length;
    if (next === index) return;
    slides[index].classList.remove('is-active');
    slides[index].setAttribute('aria-hidden', 'true');
    dots[index] && dots[index].classList.remove('is-active');
    dots[index] && dots[index].removeAttribute('aria-current');
    index = next;
    slides[index].classList.add('is-active');
    slides[index].removeAttribute('aria-hidden');
    if (dots[index]) {
      dots[index].classList.add('is-active');
      dots[index].setAttribute('aria-current', 'true');
    }
  };

  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  const start = () => {
    stop();
    if (reduceMq.matches || document.hidden || slides.length < 2) return;
    timer = setInterval(() => {
      // Don't advance while the hero is scrolled out of view.
      if (hero.getBoundingClientRect().bottom < 80) return;
      show(index + 1);
    }, INTERVAL);
  };

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => { show(i); start(); });
  });

  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
  reduceMq.addEventListener && reduceMq.addEventListener('change', start);

  // Load the remaining slides once the first one is in.
  const lazy = () => slides.forEach((s) => s.querySelectorAll('source[data-srcset]').forEach((src) => { src.srcset = src.dataset.srcset; src.removeAttribute('data-srcset'); }));
  if (document.readyState === 'complete') setTimeout(lazy, 300);
  else window.addEventListener('load', () => setTimeout(lazy, 300), { once: true });

  // Scroll parallax + fade, same maths as the reference.
  let ticking = false;
  const frame = () => {
    ticking = false;
    if (!parallax || reduceMq.matches) return;
    const r = hero.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -50 || r.top > vh + 50) return;
    let q = Math.min(1, Math.max(0, 1 - r.bottom / (vh * 0.95)));
    q = q * q * (3 - 2 * q);
    parallax.style.transform = 'translate3d(0,' + (-r.top * 0.06).toFixed(1) + 'px,0)';
    parallax.style.opacity = (1 - q).toFixed(3);
    fadeEls.forEach((el) => { el.style.opacity = (1 - q).toFixed(3); });
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  window.addEventListener('resize', frame);
  frame();

  start();
})();
