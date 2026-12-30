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

// Copy for the FAQ sidebar (topics and contact card).
  const faqSidebarCopy = {
    topicsLabel: 'Argomenti',
    topics: ['Collaborazione', 'Tempi', 'Costi', 'Preparazione', 'Revisioni', 'Dove lavoriamo'],
    people: 'Valentina e Sidney',
    title: 'Non trovi la risposta?',
    text: 'Scrivici, ti rispondiamo noi.',
    whatsapp: 'WhatsApp',
    newTab: 'si apre in una nuova scheda',
    email: 'Email'
  };
  const WHATSAPP_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const GMAIL_ICON = '<svg width="22" height="17" viewBox="52 42 88 66" aria-hidden="true" focusable="false"><path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"/><path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"/><path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"/><path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92"/><path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"/></svg>';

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
              <nav class="faq-modal__topics" aria-label="${faqSidebarCopy.topicsLabel}">
                <ul>
                  ${faqSidebarCopy.topics.map((topic, i) => { const id = 'faq-modal-' + String(i + 1).padStart(2, '0'); return '<li><button type="button" data-faq-topic="' + i + '" aria-controls="' + id + '">' + topic + '</button></li>'; }).join('')}
                </ul>
              </nav>
              <div class="list">
                ${items}
              </div>
              <aside class="faq-modal__card" aria-labelledby="faq-modal-contact-title">
                <div class="faq-modal__people">
                  <div class="faq-modal__avatars" aria-hidden="true"><span>V</span><span>S</span></div>
                  <span>${faqSidebarCopy.people}</span>
                </div>
                <h3 id="faq-modal-contact-title">${faqSidebarCopy.title}</h3>
                <p>${faqSidebarCopy.text}</p>
                <div class="faq-modal__actions">
                  <a class="faq-modal__contact faq-modal__contact--whatsapp" href="https://wa.me/393501818209" target="_blank" rel="noopener" aria-label="${faqSidebarCopy.whatsapp} (${faqSidebarCopy.newTab})">${WHATSAPP_ICON}<span>${faqSidebarCopy.whatsapp}</span></a>
                  <a class="faq-modal__contact faq-modal__contact--email" href="get-in-touch.html" data-faq-contact>${GMAIL_ICON}<span>${faqSidebarCopy.email}</span></a>
                </div>
              </aside>
            </div>
          </section>
        </div>
      </div>
    </div>
  </dialog>
</div>`);

    const body = root.querySelector('.faq-modal__body');
    const faqItems = [...root.querySelectorAll('.accordion .item')];
    const topicButtons = [...root.querySelectorAll('[data-faq-topic]')];
    const topicList = root.querySelector('.faq-modal__topics ul');
    let highlightTimer = 0, scrollFrame = 0;

    function setActive(index) {
      topicButtons.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      if (index >= 0 && topicList.scrollWidth > topicList.clientWidth) {
        const lr = topicList.getBoundingClientRect(), br = topicButtons[index].getBoundingClientRect();
        if (br.left < lr.left) topicList.scrollLeft -= lr.left - br.left;
        else if (br.right > lr.right) topicList.scrollLeft += br.right - lr.right;
      }
    }
    function clearHighlight() {
      clearTimeout(highlightTimer);
      faqItems.forEach(item => item.classList.remove('is-highlighted'));
    }
    function scrollToItem(item) {
      cancelAnimationFrame(scrollFrame);
      const answer = item.querySelector('.answer');
      const inner = item.querySelector('.answer-inner');
      const question = item.querySelector('.question');
      const start = performance.now();
      function distance() {
        const bodyRect = body.getBoundingClientRect();
        const itemRect = item.getBoundingClientRect();
        const remaining = Math.max(0, inner.getBoundingClientRect().height - answer.getBoundingClientRect().height);
        const paddingDiff = Math.max(0, parseFloat(getComputedStyle(question).paddingBottom) - 8);
        const height = itemRect.height + remaining - paddingDiff;
        const top = itemRect.top - bodyRect.top;
        if (top < 8) return top - 12;
        if (top + height > body.clientHeight - 8) return Math.min(top - 12, top + height - body.clientHeight + 12);
        return 0;
      }
      // Follow the accordion as it expands, scrolling only the modal body.
      function step(now) {
        const elapsed = now - start;
        const delta = distance();
        if (Math.abs(delta) >= 1) {
          body.scrollTop += reduced.matches || Math.abs(delta) < 3 ? delta : delta * .18;
        }
        if (elapsed < 850) scrollFrame = requestAnimationFrame(step);
      }
      if (reduced.matches) body.scrollTop += distance();
      scrollFrame = requestAnimationFrame(step);
    }
    ['wheel', 'touchstart', 'pointerdown'].forEach(type => {
      body.addEventListener(type, e => {
        if (!e.target.closest('[data-faq-topic]')) cancelAnimationFrame(scrollFrame);
      }, { passive: true });
    });

    topicButtons.forEach((button, i) => {
      button.addEventListener('click', () => {
        const item = faqItems[i], input = item.querySelector('.toggle');
        input.checked = true;
        setActive(i);
        clearHighlight();
        void item.offsetWidth;
        item.classList.add('is-highlighted');
        highlightTimer = setTimeout(clearHighlight, 1600);
        scrollToItem(item);
      });
    });
    faqItems.forEach((item, i) => {
      item.querySelector('.toggle').addEventListener('change', e => {
        if (e.target.checked) setActive(i);
        else if (topicButtons[i].hasAttribute('aria-current')) {
          let last = -1;
          faqItems.forEach((other, n) => { if (other.querySelector('.toggle').checked) last = n; });
          setActive(last);
        }
      });
    });

    const modal = createDialog(root, {
      onOpened() { body.scrollTop = 0; },
      onClosed() {
        root.querySelectorAll('.accordion .toggle').forEach(input => { input.checked = false; });
        clearHighlight();
        cancelAnimationFrame(scrollFrame);
        setActive(-1);
        topicList.scrollLeft = 0;
      }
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
