// Shared gradient sweep for the mosaic headline and the logo slider heading.
const mosaicSweepFrom = (root) => ({
  backgroundPosition: "100% 0%",
  filter: () => "blur(" + getComputedStyle(root).getPropertyValue("--mosaic-sweep-blur").trim() + ")",
});
const MOSAIC_SWEEP_TO = {
  backgroundPosition: "0% 0%",
  filter: "blur(0px)",
};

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
        mosaicSweepFrom(root),
        { ...MOSAIC_SWEEP_TO, duration: 0.42, ease: "none" },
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

// The intro statement and logo slider heading play the same sweep once,
// when they scroll into view.
const revealHeadingOnScroll = (heading, renderTranslation = null) => {
  const lines = heading ? [...heading.querySelectorAll(".line")] : [];
  if (!lines.length) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let observer = null;
  let tween = null;
  const show = () => {
    observer?.disconnect();
    tween?.kill();
    lines.forEach((line) => {
      line.style.backgroundPosition = "0% 0%";
      line.style.filter = "none";
    });
  };

  if (renderTranslation) {
    renderTranslation();
    document.addEventListener("conler:langchange", renderTranslation);
  }

  if (reduced.matches || !("IntersectionObserver" in window) || !window.gsap) {
    show();
    return;
  }
  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    tween = gsap.fromTo(lines, mosaicSweepFrom(heading), {
      ...MOSAIC_SWEEP_TO,
      duration: 1.2,
      ease: "power2.inOut",
      stagger: lines.length > 1 ? 0.1 : 0,
      onComplete: () => { lines.forEach((line) => { line.style.filter = "none"; }); },
    });
  }, { threshold: heading.id === "tk-heading" ? 1 : 0.3, rootMargin: "0px 0px -10% 0px" });
  observer.observe(heading);
  reduced.addEventListener("change", () => { if (reduced.matches) show(); });
};

(() => {
  const heading = document.querySelector("#tk-heading");
  const line = heading?.querySelector(".line");
  if (line) {
  const renderTranslation = () => {
    const i18n = window.conlerI18n;
    if (!i18n || typeof i18n.t !== "function") return;
    const translated = i18n.t(heading.getAttribute("data-i18n"));
    const match = translated.match(/coffee|caffè|caffe|koffie/iu);
    line.setAttribute("data-no-i18n", "");
    line.replaceChildren();
    if (!match) {
      line.textContent = translated;
      return;
    }
    const em = document.createElement("em");
    em.className = "highlight-text";
    em.textContent = match[0];
    line.append(
      document.createTextNode(translated.slice(0, match.index)),
      em,
      document.createTextNode(translated.slice(match.index + match[0].length))
    );
  };

  revealHeadingOnScroll(heading, renderTranslation);
  }
})();

(() => {
  const heading = document.getElementById("intro-statement-title");
  if (!heading) return;
  const lines = [...heading.querySelectorAll(".line")];
  const mark = heading.querySelector(".intro-statement__mark");
  const source = heading.getAttribute("data-i18n");

  // Keep the same three-line rhythm in each supplied language.
  const versions = {
    en: [["Brands people"], ["remember, ", "*stories"], ["they feel."]],
    it: [["Brand che si"], ["ricordano, ", "*storie"], ["che si sentono."]],
    nl: [["Merken die je"], ["onthoudt, ", "*verhalen"], ["die je voelt."]],
  };

  const render = () => {
    const lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    const dict = window.CONLER_I18N_DICT || {};
    const i18n = window.conlerI18n;
    let translated = dict[source]?.[lang];
    if (!translated && i18n && typeof i18n.t === "function") translated = i18n.t(source);
    if (lang === "en" && !translated) translated = source;
    if (!translated) return;

    const content = versions[lang];
    if (!content) return;
    const clean = (text) => text.split("*").join("");
    const joined = content.map((parts) => clean(parts.join(""))).join(" ");
    if (joined !== clean(translated)) return;
    if (lang === "en" && !heading.dataset.renderedLang) return;

    lines.forEach((line, index) => {
      const nodes = content[index].map((part) => {
        return document.createTextNode(part.split("*").join(""));
      });
      if (index === lines.length - 1 && mark) {
        const text = nodes.map((node) => node.textContent).join("");
        const cut = text.lastIndexOf(" ") + 1;
        const end = document.createElement("span");
        end.className = "intro-statement__end";
        end.append(document.createTextNode(text.slice(cut)), mark);
        nodes.splice(0, nodes.length, document.createTextNode(text.slice(0, cut)), end);
      }
      line.setAttribute("data-no-i18n", "");
      line.replaceChildren(...nodes);
    });
    heading.dataset.renderedLang = lang;
  };

  render();
  document.addEventListener("conler:langchange", render);

  // Match the reference entrance: staggered lines rise and fade, followed
  // by the description and logo. The logo rotates continuously.
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const aside = document.querySelector("#intro-statement .intro-statement__aside");
  if (reduced.matches || !window.gsap || !window.ScrollTrigger) return;

  let started = false;
  const tl = gsap.timeline({ paused: true });
  tl.from(lines, {
    opacity: 0,
    yPercent: 100,
    duration: 0.75,
    ease: "power1",
    stagger: { amount: 0.5 },
    clearProps: "transform,opacity",
  }, 0);
  tl.from(aside, { y: 32, opacity: 0, duration: 0.4, ease: "sine.out", clearProps: "transform,opacity" }, 0.3);
  tl.from(mark, { opacity: 0, duration: 0.4, ease: "sine.out", clearProps: "opacity" }, 1);

  const trigger = ScrollTrigger.create({
    trigger: heading,
    start: "top 60%",
    once: true,
    onEnter: () => { started = true; tl.play(); },
  });
  // Content below the first viewport remains hidden only until it is reached.
  aside.addEventListener("focusin", () => {
    started = true;
    tl.progress(1);
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      trigger.kill();
      tl.progress(1);
      started = true;
    }
  });
})();

(() => {
  const link = document.querySelector("#intro-statement a[href='#selected-work']");
  if (!link) return;
  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById("selected-work");
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
    if (window.location.hash !== "#selected-work") history.pushState(null, "", "#selected-work");
  });
})();
