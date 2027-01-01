/* CONLER Consulenze — redesign prototype.
   Engine reused from js/contact-modal.js ("Contatto diretto" pop-up): spring()→linear() easings,
   enter/leave transitions, word-by-word titles, ring inputs, arrow button, busy spinner,
   shake errors, footer progress marks, done screen + WebGL sweep.
   Driven by a Consulenze steps list built dynamically from the answers (category, services…). */
(function () {
  'use strict';
  const D = window.CONSULT_DATA;
  const MAIL = 'conlerstudio@gmail.com';
  const WHATSAPP = 'https://wa.me/393501818209';
  const root = document.querySelector('[data-consult-modal]');
  const $ = (s, el = root) => el.querySelector(s);
  const dialog = $('[data-wl-dialog]'), popup = $('[data-wl-popup]'), body = $('[data-wl-body]'), foot = $('[data-wl-foot]');
  const back = $('[data-wl-back]'), forward = $('[data-wl-forward]'), asBox = $('[data-wl-as]'), asName = $('[data-wl-as-name]'), asLabel = $('[data-wl-as-label]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new Set(), later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  const delay = 350;

  /* ---------------- state (same keys as the current page) ---------------- */
  function freshState() {
    return {
      category: '', assocForm: '', assocRunts: '', assocRole: '', assocTerritorio: '', assocSize: '', assocFrequency: '',
      assocDestination: '', assocFunding: '', assocApproval: '',
      websiteBooking: '', eventType: '', comuneFocus: '', videoType: '', socialMode: '', serviceDirection: '',
      goal: '', budget: '', timeline: '',
      services: new Set(), materials: new Set(), assocAmbiti: new Set(), assocTargets: new Set(), assocPain: new Set(),
      ans: {}, deferred: new Set(), budgetTouched: false,
      fields: {
        location: '', description: '', name: '', business: '', email: '', phone: '', website: '',
        budgetExact: '2500', eventTypeOther: '',
        assocName: '', assocCF: '', assocPIVA: '', assocSede: '', assocYear: '',
        assocRep: '', assocEmail: '', assocPEC: '',
        assocAmbitoAltro: '', assocProjects: '', assocSociCount: '', assocPresidente: '', assocTesoriere: '', assocSegretario: '',
        assocRuntsNumero: '', assocRuntsSezione: '', eventDate: '', locationSame: '',
        assocWhatsapp: '', assocContactPerson: '', assocRoleAltro: '', assocProjectName: '',
        idea1Title: '', idea1Desc: '', idea2Title: '', idea2Desc: '', idea3Title: '', idea3Desc: '',
        privacyAccepted: '', marketingConsent: '',
      },
    };
  }
  let state = freshState();
  const isAssoc = () => state.category === 'Associazione';
  const has = name => state.services.has(name);
  const F = k => String(state.fields[k] || '').trim();
  const filled = k => Boolean(F(k));
  const hasEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());

  /* ---------------- motion (identical to contact-modal.js) ---------------- */
  function spring(stiffness, damping) {
    let x = 0, v = 0, t = 0, still = 0; const pts = [0], dt = 1 / 600;
    while (still < 30 && t < 3) {
      for (let i = 0; i < 10; i++) { v += (-stiffness * (x - 1) - damping * v) * dt; x += v * dt; t += dt; }
      pts.push(+x.toFixed(4));
      still = Math.abs(x - 1) < .002 && Math.abs(v) < .03 ? still + 1 : 0;
    }
    pts.push(1);
    const easing = 'linear(' + pts.join(',') + ')';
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
    anim(el, { translate: ['0 ' + y + 'px', '0 0'] }, { ...move, delay: d });
    anim(el, { opacity: [0, 1] }, soft);
    anim(el, { filter: ['blur(' + blur + 'px)', 'blur(0px)'] }, soft);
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
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- helpers copied from the current page ---------------- */
  const formatEuro = value => '€' + new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(Number(value) || 0);
  const budgetBand = amount => { const n = Number(amount) || 0; if (n < 2500) return '€500 - €2.500'; if (n < 5000) return '€2.500 - €5.000'; if (n < 10000) return '€5.000 - €10.000'; return '€10.000+'; };
  const budgetTier = amount => { const n = Number(amount) || 0; if (n < 2500) return 'Starter'; if (n < 5000) return 'Growth'; if (n < 10000) return 'Full Brand'; return 'Premium'; };
  function getBudgetNote(value) {
    const a = Number(value) || 0;
    if (a < 2500) return 'Starter: utile per chiarire una direzione o partire con un intervento mirato.';
    if (a < 5000) return 'Growth: abbastanza spazio per creare una soluzione curata e concreta.';
    if (a < 10000) return 'Full Brand: ideale quando vuoi un sistema completo, non solo un singolo pezzo.';
    return 'Premium: pensato per un lancio o una presenza completa, con più produzione e strategia.';
  }
  const joinSet = (set, fb) => set.size ? Array.from(set).join(', ') : fb;
  const DATE_OPTION = 'Per una data o un evento specifico';
  const formatDate = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  function cityFromSede(sede) {
    const parts = String(sede || '').split(',');
    const raw = parts.length > 1 ? parts[parts.length - 1] : parts[0];
    return raw.replace(/\(.*?\)/g, '').replace(/\b\d{4,5}\b/g, '').replace(/\s+/g, ' ').trim();
  }
  function destinationText() {
    if (!state.assocDestination) return '';
    const name = F('assocProjectName');
    return name ? state.assocDestination + ' — ' + name : state.assocDestination;
  }
  function fundingText() {
    if (!state.assocFunding) return '';
    return state.assocApproval ? state.assocFunding + ' (' + state.assocApproval + ')' : state.assocFunding;
  }
  function timelineText() {
    if (!state.timeline) return '';
    const date = state.timeline === DATE_OPTION ? formatDate(state.fields.eventDate) : '';
    return date ? state.timeline + ' — ' + date : state.timeline;
  }
  const ideaComplete = n => filled('idea' + n + 'Title') && filled('idea' + n + 'Desc');

  /* association service details */
  const secVisible = sec => isAssoc() && has(sec.service);
  const qVisible = q => !q.showIf || q.showIf(state.ans, has);
  const isDeferred = sec => state.deferred.has(sec.id);
  const answered = q => { const v = state.ans[q.id]; return Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim()); };
  function fmtAns(q) {
    const v = state.ans[q.id];
    if (Array.isArray(v)) {
      return v.map(x => { const o = state.ans[q.id + '_other']; return q.other && x === q.other && o ? x + ' (' + o + ')' : x; }).join(', ');
    }
    if (q.type === 'date') return formatDate(v) || v || '';
    return v || '';
  }
  function pruneAnswers() {
    for (let pass = 0; pass < 3; pass++) {
      D.ACC_SECTIONS.forEach(sec => {
        const vis = secVisible(sec);
        if (!vis || !D.DEFER_IDS.has(sec.id)) state.deferred.delete(sec.id);
        if (isDeferred(sec)) { sec.qs.forEach(q => delete state.ans[q.id]); return; }
        sec.qs.forEach(q => { if (q.type !== 'note' && (!vis || !qVisible(q))) delete state.ans[q.id]; });
      });
    }
  }
  function accDetailLines() {
    const out = [];
    D.ACC_SECTIONS.filter(secVisible).forEach(sec => {
      out.push('[' + sec.title + ']');
      if (isDeferred(sec)) { out.push('- Da definire insieme in una fase successiva'); return; }
      sec.qs.filter(q => q.type !== 'note' && !q.id.endsWith('_other') && answered(q)).forEach(q => out.push('- ' + q.label + ': ' + fmtAns(q)));
    });
    const phase = phaseLine();
    if (phase) out.push('', phase);
    return out;
  }
  function phaseLine() {
    const secs = D.ACC_SECTIONS.filter(secVisible).filter(s => D.DEFER_IDS.has(s.id));
    const laterS = secs.filter(isDeferred), first = secs.filter(s => !isDeferred(s));
    if (!laterS.length || !first.length) return '';
    return 'Percorso suggerito: prima ' + first.map(s => s.title).join(', ') + '; in una fase successiva ' + laterS.map(s => s.title).join(', ') + '.';
  }
  const DEFERRED_LINE = 'Da definire insieme in una fase successiva';
  function getDetailText() {
    if (isAssoc()) {
      const secs = D.ACC_SECTIONS.filter(secVisible);
      if (!secs.length) return 'Da definire';
      return secs.map(sec => {
        if (isDeferred(sec)) return sec.title + ' (Da definire)';
        const r = sec.qs.filter(qVisible).filter(q => q.type !== 'note');
        return sec.title + ' (' + r.filter(answered).length + '/' + r.length + ')';
      }).join(' · ');
    }
    const details = [];
    if (state.websiteBooking) details.push('Sito: ' + state.websiteBooking);
    if (state.eventType) { const extra = F('eventTypeOther'); details.push('Evento: ' + state.eventType + (extra ? ' (' + extra + ')' : '')); }
    if (state.comuneFocus) details.push('Comune: ' + state.comuneFocus);
    if (state.videoType) details.push('Video: ' + state.videoType);
    if (state.socialMode) details.push('Social: ' + state.socialMode);
    if (state.serviceDirection) details.push('Direzione: ' + state.serviceDirection);
    return details.join(' · ') || 'Da definire';
  }
  function defaultServiceLines(name) {
    const lines = [];
    if (name === 'Website' && state.websiteBooking) lines.push('Sito: ' + state.websiteBooking);
    if (name === 'Video' && state.videoType) lines.push('Video: ' + state.videoType);
    if (name === 'Social Media Management' && state.socialMode) lines.push('Social: ' + state.socialMode);
    if (name === 'Guidami / proposta Conler' && state.serviceDirection) lines.push('Direzione: ' + state.serviceDirection);
    if (state.eventType && (name === 'Video' || name === 'Photo' || name === 'Social Media Management')) {
      const extra = F('eventTypeOther');
      lines.push('Evento: ' + state.eventType + (extra ? ' (' + extra + ')' : ''));
    }
    if (state.comuneFocus && ['Website', 'Video', 'Photo', 'Social Media Management', 'Brand Identity'].includes(name)) lines.push('Focus Comune: ' + state.comuneFocus);
    return lines;
  }
  function defaultQuoteItems() {
    const items = []; let n = 1;
    state.services.forEach(name => {
      const lines = defaultServiceLines(name);
      if (state.serviceDirection && name !== 'Guidami / proposta Conler') lines.push('Direzione: ' + state.serviceDirection);
      items.push({ n: String(n++), kind: 'Una tantum', title: name, short: name, lines });
    });
    return items;
  }
  function quoteItems() {
    if (!isAssoc()) return defaultQuoteItems();
    const A = id => state.ans[id], M = id => state.ans[id] || [];
    const ln = (label, id) => { const q = D.ACC_SECTIONS.flatMap(s => s.qs).find(x => x.id === id); return q && answered(q) ? label + ': ' + fmtAns(q) : null; };
    const items = [];
    if (has('Website')) {
      if (isDeferred('website')) items.push({ n: '1', kind: 'Una tantum', title: 'Realizzazione del sito', short: 'Realizzazione del sito', lines: [DEFERRED_LINE] });
      else {
        const subs = [['w_s_iscr', 'Iscrizioni'], ['w_s_tess', 'Tesseramento'], ['w_s_don', 'Donazioni dirette'], ['w_s_tick', 'Biglietteria'], ['w_s_news', 'Frequenza news']].map(([id, l]) => ln(l, id));
        items.push({ n: '1', kind: 'Una tantum', title: 'Realizzazione del sito', short: 'Realizzazione del sito', lines: [ln('Sito attuale', 'w_has'), ln('Indirizzo', 'w_url'), ln('Scopi', 'w_goal'), ln('Funzionalità', 'w_feat'), ...subs, ln('Lingue', 'w_lang')].filter(Boolean) });
      }
    }
    const siteShoot = has('Website') && !isDeferred('website') && M('w_shoot').length > 0;
    if (has('Photo') || has('Video') || siteShoot) {
      const photoOn = has('Photo') && !isDeferred('photo'), videoOn = has('Video') && !isDeferred('video');
      const photoDef = has('Photo') && isDeferred('photo'), videoDef = has('Video') && isDeferred('video');
      const onlyDeferred = (photoDef || !has('Photo')) && (videoDef || !has('Video')) && !siteShoot && (has('Photo') || has('Video'));
      if (onlyDeferred) items.push({ n: '2', kind: 'Una tantum', title: 'Produzione dei contenuti', short: 'Produzione dei contenuti', lines: [DEFERRED_LINE] });
      else {
        const cont = A('p_days') === 'Produzione continuativa' || A('v_count') === 'Produzione continuativa';
        const lines = [];
        if (siteShoot) lines.push(ln('Shooting per il sito', 'w_shoot'));
        if (photoOn) lines.push(ln('Foto — soggetti', 'p_what'), ln('Foto — uso', 'p_use'), ln('Foto — giornate', 'p_days'), ln('Location', has('Video') && videoOn ? 'v_where' : 'p_where'));
        if (photoDef) lines.push('Photo: ' + DEFERRED_LINE);
        if (videoOn) lines.push(ln('Video — tipo', 'v_type'), ln('Video — destinazione', 'v_dest'), ln('Video — quantità', 'v_count'), ln('Riprese', 'v_dateq'), ln('Data riprese', 'v_date'));
        if (videoDef) lines.push('Video: ' + DEFERRED_LINE);
        if (has('Website') && !isDeferred('website') && (has('Photo') || has('Video'))) lines.push('Produzioni unificate (sito + Photo/Video): da non conteggiare due volte');
        if (photoOn || videoOn || siteShoot) lines.push('Produzione gestita esclusivamente da CONLER');
        items.push({ n: '2', kind: cont ? 'Continuativo' : 'Una tantum', title: 'Produzione dei contenuti', short: 'Produzione dei contenuti', lines: lines.filter(Boolean) });
      }
    }
    if (has('Website') && !isDeferred('website') && A('w_freq')) items.push({ n: '3', kind: 'Continuativo', title: 'Gestione del sito', short: 'Gestione del sito', lines: [ln('Aggiornamenti', 'w_freq'), 'Gestione e manutenzione affidate esclusivamente a CONLER'].filter(Boolean) });
    if (has('Brand Identity') || has('Logo')) {
      const both = has('Brand Identity') && has('Logo');
      const bDef = has('Brand Identity') && isDeferred('brand'), lDef = has('Logo') && isDeferred('logo');
      const title = both ? 'Identità visiva (Brand Identity + Logo: un unico progetto)' : (has('Logo') ? 'Logo' : 'Brand Identity');
      let lines;
      if ((has('Brand Identity') ? bDef : true) && (has('Logo') ? lDef : true)) lines = [DEFERRED_LINE];
      else {
        lines = [];
        if (has('Brand Identity') && bDef) lines.push('Brand Identity: ' + DEFERRED_LINE);
        else if (has('Brand Identity')) lines.push(ln('Punto di partenza', 'b_start'), ln('Destinazione', 'b_dest'), ln('Applicazioni', 'b_apps'), ln('Direzione', 'b_dir'));
        if (has('Logo') && lDef) lines.push('Logo: ' + DEFERRED_LINE);
        else if (has('Logo')) lines.push(ln('Logo — esigenza', 'l_need'), ln('Logo — destinazione', 'l_dest'), ln('Logo — utilizzo', 'l_where'), ln('Logo — Stile visivo', 'l_idea'));
        lines = lines.filter(Boolean);
      }
      items.push({ n: '4', kind: 'Una tantum', title, short: both ? 'Identità visiva' : title, lines });
    }
    if (has('Social Media Management')) {
      if (isDeferred('social')) items.push({ n: '5', kind: 'Continuativo', title: 'Social Media Management', short: 'Social Media Management', lines: [DEFERRED_LINE] });
      else {
        const once = A('s_dur') === 'Per un evento o una campagna';
        items.push({ n: '5', kind: once ? 'Una tantum' : 'Continuativo', title: 'Social Media Management', short: 'Social Media Management', lines: [ln('Supporto', 's_support'), ln('Piattaforme', 's_plat'), ln('Situazione attuale', 's_now'), ln('Durata', 's_dur'), 'Produzione foto/video gestita da CONLER'].filter(Boolean) });
      }
    }
    if (has('Non sappiamo ancora cosa ci serve')) items.push({ n: '6', kind: 'Una tantum', title: 'Consulenza guidata CONLER', short: 'Consulenza guidata CONLER', lines: [ln('Situazione', 'g_sit'), ln('Esigenza', 'g_need'), ln('Direzione creativa', 'g_dir'), ln('Note', 'g_free')].filter(Boolean) });
    return items;
  }
  function getPackage() {
    const services = state.services, category = state.category.toLowerCase();
    if (services.has('Website') && services.has('Photo') && (category.includes('hotel') || category.includes('b&b') || category.includes('affittacamere')))
      return { title: 'Hospitality Launch Kit', text: 'Foto, sito e messaggio pensati per trasformare visite in richieste e prenotazioni.' };
    if (services.has('Video') && (category.includes('evento') || category.includes('associazione')))
      return { title: 'Event Visibility Kit', text: 'Un pacchetto per raccontare l’energia dell’evento prima, durante e dopo.' };
    if (services.has('Brand Identity') || services.has('Logo'))
      return { title: 'Brand Foundation Kit', text: 'Direzione visiva, identità e materiali base per rendere il progetto riconoscibile.' };
    if (services.has('Social Media Management'))
      return { title: 'Social Growth Kit', text: 'Un sistema di contenuti e gestione social per mantenere presenza e coerenza.' };
    return { title: 'Creative Starter', text: 'Una base chiara per definire progetto, contenuti e prossimi passi.' };
  }

  /* ---------------- email (same output as today) ---------------- */
  function ideasLines() {
    const out = ['--- Le vostre idee ---'];
    [1, 2, 3].forEach(n => { out.push('Idea 0' + n + ': ' + (F('idea' + n + 'Title') || '-')); if (F('idea' + n + 'Desc')) out.push('   ' + F('idea' + n + 'Desc')); });
    out.push('');
    return out;
  }
  function assocLines() {
    const dash = v => (v && String(v).trim()) || '-';
    const ambiti = Array.from(state.assocAmbiti).map(v => (v === 'Altro' && F('assocAmbitoAltro') ? 'Altro (' + F('assocAmbitoAltro') + ')' : v));
    const runtsExtra = ['Sì', 'Iscrizione in corso'].includes(state.assocRunts) ? ' (repertorio: ' + dash(F('assocRuntsNumero')) + '; sezione: ' + dash(F('assocRuntsSezione')) + ')' : '';
    return [
      '--- Associazione ---',
      'Denominazione: ' + dash(F('assocName')), 'Codice fiscale: ' + dash(F('assocCF')), 'Partita IVA: ' + dash(F('assocPIVA')),
      'Sede legale: ' + dash(F('assocSede')), 'Anno di costituzione: ' + dash(F('assocYear')), 'Forma giuridica: ' + dash(state.assocForm),
      'Iscritta al RUNTS: ' + dash(state.assocRunts) + runtsExtra, 'Rappresentante legale: ' + dash(F('assocRep')),
      'Ruolo di chi compila: ' + (state.assocRole === 'Altro' && F('assocRoleAltro') ? 'Altro (' + F('assocRoleAltro') + ')' : dash(state.assocRole)),
      'Email associazione: ' + dash(F('assocEmail')), 'PEC: ' + dash(F('assocPEC')), 'Numero soci: ' + dash(F('assocSociCount')),
      'Presidente: ' + dash(F('assocPresidente')), 'Tesoriere: ' + dash(F('assocTesoriere')), 'Segretario: ' + dash(F('assocSegretario')),
      'Ambiti: ' + (ambiti.length ? ambiti.join(', ') : '-'), 'Destinatari: ' + joinSet(state.assocTargets, '-'), 'Territorio: ' + dash(state.assocTerritorio),
      'Persone attive: ' + dash(state.assocSize), 'Frequenza attività: ' + dash(state.assocFrequency), 'Progetti/iniziative: ' + dash(F('assocProjects')),
      'Problema attuale: ' + joinSet(state.assocPain, '-'), '',
    ];
  }
  function consentLines() {
    return ['--- Consensi ---',
      'Informativa privacy: ' + (state.fields.privacyAccepted === '1' ? 'letta (obbligatorio)' : 'NON confermata'),
      'Comunicazioni promozionali CONLER: ' + (state.fields.marketingConsent === '1' ? 'Sì, acconsento' : 'No')].join('\n');
  }
  function buildEmailBody() {
    const exact = formatEuro(state.fields.budgetExact);
    if (isAssoc()) {
      const dash = v => (v && String(v).trim()) || '-';
      return ['Nuova richiesta consulenza Conler — Associazione', '', ...assocLines(), '--- Brief ---', 'Categoria: ' + state.category, ...ideasLines(),
        'Servizi: ' + joinSet(state.services, '-'), 'Dettagli: ' + getDetailText(), ...accDetailLines(), '',
        'Budget: ' + (state.budget === 'Non lo so ancora' ? 'Non lo so ancora' : (state.budget ? state.budget + ' · circa ' + exact : 'circa ' + exact)),
        'Finanziamento: ' + (fundingText() || '-'), 'Timing: ' + (timelineText() || '-'), 'Materiali: ' + joinSet(state.materials, '-'), '',
        '--- Contatti ---', 'Email: ' + dash(F('assocEmail')), 'Persona da contattare: ' + dash(F('assocContactPerson')), 'WhatsApp: ' + dash(F('assocWhatsapp')), '',
        consentLines()].join('\n');
    }
    const rec = getPackage();
    return ['Nuova richiesta consulenza Conler', '', 'Pacchetto consigliato: ' + rec.title, 'Categoria: ' + state.category, ...ideasLines(),
      'Servizi: ' + joinSet(state.services, '-'), 'Dettagli: ' + getDetailText(),
      'Booking sito: ' + (state.websiteBooking || '-'), 'Tipo evento: ' + (state.eventType || '-') + (F('eventTypeOther') ? ' (' + F('eventTypeOther') + ')' : ''),
      'Focus Comune: ' + (state.comuneFocus || '-'), 'Formato video: ' + (state.videoType || '-'), 'Social media: ' + (state.socialMode || '-'),
      'Direzione creativa: ' + (state.serviceDirection || '-'), 'Obiettivo: ' + state.goal, 'Budget: ' + state.budget,
      'Importo indicativo: ' + (state.budget === 'Non lo so ancora' ? 'Non lo so ancora' : exact),
      'Timeline: ' + state.timeline, 'Materiali: ' + joinSet(state.materials, '-'), 'Luogo: ' + F('location'), 'Descrizione: ' + (F('description') || '-'), '',
      'Nome: ' + F('name'), 'Attività: ' + (F('business') || '-'), 'Email: ' + F('email'), 'Telefono/WhatsApp: ' + (F('phone') || '-'), 'Instagram/Sito: ' + (F('website') || '-'),
      '', consentLines()].join('\n');
  }
  function mailtoHref() {
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Richiesta consulenza Conler') + '&body=' + encodeURIComponent(buildEmailBody());
  }
  function sendMail() {
    const href = mailtoHref();
    root.dataset.lastMailto = href;
    try { sentBrief = collectBriefData(); } catch (e) { /* keep previous */ }
    try {
      const a = document.createElement('a');
      a.href = href; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { window.location.href = href; }
  }
  let sentBrief = null;
  function italianDate(d) {
    const months = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }
  const rowIf = (label, value) => { const v = value == null ? '' : String(value).trim(); return v ? { label, value: v } : null; };
  function collectBriefData() {
    const f = state.fields, isA = isAssoc();
    const dashJoin = (arr, sep) => (arr && arr.length ? arr.filter(Boolean).join(sep || ', ') : '');
    const clientName = isA ? F('assocName') : (F('business') || F('name'));
    const referente = isA ? F('assocRep') : F('name');
    const email = isA ? F('assocEmail') : F('email');
    const phone = isA ? F('assocWhatsapp') : F('phone');
    const clientLines = [];
    if (isA && F('assocSede')) clientLines.push(F('assocSede'));
    if (referente) clientLines.push(referente);
    const bits = [email, phone].filter(Boolean);
    if (bits.length) clientLines.push(bits.join(' | '));
    const sections = [];
    let runts = state.assocRunts || '';
    if (['Sì', 'Iscrizione in corso'].includes(state.assocRunts)) {
      const b = [];
      if (F('assocRuntsNumero')) b.push('repertorio: ' + F('assocRuntsNumero'));
      if (F('assocRuntsSezione')) b.push('sezione: ' + F('assocRuntsSezione'));
      if (b.length) runts = state.assocRunts + ' (' + b.join('; ') + ')';
    }
    const legal = [
      rowIf('Categoria', state.category),
      isA ? rowIf('Denominazione', f.assocName) : rowIf('Attività', f.business),
      isA && rowIf('Forma giuridica', state.assocForm), isA && rowIf('Codice fiscale', f.assocCF), isA && rowIf('Partita IVA', f.assocPIVA),
      isA && rowIf('Sede legale', f.assocSede), isA && rowIf('Anno di costituzione', f.assocYear), isA && rowIf('RUNTS', runts), isA && rowIf('PEC', f.assocPEC),
      !isA && rowIf('Obiettivo', state.goal), !isA && rowIf('Luogo', f.location), !isA && rowIf('Descrizione', f.description),
    ].filter(Boolean);
    if (legal.length) sections.push({ title: 'Categoria e dati legali', rows: legal });
    if (isA) {
      const ambiti = Array.from(state.assocAmbiti).map(v => (v === 'Altro' && F('assocAmbitoAltro') ? 'Altro (' + F('assocAmbitoAltro') + ')' : v));
      const activity = [
        rowIf('Ambiti', dashJoin(ambiti)), rowIf('Destinatari', joinSet(state.assocTargets, '')), rowIf('Territorio', state.assocTerritorio),
        rowIf('Persone attive', state.assocSize), rowIf('Numero soci', f.assocSociCount), rowIf('Frequenza attività', state.assocFrequency),
        rowIf('Presidente', f.assocPresidente), rowIf('Tesoriere', f.assocTesoriere), rowIf('Segretario', f.assocSegretario),
        rowIf('Progetti e iniziative', f.assocProjects), rowIf('Problema attuale', joinSet(state.assocPain, '')),
      ].filter(Boolean);
      if (activity.length) sections.push({ title: 'Attività e dimensione', rows: activity });
    }
    const ideas = [1, 2, 3].map(n => ({ num: String(n).padStart(2, '0'), title: F('idea' + n + 'Title'), body: F('idea' + n + 'Desc') })).filter(i => i.title || i.body);
    if (ideas.length) sections.push({ title: 'Le vostre idee', ideas });
    const mats = joinSet(state.materials, '');
    if (mats) sections.push({ title: 'Materiali', rows: [rowIf('Materiali disponibili', mats)].filter(Boolean) });
    const services = quoteItems().map(item => {
      const details = (item.lines || []).map(l => String(l).replace(DEFERRED_LINE, 'Da definire insieme')).filter(Boolean);
      if (!details.length) details.push('Da definire insieme');
      return { name: item.title || item.short, kind: item.kind || '', details };
    });
    if (services.length) {
      const sec = { title: 'Servizi', services };
      const phase = phaseLine();
      if (phase) sec.rows = [rowIf('Percorso suggerito', phase)].filter(Boolean);
      sections.push(sec);
    }
    const unknownBudget = state.budget === 'Non lo so ancora';
    const money = [
      rowIf('Fascia', state.budget),
      rowIf('Importo indicativo', unknownBudget ? 'Non lo so ancora' : (f.budgetExact ? formatEuro(f.budgetExact) : '')),
      isA && rowIf('Finanziamento', fundingText()),
      rowIf('Tempistiche', timelineText()),
    ].filter(Boolean);
    if (money.length) sections.push({ title: 'Budget e tempistiche', rows: money });
    const contacts = isA ? [
      rowIf('Associazione', f.assocName), rowIf('Rappresentante legale', f.assocRep),
      rowIf('Ruolo di chi compila', state.assocRole === 'Altro' && F('assocRoleAltro') ? 'Altro (' + F('assocRoleAltro') + ')' : state.assocRole),
      rowIf('Email', f.assocEmail), rowIf('Persona da contattare', f.assocContactPerson), rowIf('WhatsApp', f.assocWhatsapp),
    ] : [rowIf('Nome', f.name), rowIf('Attività', f.business), rowIf('Email', f.email), rowIf('Telefono', f.phone)];
    const contactRows = contacts.filter(Boolean);
    if (contactRows.length) sections.push({ title: 'Contatti', rows: contactRows });
    const date = italianDate(new Date());
    return {
      title: 'Brief', date, client: { name: clientName || '—', lines: clientLines }, sections,
      note: window.ConlerBriefPdf ? window.ConlerBriefPdf.defaultNote(date) : 'Documento generato il ' + date + ' dalla richiesta di consulenza CONLER. Non costituisce un preventivo.',
    };
  }
  function pdfFonts() {
    const src = window.CONLER_PDF_FONTS || {};
    const out = {};
    Object.keys(src).forEach(k => { const bin = atob(src[k]); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); out[k] = u8; });
    return out;
  }
  let pdfBusy = false;
  function downloadPdf(statusEl) {
    if (pdfBusy) return;
    if ((!window.ConlerBriefPdf || !window.jspdf || !window.jspdf.jsPDF || !window.CONLER_PDF_FONTS) && window.ConlerConsultPdfLoader) {
      const activeSession = session;
      pdfBusy = true;
      window.ConlerConsultPdfLoader().catch(err => console.error(err)).finally(() => {
        pdfBusy = false;
        if (activeSession !== session) return;
        if (window.ConlerBriefPdf && window.jspdf && window.jspdf.jsPDF && window.CONLER_PDF_FONTS) downloadPdf(statusEl);
        else if (statusEl) statusEl.textContent = 'Il generatore PDF non è pronto.';
      });
      return;
    }
    if (!window.ConlerBriefPdf || !window.jspdf || !window.jspdf.jsPDF) { if (statusEl) statusEl.textContent = 'Il generatore PDF non è pronto.'; return; }
    pdfBusy = true;
    try {
      const data = (current() && current().kind === 'done' && sentBrief) ? sentBrief : collectBriefData();
      const res = window.ConlerBriefPdf.download(data, { jsPDF: window.jspdf.jsPDF, fonts: pdfFonts() });
      root.dataset.lastPdf = res && res.fileName || '';
      if (statusEl) statusEl.textContent = 'PDF scaricato: ' + (res && res.fileName || '');
    } catch (err) {
      console.error(err);
      if (statusEl) statusEl.textContent = 'Non è stato possibile generare il PDF.';
    } finally { pdfBusy = false; }
  }

  /* ---------------- steps ----------------
     Groups (footer marks): 0 Attività · 1 Idee · 2 Servizi · 3 Progetto · 4 Contatti · 5 Fatto */
  const GROUPS = ['Attività', 'Idee', 'Servizi', 'Progetto', 'Contatti', 'Fatto'];
  const req = msg => v => String(v || '').trim() ? null : msg;
  const emailRule = (emptyMsg) => v => !String(v || '').trim() ? emptyMsg : (hasEmail(v) ? null : 'Questo indirizzo non sembra completo.');
  const optEmail = v => !String(v || '').trim() || hasEmail(v) ? null : 'Questo indirizzo non sembra completo.';

  function visibleOptions(list) {
    return list.filter(x => !(x.hideAssoc && isAssoc()) && !(x.onlyAssoc && !isAssoc()))
      .map(x => (isAssoc() && D.MATERIALS_ASSOC_LABELS[x.value] && list === D.MATERIALS) ? Object.assign({}, x, { label: D.MATERIALS_ASSOC_LABELS[x.value] }) : x);
  }

  function buildSteps() {
    const A = isAssoc();
    const S = [];
    const add = s => S.push(s);
    add({ id: 'category', kind: 'single', group: 0, key: 'category', layout: 'tiles', cols: 4, options: () => D.CATEGORIES,
      title: 'Quale categoria descrive meglio la tua attività?', sub: 'Scegli una sola opzione. La useremo per modellare la consulenza intorno al tuo settore.',
      error: 'Scegli una categoria per continuare.' });

    if (A) {
      add({ id: 'assocName', kind: 'text', group: 0, field: 'assocName', eyebrow: 'Dati legali e referente', title: 'Come si chiama la vostra associazione?', sub: 'Denominazione legale dell\'associazione.', placeholder: 'Es. Associazione Culturale ...', validate: req('Scrivi la denominazione per continuare.') });
      add({ id: 'assocCodes', kind: 'fields', group: 0, eyebrow: 'Dati legali e referente', title: 'Codice fiscale e partita IVA', fields: [
        { key: 'assocCF', label: 'Codice fiscale *', placeholder: "Codice fiscale dell'associazione", validate: req('Ci serve il codice fiscale.') },
        { key: 'assocPIVA', label: 'Partita IVA se presente', placeholder: 'Partita IVA' },
      ] });
      add({ id: 'assocSede', kind: 'fields', group: 0, eyebrow: 'Dati legali e referente', title: 'Dove si trova la sede legale?', fields: [
        { key: 'assocSede', label: 'Sede legale *', placeholder: 'Via, numero, città', full: true, validate: req('Scrivi la sede legale.') },
        { key: 'assocYear', label: 'Anno di costituzione', placeholder: 'Es. 2015', type: 'number', min: 1800, max: 2100 },
      ] });
      add({ id: 'assocForm', kind: 'single', group: 0, key: 'assocForm', layout: 'pills', optional: true, eyebrow: 'Inquadramento giuridico', title: "Qual è la forma giuridica dell'associazione?", options: () => D.ASSOC.form });
      add({ id: 'assocRunts', kind: 'single', group: 0, key: 'assocRunts', layout: 'pills', optional: true, eyebrow: 'Inquadramento giuridico', title: "L'associazione è iscritta al RUNTS?", options: () => D.ASSOC.runts,
        extra: { when: () => ['Sì', 'Iscrizione in corso'].includes(state.assocRunts), fields: [
          { key: 'assocRuntsNumero', label: 'Numero di repertorio RUNTS (facoltativo)', placeholder: 'Numero di repertorio' },
          { key: 'assocRuntsSezione', label: 'Sezione RUNTS', type: 'select', options: D.ASSOC.runtsSezioni },
        ] } });
      add({ id: 'assocRep', kind: 'text', group: 0, field: 'assocRep', eyebrow: 'Rappresentanza e contatti', title: 'Chi è il rappresentante legale?', placeholder: 'Nome e cognome', validate: req('Scrivi nome e cognome del rappresentante legale.') });
      add({ id: 'assocEmail', kind: 'fields', group: 0, eyebrow: 'Rappresentanza e contatti', title: "Qual è l'email dell'associazione?", fields: [
        { key: 'assocEmail', label: 'Email *', placeholder: 'nome@associazione.it', type: 'email', validate: emailRule("Scrivi l'email dell'associazione.") },
        { key: 'assocPEC', label: 'PEC se presente', placeholder: 'nome@pec.it', type: 'email', validate: optEmail },
      ] });
      add({ id: 'assocRole', kind: 'single', group: 0, key: 'assocRole', layout: 'pills', optional: true, eyebrow: 'Chi sta compilando', title: "Qual è il tuo ruolo nell'associazione?", sub: 'Il rappresentante legale resta un dato distinto: ci serve per capire con chi parliamo.', options: () => D.ASSOC.role,
        extra: { when: () => state.assocRole === 'Altro', fields: [{ key: 'assocRoleAltro', label: 'Quale ruolo?', placeholder: 'Descrivi il tuo ruolo', full: true }] } });

      add({ id: 'assocSoci', kind: 'fields', group: 0, eyebrow: "Composizione dell'associazione", title: "Da quanti soci è costituita l'associazione?", fields: [
        { key: 'assocSociCount', label: 'Numero soci *', placeholder: 'Es. 25', type: 'number', min: 1, full: true, validate: v => Number(v) >= 1 ? null : 'Indica il numero di soci.' },
      ] });
      add({ id: 'assocOrgani', kind: 'fields', group: 0, eyebrow: 'Organi obbligatori', title: 'Chi ricopre le cariche obbligatorie?', sub: 'Indica i membri che ricoprono le cariche obbligatorie.', fields: [
        { key: 'assocPresidente', label: 'Presidente *', placeholder: 'Nome e cognome', full: true, validate: req('Indica il presidente.') },
        { key: 'assocTesoriere', label: 'Tesoriere *', placeholder: 'Nome e cognome', validate: req('Indica il tesoriere.') },
        { key: 'assocSegretario', label: 'Segretario *', placeholder: 'Nome e cognome', validate: req('Indica il segretario.') },
      ] });
      add({ id: 'assocAmbiti', kind: 'multi', group: 0, set: 'assocAmbiti', layout: 'pills', optional: true, eyebrow: 'Attività e dimensione', title: "In quali ambiti opera l'associazione?", sub: 'Puoi selezionare più opzioni.', options: () => D.ASSOC.ambiti,
        extra: { when: () => state.assocAmbiti.has('Altro'), fields: [{ key: 'assocAmbitoAltro', label: 'Quale altro ambito?', placeholder: 'Descrivilo in breve', full: true }] } });
      add({ id: 'assocTargets', kind: 'multi', group: 0, set: 'assocTargets', layout: 'pills', optional: true, eyebrow: 'Attività e dimensione', title: 'A chi si rivolgono principalmente le vostre attività?', sub: 'Puoi selezionare più opzioni.', options: () => D.ASSOC.targets });
      add({ id: 'assocTerritorio', kind: 'single', group: 0, key: 'assocTerritorio', layout: 'pills', optional: true, eyebrow: 'Attività e dimensione', title: 'Qual è il territorio in cui operate principalmente?', options: () => D.ASSOC.territorio });
      add({ id: 'assocSize', kind: 'single', group: 0, key: 'assocSize', layout: 'pills', optional: true, eyebrow: 'Attività e dimensione', title: "Quante persone partecipano attivamente all'organizzazione?", options: () => D.ASSOC.size });
      add({ id: 'assocFrequency', kind: 'single', group: 0, key: 'assocFrequency', layout: 'pills', optional: true, eyebrow: 'Attività e dimensione', title: 'Con quale frequenza organizzate attività o iniziative?', options: () => D.ASSOC.frequency });
      add({ id: 'assocProjects', kind: 'textarea', group: 0, field: 'assocProjects', optional: true, eyebrow: 'Attività e dimensione', title: 'Quali progetti o iniziative organizzate?', placeholder: 'Raccontaci eventi, rassegne, progetti ricorrenti o nuove idee.' });
      add({ id: 'assocPain', kind: 'multi', group: 0, set: 'assocPain', layout: 'pills', optional: true, eyebrow: 'Problema attuale', title: 'Qual è il problema attuale?', sub: 'Seleziona le difficoltà che incontrate oggi.', options: () => D.ASSOC.pain });
    }

    [1, 2, 3].forEach(n => add({ id: 'idea' + n, kind: 'idea', group: 1, n, eyebrow: 'Idea 0' + n + ' di 03',
      title: n === 1 ? 'Descriveteci almeno 3 idee.' : (n === 2 ? 'E la seconda idea?' : 'E la terza idea?'),
      sub: n === 1 ? 'Anche abbozzate: ci aiutano a capire dove volete arrivare.' : 'Anche abbozzata.' }));

    const materials = { id: 'materials', kind: 'multi', group: A ? 1 : 3, set: 'materials', layout: 'cards', cols: 2, eyebrow: 'Materiali',
      title: 'Cosa hai già?', sub: "Seleziona tutto quello che esiste già. C'è anche l'opzione se hai qualcosa ma vuoi cambiarlo o sentire una proposta.",
      options: () => visibleOptions(D.MATERIALS), error: 'Seleziona almeno una voce, anche “Parto da zero”.' };
    if (A) { materials.title = 'Cosa avete già?'; materials.sub = "Selezionate tutto quello che esiste già. C'è anche l'opzione se avete qualcosa ma volete cambiarlo o sentire una proposta."; materials.error = 'Selezionate almeno una voce, anche “Partiamo da zero”.'; }
    if (A) add(materials);

    add({ id: 'services', kind: 'multi', group: 2, set: 'services', layout: 'cards', cols: 2, eyebrow: 'Servizi',
      title: A ? 'Quali servizi vi servono?' : 'Quali servizi ti servono?',
      sub: A ? 'Potete selezionare più opzioni. Le combineremo in una proposta coerente per la vostra associazione.' : 'Puoi selezionare più opzioni. Li combineremo in una proposta coerente.',
      options: () => visibleOptions(D.SERVICES).map(x => A && x.value === 'Photo' ? Object.assign({}, x, { small: 'Eventi, attività, volontari.' }) : (A && x.value === 'Website' ? Object.assign({}, x, { small: 'Sito, calendario eventi, iscrizioni.' }) : x)),
      error: 'Scegli almeno un servizio per continuare.' });

    if (!A) {
      const isEvent = state.category === 'Evento' || state.category === 'Evento Culturale';
      if (has('Website')) add({ id: 'websiteBooking', kind: 'single', group: 2, key: 'websiteBooking', layout: 'pills', optional: true, eyebrow: 'Dettagli · Website', title: 'Come vuoi gestire le richieste dal sito?', sub: 'Con un sito proprietario puoi ridurre le commissioni delle piattaforme esterne: invece di perdere circa il 20%, puntiamo a portare il costo operativo intorno al 2%.', options: () => D.DETAILS.websiteBooking });
      if (isEvent) add({ id: 'eventType', kind: 'single', group: 2, key: 'eventType', layout: 'pills', optional: true, eyebrow: 'Dettagli · Evento', title: 'Che tipo di evento è?', options: () => D.DETAILS.eventType,
        extra: { when: () => true, fields: [{ key: 'eventTypeOther', label: 'Se vuoi, specifica il tipo di evento', placeholder: 'Es. sagra, mostra, inaugurazione, conferenza', full: true }] } });
      if (state.category === 'Comune') add({ id: 'comuneFocus', kind: 'single', group: 2, key: 'comuneFocus', layout: 'pills', optional: true, eyebrow: 'Dettagli · Comune', title: 'Su cosa dobbiamo concentrarci?', options: () => D.DETAILS.comuneFocus });
      if (has('Video')) add({ id: 'videoType', kind: 'single', group: 2, key: 'videoType', layout: 'pills', optional: true, eyebrow: 'Dettagli · Video', title: 'Che formato immagini?', options: () => D.DETAILS.videoType });
      if (has('Social Media Management')) add({ id: 'socialMode', kind: 'single', group: 2, key: 'socialMode', layout: 'pills', optional: true, eyebrow: 'Dettagli · Social media', title: 'Di che tipo di supporto hai bisogno?', options: () => D.DETAILS.socialMode });
      add({ id: 'serviceDirection', kind: 'single', group: 2, key: 'serviceDirection', layout: 'pills', eyebrow: 'Dettagli · Direzione creativa', title: 'Quanto vuoi guidare la direzione?', options: () => D.DETAILS.serviceDirection, error: 'Scegli un\'opzione per continuare.' });
    } else {
      D.ACC_SECTIONS.filter(secVisible).forEach(sec => {
        const canDefer = D.DEFER_IDS.has(sec.id);
        const qs = sec.qs.filter(qVisible);
        qs.forEach((q, i) => {
          const base = { id: 'acc_' + q.id, group: 2, eyebrow: 'Dettagli servizi · ' + sec.title, optional: true, defer: canDefer && i === 0 ? sec.id : null, notes: [] };
          if (q.type === 'note') { add(Object.assign(base, { kind: 'note', title: sec.title, text: q.label, sub: i === 0 ? sec.intro : '' })); return; }
          if (isDeferred(sec)) return;
          const st = Object.assign(base, { title: q.label, sub: i === 0 ? sec.intro : '', q });
          if (q.type === 'single') add(Object.assign(st, { kind: 'single', ans: q.id, layout: 'pills', options: () => q.opts.map(v => ({ value: v, label: v })) }));
          else if (q.type === 'multi') add(Object.assign(st, { kind: 'multi', ans: q.id, layout: 'pills', options: () => q.opts.map(v => ({ value: v, label: v })) }));
          else if (q.type === 'textarea') add(Object.assign(st, { kind: 'textarea', ans: q.id, placeholder: '' }));
          else add(Object.assign(st, { kind: 'text', ans: q.id, type: q.type === 'date' ? 'date' : (q.type === 'url' ? 'url' : 'text'), placeholder: q.type === 'url' ? 'https://' : '' }));
        });
        if (isDeferred(sec) && canDefer) add({ id: 'acc_deferred_' + sec.id, kind: 'note', group: 2, optional: true, defer: sec.id, eyebrow: 'Dettagli servizi · ' + sec.title, title: sec.title, text: 'Questo servizio verrà definito insieme in una fase successiva. Puoi disattivare questa opzione per compilare le domande ora.' });
      });
    }

    if (!A) {
      add({ id: 'goal', kind: 'single', group: 3, key: 'goal', layout: 'cards', cols: 2, eyebrow: 'Obiettivo', title: "Qual è l'obiettivo principale?", sub: 'Scegli la direzione più importante. Ci aiuta a capire il tipo di risultato che vuoi ottenere.', options: () => D.GOALS, error: 'Scegli un obiettivo per continuare.' });
    }
    /* Associazione: goal + project steps are skipped in the current flow (FLOW_ASSOC) */

    add({ id: 'budget', kind: 'budget', group: 3, eyebrow: A ? 'Budget e finanziamento' : 'Budget', title: A ? 'Che budget considerate?' : 'Che budget vuoi considerare?',
      sub: A ? 'Va bene anche una stima. Serve solo per proporvi una soluzione realistica.' : 'Va bene anche una stima. Serve solo per proporti una soluzione realistica.',
      error: A ? 'Indicate un budget, oppure selezionate “Non lo so ancora”.' : 'Indica un budget, oppure seleziona “Non lo so ancora”.' });
    if (A) {
      add({ id: 'assocFunding', kind: 'single', group: 3, key: 'assocFunding', layout: 'pills', optional: true, eyebrow: 'Finanziamento', title: 'Come verrà finanziato il progetto?', options: () => D.ASSOC.funding });
      if (['Contributo o finanziamento pubblico', 'Combinazione di più fonti'].includes(state.assocFunding))
        add({ id: 'assocApproval', kind: 'single', group: 3, key: 'assocApproval', layout: 'pills', optional: true, eyebrow: 'Stato del finanziamento', title: 'Il finanziamento è già stato approvato?', options: () => D.ASSOC.approval });
    }
    add({ id: 'timeline', kind: 'single', group: 3, key: 'timeline', layout: 'cards', cols: 2, eyebrow: A ? 'Tempistiche' : 'Timing', title: A ? 'Quando vi serve?' : 'Quando ti serve?',
      sub: A ? "Indicateci l'urgenza così possiamo capire se il progetto va pianificato subito." : "Indicaci l'urgenza così possiamo capire se il progetto va pianificato subito.",
      options: () => visibleOptions(D.TIMELINE), error: 'Scegli una tempistica per continuare.',
      extra: { when: () => state.timeline === DATE_OPTION, fields: [{ key: 'eventDate', label: 'Data prevista', type: 'date', full: true }] } });
    if (!A) add(materials);
    if (!A) {
      add({ id: 'location', kind: 'text', group: 3, field: 'location', eyebrow: 'Progetto', title: 'Dove si trova il progetto?', sub: 'Aggiungi il luogo e, se vuoi, qualche riga libera sul progetto. La descrizione non è obbligatoria.', placeholder: 'Es. Cagliari, Tonara, Gadoni', validate: req('Scrivi il comune o la città.') });
      add({ id: 'description', kind: 'textarea', group: 3, field: 'description', optional: true, eyebrow: 'Progetto', title: 'Vuoi raccontarci qualcosa sul progetto?', sub: 'Descrizione progetto (facoltativa).', placeholder: 'Raccontaci cosa hai in mente, cosa non funziona ora, o che atmosfera vuoi creare.' });
      add({ id: 'name', kind: 'text', group: 4, field: 'name', eyebrow: 'Contatto', title: 'Come ti chiami?', placeholder: 'Il tuo nome', autocomplete: 'name', validate: req('Scrivi il tuo nome per continuare.') });
      add({ id: 'business', kind: 'text', group: 4, field: 'business', optional: true, eyebrow: 'Contatto', title: 'Come si chiama la tua attività?', placeholder: 'Nome brand / attività (facoltativo)', autocomplete: 'organization', hint: 'Facoltativo: puoi anche saltare questo passaggio.' });
      add({ id: 'email', kind: 'text', group: 4, field: 'email', type: 'email', eyebrow: 'Contatto', title: 'E la tua email?', placeholder: 'nome@email.com', autocomplete: 'email', validate: emailRule('Scrivi la tua email per continuare.') });
      add({ id: 'phone', kind: 'text', group: 4, field: 'phone', type: 'tel', optional: true, eyebrow: 'Contatto', title: 'A che numero ti richiamiamo?', placeholder: '+39 ... (facoltativo)', autocomplete: 'tel', hint: 'Facoltativo: puoi anche saltare questo passaggio.' });
      add({ id: 'website', kind: 'text', group: 4, field: 'website', optional: true, eyebrow: 'Informazioni aggiuntive', title: 'Hai un profilo Instagram o un sito web?', placeholder: '@profilo oppure https:// (facoltativo)', hint: 'Facoltativo: puoi anche saltare questo passaggio.' });
    } else {
      add({ id: 'assocExtra', kind: 'fields', group: 4, optional: true, eyebrow: 'Informazioni aggiuntive', title: 'Come possiamo contattarvi più facilmente?', sub: 'Facoltative: servono solo per contattarvi più facilmente.', fields: [
        { key: 'assocWhatsapp', label: 'Numero WhatsApp (facoltativo)', placeholder: '+39 ...', type: 'tel' },
        { key: 'assocContactPerson', label: 'Referente (facoltativo)', placeholder: 'Nome e cognome' },
      ] });
    }
    add({ id: 'consent', kind: 'consent', group: 4, eyebrow: 'Contatto', title: 'Un ultimo passo.', sub: 'Controllate i vostri dati e inviate la richiesta.' });
    add({ id: 'review', kind: 'review', group: 4, eyebrow: 'Riepilogo', title: 'Il progetto, in sintesi.', sub: 'Tutto quello che ci avete raccontato, in un unico posto.' });
    add({ id: 'done', kind: 'done', group: 5, title: 'Grazie! Ti ricontattiamo presto.' });
    return S;
  }

  let steps = buildSteps();
  let index = 0, busy = false, screen = null, reachedId = null, history = [];
  const current = () => steps[index];
  function refresh() {
    const id = current() ? current().id : null;
    steps = buildSteps();
    let i = steps.findIndex(s => s.id === id);
    if (i < 0) i = Math.min(index, steps.length - 1);
    index = i;
  }
  const indexOfId = id => steps.findIndex(s => s.id === id);
  const reachedIndex = () => { const i = reachedId ? indexOfId(reachedId) : 0; return i < 0 ? index : i; };

  /* validity */
  function stepValid(s) {
    if (!s) return true;
    switch (s.kind) {
      case 'single': {
        if (s.optional) return true;
        const v = s.ans ? state.ans[s.ans] : state[s.key];
        return Boolean(v);
      }
      case 'multi': {
        if (s.optional) return true;
        if (s.ans) return (state.ans[s.ans] || []).length > 0;
        return state[s.set].size > 0;
      }
      case 'text': {
        const v = s.ans ? (state.ans[s.ans] || '') : (state.fields[s.field] || '');
        if (s.optional) return true;
        return !s.validate || !s.validate(v);
      }
      case 'textarea': return true;
      case 'fields': return s.fields.every(f => !f.validate || !f.validate(state.fields[f.key] || ''));
      case 'idea': return ideaComplete(s.n);
      case 'budget': return Boolean(state.budget);
      case 'consent': return state.fields.privacyAccepted === '1';
      default: return true;
    }
  }

  /* ---------------- markup helpers ---------------- */
  const ARROW_SVG = '<svg class="wl-arrow-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5.75 20.25 12 14 18.25M19.5 12H3.75"/></svg><i class="wl-spin"></i>';
  const arrow = '<button type="submit" class="wl-btn wl-arrow" data-wl-submit aria-label="Continua"><span>' + ARROW_SVG + '</span></button>';
  const arrowBtn = '<button type="button" class="wl-btn wl-arrow" data-wl-next aria-label="Continua"><span>' + ARROW_SVG + '</span></button>';
  const titleHTML = t => '<h3 class="wl-title" id="consult-title" aria-label="' + esc(t) + '">' + t.split(' ').map((w, i, a) => '<span aria-hidden="true">' + esc(w) + (i < a.length - 1 ? ' ' : '') + '</span>').join('') + '</h3>';
  function headHTML(s) {
    const content = (s.eyebrow ? '<span class="cz-eyebrow">' + esc(s.eyebrow) + '</span>' : '') + titleHTML(s.title) + (s.sub ? '<p class="cz-sub">' + esc(s.sub) + '</p>' : '');
    const head = '<div class="wl-head-block" data-wl-in>' + content + '</div>';
    const icon = window.ConlerQuestionIcons.html(s);
    return icon ? '<div class="q-heading">' + icon + head + '</div>' : head;
  }
  function fieldHTML(f) {
    const v = state.fields[f.key] || '';
    let control;
    if (f.type === 'select') control = '<select data-field="' + f.key + '" aria-label="' + esc(f.label) + '"><option value="">Seleziona…</option>' + f.options.map(x => '<option value="' + esc(x) + '"' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>';
    else control = '<input data-field="' + f.key + '" type="' + (f.type || 'text') + '" ' + (f.min != null ? 'min="' + f.min + '" ' : '') + (f.max != null ? 'max="' + f.max + '" ' : '') + 'placeholder="' + esc(f.placeholder || '') + '" value="' + esc(v) + '" aria-label="' + esc(f.label) + '" autocomplete="off">';
    return '<div class="cz-field' + (f.full ? ' cz-field--full' : '') + '"><span>' + esc(f.label) + '</span><label class="wl-ring" data-ring-for="' + f.key + '">' + control + '</label></div>';
  }
  function extraHTML(s) {
    if (!s.extra) return '';
    const show = s.extra.when();
    return '<div class="cz-extra" data-extra' + (show ? '' : ' hidden') + '><div class="cz-fields">' + s.extra.fields.map(fieldHTML).join('') + '</div></div>';
  }
  function optionsHTML(s) {
    const opts = s.options();
    const multi = s.kind === 'multi';
    const sel = v => {
      if (s.ans) { const a = state.ans[s.ans]; return multi ? (a || []).includes(v) : a === v; }
      if (multi) return state[s.set].has(v);
      return (s.key === 'category' ? state.category : state[s.key]) === v;
    };
    const layout = s.layout || 'cards';
    const cls = ['cz-options', layout === 'pills' ? 'cz-pills' : '', layout === 'tiles' ? 'cz-tiles' : '', layout !== 'pills' && s.cols ? 'cz-cols-' + s.cols : ''].join(' ');
    return '<div class="' + cls + '" role="' + (multi ? 'group' : 'radiogroup') + '">' + opts.map(x =>
      '<button type="button" class="cz-opt" data-value="' + esc(x.value) + '" ' + (multi ? 'aria-pressed="' : 'aria-checked="') + sel(x.value) + '">' +
      (x.icon ? '<span class="cz-opt__ico"><i class="' + x.icon + '" aria-hidden="true"></i></span>' : '') +
      '<span class="cz-opt__txt"><b>' + esc(x.label || x.value) + '</b>' + (x.small ? '<small>' + esc(x.small) + '</small>' : '') + '</span>' +
      '<span class="cz-opt__check" aria-hidden="true"><i class="fa-solid fa-check"></i></span></button>').join('') + '</div>';
  }
  function actionsHTML(s) {
    return '<div class="cz-actions" data-actions>' +
      (s.optional && (s.kind === 'single' || s.kind === 'multi' || s.kind === 'textarea' || s.kind === 'fields') ? '<button type="button" class="wl-btn cz-skip" data-skip>Salta</button>' : '') +
      (s.defer ? '<button type="button" class="wl-btn wl-small cz-defer" data-defer="' + s.defer + '" aria-pressed="' + isDeferred(D.ACC_SECTIONS.find(x => x.id === s.defer)) + '"><i class="fa-regular fa-clock" aria-hidden="true"></i><span>Lo definiamo insieme dopo</span></button>' : '') +
      '<span data-action-arrow></span></div>' +
      '<p class="cz-note-center" data-wl-note aria-live="polite"></p>';
  }

  function renderScreen(s) {
    let el;
    if (s.kind === 'done') return renderDone(s);
    if (s.kind === 'review') return renderReview(s);
    if (s.kind === 'text') {
      const v = s.ans ? (state.ans[s.ans] || '') : (state.fields[s.field] || '');
      el = make('<form novalidate class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in>' +
        '<div class="wl-row" data-wl-row><div class="wl-grow"><label class="wl-ring"><input data-wl-input type="' + (s.type || 'text') + '" autocomplete="' + (s.autocomplete || 'off') + '" aria-label="' + esc(s.title) + '" placeholder="' + esc(s.placeholder || '') + '" value="' + esc(v) + '"></label></div><div class="wl-spacer"></div><div class="wl-send" data-wl-send></div></div>' +
        '<div data-wl-note aria-live="polite">' + (s.hint ? '<p class="wl-note">' + esc(s.hint) + '</p>' : '') + '</div>' +
        (s.optional ? '<button type="button" class="wl-btn wl-skip" data-wl-skip>Salta</button>' : '') + '</div></div></form>');
    } else if (s.kind === 'textarea') {
      const v = s.ans ? (state.ans[s.ans] || '') : (state.fields[s.field] || '');
      el = make('<form novalidate class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in>' +
        '<div class="wl-row cz-area-row" data-wl-row><div class="wl-grow wl-area"><label class="wl-ring"><textarea data-wl-input rows="4" aria-label="' + esc(s.title) + '" placeholder="' + esc(s.placeholder || '') + '">' + esc(v) + '</textarea></label></div><div class="wl-spacer"></div><div class="wl-send" data-wl-send></div></div>' +
        '<div data-wl-note aria-live="polite"></div>' + (s.optional ? '<button type="button" class="wl-btn wl-skip" data-wl-skip>Salta</button>' : '') + '</div></div></form>');
    } else if (s.kind === 'idea') {
      const n = s.n;
      el = make('<form novalidate class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in><div class="cz-idea" data-wl-row>' +
        '<div class="cz-field"><span>Titolo *</span><label class="wl-ring" data-ring-for="idea' + n + 'Title"><input data-wl-input data-field="idea' + n + 'Title" type="text" placeholder="Un titolo breve" value="' + esc(state.fields['idea' + n + 'Title']) + '" aria-label="Titolo idea 0' + n + '" autocomplete="off"></label></div>' +
        '<div class="cz-field"><span>Descrizione *</span><div class="wl-area"><label class="wl-ring" data-ring-for="idea' + n + 'Desc"><textarea data-field="idea' + n + 'Desc" placeholder="Anche solo qualche riga." aria-label="Descrizione idea 0' + n + '">' + esc(state.fields['idea' + n + 'Desc']) + '</textarea></label></div></div>' +
        '</div><div data-wl-note aria-live="polite"><p class="cz-note-center">Anche abbozzate.</p></div>' + actionsHTML(Object.assign({}, s, { optional: false })) + '</div></div></form>');
    } else if (s.kind === 'fields') {
      el = make('<form novalidate class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in><div class="cz-fields" data-wl-row>' + s.fields.map(fieldHTML).join('') + '</div>' +
        actionsHTML(s) + '</div></div></form>');
    } else if (s.kind === 'budget') {
      const val = Number(state.fields.budgetExact) || 2500;
      el = make('<form novalidate class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in><div class="cz-budget" data-wl-row' + (state.budget === 'Non lo so ancora' ? ' data-unknown' : '') + '>' +
        '<span class="cz-budget__label">Importo indicativo</span><output class="cz-budget__value" data-budget-output>' + formatEuro(val) + '</output>' +
        '<input class="cz-range" type="range" min="500" max="15000" step="100" value="' + val + '" data-field="budgetExact" aria-label="Importo indicativo" aria-valuetext="' + formatEuro(val) + '">' +
        '<div class="cz-scale"><span>€500</span><span>€15.000+</span></div>' +
        (isAssoc() ? '' : '<div class="cz-tiers"><span data-tier="Starter">Starter</span><span data-tier="Growth">Growth</span><span data-tier="Full Brand">Full Brand</span><span data-tier="Premium">Premium</span></div><p class="cz-budget__note" data-budget-note></p>') +
        '<button type="button" class="wl-btn cz-unknown" data-budget-unknown aria-pressed="' + (state.budget === 'Non lo so ancora') + '"><i class="fa-regular fa-circle-question" aria-hidden="true"></i><span>Non lo so ancora</span></button>' +
        '</div>' + actionsHTML(s) + '</div></div></form>');
    } else if (s.kind === 'consent') {
      el = make('<form novalidate class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in><div class="cz-checks" data-wl-row>' +
        '<label class="cz-check"><input type="checkbox" data-field="privacyAccepted" required' + (state.fields.privacyAccepted === '1' ? ' checked' : '') + '><span>Ho letto l\'<a href="https://theconler.com/privacy.html" target="_blank" rel="noopener">informativa privacy</a> *</span></label>' +
        '<label class="cz-check"><input type="checkbox" data-field="marketingConsent"' + (state.fields.marketingConsent === '1' ? ' checked' : '') + '><span>Acconsento a ricevere comunicazioni promozionali da CONLER <small>(facoltativo)</small></span></label>' +
        '</div><p class="cz-infonote" style="margin-top:14px"><i class="fa-solid fa-lock" aria-hidden="true"></i> I vostri dati sono trattati in modo riservato e utilizzati solo per questa richiesta.</p>' +
        actionsHTML(s) + '</div></div></form>');
    } else if (s.kind === 'note') {
      el = make('<div class="wl-screen"><div class="wl-form">' + headHTML(s) + '<div data-wl-in><p class="cz-infonote">' + esc(s.text) + '</p>' + actionsHTML(s) + '</div></div></div>');
    } else { /* single / multi */
      const many = s.options().length > 8;
      el = make('<form novalidate class="wl-screen' + (many ? ' cz-top' : '') + '"><div class="wl-form cz-wide">' + headHTML(s) + '<div data-wl-in class="cz-body">' +
        '<div class="cz-group' + (many ? ' cz-scroll' : '') + '" data-wl-row>' + optionsHTML(s) + extraHTML(s) + '</div>' + actionsHTML(s) + '</div></div></form>');
    }
    return el;
  }

  /* ---------------- review ---------------- */
  function recapSections() {
    const A = isAssoc();
    const out = [];
    const row = (label, value) => value ? { label, value } : null;
    const cat = [row('Categoria', state.category)];
    if (A) {
      let runts = state.assocRunts;
      if (['Sì', 'Iscrizione in corso'].includes(runts)) runts += [F('assocRuntsNumero') && 'rep. ' + F('assocRuntsNumero'), F('assocRuntsSezione')].filter(Boolean).length ? ' (' + [F('assocRuntsNumero') && 'rep. ' + F('assocRuntsNumero'), F('assocRuntsSezione')].filter(Boolean).join(', ') + ')' : '';
      cat.push(row('Denominazione', F('assocName')), row('Forma giuridica', state.assocForm), row('Codice fiscale', F('assocCF')), row('Partita IVA', F('assocPIVA')), row('Sede legale', F('assocSede')), row('Anno', F('assocYear')), row('RUNTS', runts), row('Rappresentante', F('assocRep')), row('Email', F('assocEmail')), row('PEC', F('assocPEC')),
        row('Ruolo di chi compila', state.assocRole === 'Altro' && F('assocRoleAltro') ? 'Altro (' + F('assocRoleAltro') + ')' : state.assocRole));
      const ambiti = Array.from(state.assocAmbiti).map(v => (v === 'Altro' && F('assocAmbitoAltro') ? 'Altro (' + F('assocAmbitoAltro') + ')' : v));
      cat.push(row('Soci', F('assocSociCount')), row('Organi', [F('assocPresidente') && 'Pres. ' + F('assocPresidente'), F('assocTesoriere') && 'Tes. ' + F('assocTesoriere'), F('assocSegretario') && 'Segr. ' + F('assocSegretario')].filter(Boolean).join(' · ')),
        row('Ambiti', ambiti.join(', ')), row('Destinatari', joinSet(state.assocTargets, '')), row('Territorio', state.assocTerritorio), row('Persone attive', state.assocSize), row('Frequenza', state.assocFrequency), row('Progetti', F('assocProjects')), row('Problema attuale', joinSet(state.assocPain, '')));
    }
    out.push({ title: A ? 'Associazione' : 'Attività', jump: 'category', rows: cat.filter(Boolean) });
    out.push({ title: 'Le vostre idee', jump: 'idea1', ideas: [1, 2, 3].map(n => ({ n, title: F('idea' + n + 'Title'), desc: F('idea' + n + 'Desc') })) });
    const srv = [row('Servizi', joinSet(state.services, '')), row('Dettagli', getDetailText() === 'Da definire' ? '' : getDetailText())];
    if (A) D.ACC_SECTIONS.filter(secVisible).forEach(sec => {
      if (isDeferred(sec)) { srv.push(row(sec.title, 'Da definire insieme in una fase successiva')); return; }
      sec.qs.filter(q => q.type !== 'note' && qVisible(q) && !q.id.endsWith('_other') && answered(q)).forEach(q => srv.push(row(sec.title + ' · ' + q.s, fmtAns(q))));
    });
    out.push({ title: 'Servizi', jump: 'services', rows: srv.filter(Boolean) });
    const unknown = state.budget === 'Non lo so ancora';
    const proj = [];
    if (!A) proj.push(row('Obiettivo', state.goal));
    proj.push(row('Budget', unknown ? 'Non lo so ancora' : (state.budget ? state.budget + ' · circa ' + formatEuro(state.fields.budgetExact) : '')));
    if (A) proj.push(row('Finanziamento', fundingText()));
    proj.push(row('Tempistiche', timelineText()), row('Materiali', joinSet(state.materials, '')));
    if (!A) proj.push(row('Luogo', F('location')), row('Descrizione', F('description')));
    out.push({ title: 'Progetto', jump: 'budget', rows: proj.filter(Boolean) });
    const con = A
      ? [row('Associazione', F('assocName')), row('Rappresentante legale', F('assocRep')), row('Email', F('assocEmail')), row('WhatsApp', F('assocWhatsapp')), row('Referente', F('assocContactPerson'))]
      : [row('Nome', F('name')), row('Attività', F('business')), row('Email', F('email')), row('Telefono', F('phone')), row('Instagram / sito', F('website'))];
    con.push(row('Privacy', state.fields.privacyAccepted === '1' ? 'Informativa letta' : ''), row('Comunicazioni promozionali', state.fields.marketingConsent === '1' ? 'Sì' : 'No'));
    out.push({ title: 'Contatti', jump: A ? 'assocExtra' : 'name', rows: con.filter(Boolean) });
    return out;
  }
  function renderReview(s) {
    const secs = recapSections();
    const html = secs.map(sec => '<section class="cz-recap__sec"><div class="cz-recap__head"><h4>' + esc(sec.title) + '</h4><button type="button" class="wl-btn cz-recap__edit" data-jump="' + sec.jump + '">Modifica</button></div>' +
      (sec.ideas ? '<dl>' + sec.ideas.map(i => '<div class="cz-idea-line"><b>Idea 0' + i.n + ' · ' + esc(i.title || '—') + '</b>' + (i.desc ? '<br>' + esc(i.desc) : '') + '</div>').join('') + '</dl>'
        : '<dl>' + (sec.rows.length ? sec.rows.map(r => '<dt>' + esc(r.label) + '</dt><dd>' + esc(r.value) + '</dd>').join('') : '<dd>—</dd>') + '</dl>') + '</section>').join('');
    return make('<div class="wl-screen cz-review"><div class="wl-form">' + headHTML(s) +
      '<div class="cz-recap" data-wl-in>' + html + '</div>' +
      '<div class="cz-review__actions" data-wl-in>' +
      '<button type="button" class="wl-btn" data-consult-pdf><i class="fa-regular fa-file-pdf" aria-hidden="true"></i><span>Scarica PDF</span></button>' +
      '<button type="button" class="wl-btn wl-btn--dark" data-consult-send data-wl-next><span class="cz-send-inner"><span class="cz-send-label">Invia richiesta</span><i class="wl-spin"></i><i class="fa-solid fa-check cz-send-check" aria-hidden="true"></i></span></button>' +
      '</div><p class="cz-pdf-status" data-pdf-status aria-live="polite"></p></div></div>');
  }

  const WA_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const GM_ICON = '<svg width="22" height="17" viewBox="52 42 88 66" aria-hidden="true" focusable="false"><path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"/><path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"/><path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"/><path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92"/><path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"/></svg>';
  const PDF_ICON = '<svg class="cz-pdf-ico" width="20" height="22" viewBox="0 0 24 26" aria-hidden="true" focusable="false"><path fill="#fff" d="M3 0h12l6 6v17a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z"/><path fill="#f4b4b6" d="M15 0l6 6h-4.5A1.5 1.5 0 0 1 15 4.5V0z"/><rect x="2" y="13" width="20" height="8.5" rx="1.6" fill="#B3121A"/><text x="12" y="19.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="6.2" fill="#fff" letter-spacing=".3">PDF</text></svg>';
  function renderDone(s) {
    const first = isAssoc() ? (F('assocRep').split(' ')[0] || '') : (F('name').split(' ')[0] || '');
    return make('<div class="wl-screen wl-done wl-contact-done">' +
      '<div data-wl-in><svg class="wl-check" width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M8.35 12.46 11.16 15.25 15.85 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1"/></svg></div>' +
      '<div data-wl-in><h3 class="wl-title" id="consult-title">' + esc(s.title) + '</h3></div>' +
      '<div data-wl-in><p class="wl-first" style="margin-inline:auto!important">' + (first ? esc(first) + ', abbiamo' : 'Abbiamo') + ' preparato la tua email con il brief: se si è aperta la tua app di posta, inviala da lì per completare la richiesta.</p>' +
      '<p style="margin-inline:auto!important">Preferisci scriverci subito? Scegli come raggiungerci.</p></div>' +
      '<div class="wl-alt" data-wl-in>' +
      '<a class="wl-btn wl-btn--primary wl-btn--whatsapp" href="' + WHATSAPP + '" target="_blank" rel="noopener">' + WA_ICON + '<span>Scrivici su WhatsApp</span></a>' +
      '<a class="wl-btn wl-btn--email" href="mailto:' + MAIL + '">' + GM_ICON + '<span>Scrivici tramite email</span></a>' +
      '<button type="button" class="wl-btn wl-btn--pdf" data-consult-pdf>' + PDF_ICON + '<span>Scarica PDF</span></button></div>' +
      '<div data-wl-in><button type="button" class="wl-btn wl-close-link" data-wl-next>Esci</button></div>' +
      '</div>');
  }

  /* ---------------- mobile fit and whole-row scrolling ---------------- */
  const mobileFit = matchMedia('(max-width: 767px)');
  let fitObserver = null;

  function mobileRows(c) {
    const cr = c.getBoundingClientRect();
    const rel = e => {
      const r = e.getBoundingClientRect();
      return { top: r.top - cr.top - c.clientTop + c.scrollTop, bottom: r.bottom - cr.top - c.clientTop + c.scrollTop };
    };
    let ranges = [];
    if (c.classList.contains('cz-recap')) {
      /* Each summary entry keeps its label and value together. Section edges belong to the first and last entries. */
      c.querySelectorAll('.cz-recap__sec').forEach(sec => {
        const units = [];
        const head = sec.querySelector('.cz-recap__head');
        if (head) units.push({ ...rel(head), head: true });
        sec.querySelectorAll('dl > *').forEach(e => {
          const r = rel(e);
          if (r.bottom <= r.top) return;
          if (e.tagName === 'DD' && e.previousElementSibling && e.previousElementSibling.tagName === 'DT' && units.length) {
            const last = units[units.length - 1];
            last.top = Math.min(last.top, r.top);
            last.bottom = Math.max(last.bottom, r.bottom);
          } else units.push({ ...r, head: false });
        });
        if (!units.length) return;
        const whole = rel(sec);
        /* Keep the section heading with its first entry. */
        if (units[0].head && units.length > 1) {
          units[1].top = units[0].top;
          units.shift();
        }
        units[0].top = whole.top;
        units[units.length - 1].bottom = whole.bottom + 1;
        ranges.push(...units);
      });
    } else {
      ranges = [...c.querySelectorAll('.cz-opt, .cz-extra:not([hidden])')].filter(e => !e.hidden).map(rel);
    }
    ranges = ranges.filter(r => r.bottom > r.top).sort((a, b) => a.top - b.top);
    const rows = [];
    ranges.forEach(r => {
      const last = rows[rows.length - 1];
      if (last && r.top < last.bottom - 2) last.bottom = Math.max(last.bottom, r.bottom);
      else rows.push({ top: r.top, bottom: r.bottom });
    });
    return rows;
  }

  function updateMobileMask(c) {
    if (!c.hasAttribute('data-mobile-scroll')) {
      c.style.removeProperty('mask-image');
      c.style.removeProperty('-webkit-mask-image');
      return;
    }
    const rows = mobileRows(c), h = c.clientHeight, y = c.scrollTop;
    let top = 0, bottom = h;
    rows.forEach((r, i) => {
      const t = r.top - y, b = r.bottom - y;
      if (t < -1 && b > 1) {
        top = Math.max(top, b);
      }
      if (t < h - 1 && b > h + 1) {
        const prev = i > 0 ? rows[i - 1].bottom - y : 0;
        bottom = Math.min(bottom, Math.max(0, Math.min(t - 1, prev + 3)));
      }
    });
    const more = y + h < c.scrollHeight - 2;
    /* Fade every partially visible edge completely, keeping whole rows readable. */
    let mask;
    if (bottom < h) {
      mask = 'linear-gradient(to bottom, transparent ' + top + 'px, #000 ' + top + 'px, #000 ' + bottom + 'px, transparent ' + Math.min(h, bottom + 14) + 'px, transparent 100%)';
    } else if (more) {
      mask = 'linear-gradient(to bottom, transparent ' + top + 'px, #000 ' + top + 'px, #000 ' + Math.max(top, h - 6) + 'px, transparent ' + h + 'px)';
    } else {
      mask = 'linear-gradient(to bottom, transparent ' + top + 'px, #000 ' + top + 'px)';
    }
    c.style.setProperty('mask-image', mask);
    c.style.setProperty('-webkit-mask-image', mask);
    const hint = c.nextElementSibling && c.nextElementSibling.classList.contains('cz-scroll-hint') ? c.nextElementSibling : null;
    if (hint) {
      const lang = document.documentElement.lang;
      const labels = lang === 'en' ? ['Scroll to see more ↓', 'Back to top ↑']
        : lang === 'nl' ? ['Scrol om meer te zien ↓', 'Terug naar boven ↑']
        : ['Scorri per vedere altro ↓', 'Torna all’inizio ↑'];
      const label = more ? labels[0] : labels[1];
      if (hint.textContent !== label) hint.textContent = label;
    }
  }

  function fitMobile(el) {
    if (!el || !el.isConnected || !dialog.open) return;
    el.removeAttribute('data-tight');
    const containers = [...el.querySelectorAll('.cz-group, .cz-recap')];
    el.querySelectorAll('.cz-scroll-hint').forEach(h => h.remove());
    const positions = containers.map(c => c.scrollTop);
    containers.forEach((c, i) => {
      c.scrollTop = 0;
      c.removeAttribute('data-mobile-scroll');
      ['height', 'flex', 'max-height', 'mask-image', '-webkit-mask-image'].forEach(p => c.style.removeProperty(p));
    });
    if (!mobileFit.matches) return;

    const overflowing = c => c.scrollHeight > c.clientHeight + 2;
    /* If a question still doesn't fit, hide its description and tighten spacing first. */
    if (containers.some(c => c.classList.contains('cz-group') && overflowing(c))) el.setAttribute('data-tight', '');

    containers.forEach(c => {
      if (!overflowing(c)) return;
      const hint = document.createElement('button');
      hint.type = 'button';
      hint.className = 'cz-scroll-hint';
      hint.setAttribute('data-no-translate', '');
      hint.textContent = 'Scorri per vedere altro ↓';
      c.after(hint);
      c.setAttribute('data-mobile-scroll', '');

      const available = c.clientHeight;
      const rows = mobileRows(c);
      let end = 0;
      rows.forEach((r, i) => {
        const next = rows[i + 1];
        const boundary = next ? Math.min(next.top, r.bottom + 3) : r.bottom + 4;
        if (r.top - c.scrollTop >= 0 && boundary <= available + c.scrollTop + .5) end = boundary;
      });
      if (end > 0) {
        const height = Math.floor(end - c.scrollTop);
        c.style.flex = '0 0 ' + height + 'px';
        c.style.height = height + 'px';
        c.style.maxHeight = height + 'px';
      }
      hint.addEventListener('click', () => {
        const down = c.scrollTop + c.clientHeight < c.scrollHeight - 2;
        const rs = mobileRows(c);
        let target = 0;
        if (down) {
          /* Start at the first row that is not fully visible. */
          const next = rs.find(r => r.bottom > c.scrollTop + c.clientHeight + 1);
          target = next ? Math.max(0, next.top - 4) : c.scrollHeight;
          if (target <= c.scrollTop + 1) target = c.scrollTop + Math.max(40, c.clientHeight / 2);
        }
        c.scrollTop = target;
        updateMobileMask(c);
      });
      if (!c.__mobileScroll) {
        c.__mobileScroll = true;
        c.addEventListener('scroll', () => {
          c.scrollLeft = 0;
          updateMobileMask(c);
        }, { passive: true });
      }
      updateMobileMask(c);
    });
    containers.forEach((c, i) => {
      c.scrollTop = positions[i];
      updateMobileMask(c);
    });
  }

  function watchMobileFit(el) {
    if (fitObserver) { fitObserver.disconnect(); fitObserver = null; }
    fitMobile(el);
    if (!window.MutationObserver) return;
    let queued = 0;
    fitObserver = new MutationObserver(records => {
      const relevant = records.some(r => {
        const t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (t && t.closest('.cz-scroll-hint')) return false;
        if (r.type === 'childList') {
          return [...r.addedNodes, ...r.removedNodes].some(n => !(n.nodeType === 1 && n.classList.contains('cz-scroll-hint')));
        }
        return true;
      });
      if (!relevant) return;
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(() => {
        if (el === screen && el.isConnected) fitMobile(el);
      });
    });
    fitObserver.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }
  window.addEventListener('resize', () => { if (screen && dialog.open) fitMobile(screen); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (screen && dialog.open) fitMobile(screen); });

  /* ---------------- render ---------------- */
  function render() {
    const s = current();
    if (screen) leave(screen);
    const el = renderScreen(s);
    el.dataset.stepId = s.id;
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
    watchMobileFit(el);
    if (dialog.open) focusStep();
  }
  function focusStep() {
    const f = screen && (screen.querySelector('[data-wl-input]') || screen.querySelector('input:not([type=checkbox]):not([type=range]), textarea, .cz-opt'));
    (f || popup).focus({ preventScroll: true });
  }

  /* arrow shown under non-text steps */
  function syncActionArrow(el, s, animate = true) {
    const holder = el.querySelector('[data-action-arrow]');
    if (!holder) return;
    const ok = stepValid(s), had = Boolean(holder.firstChild);
    if (ok && !had) {
      holder.innerHTML = arrowBtn;
      const b = holder.firstChild;
      b.onclick = () => tryAdvance();
      if (animate) {
        anim(b, { translate: ['0 12px', '0 0'], scale: [.9, 1] }, { ...PRESS, delay: 50 });
        anim(b, { opacity: [0, 1] }, { duration: 200, delay: 50, easing: 'ease-out' });
        anim(b, { filter: ['blur(8px)', 'blur(0px)'] }, { duration: 250, delay: 50, easing: 'ease-out' });
      }
    } else if (!ok && had) {
      const b = holder.firstChild;
      b.disabled = true;
      const a = anim(b, { opacity: [1, 0], translate: ['0 0', '0 12px'], filter: ['blur(0px)', 'blur(8px)'] }, { duration: 200, easing: 'ease-out', fill: 'forwards' });
      a ? a.finished.then(() => b.remove(), () => {}) : b.remove();
    }
  }

  function shake(target) { if (!target) return; target.classList.remove('wl-shake'); void target.offsetWidth; target.classList.add('wl-shake'); }

  function wireFields(el) {
    el.querySelectorAll('[data-field]').forEach(inp => {
      const key = inp.dataset.field;
      const handler = () => {
        state.fields[key] = inp.type === 'checkbox' ? (inp.checked ? '1' : '') : inp.value;
        const ring = inp.closest('.wl-ring');
        if (ring) { ring.removeAttribute('data-invalid'); if (inp.value.trim() && (!inp.required)) ring.toggleAttribute('data-valid', inp.type !== 'email' || hasEmail(inp.value)); }
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
    });
  }

  function wire(el, s) {
    const q = x => el.querySelector(x);
    el.querySelectorAll('[data-consult-pdf]').forEach(b => b.onclick = () => downloadPdf(el.querySelector('[data-pdf-status]')));
    if (s.kind === 'done') { q('[data-wl-next]').onclick = () => close(); return; }
    if (s.kind === 'review') {
      el.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => { const i = indexOfId(b.dataset.jump); if (i >= 0) { busy = false; go(i); } });
      q('[data-consult-send]').onclick = () => send();
      return;
    }
    wireFields(el);
    const note = q('[data-wl-note]');

    if (s.kind === 'text' || s.kind === 'textarea') {
      const row = q('[data-wl-row]'), ring = q('.wl-ring'), sendEl = q('[data-wl-send]'), input = q('[data-wl-input]');
      const hintHTML = s.hint ? '<p class="wl-note">' + esc(s.hint) + '</p>' : '';
      const getV = () => s.ans ? (state.ans[s.ans] || '') : (state.fields[s.field] || '');
      const okNow = () => { const v = getV(); if (s.kind === 'textarea') return s.optional || Boolean(v.trim()); if (s.optional) return !s.validate || !s.validate(v); return v.trim() !== '' && (!s.validate || !s.validate(v)); };
      const sync = (animate = true) => {
        const ok = okNow(), had = row.hasAttribute('data-ready');
        row.toggleAttribute('data-ready', ok);
        ring.toggleAttribute('data-valid', ok && Boolean(getV().trim()) && !(s.type === 'email' && !hasEmail(getV())));
        if (ok && !had) {
          sendEl.innerHTML = arrow;
          const b = sendEl.firstChild;
          if (animate) {
            anim(b, { translate: ['16px 0', '0 0'], scale: [.9, 1] }, { ...PRESS, delay: 50 });
            anim(b, { opacity: [0, 1] }, { duration: 200, delay: 50, easing: 'ease-out' });
            anim(b, { filter: ['blur(8px)', 'blur(0px)'] }, { duration: 250, delay: 50, easing: 'ease-out' });
          }
        } else if (!ok && had) {
          const b = sendEl.firstChild;
          if (b) {
            b.disabled = true;
            const a = anim(b, { opacity: [1, 0], translate: ['0 0', '16px 0'], filter: ['blur(0px)', 'blur(8px)'] }, { duration: 200, easing: 'ease-out', fill: 'forwards' });
            a ? a.finished.then(() => b.remove(), () => {}) : b.remove();
          }
        }
      };
      input.addEventListener('input', () => {
        if (s.ans) state.ans[s.ans] = input.value; else state.fields[s.field] = input.value;
        ring.removeAttribute('data-invalid'); if (note) note.innerHTML = hintHTML;
        sync(); chrome();
      });
      const skip = q('[data-wl-skip]');
      if (skip) skip.onclick = () => { if (s.ans) state.ans[s.ans] = ''; else state.fields[s.field] = ''; input.value = ''; advance(); };
      const fail = msg => {
        ring.setAttribute('data-invalid', '');
        shake(row);
        note.innerHTML = '<p class="wl-note wl-error">' + esc(msg) + '</p>';
        enter(note.firstChild, { wait: .1 });
      };
      el.onsubmit = e => { e.preventDefault(); const err = !s.optional && s.validate ? s.validate(input.value) : null; if (err) return fail(err); advance(); };
      el.wlValidate = () => { const err = !s.optional && s.validate ? s.validate(input.value) : null; if (err) { fail(err); return false; } return true; };
      if (s.kind === 'textarea') input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); advance(); } });
      sync(false);
      return;
    }

    /* choice / grouped / budget / idea / consent / note */
    const row = q('[data-wl-row]');
    const fail = msg => {
      if (row) { row.setAttribute('data-invalid', ''); shake(row); }
      if (note) { note.textContent = msg; note.classList.add('wl-error'); enter(note, { wait: .1 }); }
    };
    const clearErr = () => { if (row) row.removeAttribute('data-invalid'); if (note && note.classList.contains('wl-error')) { note.classList.remove('wl-error'); note.textContent = ''; } };
    el.wlValidate = () => { if (stepValid(s)) return true; fail(errorFor(s)); return false; };
    const changed = () => { clearErr(); syncActionArrow(el, s); chrome(); };

    if (s.kind === 'single' || s.kind === 'multi') {
      el.querySelectorAll('.cz-opt').forEach(btn => btn.onclick = () => {
        const v = btn.dataset.value, multi = s.kind === 'multi';
        if (s.ans) {
          if (multi) { const arr = (state.ans[s.ans] || []).slice(); const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); state.ans[s.ans] = arr; }
          else state.ans[s.ans] = state.ans[s.ans] === v ? '' : v;
        } else if (multi) { const set = state[s.set]; if (set.has(v)) set.delete(v); else set.add(v); }
        else if (s.key === 'category') { state.category = v; pruneCategoryChoices(); }
        else state[s.key] = state[s.key] === v ? '' : v;
        if (s.key === 'assocFunding' && !['Contributo o finanziamento pubblico', 'Combinazione di più fonti'].includes(state.assocFunding)) state.assocApproval = '';
        pruneAnswers();
        refresh();
        el.querySelectorAll('.cz-opt').forEach(b => {
          const bv = b.dataset.value; let on;
          if (s.ans) { const a = state.ans[s.ans]; on = multi ? (a || []).includes(bv) : a === bv; }
          else if (multi) on = state[s.set].has(bv);
          else on = (s.key === 'category' ? state.category : state[s.key]) === bv;
          b.setAttribute(multi ? 'aria-pressed' : 'aria-checked', String(on));
        });
        const extra = el.querySelector('[data-extra]');
        if (extra && s.extra) {
          const show = s.extra.when();
          if (show && extra.hidden) { extra.hidden = false; enter(extra, { wait: 0, y: 8 }); const f = extra.querySelector('input'); if (f && !multi) later(() => f.focus({ preventScroll: true }), 50); }
          else if (!show) extra.hidden = true;
        }
        changed();
      });
    }
    if (s.kind === 'budget') {
      const box = q('.cz-budget'), range = q('.cz-range'), out = q('[data-budget-output]'), unk = q('[data-budget-unknown]'), noteB = q('[data-budget-note]');
      const paint = () => {
        const v = Number(range.value), p = (v - 500) / (15000 - 500) * 100;
        range.style.setProperty('--p', p + '%');
        out.textContent = formatEuro(v);
        range.setAttribute('aria-valuetext', formatEuro(v));
        const tier = budgetTier(v);
        el.querySelectorAll('[data-tier]').forEach(t => t.toggleAttribute('data-on', t.dataset.tier === tier && state.budget !== 'Non lo so ancora'));
        if (noteB) noteB.textContent = state.budget === 'Non lo so ancora' ? 'Nessun problema: ne parliamo insieme durante la consulenza.' : getBudgetNote(v);
        box.toggleAttribute('data-unknown', state.budget === 'Non lo so ancora');
        unk.setAttribute('aria-pressed', String(state.budget === 'Non lo so ancora'));
      };
      range.addEventListener('input', () => {
        state.fields.budgetExact = range.value;
        state.budgetTouched = true;
        state.budget = budgetBand(range.value);
        paint(); changed();
      });
      unk.onclick = () => {
        if (state.budget === 'Non lo so ancora') { state.budget = state.budgetTouched ? budgetBand(state.fields.budgetExact) : ''; }
        else state.budget = 'Non lo so ancora';
        paint(); changed();
      };
      paint();
    }
    if (s.kind === 'fields' || s.kind === 'idea' || s.kind === 'consent') {
      el.addEventListener('input', () => { changed(); updateFieldRings(el, s); });
      el.addEventListener('change', () => { changed(); updateFieldRings(el, s); });
      updateFieldRings(el, s, true);
    }
    el.querySelectorAll('[data-field]').forEach(inp => inp.addEventListener('input', () => { const r = inp.closest('.wl-ring'); if (r) r.removeAttribute('data-invalid'); }));
    const skip = q('[data-skip]');
    if (skip) skip.onclick = () => advance();
    const defer = q('[data-defer]');
    if (defer) defer.onclick = () => {
      const id = defer.dataset.defer;
      if (state.deferred.has(id)) state.deferred.delete(id); else state.deferred.add(id);
      pruneAnswers(); refresh();
      if (state.deferred.has(id)) advance(); else render();
    };
    if (el.tagName === 'FORM') el.onsubmit = e => { e.preventDefault(); tryAdvance(); };
    syncActionArrow(el, s, false);
  }
  function updateFieldRings(el, s, initial) {
    el.querySelectorAll('[data-ring-for]').forEach(r => {
      const inp = r.querySelector('input, select, textarea');
      if (!inp) return;
      const v = inp.value.trim();
      const f = (s.fields || []).find(x => x.key === inp.dataset.field);
      const ok = Boolean(v) && !(f && f.validate && f.validate(v)) && !(inp.type === 'email' && !hasEmail(v));
      if (!r.hasAttribute('data-invalid')) r.toggleAttribute('data-valid', ok);
    });
  }
  function errorFor(s) {
    if (s.error) return s.error;
    if (s.kind === 'idea') return 'Completa titolo e descrizione di questa idea.';
    if (s.kind === 'consent') return "Conferma di aver letto l'informativa privacy per continuare.";
    if (s.kind === 'fields') {
      for (const f of s.fields) { const e = f.validate && f.validate(state.fields[f.key] || ''); if (e) return e; }
    }
    return 'Completa questo passaggio per continuare.';
  }
  function pruneCategoryChoices() {
    Array.from(state.services).forEach(v => {
      const opt = D.SERVICES.find(x => x.value === v);
      if (opt && ((opt.hideAssoc && isAssoc()) || (opt.onlyAssoc && !isAssoc()))) state.services.delete(v);
    });
    if (state.goal) {
      const list = isAssoc() ? D.ASSOC_GOALS : D.GOALS;
      if (!list.some(x => x.value === state.goal)) state.goal = '';
    }
    if (state.timeline === DATE_OPTION && !isAssoc()) state.timeline = '';
  }

  /* ---------------- header + footer ---------------- */
  const MARK = '<span class="wl-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="1.5"><circle class="wl-track" cx="12" cy="12" r="9"/><circle class="wl-prog" cx="12" cy="12" r="9" pathLength="1" stroke-linecap="round" transform="rotate(-90 12 12)" style="stroke-dashoffset:1;opacity:0"/></svg><svg class="wl-full" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M7.75 12.46 10.56 15.25 15.25 8.75" pathLength="1" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>';
  function chrome() {
    const s = current();
    const DONE = steps.length - 1;
    back.disabled = index === 0 || index === DONE;
    forward.disabled = index >= DONE - 1 || index + 1 > reachedIndex();
    const who = isAssoc() ? F('assocName') : (F('business') || F('name'));
    asLabel.textContent = isAssoc() ? 'Richiesta di' : (F('business') ? 'Richiesta di' : 'Richiesta di');
    asName.textContent = who;
    const show = index > 0 && index !== DONE && !!who;
    asName.textContent = who;
    if (show && asBox.hidden) { asBox.hidden = false; anim(asBox, { opacity: [0, 1], filter: ['blur(4px)', 'blur(0px)'] }, { duration: 530, easing: easeSpring }); }
    else if (!show) asBox.hidden = true;

    const group = s.group, last = GROUPS.length - 1;
    const info = GROUPS.map((label, g) => {
      if (g === last) return index === DONE ? { label, complete: true, on: true } : { label };
      if (index === DONE || g < group) return { label, complete: true, on: true };
      if (g > group) return { label };
      const members = steps.map((x, i) => x.group === g ? i : -1).filter(i => i >= 0);
      const pos = members.indexOf(index);
      return { label, progress: (pos + 1) / (members.length + 1), on: true };
    });
    if (!foot.children.length) foot.innerHTML = GROUPS.map(() => '<li>' + MARK + '</li>').join('');
    info.forEach((d, i) => {
      const li = foot.children[i], ringEl = li.querySelector('.wl-prog'), p = d.complete ? 1 : d.progress || 0;
      li.toggleAttribute('data-on', !!d.on); li.toggleAttribute('data-complete', !!d.complete);
      ringEl.style.strokeDashoffset = 1 - p; ringEl.style.opacity = p ? 1 : 0;
      li.lastChild.textContent = d.label;
      if (d.on && !d.complete) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function go(i) {
    index = i;
    refresh();
    const r = reachedIndex();
    if (index > r || !reachedId) reachedId = steps[index].id;
    render();
  }

  function setBusy(yes) {
    busy = yes;
    const b = screen && screen.querySelector('[data-wl-submit], [data-wl-next]');
    if (b && !b.hasAttribute('data-consult-send')) { b.disabled = yes; b.toggleAttribute('data-busy', yes); }
  }
  function tryAdvance() {
    if (screen && screen.wlValidate && !screen.wlValidate()) return;
    advance();
  }
  let session = 0;
  async function advance() {
    if (busy) return;
    const activeSession = session;
    refresh();
    const s = current();
    if (s.kind === 'review' || s.kind === 'done') return;
    const next = index + 1;
    if (next >= steps.length) return;
    const from = screen;
    setBusy(true);
    await new Promise(r => later(r, delay));
    if (activeSession !== session) return;
    busy = false;
    if (from !== screen) return;
    refresh();
    go(Math.min(index + 1, steps.length - 1));
  }
  async function send() {
    if (busy) return;
    const activeSession = session;
    const btn = screen.querySelector('[data-consult-send]');
    busy = true;
    btn.setAttribute('data-send-state', 'busy');
    await new Promise(r => later(r, 700));
    if (activeSession !== session) return;
    btn.setAttribute('data-send-state', 'done');
    await new Promise(r => later(r, reduced.matches ? 0 : 550));
    if (activeSession !== session) return;
    busy = false;
    sendMail();
    go(steps.length - 1);
    sweep();
  }

  /* ---------------- open / close ---------------- */
  let closing = 0, opener = null;
  const standalone = document.body.classList.contains('consult-page');
  let overflow = '', bodyOverflow = '';

  function reset() {
    session++;
    state = freshState();
    steps = buildSteps();
    index = 0; reachedId = null; history = [];
    busy = false; sentBrief = null;
    screen = null;
    body.textContent = '';
    asBox.hidden = true;
    asName.textContent = '';
    delete root.dataset.lastMailto;
    delete root.dataset.lastPdf;
  }

  function open(trigger) {
    /* Every new opening starts with an empty form. Nothing is saved as a draft. */
    if (dialog.open && dialog.hasAttribute('data-shown')) return;
    clearTimeout(closing);
    opener = trigger || null;
    reset();
    if (!dialog.open) {
      overflow = document.documentElement.style.overflow;
      bodyOverflow = document.body.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      /* The nav closes its mobile menu on the same click and resets the scroll lock afterwards. */
      later(() => {
        if (dialog.open) {
          document.documentElement.style.overflow = 'hidden';
          document.body.style.overflow = 'hidden';
        }
      }, 0);
      dialog.showModal();
      if (standalone) document.body.classList.remove('is-cover');
    }
    stopSweep();
    render();
    void dialog.offsetWidth;
    dialog.setAttribute('data-shown', '');
    focusStep();
  }
  function close() {
    if (!dialog.open || !dialog.hasAttribute('data-shown')) return;
    session++;
    busy = false;
    dialog.removeAttribute('data-shown');
    closing = later(() => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
      document.body.style.overflow = bodyOverflow;
      reset();
      stopSweep();
      if (standalone) {
        document.body.classList.add('is-cover');
        document.documentElement.classList.remove('consult-skip-cover');
        if (location.hash === '#brief') window.history.replaceState(null, '', location.pathname + location.search);
      }
      const visible = el => !!el && document.contains(el) && el.getClientRects().length &&
        getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');
      let target = visible(opener) ? opener : null;
      if (!target && opener) {
        const li = opener.closest('li');
        const trig = li && li.querySelector('[data-flyout]');
        if (visible(trig)) target = trig;
      }
      if (!target && standalone) {
        const start = document.querySelector('[data-consult-start]');
        if (visible(start)) target = start;
      }
      if (!target) {
        const t = document.querySelector('.navigation-01 [data-flyout="contact"]');
        if (visible(t)) target = t;
      }
      if (!target && matchMedia('(max-width: 900px)').matches) {
        const toggle = document.querySelector('.nav-menu-toggle');
        if (visible(toggle)) target = toggle;
      }
      if (target) target.focus({ preventScroll: true });
    }, reduced.matches ? 0 : 150);
  }

  /* colour sweep over the backdrop (WebGL) — same shader as contact-modal.js */
  const canvas = $('[data-wl-sweep]');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  let program, loc = {}, raf = 0;
  if (gl) {
    const shaders = [];
    const compile = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); shaders.push(sh); return sh; };
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, 'precision mediump float;\nuniform vec2 res; uniform float time, progress, alpha; uniform vec3 from, to;\nvoid main(){\n  vec2 uv = gl_FragCoord.xy / res;\n  float pos = -.2 + progress * 1.4;\n  float wave = sin(uv.y*6. + time*1.3)*.020 + sin(uv.y*13. - time*.9 + 1.4)*.012 + sin(uv.y*21. + time*1.7 + 2.6)*.006;\n  float d = uv.x - pos - wave;\n  float band = exp(-d*d*14.);\n  vec3 n = normalize(vec3(2.*d*14.*band*.18, 0., 1.));\n  float trail = pow(clamp(.5 - d*1.3, 0., 1.), 2.5) * .30;\n  float body = max(band*.95, trail);\n  float edge = smoothstep(0., .015, uv.y) * smoothstep(1., .985, uv.y);\n  float t = n.x*.45 + uv.x*1.4 + uv.y*.35 + time*.04;\n  vec3 col = (from + to)*.5 + (from - to)*.5*cos(3.14159265*t);\n  float spec = pow(clamp(dot(n, normalize(normalize(vec3(.35,.55,.9)) + vec3(0.,0.,1.))), 0., 1.), 80.);\n  float fres = pow(1. - clamp(n.z, 0., 1.), 3.);\n  float fade = mix(.2, 1., 4.*progress*(1. - progress));\n  float a = body*edge*alpha*fade;\n  float hi = band*edge*alpha*fade*.55;\n  gl_FragColor = vec4(col*a + (col*fres*.55 + vec3(spec)*1.1)*hi, min(a + (fres*.4 + spec*.9)*hi, 1.));\n}'));
    gl.linkProgram(program); gl.useProgram(program);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ['res', 'time', 'progress', 'alpha', 'from', 'to'].forEach(n => loc[n] = gl.getUniformLocation(program, n));
  }
  const rgb = css => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
  function stopSweep() { cancelAnimationFrame(raf); if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
  function sweep() {
    if (!gl || !program || reduced.matches) return;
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
    raf = requestAnimationFrame(frame);
  }

  const startButton = document.querySelector('[data-consult-start]');
  if (startButton) startButton.addEventListener('click', e => open(e.currentTarget));
  $('[data-wl-close]').addEventListener('click', close);
  back.addEventListener('click', () => { if (index === 0 || current().kind === 'done') return; busy = false; refresh(); go(index - 1); });
  forward.addEventListener('click', () => {
    if (forward.disabled) return;
    if (screen && screen.wlValidate && !screen.wlValidate()) return;
    busy = false; refresh(); go(index + 1);
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.hasAttribute('data-wl-shade') || e.target.hasAttribute('data-wl-center') || e.target.hasAttribute('data-wl-sweep')) close();
  });
  dialog.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...popup.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')]
      .filter(x => !x.disabled && !x.closest('[hidden]') && !x.closest('[inert]') && x.getClientRects().length);
    if (!f.length) { e.preventDefault(); popup.focus(); return; }
    const first = f[0], last = f[f.length - 1], active = document.activeElement;
    if (e.shiftKey && (active === first || active === popup || !popup.contains(active))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (active === last || !popup.contains(active))) { e.preventDefault(); first.focus(); }
  });

  /* Preserve direct links to consulenze.html#brief. */
  if (standalone) {
    if (location.hash === '#brief') open(null);
    else document.documentElement.classList.remove('consult-skip-cover');
    window.addEventListener('hashchange', () => { if (location.hash === '#brief') open(null); });
  }
  /* A page restored from the back/forward cache must also start with an empty form. */
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    const wasOpen = dialog.open;
    if (wasOpen) {
      clearTimeout(closing);
      dialog.setAttribute('data-shown', '');
      reset();
      render();
    } else reset();
  });

  /* debug/testing hook */
  window.ConsulenzeFlow = { steps: () => steps.map(s => ({ id: s.id, kind: s.kind, group: s.group })), index: () => index, state: () => state, open };
})();
