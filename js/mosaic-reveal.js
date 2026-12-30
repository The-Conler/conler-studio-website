function mosaicRevealScroll(scope = document) {
  gsap.registerPlugin(ScrollTrigger);
  const selector = "[data-mosaic-reveal]";
  const roots = scope.matches?.(selector)
    ? [scope]
    : [...scope.querySelectorAll(selector)];

  const cleanups = roots.map((root) => {
    root.mosaicRevealCleanup?.();
    const camera = root.querySelector(".camera");
    const collage = root.querySelector("[data-collage]");
    const featured = root.querySelector("[data-featured]");
    const headline = root.querySelector("[data-mosaic-headline]");
    const lines = headline ? [...headline.querySelectorAll(".line")] : [];
    const cta = root.querySelector("[data-mosaic-cta]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderCta = null;
    const onMotionChange = () => renderCta?.();
    const openContact = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const modal = window.conlerContactModal;
      if (!modal || typeof modal.open !== "function") return;
      event.preventDefault();
      modal.open(cta);
    };
    if (!camera || !collage || !featured || !lines.length) {
      throw new Error("Mosaic Reveal Scroll requires a camera, collage, featured tile, and headline lines.");
    }

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: "top top",
          // Match the native sticky release, including mobile browser chrome.
          end: () => `+=${root.clientHeight - camera.clientHeight}`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      timeline.fromTo(collage,
        { "--mosaic-scale": 1 },
        { "--mosaic-scale": 0.5, duration: 0.752, ease: "none" },
        0,
      );
      timeline.fromTo(lines,
        {
          backgroundPosition: "100% 0%",
          filter: () => `blur(${getComputedStyle(root).getPropertyValue("--mosaic-sweep-blur").trim()})`,
        },
        {
          backgroundPosition: "0% 0%",
          filter: "blur(0px)",
          duration: 0.42,
          ease: "none",
        },
        0.18,
      );
      timeline.fromTo(featured,
        { "--mosaic-shade": 0 },
        { "--mosaic-shade": 0.3, duration: 0.26, ease: "none" },
        0.18,
      );
      if (cta) {
        const ctaState = { progress: 0 };
        renderCta = () => {
          const progress = ctaState.progress;
          // Reveal the button early so its grey-to-white fill remains readable.
          const entrance = Math.min(1, Math.max(0, progress / 0.25));
          cta.style.opacity = String(entrance);
          cta.style.transform = reducedMotion.matches
            ? "none"
            : 'translateY(' + (12 * (1 - entrance)) + 'px)';
          cta.inert = progress <= 0;
          const fill = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, progress));
          const alpha = 0.66 + 0.34 * fill;
          const channel = (222 * 0.66 * (1 - fill) + 255 * fill) / alpha;
          cta.style.setProperty("--mosaic-cta-background", fill === 1
            ? "#fff"
            : "rgba(" + channel.toFixed(2) + ", " + channel.toFixed(2) + ", " + channel.toFixed(2) + ", " + alpha.toFixed(4) + ")");
          cta.style.setProperty("--mosaic-cta-border", fill === 1
            ? "#fff"
            : "rgba(245, 245, 245, " + (0.35 + 0.65 * fill).toFixed(4) + ")");
          const blur = fill === 1 ? "none" : "blur(" + (10 * (1 - fill)).toFixed(2) + "px)";
          cta.style.setProperty("--mosaic-cta-blur", blur);
        };
        renderCta();
        // The single headline line finishes at 0.18 + 0.42.
        timeline.fromTo(ctaState,
          { progress: 0 },
          {
            progress: 1,
            duration: 0.152,
            ease: "none",
            onUpdate: renderCta,
            onRefresh: renderCta,
          },
          0.60,
        );
        timeline.eventCallback("onUpdate", renderCta);
        reducedMotion.addEventListener("change", onMotionChange);
      }
    }, root);

    cta?.addEventListener("click", openContact);

    const cleanup = () => {
      cta?.removeEventListener("click", openContact);
      reducedMotion.removeEventListener("change", onMotionChange);
      context.revert();
      if (cta) {
        ["opacity", "transform", "--mosaic-cta-background", "--mosaic-cta-border", "--mosaic-cta-blur"].forEach((property) => {
          cta.style.removeProperty(property);
        });
        cta.inert = false;
        renderCta = null;
      }
      if (root.mosaicRevealCleanup === cleanup) delete root.mosaicRevealCleanup;
    };
    root.mosaicRevealCleanup = cleanup;
    return cleanup;
  });

  return () => cleanups.forEach((cleanup) => cleanup());
}

// The site's CSS smooth scrolling prevents ScrollTrigger from resetting the
// document instantly while measuring. Disable it only during each refresh.
(() => {
  const html = document.documentElement;
  ScrollTrigger.addEventListener("refreshInit", () => html.classList.add("mosaic-refreshing"));
  ScrollTrigger.addEventListener("refresh", () => html.classList.remove("mosaic-refreshing"));

  const root = document.querySelector("[data-mosaic-reveal]");
  if (root && "ResizeObserver" in window) {
    const preceding = [];
    for (let node = root; node && node !== document.body; node = node.parentElement) {
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        preceding.push(sibling);
      }
    }
    const heights = new Map(preceding.map(el => [el, el.getBoundingClientRect().height]));
    let timer = null;
    const observer = new ResizeObserver(() => {
      let changed = false;
      preceding.forEach(el => {
        const height = el.getBoundingClientRect().height;
        if (Math.abs(height - heights.get(el)) > 0.5) {
          heights.set(el, height);
          changed = true;
        }
      });
      if (changed) {
        clearTimeout(timer);
        timer = setTimeout(() => ScrollTrigger.refresh(), 100);
      }
    });
    preceding.forEach(el => observer.observe(el));
  }
})();

const cleanup = mosaicRevealScroll();
