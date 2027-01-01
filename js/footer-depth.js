/* CONLER — "Footer 1" depth footer (Details brief), adapted to the static site.
   GSAP + ScrollTrigger are the site's own (loaded once per page). Lenis is vendored in
   js/vendor/lenis.min.js and created here, since the site had no smooth-scroll library. */
(function () {
  "use strict";

  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // The giant line follows the language: "Let's chat" / "Parliamo" / "Let's talk".
  const MARQUEE = {
    en: ["Let’s", "chat"],
    it: ["Parliamo", ""],
    nl: ["Let’s", "talk"],
  };
  const MARQUEE_LABEL = { en: "Let’s chat", it: "Parliamo", nl: "Let’s talk" };

  function currentLang() {
    const l = document.documentElement.getAttribute("data-lang") || document.documentElement.lang;
    return MARQUEE[l] ? l : "en";
  }

  function applyMarqueeLang(footer) {
    const lang = currentLang();
    const [a, b] = MARQUEE[lang];
    footer.querySelectorAll("[data-marquee-copy]").forEach((copy) => {
      const words = copy.querySelectorAll("[data-marquee-word]:not(.picture)");
      if (words[0]) words[0].textContent = a;
      if (words[1]) {
        words[1].parentElement.hidden = !b;
        const em = words[1].querySelector("em") || words[1];
        em.textContent = b;
      }
    });
    const marquee = footer.querySelector("[data-marquee]");
    if (marquee) marquee.setAttribute("aria-label", MARQUEE_LABEL[lang]);
  }

  function depthFooter(scope = document) {
    const root = scope.querySelector("[data-footer-1]");
    const page = root?.querySelector("[data-footer-page]");
    const footer = root?.querySelector("[data-footer]");
    if (!page || !footer || root.hasAttribute("data-ready")) return;
    if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;
    root.setAttribute("data-ready", "");

    applyMarqueeLang(footer);

    const frame = footer.querySelector("[data-footer-frame]");
    const bands = gsap.utils.toArray("[data-depth]", footer);
    const marquee = footer.querySelector("[data-marquee]");
    const track = marquee.querySelector("[data-marquee-track]");
    const copy = track.querySelector("[data-marquee-copy]");
    const words = gsap.utils.toArray("[data-marquee-word]", marquee);
    const wordsPerCopy = copy.querySelectorAll("[data-marquee-word]").length;
    const listeners = new AbortController();

    // Smooth scrolling, stepped by GSAP's ticker so the scroll-linked motion stays in step.
    const lenis = new Lenis();
    window.conlerLenis = lenis;
    const tick = (time) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // The site's modals (contact, login, consulenze, FAQ, recover) and the mobile menu lock
    // scrolling with overflow:hidden on <html>/<body>. Lenis scrolls programmatically, so
    // mirror that lock with lenis.stop() / lenis.start().
    const locked = () => {
      const html = document.documentElement;
      const body = document.body;
      return (
        html.style.overflow === "hidden" ||
        body.style.overflow === "hidden" ||
        html.classList.contains("intro-active") ||
        !!document.querySelector("dialog[open]")
      );
    };
    let wasLocked = false;
    const syncLock = () => {
      const now = locked();
      if (now === wasLocked) return;
      wasLocked = now;
      if (now) lenis.stop();
      else lenis.start();
    };
    const lockObserver = new MutationObserver(syncLock);
    lockObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
    lockObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["style", "class", "open"],
      subtree: true,
      childList: true,
    });
    syncLock();

    // Scroll distance of the effect, capped so the page above is still on screen when it ends.
    const range = () => Math.min(footer.offsetHeight, window.innerHeight * 0.9);

    // The page above shrinks to the width of the footer's content.
    const inset = () => {
      const gutter = parseFloat(getComputedStyle(frame).paddingLeft);
      return (page.offsetWidth - gutter * 2) / page.offsetWidth;
    };

    let exit;
    const effects = gsap.context(() => {
      // The page shrinks from its bottom edge and rounds its bottom corners. Under it, the
      // footer's bands start higher up and come down into place at different speeds: the top
      // one from 30% of the footer's height, the giant line from a little under half of that.
      // The higher they start, the more of the footer the page above glides over.
      exit = gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: footer,
            start: "top bottom",
            end: () => `+=${range()}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          page,
          { scale: 1, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
          { scale: inset, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
          0,
        )
        .fromTo(bands, { y: (index, band) => -footer.offsetHeight * 0.3 * Number(band.dataset.depth) }, { y: 0 }, 0);

      // The giant words rise out of their masks once the footer is a third of the way in.
      gsap.set(words, { yPercent: 110 });
      ScrollTrigger.create({
        trigger: footer,
        start: () => `top bottom-=${Math.round(range() * 0.3)}`,
        onEnter: () =>
          gsap.to(words, {
            yPercent: 0,
            duration: 1.3,
            ease: "power3.out",
            delay: (index) => (index % wordsPerCopy) * 0.06,
            overwrite: true,
          }),
        onLeaveBack: () => gsap.to(words, { yPercent: 110, duration: 0.6, ease: "power3.in", overwrite: true }),
      });
    });

    // The line drifts left on its own, and scrolling pushes it: faster when you scroll
    // down, backwards when you scroll up. Pointing at it slows the drift to a crawl.
    const place = gsap.quickSetter(track, "x", "px");
    let width = copy.offsetWidth;
    let x = 0;
    let push = 0;
    let pace = 1;
    let calm = 1;

    const drift = (time, delta) => {
      if (!width) return;
      const seconds = Math.min(delta, 100) / 1000;
      const ease = 1 - Math.exp(-seconds * 5);
      const scroll = gsap.utils.clamp(-3000, 3000, exit.scrollTrigger.getVelocity());
      push += (scroll * 0.4 - push) * ease;
      pace += (calm - pace) * ease;
      x = gsap.utils.wrap(-width, 0, x - ((width / 20) * pace + push) * seconds);
      place(x);
    };
    gsap.ticker.add(drift);

    marquee.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType === "mouse") calm = 0.15;
      },
      { signal: listeners.signal },
    );
    marquee.addEventListener(
      "pointerleave",
      () => {
        calm = 1;
      },
      { signal: listeners.signal },
    );

    // One copy of the phrase is the loop length. It changes with the screen and the fonts.
    const observer = new ResizeObserver(() => {
      width = copy.offsetWidth;
    });
    observer.observe(copy);

    // Language switch: re-label the line, then re-measure.
    document.addEventListener(
      "conler:langchange",
      () => {
        applyMarqueeLang(footer);
        width = copy.offsetWidth;
        ScrollTrigger.refresh();
      },
      { signal: listeners.signal },
    );

    // "Contatto diretto" in the footer opens the contact pop-up, like the header item.
    footer.addEventListener(
      "click",
      (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target.closest && e.target.closest("[data-footer-contact]");
        if (!a || !window.conlerContactModal) return;
        e.preventDefault();
        window.conlerContactModal.open(a);
      },
      { signal: listeners.signal },
    );

    // The footer's height sets the scroll distances, and it settles once the fonts have loaded.
    document.fonts.ready.then(() => ScrollTrigger.refresh());

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.remove(drift);
      lenis.destroy();
      if (window.conlerLenis === lenis) delete window.conlerLenis;
      lockObserver.disconnect();
      listeners.abort();
      observer.disconnect();
      effects.revert();
      gsap.set(track, { clearProps: "transform" });
      root.removeAttribute("data-ready");
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => depthFooter(), { once: true });
  } else {
    depthFooter();
  }
})();
