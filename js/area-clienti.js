/* CONLER client area (area-clienti.html) — design only.
   Entrance stagger, placeholder links, Contatto diretto pop-up from the Supporto card. */
(function () {
  'use strict';

  function entrance() {
    var items = document.querySelectorAll('[data-ac-in]');
    if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var gsap = window.gsap;
    gsap.set(items, { opacity: 0, y: 18 });
    gsap.to(items, { opacity: 1, y: 0, duration: .75, ease: 'power3.out', stagger: .08, delay: .1, clearProps: 'transform' });
    gsap.from(document.querySelectorAll('.ac .ac-ico__circle'), {
      scale: .6, opacity: 0, duration: .35, ease: 'back.out(1.8)', stagger: .025, delay: .3, transformOrigin: '50% 50%'
    });
    var fill = document.querySelector('.ac-bar__fill');
    if (fill) gsap.from(fill, { width: 0, duration: .9, ease: 'power2.out', delay: .6 });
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
