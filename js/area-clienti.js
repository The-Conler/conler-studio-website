/* CONLER client area (area-clienti.html) — design only.
   Headline and icon reveals, placeholder links, Contatto diretto pop-up from the Supporto card. */
(function () {
  'use strict';

  /* Cards and photo use the home page .reveal scroll animation from main.js.
     The headline uses the same gradient sweep as the home page headlines. */
  function entrance() {
    var lines = document.querySelectorAll('.ac-heading .line');
    var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!window.gsap || reduced) return;
    var gsap = window.gsap;
    gsap.fromTo(lines,
      { backgroundPosition: '100% 0%', filter: 'blur(3px)' },
      { backgroundPosition: '0% 0%', filter: 'blur(0px)', duration: 1.2, ease: 'power2.inOut', delay: .15,
        onComplete: function () { lines.forEach(function (l) { l.style.filter = 'none'; }); } });

    if (window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
      var tiles = document.querySelectorAll('.ac-tiles > li');
      gsap.from(tiles, {
        autoAlpha: 0, y: 30, scale: .94, duration: .8, ease: 'power3.out', stagger: .06,
        clearProps: 'transform,opacity,visibility',
        scrollTrigger: { trigger: '.ac-apps', start: 'top 82%', once: true }
      });
      var fill = document.querySelector('.ac-bar__fill');
      if (fill) gsap.from(fill, {
        width: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: '.ac-storage', start: 'top 82%', once: true }
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', entrance);
  else entrance();

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;

    /* Placeholder destinations (design only): stay on the page. */
    if (a.hasAttribute('data-todo') && a.getAttribute('href') === '#') {
      e.preventDefault();
      return;
    }

    /* Supporto → Contattaci opens the Contatto diretto pop-up. */
    if (a.hasAttribute('data-ac-contact') && window.conlerContactModal) {
      e.preventDefault();
      window.conlerContactModal.open(a);
    }
  });
})();
