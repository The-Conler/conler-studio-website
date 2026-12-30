/* Recupero email account — design only.
   TODO: connect this recovery request to a future backend. Currently it opens a prefilled mailto. */
(function () {
  'use strict';
  if (window.__conlerRecoverModal) return;
  window.__conlerRecoverModal = true;

  function boot() {
    const base = window.conlerAccountModalBase;
    if (!base || !document.querySelector('.navigation-01-header')) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const required = msg => v => v.trim() ? null : msg;
    const steps = [
      { id: 'intro', kind: 'intro', group: 0, optional: true, title: 'Nessun problema. Dicci chi sei e ti aiutiamo a recuperare l’accesso.' },
      { id: 'nome', kind: 'text', group: 0, title: 'Come ti chiami?', placeholder: 'Il tuo nome', autocomplete: 'given-name', validate: required('Scrivi il tuo nome per continuare.') },
      { id: 'cognome', kind: 'text', group: 0, title: 'E il tuo cognome?', placeholder: 'Il tuo cognome', autocomplete: 'family-name', validate: required('Ci serve anche il cognome.') },
      { id: 'azienda', kind: 'text', group: 0, optional: true, title: 'Qual è la tua azienda o attività?', placeholder: 'Azienda / nome attività (facoltativo)', autocomplete: 'organization', hint: 'Facoltativo: puoi anche saltare questo passaggio.' },
      { id: 'telefono', kind: 'text', group: 1, type: 'tel', title: 'Quale numero di telefono hai usato?', placeholder: '+39 333 123 4567', autocomplete: 'tel', validate: v => {
        const t = v.trim(), digits = t.replace(/\D/g, '');
        if (!t) return 'Lasciaci un numero di telefono.';
        return /^[+0-9().\s/-]+$/.test(t) && digits.length >= 6 && digits.length <= 15 ? null : 'Questo numero non sembra completo.';
      } },
      { id: 'note', kind: 'textarea', group: 1, optional: true, title: 'Vuoi aggiungere qualche dettaglio?', placeholder: 'Ricordi qualcosa dell’email? es. dominio, iniziale…', hint: 'Facoltativo: anche un piccolo dettaglio può aiutarci.' },
      { id: 'done', kind: 'done', group: 2, title: 'Richiesta inviata! Ti contattiamo al più presto per aiutarti.' }
    ];
    const DONE = steps.length - 1;
    const groups = ['Dati', 'Contatto', 'Fatto'];

    const root = base.inject(`<div data-recover-modal>
  <dialog class="rc-modal" id="recover-modal" aria-labelledby="recover-modal-title">
    <div class="rc-shade" data-modal-backdrop></div>
    <div class="rc-center" data-modal-backdrop>
      <div class="rc-popup" data-modal-popup tabindex="-1">
        <div class="rc-head">
          <div class="rc-arrows">
            <button type="button" class="rc-btn rc-icon" data-rc-back aria-label="Indietro"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6 9 12l5.5 6"/></svg></button>
            <button type="button" class="rc-btn rc-icon" data-rc-forward aria-label="Avanti"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6 15 12l-5.5 6"/></svg></button>
          </div>
          <button type="button" class="rc-btn rc-icon rc-close" data-modal-close aria-label="Chiudi"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>
        </div>
        <div class="rc-body"></div>
        <ol class="rc-foot" aria-label="Avanzamento"></ol>
      </div>
    </div>
  </dialog>
</div>`);

    const dialog = root.querySelector('dialog');
    const popup = root.querySelector('.rc-popup');
    const body = root.querySelector('.rc-body');
    const foot = root.querySelector('.rc-foot');
    const back = root.querySelector('[data-rc-back]');
    const forward = root.querySelector('[data-rc-forward]');
    let index = 0, reached = 0, answers = {}, screen = null;
    let ease = 'linear(0,-.021 7%,-.036 13%,-.042 20%,-.031 27%,.02 33%,.13 39%,.3 45%,.51 51%,.71 57%,.86 63%,.96 69%,1.021 74%,1.042 79%,1.034 85%,1.015 92%,1)';
    if (!CSS.supports('animation-timing-function', ease)) ease = 'ease-out';

    const anim = (el, frames, opts) => reduced.matches || !el ? null : el.animate(frames, { fill: 'backwards', ...opts });
    function enter(el, wait = 0, blur = 8) {
      anim(el, { translate: ['0 16px', '0 0'] }, { duration: 550, delay: wait, easing: 'cubic-bezier(.22,1,.36,1)' });
      anim(el, { opacity: [0, 1], filter: ['blur(' + blur + 'px)', 'blur(0px)'] }, { duration: 800, delay: wait, easing: ease });
    }
    function leave(el) {
      el.inert = true;
      el.style.pointerEvents = 'none';
      if (reduced.matches) { el.remove(); return; }
      anim(el, { opacity: [1, 0], translate: ['0 0', '0 -16px'], filter: ['blur(0px)', 'blur(8px)'] }, { duration: 220, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => el.remove(), 240);
    }
    function errorFor(s, value) {
      return s.validate ? s.validate(value || '') : null;
    }
    function valid(s) {
      if (s.optional || s.kind === 'intro') return true;
      const v = answers[s.id] || '';
      return !!v.trim() && !errorFor(s, v);
    }
    function title(s) {
      return `<h3 class="rc-title" id="recover-modal-title" aria-label="${esc(s.title)}">${s.title.split(' ').map((w, i, all) => `<span aria-hidden="true">${esc(w)}${i < all.length - 1 ? ' ' : ''}</span>`).join('')}</h3>`;
    }
    const arrow = '<button type="submit" class="rc-btn rc-arrow" aria-label="Continua"><span><svg class="rc-arrow-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5.75 20.25 12 14 18.25M19.5 12H3.75"/></svg></span></button>';
    const mark = '<span class="rc-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="1.5"><circle class="rc-track" cx="12" cy="12" r="9"/><circle class="rc-prog" cx="12" cy="12" r="9" pathLength="1" stroke-linecap="round" transform="rotate(-90 12 12)" stroke-dashoffset="1"/></svg><svg class="rc-full" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M7.75 12.46 10.56 15.25 15.25 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>';
    foot.innerHTML = groups.map(() => '<li>' + mark + '</li>').join('');

    function chrome() {
      back.disabled = index === 0 || index === DONE;
      forward.disabled = index >= DONE - 1 || index + 1 > reached;
      const g = steps[index].group;
      groups.forEach((label, n) => {
        const li = foot.children[n];
        const complete = index === DONE || n < g;
        const members = steps.filter(s => s.group === n);
        const progress = complete ? 1 : n === g ? (members.indexOf(steps[index]) + 1) / (members.length + 1) : 0;
        li.toggleAttribute('data-on', complete || n === g);
        li.toggleAttribute('data-complete', complete);
        const ring = li.querySelector('.rc-prog');
        ring.style.strokeDashoffset = String(1 - progress);
        ring.style.opacity = progress ? '1' : '0';
        li.lastChild.textContent = label;
        if (n === g && index !== DONE) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
      });
    }

    function focusStep() {
      const field = screen && screen.querySelector('[data-rc-input], [data-rc-start], [data-rc-finish]');
      (field || popup).focus({ preventScroll: true });
    }

    function mailtoHref() {
      const a = k => (answers[k] || '').trim().replace(/\r?\n/g, '\n');
      const clean = k => a(k).replace(/[\r\n]+/g, ' ');
      const subject = 'Recupero email account — ' + clean('nome') + ' ' + clean('cognome');
      const text = [
        'Nome: ' + a('nome'),
        'Cognome: ' + a('cognome'),
        'Azienda / nome attività: ' + (a('azienda') || '—'),
        'Numero di telefono usato: ' + a('telefono'),
        'Note: ' + (a('note') || '—')
      ].join('\r\n');
      return 'mailto:conlerstudio@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    }

    function submit() {
      // TODO: replace this mailto with a backend request for email/account recovery.
      for (let i = 1; i < DONE; i++) {
        if (errorFor(steps[i], answers[steps[i].id])) {
          go(i);
          const s = steps[i];
          const note = screen.querySelector('[data-rc-note]');
          note.innerHTML = '<p class="rc-note rc-error">' + esc(errorFor(s, answers[s.id])) + '</p>';
          return;
        }
      }
      const href = mailtoHref();
      root.dataset.lastMailto = href;
      const link = document.createElement('a');
      link.href = href;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      go(DONE);
    }

    function go(i) {
      index = i;
      reached = Math.max(reached, i);
      render();
    }
    function next() {
      if (index === DONE) return;
      const s = steps[index];
      const err = errorFor(s, answers[s.id]);
      if (err) {
        const ring = screen.querySelector('.rc-ring');
        const row = screen.querySelector('.rc-row');
        if (ring) ring.setAttribute('data-invalid', '');
        if (row) { row.classList.remove('rc-shake'); void row.offsetWidth; row.classList.add('rc-shake'); }
        screen.querySelector('[data-rc-note]').innerHTML = '<p class="rc-note rc-error" id="recover-modal-error">' + esc(err) + '</p>';
        const input = screen.querySelector('[data-rc-input]');
        if (input) { input.setAttribute('aria-invalid', 'true'); input.focus({ preventScroll: true }); }
        return;
      }
      if (index === DONE - 1) submit();
      else go(index + 1);
    }

    function render() {
      const s = steps[index];
      if (screen) leave(screen);
      // Remove old title ids immediately so the dialog keeps a single accessible name.
      body.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      const el = document.createElement(s.kind === 'done' ? 'div' : 'form');
      if (s.kind === 'intro') {
        el.className = 'rc-screen';
        el.innerHTML = `<div class="rc-intro"><div class="q-heading">${window.ConlerQuestionIcons.html(s)}${title(s)}</div><button type="submit" class="rc-btn rc-primary" data-rc-start data-rc-in>Inizia</button></div>`;
      } else if (s.kind === 'done') {
        el.className = 'rc-screen rc-done';
        el.setAttribute('role', 'status');
        el.innerHTML = `<div data-rc-in><svg class="rc-check" width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M8.35 12.46 11.16 15.25 15.85 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1"/></svg></div>
          <div data-rc-in>${title(s)}</div>
          <button type="button" class="rc-btn rc-close-link" data-rc-finish data-rc-in>Chiudi</button>`;
        el.querySelector('[data-rc-finish]').addEventListener('click', () => modal.close());
      } else if (s.kind === 'textarea') {
        el.className = 'rc-screen';
        el.noValidate = true;
        el.innerHTML = `<div class="rc-form"><div class="q-heading">${window.ConlerQuestionIcons.html(s)}${title(s)}</div><div>
          <div class="rc-row"><div class="rc-grow rc-area" data-rc-in><label class="rc-ring"><textarea data-rc-input name="note" rows="4" maxlength="1000" aria-label="Note (facoltativo)" aria-describedby="recover-modal-note" placeholder="${esc(s.placeholder)}">${esc(answers.note || '')}</textarea></label></div></div>
          <div data-rc-note id="recover-modal-note" aria-live="polite"><p class="rc-note" style="padding-right:0!important">${esc(s.hint)}</p></div>
          <div class="rc-note-actions" data-rc-in>
            <button type="button" class="rc-btn" data-rc-skip>Salta</button>
            <button type="submit" class="rc-btn rc-submit">Invia richiesta</button>
          </div>
        </div></div>`;
      } else {
        el.className = 'rc-screen';
        el.noValidate = true;
        el.innerHTML = `<div class="rc-form"><div class="q-heading">${window.ConlerQuestionIcons.html(s)}${title(s)}</div><div>
          <div class="rc-row"><div class="rc-grow" data-rc-in><label class="rc-ring"><input data-rc-input type="${s.type || 'text'}" name="${s.id}" maxlength="120" autocomplete="${s.autocomplete}" aria-label="${esc(s.title)}" aria-describedby="recover-modal-note" placeholder="${esc(s.placeholder)}" value="${esc(answers[s.id] || '')}" ${s.optional ? '' : 'required'}></label></div><div class="rc-spacer"></div><div class="rc-send"></div></div>
          <div data-rc-note id="recover-modal-note" aria-live="polite"></div>
          ${s.optional ? '<button type="button" class="rc-btn rc-skip" data-rc-skip>Salta</button>' : ''}
        </div></div>`;
      }

      const input = el.querySelector('[data-rc-input]');
      if (input) {
        const note = el.querySelector('[data-rc-note]');
        const hint = s.hint ? '<p class="rc-note"' + (s.kind === 'textarea' ? ' style="padding-right:0!important"' : '') + '>' + esc(s.hint) + '</p>' : '';
        const sync = animate => {
          if (s.kind !== 'text') return;
          const row = el.querySelector('.rc-row'), ring = el.querySelector('.rc-ring'), send = el.querySelector('.rc-send');
          const ok = valid(s), had = row.hasAttribute('data-ready');
          row.toggleAttribute('data-ready', ok);
          ring.toggleAttribute('data-valid', ok && !!(answers[s.id] || '').trim());
          if (ok && !send.firstChild) {
            send.innerHTML = arrow;
            if (animate) anim(send.firstChild, { opacity: [0, 1], translate: ['16px 0', '0 0'] }, { duration: 350, easing: 'cubic-bezier(.22,1,.36,1)' });
          } else if (!ok && (had || send.firstChild)) send.textContent = '';
        };
        note.innerHTML = hint;
        input.addEventListener('input', () => {
          answers[s.id] = input.value;
          input.removeAttribute('aria-invalid');
          el.querySelector('.rc-ring').removeAttribute('data-invalid');
          note.innerHTML = hint;
          sync(true);
        });
        sync(false);
      }
      const skip = el.querySelector('[data-rc-skip]');
      if (skip) skip.addEventListener('click', () => {
        answers[s.id] = '';
        if (input) input.value = '';
        next();
      });
      if (el.tagName === 'FORM') el.addEventListener('submit', e => {
        e.preventDefault();
        if (el === screen) next();
      });

      body.appendChild(el);
      screen = el;
      window.ConlerQuestionIcons.animate(el);
      el.querySelectorAll('.rc-title span').forEach((w, i) => enter(w, i * 25, 4));
      el.querySelectorAll('[data-rc-in]').forEach((b, i) => enter(b, s.kind === 'done' ? i * 100 : 100));
      if (s.kind === 'done') {
        const c = el.querySelector('.rc-check circle'), p = el.querySelector('.rc-check path');
        anim(c, { scale: [.6, 1], opacity: [0, 1] }, { duration: 250, delay: 100, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        anim(p, { strokeDashoffset: [1, 0], opacity: [0, 1] }, { duration: 400, delay: 400, easing: 'ease-out' });
      }
      chrome();
      if (dialog.open) focusStep();
    }

    function reset() {
      index = 0; reached = 0; answers = {};
      body.textContent = ''; screen = null;
      delete root.dataset.lastMailto;
    }
    const modal = base.createDialog(root, {
      initialFocus() { return screen && screen.querySelector('[data-rc-input], [data-rc-start], [data-rc-finish]'); },
      onClosed() { if (index === DONE) reset(); }
    });
    back.addEventListener('click', () => { if (index > 0 && index < DONE) go(index - 1); });
    forward.addEventListener('click', () => {
      if (forward.disabled) return;
      next();
    });
    function open(trigger) {
      if (dialog.open) return;
      if (!screen || index === DONE) { reset(); render(); }
      modal.open(trigger);
    }
    base.bindTrigger('[data-recover-open]', open);
    window.conlerRecoverModal = { open, close: modal.close };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
