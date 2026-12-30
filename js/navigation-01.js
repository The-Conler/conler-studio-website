function navigation01(scope = document) {
  const nav = scope.querySelector(".navigation-01");
  if (!nav) return;
  if (nav.dataset.navigation01Initialized === "true") return;
  nav.dataset.navigation01Initialized = "true";

  const header = nav.closest("header");
  const menuToggle = header && header.querySelector(".nav-menu-toggle");
  const contactTrigger = header && header.querySelector("[data-flyout=\"contact\"]");
  const mobileMq = window.matchMedia("(max-width: 900px)");
  const isMobileNav = () => mobileMq.matches;
  let closeFlyout = () => {};
  let collapseAccordions = () => {};
  let syncNavMode = () => {};

  const closeMobileNav = () => {
    if (!header) return;
    header.classList.remove("is-mobile-nav-open");
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
    }
    document.documentElement.style.overflow = "";
    collapseAccordions();
  };

  const openMobileNav = () => {
    if (!header) return;
    header.classList.add("is-mobile-nav-open");
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "true");
      menuToggle.setAttribute("aria-label", "Close menu");
    }
    document.documentElement.style.overflow = "hidden";
  };

  const getOffsetWithin = (element, ancestor) => {
    let left = 0;
    let top = 0;

    for (let node = element; node && node !== ancestor; node = node.offsetParent) {
      left += node.offsetLeft;
      top += node.offsetTop;
    }

    return { left, top };
  };

  const onIntent = (items, activate) => {
    items.forEach((item) => {
      item.addEventListener("pointerenter", () => activate(item));
      item.addEventListener("focusin", () => activate(item));
    });
  };

  const createPillController = ({ container, pill, items }) => {
    const movePill = (item) => {
      const itemOffset = getOffsetWithin(item, container);

      pill.style.height = `${item.offsetHeight}px`;
      pill.style.transform = `translate3d(0, ${itemOffset.top}px, 0)`;
      pill.classList.add("is-visible");
    };

    const firstOffset = getOffsetWithin(items[0], container);
    pill.style.width = `${items[0].offsetWidth}px`;
    pill.style.left = `${firstOffset.left}px`;

    let canSlide = false;

    const activateItem = (item, instant = false) => {
      if (instant || !canSlide) {
        pill.classList.add("is-instant");
        movePill(item);
        pill.offsetHeight;
        pill.classList.remove("is-instant");
      } else {
        movePill(item);
      }
      canSlide = true;
    };

    return { activateItem, resetSlide: () => { canSlide = false; } };
  };

  const flyout = nav.querySelector(".nav-flyout");
  const flyoutBg = flyout && flyout.querySelector(".nav-flyout__bg");
  const flyoutViewport = flyout && flyout.querySelector(".nav-flyout__viewport");

  if (flyout && flyoutBg && flyoutViewport) {
    const PANEL_CLASSES = [
      "is-active",
      "is-leaving-left",
      "is-leaving-right",
      "is-enter-right",
      "is-enter-left",
    ];
    const FOCUSABLE_SELECTOR =
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const flyoutFrameElements = [flyoutBg, flyoutViewport];

    const registry = new Map();
    let currentTrigger = null;
    let closeTimeout;
    let closeHandler = null;
    let contactLeaveTimeout;

    const resetPanel = (panel) => panel.classList.remove(...PANEL_CLASSES);

    const setPanelInert = (panel, inert) => {
      panel.inert = inert;
      panel.setAttribute("aria-hidden", inert ? "true" : "false");
    };

    const getPanelFocusables = (panel) => [...panel.querySelectorAll(FOCUSABLE_SELECTOR)];
    const focusFirstInPanel = (panel) => getPanelFocusables(panel)[0]?.focus();

    const clearCloseWatchers = () => {
      clearTimeout(closeTimeout);
      if (closeHandler) {
        flyoutBg.removeEventListener("transitionend", closeHandler);
        closeHandler = null;
      }
    };

    const setBg = (panelRect, x) => {
      const w = `${panelRect.width}px`;
      const h = `${panelRect.height}px`;
      const xOffset = `${x}px`;
      flyoutFrameElements.forEach((element) => {
        element.style.width = w;
        element.style.height = h;
        element.style.setProperty("--flyout-x", xOffset);
      });
    };

    const navItems = [...nav.querySelectorAll(".nav-list > li > .nav-item")];
    if (contactTrigger && !navItems.includes(contactTrigger)) navItems.push(contactTrigger);

    navItems.forEach((trigger, index) => {
      const key = trigger.dataset.flyout;
      if (!key) return;
      const panel = flyout.querySelector(`.nav-flyout__panel[data-panel="${key}"]`);
      if (!panel) return;
      registry.set(trigger, { panel, index });
      setPanelInert(panel, true);
    });

    const enhancePanel = (key, hooks) => {
      const trigger = header && header.querySelector(`.nav-item[data-flyout="${key}"]`);
      const entry = trigger && registry.get(trigger);
      if (entry) Object.assign(entry, hooks);
    };

    const getPosition = (trigger, entry) => {
      if (isMobileNav()) return 0;
      const triggerRect = trigger.getBoundingClientRect();
      const width = entry.panel.offsetWidth;
      const flyoutLeft = flyout.getBoundingClientRect().left;
      const preferred = trigger.dataset.flyout === "contact"
        ? triggerRect.right - width
        : flyoutLeft + triggerRect.left - nav.getBoundingClientRect().left;
      const min = 16;
      const max = document.documentElement.clientWidth - 16 - width;
      const clamped = Math.max(min, Math.min(preferred, max));
      return clamped - flyoutLeft;
    };

    const open = (trigger, { focusFirst = false } = {}) => {
      const entry = registry.get(trigger);
      if (!entry) return;
      clearTimeout(contactLeaveTimeout);
      if (trigger === currentTrigger) {
        if (focusFirst) focusFirstInPanel(entry.panel);
        return;
      }

      clearCloseWatchers();
      flyout.hidden = false;

      const prevEntry = currentTrigger ? registry.get(currentTrigger) : null;
      const mobile = isMobileNav();
      const panelRect = {
        width: mobile ? entry.panel.scrollWidth : entry.panel.offsetWidth,
        height: mobile ? entry.panel.scrollHeight : entry.panel.offsetHeight,
      };
      const x = getPosition(trigger, entry);
      flyout.classList.toggle("is-contact", trigger.dataset.flyout === "contact");
      flyout.style.setProperty("--flyout-x", `${x}px`);
      flyout.style.setProperty("--flyout-width", `${panelRect.width}px`);

      if (!prevEntry) {
        registry.forEach((e) => {
          resetPanel(e.panel);
          setPanelInert(e.panel, true);
        });

        flyoutBg.classList.add("is-instant");
        flyoutViewport.classList.add("is-instant");
        setBg(panelRect, x);
        flyoutBg.offsetHeight;
        flyoutBg.classList.remove("is-instant");
        flyoutViewport.classList.remove("is-instant");

        resetPanel(entry.panel);
        entry.panel.classList.add("is-active");
        setPanelInert(entry.panel, false);
        flyout.classList.add("is-open");
      } else if (mobile) {
        flyout.classList.add("is-open");
        setBg(panelRect, x);

        prevEntry.panel.classList.remove("is-active");
        setPanelInert(prevEntry.panel, true);
        if (prevEntry.onDeactivate) prevEntry.onDeactivate();

        resetPanel(entry.panel);
        entry.panel.classList.add("is-active");
        setPanelInert(entry.panel, false);
      } else {
        flyout.classList.add("is-open");
        const direction = Math.sign(entry.index - prevEntry.index) || 1;
        setBg(panelRect, x);

        prevEntry.panel.classList.remove("is-active");
        prevEntry.panel.classList.add(
          direction > 0 ? "is-leaving-left" : "is-leaving-right",
        );
        setPanelInert(prevEntry.panel, true);
        if (prevEntry.onDeactivate) prevEntry.onDeactivate();

        resetPanel(entry.panel);
        entry.panel.classList.add(
          direction > 0 ? "is-enter-right" : "is-enter-left",
        );
        entry.panel.offsetHeight;
        entry.panel.classList.remove("is-enter-right", "is-enter-left");
        entry.panel.classList.add("is-active");
        setPanelInert(entry.panel, false);
      }

      if (currentTrigger && currentTrigger !== trigger) {
        currentTrigger.setAttribute("aria-expanded", "false");
      }
      trigger.setAttribute("aria-expanded", "true");
      currentTrigger = trigger;

      if (entry.onActivate) entry.onActivate();
      if (focusFirst) focusFirstInPanel(entry.panel);
    };

    const finalizeClose = () => {
      registry.forEach((entry) => {
        resetPanel(entry.panel);
        setPanelInert(entry.panel, true);
        if (entry.onDeactivate) entry.onDeactivate();
      });
    };

    const close = () => {
      clearTimeout(contactLeaveTimeout);
      if (currentTrigger === null) return;

      clearCloseWatchers();
      const closingEntry = registry.get(currentTrigger);
      currentTrigger.setAttribute("aria-expanded", "false");
      currentTrigger = null;

      if (closingEntry) {
        resetPanel(closingEntry.panel);
        setPanelInert(closingEntry.panel, true);
        if (closingEntry.onDeactivate) closingEntry.onDeactivate();
      }

      flyout.classList.remove("is-open");

      let closed = false;
      const finalize = () => {
        if (closed) return;
        closed = true;
        flyout.hidden = true;
        finalizeClose();
        clearCloseWatchers();
      };

      closeHandler = (event) => {
        if (event.target !== flyoutBg) return;
        if (
          event.propertyName !== "background-color" &&
          event.propertyName !== "backdrop-filter" &&
          event.propertyName !== "-webkit-backdrop-filter"
        ) {
          return;
        }
        if (flyout.classList.contains("is-open")) return;
        finalize();
      };

      flyoutBg.addEventListener("transitionend", closeHandler);
      closeTimeout = setTimeout(() => {
        if (!flyout.classList.contains("is-open")) finalize();
      }, 220);
    };

    const handlePanelTab = (event) => {
      const trigger = currentTrigger;
      if (!trigger) return;

      const entry = registry.get(trigger);
      if (!entry || !entry.panel.contains(event.target)) return;

      const focusables = getPanelFocusables(entry.panel);
      if (!focusables.length) return;

      if (event.shiftKey) {
        if (event.target !== focusables[0]) return;
        event.preventDefault();
        close();
        trigger.focus();
        return;
      }

      if (event.target !== focusables[focusables.length - 1]) return;
      const nextNavItem = navItems[entry.index + 1];
      if (nextNavItem) {
        event.preventDefault();
        close();
        nextNavItem.focus();
      } else if (trigger === contactTrigger) {
        event.preventDefault();
        close();
        const main = document.querySelector("main");
        const next = main && [...main.querySelectorAll(FOCUSABLE_SELECTOR)].find(
          (el) => el.getClientRects().length && !el.closest("[inert]")
        );
        if (next) next.focus();
        else trigger.focus();
      }
    };
    const initMegaPanel = () => {
      const panel = flyout.querySelector('.nav-flyout__panel[data-panel="product"]');
      if (!panel) return;

      const sidebar = panel.querySelector(".nav-dropdown__sidebar");
      const sidebarPill = panel.querySelector(".nav-dropdown__pill");
      const sidebarItems = panel.querySelectorAll(".nav-dropdown__item");
      const previewPanels = panel.querySelectorAll(".nav-dropdown__preview-panel");
      if (!sidebar || !sidebarPill || !sidebarItems.length || !previewPanels.length) {
        return;
      }

      let restingPreviewIndex = null;
      let previewZIndex = 0;
      let pendingPreviewEnter = null;
      let pendingPreviewFinish = null;
      const PREVIEW_CLASSES = ["is-entering", "is-entering-active"];

      const clearPendingPreviewEnter = () => {
        if (pendingPreviewEnter && pendingPreviewFinish) {
          pendingPreviewEnter.removeEventListener("transitionend", pendingPreviewFinish);
        }
        pendingPreviewEnter = null;
        pendingPreviewFinish = null;
      };

      const resetPreviewPanels = (activeIndex, restore = true) => {
        previewPanels.forEach((p, i) => {
          p.classList.remove(...PREVIEW_CLASSES);
          if (restore) p.style.zIndex = "";
          p.classList.toggle("is-active", i === activeIndex);
        });
      };

      const setActivePreview = (index, instant = false) => {
        const nextPanel = previewPanels[index];
        if (!nextPanel) return;
        if (index === restingPreviewIndex && !instant) return;

        clearPendingPreviewEnter();

        if (instant) {
          resetPreviewPanels(index);
          restingPreviewIndex = index;
          previewZIndex = 0;
          return;
        }

        previewZIndex += 1;
        nextPanel.style.zIndex = String(previewZIndex);
        nextPanel.classList.remove("is-active");
        nextPanel.classList.add("is-entering");
        nextPanel.offsetHeight;
        nextPanel.classList.add("is-entering-active");

        pendingPreviewEnter = nextPanel;
        pendingPreviewFinish = (event) => {
          if (event.target !== nextPanel) return;
          if (event.propertyName !== "opacity") return;
          clearPendingPreviewEnter();
          resetPreviewPanels(index, false);
          restingPreviewIndex = index;
        };

        nextPanel.addEventListener("transitionend", pendingPreviewFinish);
      };

      const { activateItem, resetSlide } = createPillController({
        container: sidebar,
        pill: sidebarPill,
        items: sidebarItems,
      });

      const activateSidebarItem = (item, instant = false) => {
        activateItem(item, instant);
        setActivePreview(Number(item.dataset.previewIndex), instant);
      };

      onIntent(sidebarItems, activateSidebarItem);

      enhancePanel("product", {
        onActivate: () => {
          resetSlide();
          setActivePreview(0, true);
        },
        onDeactivate: () => {
          resetSlide();
          sidebarPill.classList.remove("is-visible");
          clearPendingPreviewEnter();
          resetPreviewPanels(0);
          restingPreviewIndex = null;
          previewZIndex = 0;
        },
      });
    };

    const initSimplePanel = (key = "solutions") => {
      const panel = flyout.querySelector(`.nav-flyout__panel[data-panel="${key}"]`);
      if (!panel) return;

      const inner = panel.querySelector(".nav-dropdown__inner");
      const pill = panel.querySelector(".nav-dropdown__pill");
      const items = panel.querySelectorAll(".nav-dropdown__item");
      if (!inner || !pill || !items.length) return;

      const { activateItem, resetSlide } = createPillController({
        container: inner,
        pill,
        items,
      });

      onIntent(items, activateItem);

      enhancePanel(key, {
        onActivate: () => {
          resetSlide();
        },
        onDeactivate: () => {
          resetSlide();
          pill.classList.remove("is-visible");
        },
      });
    };

    initMegaPanel();
    initSimplePanel();
    initSimplePanel("contact");
    closeFlyout = close;

    const contactMobileSlot = nav.querySelector("[data-contact-slot]");
    const contactDesktopSlot = header && header.querySelector("[data-contact-shortcut]");

    const placeContactTrigger = (mobile) => {
      if (!contactTrigger || !contactMobileSlot || !contactDesktopSlot) return;
      if (mobile) {
        if (contactTrigger.parentElement !== contactMobileSlot) {
          contactMobileSlot.insertBefore(contactTrigger, contactMobileSlot.firstElementChild);
        }
      } else if (contactTrigger.nextElementSibling !== contactDesktopSlot) {
        contactDesktopSlot.parentElement.insertBefore(contactTrigger, contactDesktopSlot);
      }
    };

    const accordions = new Map();
    registry.forEach((entry, trigger) => {
      const accordion = nav.querySelector(
        `.nav-accordion[data-accordion="${trigger.dataset.flyout}"]`
      );
      const li = trigger.closest("li") || (accordion && accordion.closest("li"));
      const slot = li && li.querySelector(".nav-accordion__inner");
      if (li && slot) accordions.set(trigger, { li, slot, panel: entry.panel });
    });

    let panelsInAccordion = false;
    const homePanels = Array.prototype.slice.call(
      flyoutViewport.querySelectorAll(".nav-flyout__panel"),
    );

    const relocatePanels = (toMobile) => {
      placeContactTrigger(toMobile);
      if (toMobile === panelsInAccordion) return;
      if (toMobile) {
        accordions.forEach(({ slot, panel }) => {
          resetPanel(panel);
          panel.classList.add("is-accordion");
          slot.appendChild(panel);
        });
      } else {
        homePanels.forEach((panel) => {
          resetPanel(panel);
          panel.classList.remove("is-accordion");
          flyoutViewport.appendChild(panel);
        });
      }
      panelsInAccordion = toMobile;
    };

    const collapseAllAccordions = () => {
      accordions.forEach(({ li, panel }, trigger) => {
        li.classList.remove("is-expanded");
        trigger.setAttribute("aria-expanded", "false");
        setPanelInert(panel, true);
      });
    };

    const toggleAccordion = (trigger) => {
      const data = accordions.get(trigger);
      if (!data) return;
      const willExpand = !data.li.classList.contains("is-expanded");
      accordions.forEach(({ li, panel }, other) => {
        if (other === trigger) return;
        li.classList.remove("is-expanded");
        other.setAttribute("aria-expanded", "false");
        setPanelInert(panel, true);
      });
      data.li.classList.toggle("is-expanded", willExpand);
      trigger.setAttribute("aria-expanded", willExpand ? "true" : "false");
      setPanelInert(data.panel, !willExpand);
    };

    collapseAccordions = collapseAllAccordions;
    syncNavMode = () => {
      relocatePanels(isMobileNav());
      if (isMobileNav()) collapseAllAccordions();
    };
    syncNavMode();

    const mobileContactShortcut = header && header.querySelector("[data-contact-shortcut]");
    if (mobileContactShortcut && contactTrigger) {
      mobileContactShortcut.addEventListener("click", () => {
        if (!isMobileNav()) return;
        const data = accordions.get(contactTrigger);
        if (!data) return;
        if (header.classList.contains("is-mobile-nav-open") && data.li.classList.contains("is-expanded")) {
          closeMobileNav();
          return;
        }
        if (!header.classList.contains("is-mobile-nav-open")) openMobileNav();
        if (!data.li.classList.contains("is-expanded")) toggleAccordion(contactTrigger);
        contactTrigger.focus({ preventScroll: true });
      });
    }

    nav.addEventListener("click", (event) => {
      if (!isMobileNav()) return;
      const link = event.target.closest("a[href]");
      if (link && nav.contains(link)) closeMobileNav();
    });

    const OPEN_KEYS = ["Enter", " ", "Spacebar", "ArrowDown"];
    registry.forEach((_entry, trigger) => {
      trigger.addEventListener("pointerenter", () => {
        if (isMobileNav()) return;
        open(trigger);
      });
      trigger.addEventListener("keydown", (event) => {
        if (!OPEN_KEYS.includes(event.key)) return;
        event.preventDefault();
        if (isMobileNav()) {
          toggleAccordion(trigger);
          return;
        }
        open(trigger, { focusFirst: true });
      });
      trigger.addEventListener("click", (event) => {
        if (!isMobileNav()) {
          // Allow touch devices at desktop widths to open the same dropdown.
          if (event.pointerType === "touch" || event.pointerType === "pen") open(trigger);
          return;
        }
        event.preventDefault();
        toggleAccordion(trigger);
      });
    });

    navItems.forEach((item) => {
      if (registry.has(item)) return;
      item.addEventListener("pointerenter", () => {
        if (isMobileNav()) return;
        close();
      });
      item.addEventListener("click", () => {
        if (!isMobileNav()) return;
        closeMobileNav();
      });
    });

    const scheduleContactClose = (event) => {
      const next = event.relatedTarget;
      if (next instanceof Node && (nav.contains(next) || (contactTrigger && contactTrigger.contains(next)))) {
        return;
      }
      clearTimeout(contactLeaveTimeout);
      contactLeaveTimeout = setTimeout(() => {
        if (!isMobileNav() && currentTrigger && currentTrigger === contactTrigger) close();
      }, 180);
    };

    nav.addEventListener("pointerenter", () => clearTimeout(contactLeaveTimeout));
    nav.addEventListener("pointerleave", (event) => {
      if (isMobileNav()) return;
      if (currentTrigger && currentTrigger === contactTrigger) {
        scheduleContactClose(event);
        return;
      }
      close();
    });

    if (contactTrigger) {
      contactTrigger.addEventListener("pointerenter", () => clearTimeout(contactLeaveTimeout));
      contactTrigger.addEventListener("pointerleave", (event) => {
        if (isMobileNav()) return;
        scheduleContactClose(event);
      });
    }

    const keyboardScope = header || nav;
    keyboardScope.addEventListener("keydown", (event) => {
      if (event.key === "Tab" && !isMobileNav()) {
        handlePanelTab(event);
        return;
      }
      if (event.key !== "Escape") return;
      if (currentTrigger !== null) {
        const trigger = currentTrigger;
        close();
        trigger.focus();
        return;
      }
      if (isMobileNav() && header && header.classList.contains("is-mobile-nav-open")) {
        closeMobileNav();
        if (menuToggle) menuToggle.focus();
      }
    });

    nav.addEventListener("focusout", (event) => {
      if (!nav.contains(event.relatedTarget)) close();
    });

    if (contactTrigger) {
      contactTrigger.addEventListener("focusout", (event) => {
        const next = event.relatedTarget;
        if (isMobileNav() || currentTrigger !== contactTrigger) return;
        if (next instanceof Node && (nav.contains(next) || contactTrigger.contains(next))) return;
        close();
      });
    }

    const repositionOpenPanel = () => {
      if (!currentTrigger || isMobileNav()) return;
      const entry = registry.get(currentTrigger);
      if (entry) {
        const x = getPosition(currentTrigger, entry);
        flyoutFrameElements.forEach((element) => element.style.setProperty("--flyout-x", `${x}px`));
        flyout.style.setProperty("--flyout-x", `${x}px`);
      }
    };
    const headerShellForFlyout = header && header.querySelector(".header-shell");
    if (headerShellForFlyout) {
      let repositionUntil = 0;
      let repositionFrame = 0;
      const track = () => {
        repositionOpenPanel();
        if (currentTrigger && performance.now() < repositionUntil) {
          repositionFrame = requestAnimationFrame(track);
        } else {
          repositionFrame = 0;
        }
      };
      headerShellForFlyout.addEventListener("transitionrun", (event) => {
        if (event.target !== headerShellForFlyout || event.propertyName !== "max-width" || !currentTrigger) return;
        repositionUntil = performance.now() + 850;
        if (!repositionFrame) repositionFrame = requestAnimationFrame(track);
      });
      headerShellForFlyout.addEventListener("transitionend", (event) => {
        if (event.target === headerShellForFlyout) repositionOpenPanel();
      });
    }
    window.addEventListener("resize", repositionOpenPanel);

    document.addEventListener("click", (event) => {
      if (isMobileNav() || !currentTrigger) return;
      if (header && !header.contains(event.target)) close();
    });
  }

  const list = nav.querySelector(".nav-list");
  const pill = nav.querySelector(".nav-hover-bg");
  const items = [...nav.querySelectorAll(".nav-list > li > .nav-item")].filter(
    (item) => item !== contactTrigger
  );
  if (!list || !pill || !items.length) return;

  const movePill = (item) => {
    const listRect = list.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();

    pill.style.width = `${itemRect.width}px`;
    pill.style.transform = `translate3d(${itemRect.left - listRect.left}px, ${itemRect.top - listRect.top}px, 0)`;
    pill.classList.add("is-visible");
  };

  const firstRect = items[0].getBoundingClientRect();
  pill.style.height = `${firstRect.height}px`;

  let canSlide = false;

  const resetNavPill = () => {
    canSlide = false;
    pill.classList.remove("is-visible");
  };

  const activateNavItem = (item) => {
    if (!canSlide) {
      pill.classList.add("is-instant");
      movePill(item);
      pill.offsetHeight;
      pill.classList.remove("is-instant");
    } else {
      movePill(item);
    }
    canSlide = true;
  };

  onIntent(items, (item) => {
    if (isMobileNav()) return;
    activateNavItem(item);
  });

  nav.addEventListener("pointerleave", () => {
    if (isMobileNav()) return;
    resetNavPill();
  });

  nav.addEventListener("focusout", (event) => {
    if (!nav.contains(event.relatedTarget)) resetNavPill();
  });

  if (menuToggle && header) {
    menuToggle.addEventListener("click", () => {
      if (!isMobileNav()) return;
      if (header.classList.contains("is-mobile-nav-open")) {
        closeMobileNav();
        closeFlyout();
        return;
      }
      openMobileNav();
    });

    const mobileShortcut = header.querySelector("[data-contact-shortcut]");
    document.addEventListener("click", (event) => {
      if (!isMobileNav()) return;
      if (!header.classList.contains("is-mobile-nav-open")) return;
      if (nav.contains(event.target) || menuToggle.contains(event.target)) return;
      if (mobileShortcut && mobileShortcut.contains(event.target)) return;
      closeMobileNav();
      closeFlyout();
    });

    mobileMq.addEventListener("change", () => {
      closeFlyout();
      closeMobileNav();
      syncNavMode();
    });
  }

  if (header) {
    const headerShell = header.querySelector(".header-shell");
    const scrollThreshold = 130;
    let scrollTicking = false;

    const readPxVar = (styles, name, fallback) => {
      const value = Number.parseFloat(styles.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };

    const syncHeaderShellMax = () => {
      if (!headerShell || isMobileNav()) {
        headerShell?.style.removeProperty("--header-shell-max");
        headerShell?.style.removeProperty("--header-shell-max-scrolled");
        return;
      }

      const headerShellStyles = window.getComputedStyle(headerShell);
      const available = header.clientWidth;
      const expandedMax = readPxVar(
        headerShellStyles,
        "--header-shell-expanded-max",
        available,
      );
      const scrolledMax = readPxVar(
        headerShellStyles,
        "--header-shell-scrolled-max",
        available,
      );
      headerShell.style.setProperty(
        "--header-shell-max",
        `${Math.min(expandedMax, available)}px`,
      );
      headerShell.style.setProperty(
        "--header-shell-max-scrolled",
        `${Math.min(scrolledMax, available)}px`,
      );
    };

    const updateHeaderScrolled = () => {
      header.classList.toggle("is-scrolled", window.scrollY > scrollThreshold);
      scrollTicking = false;
    };

    const onScroll = () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(updateHeaderScrolled);
    };

    syncHeaderShellMax();
    updateHeaderScrolled();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncHeaderShellMax);
    mobileMq.addEventListener("change", syncHeaderShellMax);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => navigation01());
} else {
  navigation01();
}
