(() => {
  const section = document.getElementById("selected-work");
  if (!section) return;
  const acc = section.querySelector(".sw-acc");
  const items = [...acc.querySelectorAll(".sw-item")];
  if (!items.length) return;

  const mobile = window.matchMedia("(max-width: 1100px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 6000;
  let current = Math.max(0, items.findIndex(item => item.classList.contains("is-open")));
  let paused = mobile.matches || reduced.matches;
  let hovered = false;
  let keyboardFocus = false;
  let visible = false;
  let timer = null;

  const translate = text => {
    const i18n = window.conlerI18n;
    return i18n && typeof i18n.t === "function" ? (i18n.t(text) || text) : text;
  };

  function sync() {
    clearTimeout(timer);
    timer = null;
    const running = visible && !paused && !hovered && !keyboardFocus && !document.hidden;
    items.forEach((item, i) => {
      const active = i === current;
      const name = item.dataset.project;
      item.classList.toggle("is-open", active);
      item.classList.toggle("is-paused", paused);
      item.classList.remove("is-running");
      item.querySelector(".sw-strip").setAttribute("aria-expanded", String(active));
      const body = item.querySelector(".sw-body");
      body.inert = !active;
      body.setAttribute("aria-hidden", String(!active));
      const label = active ? translate(paused ? "Play" : "Pause") : translate("Open") + " " + name;
      item.querySelector(".sw-toggle").setAttribute("aria-label", label);
    });
    if (running) {
      void items[current].offsetWidth;
      items[current].classList.add("is-running");
      timer = setTimeout(() => open((current + 1) % items.length), duration);
    }
  }

  function open(index, user) {
    if (index !== current) {
      const previous = items[current];
      const focused = document.activeElement;
      current = index;
      sync();
      if (previous !== items[current] && previous.querySelector(".sw-body").contains(focused)) {
        items[current].querySelector(".sw-strip").focus({ preventScroll: true });
      }
    }
    if (user && mobile.matches) {
      setTimeout(() => items[index].scrollIntoView({
        block: "nearest",
        behavior: reduced.matches ? "auto" : "smooth"
      }), 50);
    }
  }

  items.forEach((item, i) => {
    item.querySelector(".sw-strip").addEventListener("click", () => open(i, true));
    item.querySelector(".sw-toggle").addEventListener("click", event => {
      event.stopPropagation();
      if (i !== current) {
        open(i, true);
        return;
      }
      paused = !paused;
      if (!paused) keyboardFocus = false;
      sync();
    });
  });

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  let hoverTimer = null;
  let hoverIndex = -1;
  let lastX = null;
  let lastY = null;

  function cancelHover() {
    clearTimeout(hoverTimer);
    hoverTimer = null;
    hoverIndex = -1;
  }

  function hoverPanel(target) {
    const item = target && target.closest ? target.closest(".sw-item") : null;
    return item ? items.indexOf(item) : -1;
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const moved = lastX !== event.clientX || lastY !== event.clientY;
    lastX = event.clientX;
    lastY = event.clientY;
    if (!canHover.matches || mobile.matches) {
      cancelHover();
      return;
    }
    if (!acc.contains(event.target)) {
      cancelHover();
      return;
    }
    // Panels sliding under a stationary cursor must not open another panel.
    if (!moved) return;
    const index = hoverPanel(event.target);
    if (index === hoverIndex && index !== -1) return;
    cancelHover();
    if (index === -1 || index === current) return;
    hoverIndex = index;
    hoverTimer = setTimeout(() => {
      hoverTimer = null;
      hoverIndex = -1;
      if (!canHover.matches || mobile.matches || index === current) return;
      if (hoverPanel(document.elementFromPoint(lastX, lastY)) !== index) return;
      if (!hovered) {
        hovered = true;
        sync();
      }
      open(index, true);
    }, 140);
  }, { passive: true });

  acc.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse") cancelHover();
  });
  acc.addEventListener("click", cancelHover, true);
  canHover.addEventListener("change", cancelHover);
  mobile.addEventListener("change", cancelHover);

  acc.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" && !hovered) {
      hovered = true;
      sync();
    }
  });
  acc.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && hovered) {
      hovered = false;
      sync();
    }
  });
  acc.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible") && !event.target.classList.contains("sw-toggle") && !keyboardFocus) {
      keyboardFocus = true;
      sync();
    }
  });
  acc.addEventListener("focusout", event => {
    if (!acc.contains(event.relatedTarget) && keyboardFocus) {
      keyboardFocus = false;
      sync();
    }
  });

  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      paused = true;
      sync();
    }
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      const next = entry.isIntersecting && (entry.intersectionRatio >= .3 || (visible && entry.intersectionRatio > 0));
      if (next !== visible) {
        visible = next;
        sync();
      }
    }, { threshold: [0, .3] });
    observer.observe(acc);
  } else {
    visible = true;
  }
  sync();
})();
