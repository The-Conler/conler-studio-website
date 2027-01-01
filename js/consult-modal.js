/* Opens the Consulenze flow over the current page from the header's Contattaci menu.
   The flow itself is loaded on demand and shared with consulenze.html. */
(function () {
  'use strict';
  const currentScript = document.currentScript;
  const base = new URL('../', currentScript.src);
  const url = (path, version) => {
    const u = new URL(path, base);
    u.searchParams.set('v', String(version));
    return u.href;
  };
  const MARKUP = "<div data-consult-modal>\n    <dialog class=\"wl-modal\" data-wl-dialog aria-labelledby=\"consult-title\">\n      <div class=\"wl-shade\" data-wl-shade></div>\n      <canvas class=\"wl-sweep\" data-wl-sweep aria-hidden=\"true\"></canvas>\n      <div class=\"wl-center\" data-wl-center>\n        <div class=\"wl-popup\" data-wl-popup tabindex=\"-1\">\n          <div class=\"wl-head\">\n            <div class=\"wl-arrows\">\n              <button type=\"button\" class=\"wl-btn wl-icon\" data-wl-back aria-label=\"Indietro\"><svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.5 6 9 12l5.5 6\"/></svg></button>\n              <button type=\"button\" class=\"wl-btn wl-icon\" data-wl-forward aria-label=\"Avanti\"><svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.5 6 15 12l-5.5 6\"/></svg></button>\n            </div>\n            <div class=\"wl-as\" data-wl-as hidden><small data-wl-as-label>Richiesta di</small><b data-wl-as-name></b></div>\n            <div class=\"wl-head-right\">\n              <span class=\"wl-exit-label\" aria-hidden=\"true\">Esci</span>\n              <button type=\"button\" class=\"wl-btn wl-icon wl-close\" data-wl-close aria-label=\"Esci e torna alla copertina\"><svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"><path d=\"m7 7 10 10M17 7 7 17\"/></svg></button>\n            </div>\n          </div>\n          <div class=\"wl-body\" data-wl-body></div>\n          <ol class=\"wl-foot\" data-wl-foot aria-label=\"Avanzamento\"></ol>\n        </div>\n      </div>\n    </dialog>\n  </div>";

  const loaded = new Map();
  function script(path, version) {
    if (loaded.has(path)) return loaded.get(path);
    const promise = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = url(path, version);
      el.async = false;
      el.onload = () => resolve();
      el.onerror = () => {
        el.remove(); loaded.delete(path); reject(new Error('Could not load ' + path));
      };
      document.body.appendChild(el);
    });
    loaded.set(path, promise);
    return promise;
  }
  function style(path, version) {
    if (loaded.has(path)) return loaded.get(path);
    const promise = new Promise((resolve, reject) => {
      const el = document.createElement('link');
      el.rel = 'stylesheet';
      el.href = url(path, version);
      el.onload = () => resolve();
      el.onerror = () => {
        el.remove(); loaded.delete(path); reject(new Error('Could not load ' + path));
      };
      /* Keep the language overrides after the consultation styles. */
      const lang = document.querySelector('link[rel="stylesheet"][href*="css/i18n.css"]');
      document.head.insertBefore(el, lang || null);
    });
    loaded.set(path, promise);
    return promise;
  }

  function loadPdf() {
    return Promise.all([
      window.jspdf ? null : script('js/vendor/jspdf.umd.min.js', 1),
      window.ConlerBriefPdf ? null : script('js/consult-brief-pdf.js', 64),
      window.CONLER_PDF_FONTS ? null : script('js/pdf-fonts.js', 1)
    ]);
  }

  let loading = null;
  function load() {
    if (window.ConsulenzeFlow) return Promise.resolve();
    if (loading) return loading;
    loading = (async () => {
      await Promise.all([
        document.querySelector('link[rel="stylesheet"][href*="css/contact-modal.css"]') ? null : style('css/contact-modal.css', 4),
        style('css/consult-redesign.css', 4),
        window.ConlerQuestionIcons ? null : script('js/question-icons.js', 1),
        window.CONSULT_DATA ? null : script('js/consult-data.js', 1)
      ]);
      let root = document.querySelector('[data-consult-modal]');
      if (!root) {
        const template = document.createElement('template');
        template.innerHTML = MARKUP;
        root = template.content.firstElementChild;
        root.querySelector('[data-wl-close]').setAttribute('aria-label', 'Chiudi');
        document.body.appendChild(root);
      }
      window.ConlerConsultPdfLoader = loadPdf;
      await script('js/consult-flow.js', 4);
      if (!window.ConsulenzeFlow) throw new Error('Consulenze flow did not initialise');
      loadPdf().catch(() => {});
    })().catch(err => { loading = null; throw err; });
    return loading;
  }

  function isConsultLink(a) {
    if (!a || !a.getAttribute) return false;
    const href = a.getAttribute('href') || '';
    if (!/(^|\/)consulenze\.html(#[^]*)?$/.test(href)) return false;
    if (a.hasAttribute('data-consult-open')) return true; // client area tile
    return !!a.closest('.navigation-01, .navigation-01-header, .nav-flyout, .nav-accordion, #nav-panel-contact, [data-panel="contact"], [data-accordion="contact"]');
  }

  function closeMobileMenu() {
    const header = document.querySelector('.navigation-01-header');
    if (!header || !header.classList.contains('is-mobile-nav-open')) return;
    const toggle = header.querySelector('.nav-menu-toggle');
    if (toggle) toggle.click();
  }

  let pending = false;
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!isConsultLink(a) || (a.target && a.target !== '_self')) return;
    e.preventDefault();
    const mobile = matchMedia('(max-width: 900px)').matches;
    closeMobileMenu();
    const navEl = document.querySelector('.navigation-01');
    if (navEl && !mobile) navEl.dispatchEvent(new PointerEvent('pointerleave'));
    const toggle = document.querySelector('.nav-menu-toggle');
    const trigger = mobile && toggle ? toggle : a;

    const show = () => {
      closeMobileMenu();
      const d = document.querySelector('[data-consult-modal] [data-wl-dialog]');
      if (d && d.open && d.hasAttribute('data-shown')) return;
      window.ConsulenzeFlow.open(trigger);
    };
    if (window.ConsulenzeFlow) { show(); return; }
    if (pending) return;
    pending = true;
    a.setAttribute('aria-busy', 'true');
    let cancelled = false;
    const onKey = ev => { if (ev.key === 'Escape') cancelled = true; };
    document.addEventListener('keydown', onKey);
    load().then(() => {
      if (!cancelled && !document.querySelector('dialog[open]')) show();
    }).catch(err => {
      console.error(err);
      if (!cancelled) window.location.href = a.href;
    }).finally(() => {
      pending = false;
      a.removeAttribute('aria-busy');
      document.removeEventListener('keydown', onKey);
    });
  }, true);

  function markLinks() {
    document.querySelectorAll('a[href]').forEach(a => {
      if (isConsultLink(a)) {
        a.setAttribute('aria-haspopup', 'dialog');
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markLinks);
  else markLinks();

  function preload(e) {
    const a = e.target.closest && e.target.closest('a[href]');
    if (isConsultLink(a)) load().catch(() => {});
  }
  document.addEventListener('pointerover', preload, { passive: true });
  document.addEventListener('focusin', preload);
})();
