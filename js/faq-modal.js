/* FAQ pop-up. The accordion itself is native HTML and CSS only. */
(function () {
  'use strict';
  if (window.__conlerFaqModal) return;
  window.__conlerFaqModal = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const accountToggle = () => document.querySelector('[data-dropdown-toggle][aria-controls="account-menu"]');
  const visible = el => !!el && document.contains(el) && el.getClientRects().length &&
    getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');

  function createDialog(root, options = {}) {
    const dialog = root.querySelector('dialog');
    const popup = root.querySelector('[data-modal-popup]');
    let opener = null, overflow = '', closing = 0, downOnBackdrop = false;

    function finish(restore = true) {
      clearTimeout(closing);
      closing = 0;
      if (!dialog.open) return;
      dialog.close();
      dialog.removeAttribute('data-shown');
      document.documentElement.style.overflow = overflow;
      if (restore) {
        const target = visible(opener) ? opener : accountToggle();
        if (target) target.focus({ preventScroll: true });
      }
      if (options.onClosed) options.onClosed();
    }
    function open(trigger) {
      if (closing) {
        clearTimeout(closing);
        closing = 0;
      }
      if (!dialog.open) {
        opener = trigger || accountToggle();
        overflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        setTimeout(() => { if (dialog.open) document.documentElement.style.overflow = 'hidden'; }, 0);
        dialog.showModal();
      }
      void dialog.offsetWidth;
      dialog.setAttribute('data-shown', '');
      const initial = (options.initialFocus && options.initialFocus()) || root.querySelector('[data-modal-close]');
      if (initial) initial.focus({ preventScroll: true });
      if (options.onOpened) options.onOpened();
    }
    function close() {
      if (!dialog.open || closing) return;
      dialog.removeAttribute('data-shown');
      closing = setTimeout(() => finish(true), reduced.matches ? 0 : 150);
    }
    root.querySelector('[data-modal-close]').addEventListener('click', close);
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    const isBackdrop = t => t instanceof Element && (t === dialog || t.matches('[data-modal-backdrop]'));
    dialog.addEventListener('pointerdown', e => { downOnBackdrop = isBackdrop(e.target); });
    dialog.addEventListener('click', e => {
      if (downOnBackdrop && isBackdrop(e.target)) close();
      downOnBackdrop = false;
    });
    dialog.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = [...popup.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')]
        .filter(x => !x.disabled && !x.closest('[hidden]') && !x.closest('[inert]') && x.getClientRects().length);
      if (!f.length) { e.preventDefault(); popup.focus(); return; }
      const first = f[0], last = f[f.length - 1], active = document.activeElement;
      if (e.shiftKey && (active === first || active === popup || !popup.contains(active))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (active === last || !popup.contains(active))) {
        e.preventDefault(); first.focus();
      }
    });
    return {
      open, close, dialog, root,
      isOpen: () => dialog.open,
      dismiss: () => finish(false),
      getOpener: () => opener
    };
  }

  function bindTrigger(selector, callback) {
    document.addEventListener('click', e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const t = e.target instanceof Element ? e.target.closest(selector) : null;
      if (!t) return;
      e.preventDefault();
      const menu = t.closest('[data-dropdown]');
      let returnTo = t;
      if (menu) {
        const toggle = [...document.querySelectorAll('[data-dropdown-toggle]')]
          .find(x => x.getAttribute('aria-controls') === menu.id);
        if (toggle) {
          if (toggle.getAttribute('aria-expanded') === 'true') toggle.click();
          returnTo = toggle;
        }
      }
      callback(returnTo);
    });
  }

  function inject(html) {
    const holder = document.createElement('div');
    holder.innerHTML = html.trim();
    const root = holder.firstElementChild;
    document.body.appendChild(root);
    return root;
  }

  window.conlerAccountModalBase = { createDialog, bindTrigger, inject, accountToggle };

  const faqs = [
    ['Come funziona una collaborazione?', 'Partiamo da una conversazione per conoscere te e il tuo progetto. Poi definiamo insieme gli obiettivi e iniziamo a lavorare su brand story, brand identity, webdesign, brand care oppure foto e video, tenendoti aggiornato a ogni passo.'],
    ['Quanto tempo serve per un progetto?', 'Dipende dal tipo di progetto e da ciò che serve realizzare. Dopo aver ascoltato le tue esigenze, ti proponiamo una tempistica chiara e la concordiamo insieme prima di iniziare.'],
    ['Quanto costa un progetto?', 'Ogni progetto è diverso, quindi prepariamo un preventivo su misura dopo una prima consulenza. Troverai prezzo, servizi inclusi e tempi, così saprai tutto prima di cominciare.'],
    ['Cosa devo preparare prima di contattarvi?', 'Bastano poche informazioni su di te o sulla tua attività, quello che ti piacerebbe realizzare e, se li hai, alcuni materiali o riferimenti che ti ispirano. Se hai solo un’idea, va benissimo così.'],
    ['Quante revisioni sono incluse?', 'Lavoriamo insieme e raccogliamo i tuoi commenti durante il progetto. Il numero di revisioni dipende dal servizio scelto e viene indicato nel preventivo, prima di iniziare.'],
    ['Lavorate anche fuori dalla Sardegna?', 'Sì. Lavoriamo in Sardegna e nei Paesi Bassi, e possiamo seguirti anche da remoto. Collaboriamo con comuni, associazioni, aziende, hotel, B&B e organizzatori di eventi.']
  ];

  function boot() {
    if (!document.querySelector('.navigation-01-header')) return;
    const items = faqs.map(([q, a], i) => {
      const id = 'faq-modal-' + String(i + 1).padStart(2, '0');
      return `<article class="item">
          <input class="toggle" type="checkbox" id="${id}" />
          <label class="question" for="${id}">
            <span>${q}</span>
            <span class="icon" aria-hidden="true">
              <span class="icon-mark"></span>
            </span>
          </label>
          <div class="answer">
            <div class="answer-inner">
              <p>${a}</p>
            </div>
          </div>
        </article>`;
    }).join('\n');

    const root = inject(`<div data-faq-modal>
  <dialog class="faq-modal" id="faq-modal" aria-labelledby="faq-modal-title">
    <div class="faq-modal__shade" data-modal-backdrop></div>
    <div class="faq-modal__center" data-modal-backdrop>
      <div class="faq-modal__popup" data-modal-popup tabindex="-1">
        <div class="faq-modal__head">
          <button type="button" class="faq-modal__close" data-modal-close aria-label="Chiudi"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>
        </div>
        <div class="faq-modal__body">
          <section class="accordion" aria-labelledby="faq-modal-title">
            <header class="section-header">
              <h2 id="faq-modal-title">Domande<br />frequenti</h2>
              <p>Tutto quello che serve sapere prima di iniziare. Hai ancora dubbi? Scrivici.</p>
            </header>
            <hr class="divider" />
            <div class="content">
              <p class="label">FAQ</p>
              <div class="list">
                ${items}
              </div>
            </div>
          </section>
          <div class="faq-modal__footer"><a class="faq-modal__contact" href="get-in-touch.html" data-faq-contact>Scrivici</a></div>
        </div>
      </div>
    </div>
  </dialog>
</div>`);

    const body = root.querySelector('.faq-modal__body');
    const modal = createDialog(root, {
      onOpened() { body.scrollTop = 0; },
      onClosed() { root.querySelectorAll('.accordion .toggle').forEach(input => { input.checked = false; }); }
    });
    bindTrigger('[data-faq-open]', trigger => modal.open(trigger));
    root.querySelector('[data-faq-contact]').addEventListener('click', e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!window.conlerContactModal) return;
      e.preventDefault();
      const trigger = modal.getOpener() || accountToggle();
      modal.dismiss();
      window.conlerContactModal.open(trigger);
    });
    window.conlerFaqModal = { open: modal.open, close: modal.close };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
