(() => {
  "use strict";
  const dataEl = document.getElementById("case-studies-data");
  const dialog = document.getElementById("case-popup");
  if (!dataEl || !dialog) return;
  const projects = JSON.parse(dataEl.textContent);
  const content = dialog.querySelector(".cp-content");
  const closeButton = dialog.querySelector(".cp-close");
  const cards = [...document.querySelectorAll("[data-case]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(min-width: 1025px)");
  const tr = s => window.conlerI18n ? window.conlerI18n.t(s) : s;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let current = null, opener = null, saved = null, closingHistory = false;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function split(node) {
    const source = node.dataset.csSplit;
    const text = tr(source);
    const chars = [];
    node.setAttribute("data-no-i18n", "");
    node.textContent = "";
    const sr = el("span", "cs-sr", text);
    const visual = el("span");
    visual.setAttribute("aria-hidden", "true");
    const words = text.split(" ");
    const total = Math.max(1, [...text.replace(/ /g, "")].length - 1);
    words.forEach((word, wi) => {
      const w = el("span", "cs-word");
      [...word].forEach(c => {
        const ch = el("span", "cs-char", c);
        ch.style.setProperty("--char-percent", String(chars.length / total));
        chars.push(ch);
        w.appendChild(ch);
      });
      visual.appendChild(w);
      if (wi < words.length - 1) visual.appendChild(document.createTextNode(" "));
    });
    node.append(sr, visual);
    return chars;
  }

  const splitEls = [...document.querySelectorAll("[data-cs-split]")];
  const charMap = new Map(splitEls.map(n => [n, split(n)]));
  const intro = [...document.querySelectorAll("[data-cs-intro]")];
  intro.forEach(n => { n.setAttribute("data-no-i18n", ""); n.textContent = tr(n.dataset.csIntro); });

  const timelines = new Map();
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(intro, { yPercent: 110, opacity: 0 }, {
        yPercent: 0, opacity: 1, duration: 1, stagger: .12, ease: "power4.out",
        scrollTrigger: { trigger: document.querySelector(".cs-intro"), start: "top bottom-=10%", once: true }
      });
      cards.forEach(card => {
        const title = card.querySelector(".cs-pill__name");
        const chars = charMap.get(title);
        const t = gsap.timeline({
          defaults: { ease: "power4.out" },
          scrollTrigger: { trigger: card, start: "25% bottom", once: true }
        });
        t.fromTo(card.querySelector("[data-cs-media]"),
          { clipPath: "inset(50% 50% 50% 50% round 10px)" },
          { clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 1, ease: "expo.out", clearProps: "clipPath" });
        t.fromTo(card.querySelector("[data-cs-pill-bg]"),
          { scaleY: 0, transformOrigin: "bottom center" },
          { scaleY: 1, duration: .6 }, "<0.6");
        t.fromTo(chars, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, stagger: .03 }, "<0.25");
        t.fromTo(chars, { y: "100%" }, { y: 0, duration: 1.2, stagger: { each: .0075, from: "end" } }, "<");
        t.fromTo(card.querySelectorAll(".cs-arrow__bg,.cs-arrow__wrapper"),
          { scale: 0, transformOrigin: "center" },
          { scale: 1, duration: 1, stagger: .3 }, "<0.5");
        timelines.set(card, t);
      });
      return () => timelines.clear();
    });
  }

  function linkAttrs(p, cls, inner) {
    const hasUrl = p.url && p.url !== "#";
    const external = hasUrl && /^https?:/.test(p.url);
    return '<a class="' + cls + '" href="' + esc(hasUrl ? p.url : "#") + '"' +
      (hasUrl ? (external ? ' target="_blank" rel="noopener noreferrer"' : "") : " data-todo") + '>' + inner + "</a>";
  }

  function render(p) {
    const index = projects.indexOf(p);
    const next = projects[(index + 1) % projects.length];
    const imgs = p.images;
    let tileIndex = 0;
    const tile = (cls, i, quote) => {
      const im = imgs[i % imgs.length];
      let pos = im.src.startsWith("assets/selected-work/") ? p.pos : (im.h > im.w ? "50% 35%" : "50% 50%");
      if (i >= imgs.length) pos = ["25% 40%", "75% 45%", "50% 20%", "40% 70%"][i % 4];
      const alt = quote ? "" : tr(p.name + " photography") + " — " + (i % imgs.length + 1);
      const eager = tileIndex++ === 0;
      return '<figure class="cp-tile ' + cls + '"><img src="' + esc(im.src) + '" alt="' + esc(alt) +
        '" width="' + im.w + '" height="' + im.h + '" style="object-position:' + esc(pos) + '" ' +
        (eager ? 'loading="eager"' : 'loading="lazy"') + ' decoding="async" data-no-i18n>' +
        (quote ? quote : "") + "</figure>";
    };
    const icon = id => document.getElementById(id).innerHTML;
    const q = p.quote.map(s => '<span data-cs-q="' + esc(s) + '">' + esc(tr(s)) + "</span>");
    const quote = '<p class="cp-quote" data-no-i18n>' +
      '<span class="cp-quote-line">' + q[0] + " " + icon("cp-icon-flower") + " " + q[1] + "</span>" +
      '<span class="cp-quote-line">' + q[2] + " " + icon("cp-icon-circles") + " " + q[3] + "</span>" +
      '<span class="cp-quote-line">' + q[4] + "</span></p>";

    let gallery = tile("cp-hero", 0) + tile("cp-half", 1) + tile("cp-half", 2) + tile("cp-statement", 3, quote);
    if (imgs.length > 4) {
      const rest = imgs.map((_, i) => i).slice(4);
      if (rest.length >= 2) {
        gallery += tile("cp-narrow", rest.shift()) + tile("cp-wide", rest.shift());
      }
      if (rest.length === 1) gallery += tile("cp-hero", rest.shift());
      else if (rest.length >= 2) gallery += tile("cp-half", rest.shift()) + tile("cp-half", rest.shift());
    } else {
      gallery += tile("cp-narrow", 4) + tile("cp-wide", 5);
    }

    content.innerHTML = '<div class="cp" data-collapsed="false" style="--c:' + esc(p.color) + '">' +
      '<aside class="cp-rail">' +
        '<div class="cp-mega"><div class="cp-mega-stick">' +
          '<div><h2 class="cp-title" id="cp-title" data-no-i18n>' + esc(p.name) + '</h2>' +
          '<p class="cp-tagline">' + esc(p.subtitle) + '</p>' +
          '<ul class="cp-tags">' + p.tags.map(t => "<li>" + esc(t) + "</li>").join("") + "</ul></div>" +
          '<div><p class="cp-text">' + esc(p.text) + "</p>" +
          linkAttrs(p, "cp-button", '<span>' + esc("Visit " + p.name) + '</span><svg viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1 6.5 6l-5 5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>') +
          "</div></div></div>" +
        '<div class="cp-mini"><div class="cp-mini-stick"><p class="cp-kicker" data-no-i18n>' + esc(p.name) + "</p>" +
          linkAttrs(p, "cp-view", '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2H2v12h12v-4M9 2h5v5M14 2 7 9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span>View site</span>') +
        "</div></div>" +
      "</aside>" +
      '<div class="cp-gallery"><div class="cp-flow">' + gallery +
        '<a class="cp-next" href="#' + next.slug + '" data-next="' + next.slug + '"><span><small>Next project</small><strong data-no-i18n>' + esc(next.name) + '</strong></span><span aria-hidden="true">→</span></a>' +
      "</div></div></div>";
    if (window.conlerI18n) window.conlerI18n.apply();
    dialog.scrollTop = 0;
    update();
  }

  function update() {
    const root = content.querySelector(".cp");
    if (!root) return;
    const folded = desktop.matches && dialog.scrollTop > 50;
    root.dataset.collapsed = String(folded);
    const mega = root.querySelector(".cp-mega");
    const mini = root.querySelector(".cp-mini");
    if (folded && mega.contains(document.activeElement)) closeButton.focus({ preventScroll: true });
    if (!folded && mini.contains(document.activeElement)) closeButton.focus({ preventScroll: true });
    mega.inert = folded;
    mini.inert = !folded;
  }

  function show(p, trigger) {
    const wasOpen = dialog.open;
    if (!wasOpen) {
      opener = trigger || cards.find(c => c.dataset.case === p.slug) || null;
      saved = {
        html: document.documentElement.style.overflow,
        body: document.body.style.overflow,
        x: window.scrollX, y: window.scrollY,
        inert: []
      };
      [...document.body.children].forEach(node => {
        if (node !== dialog && !["SCRIPT", "STYLE", "LINK"].includes(node.tagName)) {
          saved.inert.push([node, node.inert]);
          node.inert = true;
        }
      });
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      if (window.conlerLenis) window.conlerLenis.stop();
      dialog.showModal();
    }
    current = p;
    render(p);
    closeButton.focus({ preventScroll: true });
    if (window.gsap && !reduced.matches) {
      gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: .45, ease: "power2.out", overwrite: true, clearProps: "opacity" });
    }
  }

  function hide() {
    closingHistory = false;
    if (!dialog.open) return;
    dialog.close();
    if (window.gsap) gsap.set(dialog, { clearProps: "opacity" });
    content.innerHTML = "";
    current = null;
    if (saved) {
      document.documentElement.style.overflow = saved.html;
      document.body.style.overflow = saved.body;
      saved.inert.forEach(([node, value]) => { node.inert = value; });
      const y = saved.y;
      saved = null;
      if (window.conlerLenis) {
        window.conlerLenis.start();
        window.conlerLenis.scrollTo(y, { immediate: true, force: true });
      } else window.scrollTo(0, y);
    }
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
  }

  function close() {
    if (!dialog.open || closingHistory) return;
    if (history.state && history.state.conlerCase) {
      closingHistory = true;
      history.back();
    } else {
      history.replaceState(history.state, "", location.pathname + location.search);
      hide();
    }
  }

  function route() {
    let slug = location.hash.slice(1);
    try { slug = decodeURIComponent(slug); } catch (_) {}
    const p = projects.find(item => item.slug === slug);
    if (p) {
      closingHistory = false;
      if (!dialog.open || current !== p) show(p);
    } else hide();
  }

  cards.forEach(card => card.addEventListener("click", e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const p = projects.find(item => item.slug === card.dataset.case);
    if (!p) return;
    history.pushState({ conlerCase: true }, "", location.pathname + location.search + "#" + p.slug);
    show(p, card);
  }));

  dialog.addEventListener("click", e => {
    if (e.target.closest(".cp-close")) { close(); return; }
    const todo = e.target.closest("[data-todo]");
    if (todo) { e.preventDefault(); return; }
    const next = e.target.closest("[data-next]");
    if (next && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const p = projects.find(item => item.slug === next.dataset.next);
      history.replaceState(history.state, "", location.pathname + location.search + "#" + p.slug);
      show(p);
    }
  });
  dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
  dialog.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== "Tab") return;
    const focusable = [...dialog.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')]
      .filter(n => !n.closest("[inert]") && n.getClientRects().length && getComputedStyle(n).visibility !== "hidden");
    if (!focusable.length) { e.preventDefault(); dialog.focus(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      e.preventDefault(); first.focus();
    }
  });
  dialog.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("popstate", route);
  window.addEventListener("hashchange", route);

  document.addEventListener("conler:langchange", () => {
    splitEls.forEach(n => {
      const card = n.closest("[data-case]");
      const t = timelines.get(card);
      if (n.matches(".cs-pill__name") && t && t.progress() < 1) t.progress(1);
      charMap.set(n, split(n));
    });
    intro.forEach(n => { n.textContent = tr(n.dataset.csIntro); });
    content.querySelectorAll("[data-cs-q]").forEach(n => { n.textContent = tr(n.dataset.csQ); });
    if (current) {
      content.querySelectorAll(".cp-tile > img").forEach((img, i) => {
        if (img.alt) img.alt = tr(current.name + " photography") + " — " + img.alt.split(" — ").pop();
      });
    }
  });

  route();
})();
