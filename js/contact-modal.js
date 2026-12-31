/* Contatto diretto and Login — step-by-step modals.
   Adapted from the Details inspiration "Ando" (5886cb599f784eba9a4e479215867c15):
   same dialog shell (header arrows + close, centered step, bottom progress marks),
   spring-based step transitions, validation rings and success screen.
   The modal markup is injected here, so each page only loads this file and css/contact-modal.css. */
(function () {
  'use strict';
  if (window.__conlerContactModal) return;
  window.__conlerContactModal = true;

  const MAIL = 'conlerstudio@gmail.com';
  const WHATSAPP = 'https://wa.me/393501818209';

  const MARKUP = `
<div data-contact-modal>
  <dialog class="wl-modal" data-wl-dialog aria-labelledby="cm-title">
    <div class="wl-shade" data-wl-shade></div>
    <canvas class="wl-sweep" data-wl-sweep aria-hidden="true"></canvas>
    <div class="wl-center" data-wl-center>
      <div class="wl-popup" data-wl-popup tabindex="-1">
        <div class="wl-head">
          <div class="wl-arrows">
            <button type="button" class="wl-btn wl-icon" data-wl-back aria-label="Indietro"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 9 12l5.5 6"/></svg></button>
            <button type="button" class="wl-btn wl-icon" data-wl-forward aria-label="Avanti"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6 15 12l-5.5 6"/></svg></button>
          </div>
          <div class="wl-as" data-wl-as hidden><small>Ci scrivi come</small><b data-wl-email></b></div>
          <button type="button" class="wl-btn wl-icon wl-close" data-wl-close aria-label="Chiudi"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m7 7 10 10M17 7 7 17"/></svg></button>
        </div>
        <div class="wl-body" data-wl-body></div>
        <ol class="wl-foot" data-wl-foot aria-label="Avanzamento"></ol>
      </div>
    </div>
  </dialog>
</div>`;

  function initContactModal(root) {
    const $ = (s, el = root) => el.querySelector(s);
    const dialog = $('[data-wl-dialog]'), popup = $('[data-wl-popup]'), body = $('[data-wl-body]'), foot = $('[data-wl-foot]');
    const back = $('[data-wl-back]'), forward = $('[data-wl-forward]'), asBox = $('[data-wl-as]'), asName = $('[data-wl-email]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const ac = new AbortController(), on = (t, e, f, o) => t.addEventListener(e, f, { signal: ac.signal, ...(o || {}) });
    const timers = new Set(), later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
    const delay = 350;

    const required = msg => v => v.trim() ? null : msg;
    const steps = [
      { id: 'nome', kind: 'text', group: 0, title: 'Ciao! Come ti chiami?', placeholder: 'Il tuo nome', autocomplete: 'given-name', validate: required('Scrivi il tuo nome per continuare.') },
      { id: 'cognome', kind: 'text', group: 0, title: 'E il tuo cognome?', placeholder: 'Il tuo cognome', autocomplete: 'family-name', validate: required('Ci serve anche il cognome.') },
      { id: 'azienda', kind: 'text', group: 0, optional: true, title: 'Per quale azienda o progetto?', placeholder: 'Nome azienda (facoltativo)', autocomplete: 'organization', hint: 'Facoltativo: puoi anche saltare questo passaggio.', validate: () => null },
      { id: 'telefono', kind: 'text', group: 1, type: 'tel', title: 'A che numero ti richiamiamo?', placeholder: '+39 333 123 4567', autocomplete: 'tel', validate: v => {
          const t = v.trim(), digits = t.replace(/\D/g, '');
          if (!t) return 'Lasciaci un numero di telefono.';
          return /^[+0-9().\s/-]+$/.test(t) && digits.length >= 6 && digits.length <= 15 ? null : 'Questo numero non sembra completo.';
        } },
      { id: 'email', kind: 'text', group: 1, type: 'email', title: 'E la tua email?', placeholder: 'tu@email.it', autocomplete: 'email', validate: v => {
          if (!v.trim()) return 'Scrivi la tua email per continuare.';
          return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Questo indirizzo non sembra completo.';
        } },
      { id: 'done', kind: 'done', group: 2, title: 'Grazie! Ti ricontattiamo presto.' }
    ];
    const LAST = steps.length - 1, DONE = LAST;
    const GROUPS = ['Dati', 'Contatti', 'Fatto'];

    let index = 0, reached = 0, answers = {}, busy = false, screen = null, suggestionSeen = '', closing = 0, sent = false;
    const save = () => {};


  /* motion: springs become linear() easings */
  function spring(stiffness, damping) {
    let x = 0, v = 0, t = 0, still = 0; const pts = [0], dt = 1 / 600;
    while (still < 30 && t < 3) {
      for (let i = 0; i < 10; i++) { v += (-stiffness * (x - 1) - damping * v) * dt; x += v * dt; t += dt; }
      pts.push(+x.toFixed(4));
      still = Math.abs(x - 1) < .002 && Math.abs(v) < .03 ? still + 1 : 0;
    }
    pts.push(1);
    const easing = `linear(${pts.join(',')})`;
    return { duration: t * 1000, easing: CSS.supports('animation-timing-function', easing) ? easing : 'ease-out' };
  }
  const SPRING = spring(150, 19), SETTLE = spring(150, 25), LAYOUT = spring(260, 30), PRESS = spring(210, 22);
  let easeSpring = 'linear(0,-.021 7%,-.036 13%,-.042 20%,-.031 27%,.02 33%,.13 39%,.3 45%,.51 51%,.71 57%,.86 63%,.96 69%,1.021 74%,1.042 79%,1.034 85%,1.015 92%,1)';
  if (!CSS.supports('animation-timing-function', easeSpring)) easeSpring = 'ease-out';
  root.style.setProperty('--wl-layout-time', LAYOUT.duration + 'ms');
  root.style.setProperty('--wl-layout-ease', LAYOUT.easing);
  const anim = (el, frames, o) => reduced.matches ? null : el.animate(frames, { fill: 'backwards', ...o });
  function enter(el, { wait = 0, y = 16, blur = 8, move = SPRING } = {}) {
    const d = wait * 1000, soft = { duration: 1000, easing: easeSpring, delay: d };
    anim(el, { translate: [`0 ${y}px`, '0 0'] }, { ...move, delay: d });
    anim(el, { opacity: [0, 1] }, soft);
    anim(el, { filter: [`blur(${blur}px)`, 'blur(0px)'] }, soft);
  }
  function leave(el) {
    el.style.pointerEvents = 'none'; el.inert = true;
    if (reduced.matches) return el.remove();
    anim(el, { translate: ['0 0', '0 -16px'] }, { ...spring(260, 30), fill: 'forwards' });
    anim(el, { opacity: [1, 0] }, { duration: 200, easing: 'ease-out', fill: 'forwards' });
    anim(el, { filter: ['blur(0px)', 'blur(8px)'] }, { duration: 300, easing: 'ease-out', fill: 'forwards' });
    later(() => el.remove(), 320);
  }

  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const seek = (i) => (i < 0 || i > LAST ? null : i);
  const valid = s => {
    const v = answers[s.id];
    if (typeof v !== 'string') return !!s.optional;
    if (s.optional) return !s.validate || !s.validate(v);
    return v.trim() !== '' && (!s.validate || !s.validate(v));
  };
  const arrow = '<button type="submit" class="wl-btn wl-arrow" data-wl-submit aria-label="Continua"><span><svg class="wl-arrow-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5.75 20.25 12 14 18.25M19.5 12H3.75"/></svg><i class="wl-spin"></i></span></button>';
  const title = s => `<h3 class="wl-title" id="cm-title" aria-label="${esc(s.title)}">${s.title.split(' ').map((w, i, a) => `<span aria-hidden="true">${esc(w)}${i < a.length - 1 ? ' ' : ''}</span>`).join('')}</h3>`;

  function render() {
    const s = steps[index];
    if (screen) leave(screen);
    let el;
    if (s.kind === 'done') {
      const first = esc((answers.nome || '').trim());
      el = make(`<div class="wl-screen wl-done wl-contact-done">
        <div data-wl-in><svg class="wl-check" width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M8.35 12.46 11.16 15.25 15.85 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1"/></svg></div>
        <div data-wl-in><h3 class="wl-title" id="cm-title">${esc(s.title)}</h3></div>
        <div data-wl-in>
          <p class="wl-first" style="margin-inline:auto!important">${first ? first + ', abbiamo' : 'Abbiamo'} preparato la tua email: se si è aperta la tua app di posta, inviala da lì per completare la richiesta.</p>
          <p style="margin-inline:auto!important">Preferisci scriverci subito? Scegli come raggiungerci.</p>
        </div>
        <div class="wl-alt" data-wl-in>
          <a class="wl-btn wl-btn--primary wl-btn--whatsapp" href="${WHATSAPP}" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg><span>Scrivici su WhatsApp</span></a>
          <a class="wl-btn wl-btn--email" href="mailto:${MAIL}"><svg width="22" height="17" viewBox="52 42 88 66" aria-hidden="true" focusable="false"><path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"/><path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"/><path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"/><path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92"/><path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"/></svg><span>Scrivici tramite email</span></a>
        </div>
        <div data-wl-in><button type="button" class="wl-btn wl-close-link" data-wl-next>Chiudi</button></div>
      </div>`);
    } else {
      el = make(`<form novalidate class="wl-screen"><div class="wl-form"><div class="q-heading">${window.ConlerQuestionIcons.html(s)}${title(s)}</div><div>
        <div class="wl-row" data-wl-row><div class="wl-grow" data-wl-in><label class="wl-ring"><input data-wl-input type="${s.type || 'text'}" name="${s.id}" autocomplete="${s.autocomplete}" aria-label="${esc(s.title)}" placeholder="${esc(s.placeholder)}" value="${esc(answers[s.id] || '')}"></label></div><div class="wl-spacer"></div><div class="wl-send" data-wl-send></div></div>
        <div data-wl-note aria-live="polite">${s.hint ? `<p class="wl-note">${esc(s.hint)}</p>` : ''}</div>
        ${s.optional ? '<button type="button" class="wl-btn wl-skip" data-wl-skip>Salta</button>' : ''}
      </div></div></form>`);
    }
    body.append(el); screen = el;
    wire(el, s);
    window.ConlerQuestionIcons.animate(el);
    el.querySelectorAll('.wl-title span').forEach((w, i) => enter(w, { wait: i * .025, blur: 4 }));
    const blocks = el.querySelectorAll('[data-wl-in]');
    if (s.kind === 'done') {
      blocks.forEach((b, i) => enter(b, { wait: i * .1, blur: i === 1 || i === 2 ? 10 : 8 }));
      const c = el.querySelector('.wl-check circle'), p = el.querySelector('.wl-check path');
      anim(c, { scale: [.6, 1] }, { duration: 250, delay: 100, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      anim(c, { opacity: [0, 1] }, { duration: 200, delay: 100, easing: 'ease-out' });
      anim(p, { strokeDashoffset: [1, 0] }, { duration: 400, delay: 400, easing: 'ease-out' });
      anim(p, { opacity: [0, 1] }, { duration: 120, delay: 400 });
    } else blocks.forEach(b => enter(b, { wait: .1, move: SETTLE }));
    chrome();
    if (dialog.open) focusStep();
  }

  function focusStep() {
    const f = screen && screen.querySelector('[data-wl-input]');
    (f || popup).focus({ preventScroll: true });
  }

  function wire(el, s) {
    const q = x => el.querySelector(x);
    if (s.kind === 'done') { q('[data-wl-next]').onclick = () => close(); return; }
    const row = q('[data-wl-row]'), ring = q('.wl-ring'), note = q('[data-wl-note]'), send = q('[data-wl-send]');
    const hintHTML = s.hint ? `<p class="wl-note">${esc(s.hint)}</p>` : '';
    const sync = (animate = true) => {
      const ok = valid(s), had = row.hasAttribute('data-ready');
      row.toggleAttribute('data-ready', ok);
      ring.toggleAttribute('data-valid', ok && !(s.optional && !(answers[s.id] || '').trim()));
      if (ok && !had) {
        send.innerHTML = arrow;
        const b = send.firstChild;
        if (animate) {
          anim(b, { translate: ['16px 0', '0 0'], scale: [.9, 1] }, { ...PRESS, delay: 50 });
          anim(b, { opacity: [0, 1] }, { duration: 200, delay: 50, easing: 'ease-out' });
          anim(b, { filter: ['blur(8px)', 'blur(0px)'] }, { duration: 250, delay: 50, easing: 'ease-out' });
        }
      } else if (!ok && had) {
        const b = send.firstChild;
        if (b) {
          b.disabled = true;
          const a = anim(b, { opacity: [1, 0], translate: ['0 0', '16px 0'], filter: ['blur(0px)', 'blur(8px)'] }, { duration: 200, easing: 'ease-out', fill: 'forwards' });
          a ? a.finished.then(() => b.remove(), () => {}) : b.remove();
        }
      }
    };
    const input = q('input');
    input.oninput = () => { answers[s.id] = input.value; ring.removeAttribute('data-invalid'); note.innerHTML = hintHTML; save(); sync(); chrome(); };
    const skip = q('[data-wl-skip]');
    if (skip) skip.onclick = () => { answers[s.id] = ''; input.value = ''; advance(); };
    el.onsubmit = e => {
      e.preventDefault();
      const err = s.validate && s.validate(input.value);
      if (err) return fail(err);
      if (s.id === 'email') {
        const typos = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'hotmial.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'yaho.com': 'yahoo.com', 'gmail.con': 'gmail.com', 'gmail.it.com': 'gmail.com' };
        const [user, host] = input.value.trim().split('@'), fix = typos[(host || '').toLowerCase()];
        if (fix && suggestionSeen !== input.value) {
          suggestionSeen = input.value;
          note.innerHTML = `<div class="wl-note">Forse intendevi <b>${esc(user + '@' + fix)}</b>?<div class="wl-actions"><button type="button" class="wl-btn wl-small" data-wl-use>Correggi</button><button type="button" class="wl-btn wl-small" data-wl-keep>È giusta così</button></div></div>`;
          enter(note.firstChild, { wait: .1 });
          note.querySelector('[data-wl-use]').onclick = () => { input.value = answers.email = user + '@' + fix; advance(); };
          note.querySelector('[data-wl-keep]').onclick = () => advance();
          return;
        }
      }
      advance();
    };
    sync(false);
    function fail(msg) {
      ring.setAttribute('data-invalid', '');
      row.classList.remove('wl-shake'); void row.offsetWidth; row.classList.add('wl-shake');
      note.innerHTML = `<p class="wl-note wl-error">${esc(msg)}</p>`;
      enter(note.firstChild, { wait: .1 });
    }
    el.wlFail = fail;
    el.wlValidate = () => {
      const err = s.validate && s.validate(input.value);
      if (err) { fail(err); return false; }
      return true;
    };
  }

  /* header and footer */
  const MARK = '<span class="wl-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="1.5"><circle class="wl-track" cx="12" cy="12" r="9"/><circle class="wl-prog" cx="12" cy="12" r="9" pathLength="1" stroke-linecap="round" transform="rotate(-90 12 12)" style="stroke-dashoffset:1;opacity:0"/></svg><svg class="wl-full" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M7.75 12.46 10.56 15.25 15.25 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>';
  function chrome() {
    back.disabled = index === 0 || index === DONE;
    forward.disabled = index >= DONE - 1 || index + 1 > reached;
    const nome = (answers.nome || '').trim();
    const who = [nome, (answers.cognome || '').trim()].filter(Boolean).join(' ');
    const show = index > 0 && !!nome;
    asName.textContent = who;
    if (show && asBox.hidden) { asBox.hidden = false; anim(asBox, { opacity: [0, 1], filter: ['blur(4px)', 'blur(0px)'] }, { duration: 530, easing: easeSpring }); }
    else if (!show) asBox.hidden = true;

    const group = steps[index].group;
    const info = GROUPS.map((label, g) => {
      if (g === 2) return index === DONE ? { label, complete: true, on: true } : { label };
      if (index === DONE || g < group) return { label, complete: true, on: g <= group || index === DONE };
      if (g > group) return { label };
      const members = steps.map((s, i) => s.group === g ? i : -1).filter(i => i >= 0);
      const pos = members.indexOf(index);
      return { label, progress: (pos + 1) / (members.length + 1) + 0.0 * 0, on: true };
    });
    if (index !== DONE && group === 1) info[0] = { label: GROUPS[0], complete: true, on: true };
    if (!foot.children.length) foot.innerHTML = GROUPS.map(() => `<li>${MARK}</li>`).join('');
    info.forEach((d, i) => {
      const li = foot.children[i], ringEl = li.querySelector('.wl-prog'), p = d.complete ? 1 : d.progress || 0;
      li.toggleAttribute('data-on', !!d.on); li.toggleAttribute('data-complete', !!d.complete);
      ringEl.style.strokeDashoffset = 1 - p; ringEl.style.opacity = p ? 1 : 0;
      li.lastChild.textContent = d.label;
      if (d.on && !d.complete) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function go(i) { index = i; reached = Math.max(reached, i); render(); }

  function setBusy(yes) {
    busy = yes;
    const b = screen && screen.querySelector('[data-wl-submit], [data-wl-next]');
    if (b) { b.disabled = yes; b.toggleAttribute('data-busy', yes); }
  }

  function mailtoHref() {
    const a = k => (answers[k] || '').trim();
    const subject = 'Nuovo contatto dal sito — ' + [a('nome'), a('cognome')].filter(Boolean).join(' ');
    const bodyText = [
      'Nome: ' + a('nome'),
      'Cognome: ' + a('cognome'),
      'Azienda: ' + (a('azienda') || '—'),
      'Numero di telefono: ' + a('telefono'),
      'Email: ' + a('email')
    ].join('\n');
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);
  }

  function sendMail() {
    const href = mailtoHref();
    root.dataset.lastMailto = href;
    try {
      const a = document.createElement('a');
      a.href = href; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { window.location.href = href; }
    sent = true;
  }

  async function advance() {
    if (busy) return;
    const next = seek(index + 1); if (next === null) return;
    const from = screen;
    setBusy(true);
    await new Promise(r => later(r, steps[index].kind === 'done' ? 0 : delay));
    busy = false;
    if (from !== screen) return;
    if (next === DONE) sendMail();
    go(next);
    if (next === DONE) sweep();
  }

  /* open and close */
  let overflow = '', opener = null;
  function open(trigger) {
    clearTimeout(closing);
    if (!dialog.open) {
      opener = trigger || (document.activeElement !== document.body ? document.activeElement : null);
      if (sent) { sent = false; index = 0; reached = 0; answers = {}; suggestionSeen = ''; }
      overflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      /* the nav closes its mobile menu on the same click and resets the scroll lock afterwards */
      later(() => { if (dialog.open) document.documentElement.style.overflow = 'hidden'; }, 0);
      dialog.showModal();
      if (screen) { screen.remove(); screen = null; }
      body.textContent = ''; render();
    }
    void dialog.offsetWidth;
    dialog.setAttribute('data-shown', '');
    focusStep();
  }
  function close() {
    if (!dialog.open) return;
    dialog.removeAttribute('data-shown');
    closing = later(() => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
      busy = false; stopSweep();
      let target = opener && document.contains(opener) && opener.getClientRects().length && getComputedStyle(opener).visibility !== 'hidden' && !opener.closest('[inert]') ? opener : null;
      if (!target && opener) {
        const li = opener.closest('li');
        const trig = li && li.querySelector('[data-flyout]');
        if (trig && trig.getClientRects().length) target = trig;
      }
      if (!target) {
        const t = document.querySelector('.navigation-01 [data-flyout="contact"]');
        if (t && t.getClientRects().length) target = t;
      }
      if (target) target.focus({ preventScroll: true });
      else {
        const toggle = document.querySelector('.nav-menu-toggle');
        if (toggle && toggle.getClientRects().length && matchMedia('(max-width: 900px)').matches) toggle.focus({ preventScroll: true });
      }
    }, reduced.matches ? 0 : 150);
  }

  /* colour sweep over the backdrop (WebGL) */
  const canvas = $('[data-wl-sweep]');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  let program, buffer, shaders = [], loc = {}, raf = 0;
  if (gl) {
    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); shaders.push(s); return s; };
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `precision mediump float;
uniform vec2 res; uniform float time, progress, alpha; uniform vec3 from, to;
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  float pos = -.2 + progress * 1.4;
  float wave = sin(uv.y*6. + time*1.3)*.020 + sin(uv.y*13. - time*.9 + 1.4)*.012 + sin(uv.y*21. + time*1.7 + 2.6)*.006;
  float d = uv.x - pos - wave;
  float band = exp(-d*d*14.);
  vec3 n = normalize(vec3(2.*d*14.*band*.18, 0., 1.));
  float trail = pow(clamp(.5 - d*1.3, 0., 1.), 2.5) * .30;
  float body = max(band*.95, trail);
  float edge = smoothstep(0., .015, uv.y) * smoothstep(1., .985, uv.y);
  float t = n.x*.45 + uv.x*1.4 + uv.y*.35 + time*.04;
  vec3 col = (from + to)*.5 + (from - to)*.5*cos(3.14159265*t);
  float spec = pow(clamp(dot(n, normalize(normalize(vec3(.35,.55,.9)) + vec3(0.,0.,1.))), 0., 1.), 80.);
  float fres = pow(1. - clamp(n.z, 0., 1.), 3.);
  float fade = mix(.2, 1., 4.*progress*(1. - progress));
  float a = body*edge*alpha*fade;
  float hi = band*edge*alpha*fade*.55;
  gl_FragColor = vec4(col*a + (col*fres*.55 + vec3(spec)*1.1)*hi, min(a + (fres*.4 + spec*.9)*hi, 1.));
}`));
    gl.linkProgram(program); gl.useProgram(program);
    buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ['res', 'time', 'progress', 'alpha', 'from', 'to'].forEach(n => loc[n] = gl.getUniformLocation(program, n));
  }
  const rgb = (css) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
  function stopSweep() { cancelAnimationFrame(raf); if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
  function sweep() {
    if (!gl || reduced.matches) return;
    cancelAnimationFrame(raf);
    const css = getComputedStyle(root), from = rgb(css.getPropertyValue('--site-color-accent').trim()), to = rgb(css.getPropertyValue('--wl-success-ring').trim());
    const start = performance.now(), SWEEP = 1100, OUT = 700;
    const frame = now => {
      const ms = Math.max(0, now - start), dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      const progress = 1 - Math.pow(1 - Math.min(1, ms / SWEEP), 4);
      const k = Math.min(1, Math.max(0, (ms - SWEEP) / OUT)), alpha = 1 - (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      if (ms >= SWEEP + OUT) return stopSweep();
      gl.uniform2f(loc.res, w, h); gl.uniform1f(loc.time, ms / 1000); gl.uniform1f(loc.progress, progress); gl.uniform1f(loc.alpha, alpha);
      gl.uniform3fv(loc.from, from); gl.uniform3fv(loc.to, to);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(frame);
    };
  }

  on($('[data-wl-close]'), 'click', close);
  on(back, 'click', () => { if (index === 0 || index === DONE) return; busy = false; go(index - 1); });
  on(forward, 'click', () => {
    if (forward.disabled) return;
    if (screen && screen.wlValidate && !screen.wlValidate()) return;
    busy = false; go(index + 1);
  });
  on(dialog, 'cancel', e => { e.preventDefault(); close(); });
  /* backdrop: the shade and the centering layer sit over the whole viewport */
  on(dialog, 'click', e => {
    if (e.target === dialog || e.target.hasAttribute('data-wl-shade') || e.target.hasAttribute('data-wl-center') || e.target.hasAttribute('data-wl-sweep')) close();
  });
  /* keep Tab inside the dialog */
  on(dialog, 'keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...popup.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')]
      .filter(x => !x.disabled && !x.closest('[hidden]') && !x.closest('[inert]') && x.getClientRects().length);
    if (!f.length) { e.preventDefault(); popup.focus(); return; }
    const first = f[0], last = f[f.length - 1], active = document.activeElement;
    if (e.shiftKey && (active === first || active === popup || !popup.contains(active))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (active === last || !popup.contains(active))) { e.preventDefault(); first.focus(); }
  });


  root.contactModal = { open, close };
}

  /* Login — design only. No email is sent and no account is accessed yet. */
  function initLoginModal(root) {
    const $ = (s, el = root) => el.querySelector(s);
    const dialog = $('[data-wl-dialog]'), popup = $('[data-wl-popup]'), body = $('[data-wl-body]'), foot = $('[data-wl-foot]');
    const back = $('[data-wl-back]'), forward = $('[data-wl-forward]'), asBox = $('[data-wl-as]'), asName = $('[data-wl-email]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const ua = navigator.userAgent || '';
    const isApple = /Macintosh|Mac OS X|MacIntel|MacPPC|Mac68K|iPhone|iPad|iPod/i.test(ua + ' ' + (navigator.platform || ''));
    let email = '', sentEmail = '', index = 0, screen = null, busy = false, timer = 0, closing = 0, isClosing = false;
    let overflow = '', opener = null;

    const later = (f, ms) => setTimeout(f, ms);
  /* motion: springs become linear() easings */
  function spring(stiffness, damping) {
    let x = 0, v = 0, t = 0, still = 0; const pts = [0], dt = 1 / 600;
    while (still < 30 && t < 3) {
      for (let i = 0; i < 10; i++) { v += (-stiffness * (x - 1) - damping * v) * dt; x += v * dt; t += dt; }
      pts.push(+x.toFixed(4));
      still = Math.abs(x - 1) < .002 && Math.abs(v) < .03 ? still + 1 : 0;
    }
    pts.push(1);
    const easing = `linear(${pts.join(',')})`;
    return { duration: t * 1000, easing: CSS.supports('animation-timing-function', easing) ? easing : 'ease-out' };
  }
  const SPRING = spring(150, 19), SETTLE = spring(150, 25), LAYOUT = spring(260, 30), PRESS = spring(210, 22);
  let easeSpring = 'linear(0,-.021 7%,-.036 13%,-.042 20%,-.031 27%,.02 33%,.13 39%,.3 45%,.51 51%,.71 57%,.86 63%,.96 69%,1.021 74%,1.042 79%,1.034 85%,1.015 92%,1)';
  if (!CSS.supports('animation-timing-function', easeSpring)) easeSpring = 'ease-out';
  root.style.setProperty('--wl-layout-time', LAYOUT.duration + 'ms');
  root.style.setProperty('--wl-layout-ease', LAYOUT.easing);
  const anim = (el, frames, o) => reduced.matches ? null : el.animate(frames, { fill: 'backwards', ...o });
  function enter(el, { wait = 0, y = 16, blur = 8, move = SPRING } = {}) {
    const d = wait * 1000, soft = { duration: 1000, easing: easeSpring, delay: d };
    anim(el, { translate: [`0 ${y}px`, '0 0'] }, { ...move, delay: d });
    anim(el, { opacity: [0, 1] }, soft);
    anim(el, { filter: [`blur(${blur}px)`, 'blur(0px)'] }, soft);
  }
  function leave(el) {
    el.style.pointerEvents = 'none'; el.inert = true;
    if (reduced.matches) return el.remove();
    anim(el, { translate: ['0 0', '0 -16px'] }, { ...spring(260, 30), fill: 'forwards' });
    anim(el, { opacity: [1, 0] }, { duration: 200, easing: 'ease-out', fill: 'forwards' });
    anim(el, { filter: ['blur(0px)', 'blur(8px)'] }, { duration: 300, easing: 'ease-out', fill: 'forwards' });
    later(() => el.remove(), 320);
  }



    const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const MARK = '<span class="wl-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="1.5"><circle class="wl-track" cx="12" cy="12" r="9"/><circle class="wl-prog" cx="12" cy="12" r="9" pathLength="1" stroke-linecap="round" transform="rotate(-90 12 12)" style="stroke-dashoffset:1;opacity:0"/></svg><svg class="wl-full" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M7.75 12.46 10.56 15.25 15.25 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>';
    foot.innerHTML = ['Email', 'Controlla la posta'].map(l => '<li>' + MARK.replace('<span></span>', '<span>' + l + '</span>') + '</li>').join('');

    function chrome() {
      back.disabled = index === 0 || busy;
      forward.disabled = index === 1 || busy || !sentEmail || sentEmail !== email.trim();
      asName.textContent = sentEmail || email.trim();
      asBox.hidden = index === 0;
      [...foot.children].forEach((li, i) => {
        const done = index === 1;
        const p = done ? 1 : i === 0 ? .5 : 0;
        li.toggleAttribute('data-on', i === index || done);
        li.toggleAttribute('data-complete', done);
        const ring = li.querySelector('.wl-prog');
        ring.style.strokeDashoffset = 1 - p;
        ring.style.opacity = p ? 1 : 0;
        if (i === index) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
    }

    function focusStep() {
      const mobile = matchMedia('(max-width: 767px)').matches;
      const input = screen && screen.querySelector('[data-login-input]');
      (input && !mobile ? input : popup).focus({ preventScroll: true });
    }

    function render(animate = true) {
      if (screen) leave(screen);
      let el;
      if (index === 0) {
        el = make('<form class="wl-screen" novalidate><div class="wl-form wl-login-form">' +
          '<div class="wl-login-intro" data-wl-in><h2 class="wl-title" id="lm-title">Accedi</h2>' +
          '<p id="lm-intro">Accedi senza password.<br>Ti mandiamo un link o un codice via email.</p></div>' +
          '<div data-wl-in><label class="wl-sr" for="lm-email">Email</label>' +
          '<label class="wl-ring" for="lm-email"><input id="lm-email" data-login-input type="email" name="email" inputmode="email" autocomplete="email" placeholder="La tua email" required value="' + esc(email) + '" aria-describedby="lm-intro lm-error"></label>' +
          '<div id="lm-error" data-login-note aria-live="polite"></div>' +
          '<button type="submit" class="wl-btn wl-login-submit" data-login-submit><span>Invia link</span></button></div>' +
          '</div></form>');
        const input = $('[data-login-input]', el), ring = $('.wl-ring', el), note = $('[data-login-note]', el);
        input.addEventListener('input', () => {
          email = input.value;
          ring.removeAttribute('data-invalid');
          input.removeAttribute('aria-invalid');
          ring.toggleAttribute('data-valid', !validate(email));
          note.textContent = '';
          chrome();
        });
        ring.toggleAttribute('data-valid', !!email && !validate(email));
        el.addEventListener('submit', e => {
          e.preventDefault();
          send(false);
        });
      } else {
        el = make('<div class="wl-screen wl-done wl-login-done">' +
          '<div class="wl-mail-art" aria-hidden="true" data-login-art>' +
            '<svg class="wl-mail-art__svg" width="120" height="104" viewBox="0 0 120 104" fill="none">' +
              '<circle cx="58" cy="56" r="44" fill="#f4f4f2"/>' +
              '<g class="wl-mail-envelope"><rect x="30" y="38" width="56" height="38" rx="7" fill="#fff" stroke="#222" stroke-width="2"/>' +
              '<path d="m32.5 42.5 22.1 16.2a5.8 5.8 0 0 0 6.8 0l22.1-16.2" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>' +
              '<g class="wl-mail-plane"><path d="M47 31.5 65 23l-6.2 20-5.1-7.5-6.7-4Z" fill="#111" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/><path d="m53.7 35.5 11.3-12.5" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></g>' +
              '<g class="wl-mail-check"><circle cx="85" cy="74" r="15" fill="var(--wl-success)" stroke="#fff" stroke-width="3"/>' +
              '<path d="m78.5 74.2 4.5 4.4 8-9" pathLength="1" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>' +
            '</svg>' +
          '</div>' +
          '<div data-wl-in><h2 class="wl-title" id="lm-title">Email inviata! Controlla la tua casella per accedere.</h2></div>' +
          '<div data-wl-in class="wl-login-recipient"><p class="wl-first">Inviata a <b>' + esc(sentEmail) + '</b></p></div>' +
          '<div class="wl-alt" data-wl-in>' +
            '<a class="wl-btn wl-btn--email" href="https://mail.google.com/mail/u/0/#inbox" target="_blank" rel="noopener"><svg width="22" height="17" viewBox="52 42 88 66" aria-hidden="true" focusable="false"><path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"/><path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"/><path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"/><path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92"/><path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"/></svg><span>Apri Gmail</span></a>' +
            (isApple ? '<a class="wl-btn wl-btn--email" href="message://"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><defs><linearGradient id="lm-apple-mail-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse"><stop stop-color="#4DC4FF"/><stop offset="1" stop-color="#0870F5"/></linearGradient></defs><rect x="1" y="1" width="22" height="22" rx="5" fill="url(#lm-apple-mail-bg)"/><rect x="4.5" y="7" width="15" height="10.5" rx="1.8" fill="#fff"/><path d="m5.3 8.2 6.1 4.7a1 1 0 0 0 1.2 0l6.1-4.7" fill="none" stroke="#1686F5" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Apri Mail</span></a>' : '') +
          '</div>' +
          '<div class="wl-login-more" data-wl-in>' +
            '<span>Non è arrivata? <button type="button" data-login-resend>Reinvia</button></span>' +
            '<span class="wl-login-sep" aria-hidden="true">·</span>' +
            '<button type="button" data-login-change>Cambia email</button>' +
          '</div>' +
          '<div class="wl-login-status" data-login-status role="status" aria-live="polite"></div>' +
          '<a class="wl-login-preview" href="area-clienti.html" data-wl-in data-login-preview>Anteprima area clienti <span aria-hidden="true">→</span></a>' +
        '</div>');
        $('[data-login-resend]', el).addEventListener('click', () => send(true));
        $('[data-login-change]', el).addEventListener('click', goBack);
        if (!animate) el.classList.add('wl-login-static');
      }
      body.append(el);
      screen = el;
      el.querySelectorAll('[data-wl-in]').forEach((b, i) => enter(b, { wait: .08 + i * .07, move: SETTLE }));
      chrome();
      if (dialog.open && !isClosing) focusStep();
    }

    function validate(v) {
      const t = v.trim();
      if (!t) return 'Scrivi la tua email per continuare.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? null : 'Questo indirizzo non sembra completo.';
    }

    /* TODO: connect real login here later. Replace this simulation with the call that sends
       a magic link or OTP code to the visitor's email address. */
    function requestLoginLink(address) {
      return new Promise(resolve => {
        timer = setTimeout(() => { timer = 0; resolve(address); }, 800);
      });
    }

    async function send(resend) {
      if (busy || !dialog.open || isClosing) return;
      const current = screen;
      if (!resend) {
        const input = $('[data-login-input]', current);
        email = input.value;
        const err = validate(email);
        if (err) {
          const ring = $('.wl-ring', current);
          ring.removeAttribute('data-valid');
          ring.setAttribute('data-invalid', '');
          input.setAttribute('aria-invalid', 'true');
          ring.classList.remove('wl-shake'); void ring.offsetWidth; ring.classList.add('wl-shake');
          $('[data-login-note]', current).innerHTML = '<p class="wl-note wl-error wl-login-error">' + esc(err) + '</p>';
          enter($('[data-login-note]', current).firstChild, { wait: 0, y: 8, blur: 4 });
          input.focus({ preventScroll: true });
          return;
        }
      }
      const address = (resend ? sentEmail : email).trim();
      const button = $(resend ? '[data-login-resend]' : '[data-login-submit]', current);
      busy = true;
      button.disabled = true;
      button.setAttribute('data-busy', '');
      button.setAttribute('aria-busy', 'true');
      if (resend) {
        button.textContent = 'Invio…';
        $('[data-login-status]', current).textContent = '';
      } else {
        $('[data-login-input]', current).readOnly = true;
        button.innerHTML = '<i class="wl-spin" aria-hidden="true"></i><span>Invio in corso…</span>';
      }
      chrome();
      const token = {};
      pending = token;
      try {
        await requestLoginLink(address);
      } catch (e) {
        if (pending !== token) return;
        resetBusy();
        if (current === screen) {
          if (resend) {
            button.disabled = false; button.textContent = 'Reinvia';
            $('[data-login-status]', current).textContent = 'Non è stato possibile inviare l’email. Riprova.';
          } else render(false);
          chrome();
        }
        return;
      }
      if (pending !== token) return;
      resetBusy();
      if (!dialog.open || isClosing || current !== screen) return;
      if (resend) {
        button.disabled = false;
        button.textContent = 'Reinvia';
        button.removeAttribute('data-busy');
        button.removeAttribute('aria-busy');
        $('[data-login-status]', current).textContent = 'Ti abbiamo inviato una nuova email.';
        const art = $('[data-login-art]', current);
        current.classList.remove('wl-login-static');
        art.querySelectorAll('*').forEach(n => { n.style.animation = 'none'; });
        void art.offsetWidth;
        art.querySelectorAll('*').forEach(n => { n.style.animation = ''; });
        button.focus({ preventScroll: true });
      } else {
        email = sentEmail = address;
        index = 1;
        render();
      }
      chrome();
    }
    let pending = null;
    function resetBusy() {
      clearTimeout(timer);
      timer = 0;
      busy = false;
      pending = null;
    }

    function goBack() {
      if (index === 0 || busy) return;
      index = 0;
      render();
    }
    back.addEventListener('click', goBack);
    forward.addEventListener('click', () => {
      if (forward.disabled) return;
      index = 1;
      render(false);
    });

    function open(trigger) {
      if (dialog.open && !isClosing) return;
      clearTimeout(closing);
      if (isClosing) { isClosing = false; }
      if (!dialog.open) {
        opener = trigger || (document.activeElement !== document.body ? document.activeElement : null);
        index = 0;
        sentEmail = '';
        overflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        dialog.showModal();
        screen = null;
        body.textContent = '';
        render();
      }
      void dialog.offsetWidth;
      dialog.setAttribute('data-shown', '');
      setTimeout(() => { if (dialog.open && !isClosing) { document.documentElement.style.overflow = 'hidden'; focusStep(); } }, 0);
      focusStep();
    }

    function close() {
      if (!dialog.open || isClosing) return;
      isClosing = true;
      resetBusy();
      dialog.removeAttribute('data-shown');
      closing = setTimeout(() => {
        isClosing = false;
        dialog.close();
        body.textContent = '';
        screen = null;
        document.documentElement.style.overflow = overflow;
        const visible = el => !!el && document.contains(el) && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');
        let target = visible(opener) ? opener : null;
        if (!target && opener) {
          const menu = opener.closest('[data-dropdown]');
          const toggle = menu && [...document.querySelectorAll('[data-dropdown-toggle]')].find(t => t.getAttribute('aria-controls') === menu.id);
          if (visible(toggle)) target = toggle;
        }
        if (!target) target = [...document.querySelectorAll('[data-login-open], .nav-menu-toggle')].find(visible) || null;
        if (target) target.focus({ preventScroll: true });
      }, reduced.matches ? 0 : 150);
    }
    $('[data-wl-close]').addEventListener('click', close);
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    let downOnBackdrop = false;
    const isBackdrop = t => t instanceof Element && (t === dialog || t === $('.wl-shade') || t === $('[data-wl-center]'));
    dialog.addEventListener('pointerdown', e => { downOnBackdrop = isBackdrop(e.target); });
    dialog.addEventListener('click', e => { if (downOnBackdrop && isBackdrop(e.target)) close(); downOnBackdrop = false; });
    dialog.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = [...popup.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')]
        .filter(x => !x.disabled && !x.closest('[hidden]') && !x.closest('[inert]') && x.getClientRects().length);
      if (!f.length) { e.preventDefault(); popup.focus(); return; }
      const first = f[0], last = f[f.length - 1], active = document.activeElement;
      if (e.shiftKey && (active === first || active === popup || !popup.contains(active))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !popup.contains(active))) { e.preventDefault(); first.focus(); }
    });

    root.contactModal = {
      open(trigger) {
        const reopening = dialog.open && isClosing;
        open(trigger);
        if (reopening) render();
      },
      close
    };
  }

  function boot() {
    const isLoginPage = /(^|\/)login\.html$/.test(location.pathname);
    if (!document.querySelector('.navigation-01') && !isLoginPage) return;
    const holder = document.createElement('div');
    holder.innerHTML = MARKUP;
    const root = holder.firstElementChild;
    document.body.appendChild(root);
    initContactModal(root);
    const api = root.contactModal;
    window.conlerContactModal = api;

    const isDirectLink = a => {
      if (!a || !a.getAttribute) return false;
      const href = a.getAttribute('href') || '';
      if (!/(^|\/)get-in-touch\.html(#.*)?$/.test(href)) return false;
      if (!a.closest('.navigation-01, .navigation-01-header, .nav-flyout, .nav-accordion')) return false;
      const label = (a.textContent || '').trim().toLowerCase();
      return label.includes('contatto diretto') || !!a.closest('[data-panel="contact"], [data-accordion="contact"]');
    };

    const closeMobileMenu = () => {
      const header = document.querySelector('.navigation-01-header');
      if (!header || !header.classList.contains('is-mobile-nav-open')) return;
      const toggle = header.querySelector('.nav-menu-toggle');
      if (toggle) toggle.click();
    };

    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!isDirectLink(a)) return;
      e.preventDefault();
      const mobile = matchMedia('(max-width: 900px)').matches;
      closeMobileMenu();
      const navEl = document.querySelector('.navigation-01');
      if (navEl && !mobile) navEl.dispatchEvent(new PointerEvent('pointerleave'));
      const toggle = document.querySelector('.nav-menu-toggle');
      api.open(mobile && toggle ? toggle : a);
    }, true);

    let loginApi = null;
    const getLogin = () => {
      if (!loginApi) {
        const h = document.createElement('div');
        h.innerHTML = MARKUP.replace('aria-labelledby="cm-title"', 'aria-labelledby="lm-title"')
          .replace('<small>Ci scrivi come</small>', '<small>Link inviato a</small>')
          .replace('<canvas class="wl-sweep" data-wl-sweep aria-hidden="true"></canvas>', '')
          .replace('<div data-contact-modal>', '<div data-contact-modal data-login-modal>');
        const lr = h.firstElementChild;
        document.body.appendChild(lr);
        initLoginModal(lr);
        loginApi = lr.contactModal;
      }
      return loginApi;
    };
    window.conlerLoginModal = {
      open(trigger) { getLogin().open(trigger || null); },
      close() { if (loginApi) loginApi.close(); }
    };

    document.addEventListener('click', e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const t = e.target instanceof Element ? e.target.closest('[data-login-open]') : null;
      if (!t) return;
      e.preventDefault();
      const mobile = matchMedia('(max-width: 900px)').matches;
      const menu = t.closest('[data-dropdown]');
      let returnTo = t;
      if (menu) {
        const accountToggle = [...document.querySelectorAll('[data-dropdown-toggle]')].find(x => x.getAttribute('aria-controls') === menu.id);
        if (accountToggle) {
          if (accountToggle.getAttribute('aria-expanded') === 'true') accountToggle.click();
          returnTo = accountToggle;
        }
      }
      if (mobile && t.closest('.navigation-01-header')) {
        closeMobileMenu();
        const toggle = document.querySelector('.nav-menu-toggle');
        if (toggle && !returnTo.getClientRects().length) returnTo = toggle;
      }
      const navEl = document.querySelector('.navigation-01');
      if (navEl && !mobile) navEl.dispatchEvent(new PointerEvent('pointerleave'));
      getLogin().open(returnTo);
    });

    if (isLoginPage) setTimeout(() => getLogin().open(null), 50);

    if (/get-in-touch\.html$/.test(location.pathname) && location.hash === '#contatto') {
      setTimeout(() => api.open(null), 50);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
