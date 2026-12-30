/* CONLER — client-side language switcher and translations (IT / NL / EN).
   Loaded as a blocking script at the end of <body>, before the deferred scripts and
   before the inline consulenze script, so the page is translated before GSAP,
   split-text and the consultation form initialise.
   Strings are matched by their source text (normalised whitespace) against
   js/i18n-dict.js, so dynamically generated markup (modals, consulenze steps,
   summaries) is translated as soon as it is inserted. */
(function () {
  'use strict';
  if (window.conlerI18n) return;

  var LANGS = ['it', 'nl', 'en'];
  var KEY = 'conler_lang';
  var NAMES = { it: 'Italiano', nl: 'Nederlands', en: 'English' };
  var UI = {
    it: { choose: 'Lingua', current: 'Lingua: Italiano' },
    nl: { choose: 'Taal', current: 'Taal: Nederlands' },
    en: { choose: 'Language', current: 'Language: English' }
  };

  function stored() {
    try { var v = localStorage.getItem(KEY); return LANGS.indexOf(v) >= 0 ? v : null; } catch (e) { return null; }
  }
  function detect() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || '').toLowerCase().slice(0, 2);
      if (LANGS.indexOf(code) >= 0) return code;
    }
    return 'en';
  }
  var lang = window.__conlerLang && LANGS.indexOf(window.__conlerLang) >= 0 ? window.__conlerLang : (stored() || detect());

  var raw = window.CONLER_I18N_DICT || {};
  var dict = Object.create(null);
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  Object.keys(raw).forEach(function (k) { dict[norm(k)] = raw[k]; });

  function pick(entry) {
    if (!entry) return null;
    var v = entry[lang];
    return typeof v === 'string' ? v : null;
  }
  function lookup(s) {
    var v = pick(dict[s]);
    if (v !== null) return v;
    // curly vs straight apostrophes
    var alt = s.indexOf('\u2019') >= 0 ? s.replace(/\u2019/g, "'") : s.replace(/'/g, '\u2019');
    if (alt !== s) { v = pick(dict[alt]); if (v !== null) return v; }
    return null;
  }

  /* Pattern rules for strings built at runtime (counters, prefixes, dates). */
  var MONTHS = {
    Gennaio: { en: 'January', nl: 'januari' }, Febbraio: { en: 'February', nl: 'februari' }, Marzo: { en: 'March', nl: 'maart' },
    Aprile: { en: 'April', nl: 'april' }, Maggio: { en: 'May', nl: 'mei' }, Giugno: { en: 'June', nl: 'juni' },
    Luglio: { en: 'July', nl: 'juli' }, Agosto: { en: 'August', nl: 'augustus' }, Settembre: { en: 'September', nl: 'september' },
    Ottobre: { en: 'October', nl: 'oktober' }, Novembre: { en: 'November', nl: 'november' }, Dicembre: { en: 'December', nl: 'december' }
  };
  function tr(s) { var v = translateCore(s); return v === null ? s : v; }
  function list(s) {
    return s.split(/,\s+/).map(function (p) { return tr(p); }).join(', ');
  }

  function translateCore(input, depth) {
    depth = depth || 0;
    var s = norm(input);
    if (!s) return null;
    var v = lookup(s);
    if (v !== null) return v;
    if (depth > 3) return null;
    var m;
    if ((m = /^(.+), abbiamo preparato la tua email con il brief: se si è aperta la tua app di posta, inviala da lì per completare la richiesta.$/.exec(s))) {
      if (lang === 'it') return null;
      return lang === 'nl'
        ? m[1] + ', we hebben je e-mail met de briefing klaargezet: als je e-mailapp is geopend, verstuur hem van daaruit om je aanvraag af te ronden.'
        : m[1] + ", we've prepared your email with the brief: if your email app opened, send it from there to complete your request.";
    }

    if ((m = /^(?:(.+), abbiamo|Abbiamo) preparato la tua email: se si è aperta la tua app di posta, inviala da lì per completare la richiesta\.$/.exec(s))) {
      if (lang === 'it') return null;
      var tail = lang === 'nl'
        ? ' hebben we je e-mail klaargezet: als je e-mailapp is geopend, verstuur hem daar om je aanvraag af te ronden.'
        : ' prepared your email: if your email app opened, send it from there to complete your request.';
      if (m[1]) return m[1] + ',' + tail;
      return (lang === 'nl' ? 'We' : 'We') + tail;
    }
    if ((m = /^Se non avete ancora le idee chiare, possiamo partire da un altro servizio \(es\. (.+)\) e definire questo in seguito\.$/.exec(s))) {
      if (lang === 'it') return null;
      var ex = tr(m[1]);
      return lang === 'nl'
        ? 'Als jullie het nog niet precies weten, kunnen we met een andere dienst beginnen (bijv. ' + ex + ') en dit later bepalen.'
        : "If you're not sure yet, we can start with another service (e.g. " + ex + ') and define this later.';
    }
    if ((m = /^Percorso suggerito: prima (.+); in una fase successiva (.+)\.$/.exec(s))) {
      if (lang === 'it') return null;
      var f1 = list(m[1]), f2 = list(m[2]);
      return lang === 'nl'
        ? 'Voorgesteld traject: eerst ' + f1 + '; in een latere fase ' + f2 + '.'
        : 'Suggested path: first ' + f1 + '; at a later stage ' + f2 + '.';
    }
    if ((m = /^(Pres|Tes|Seg)\. (.+)$/.exec(s))) {
      var ab = { 'Pres': { nl: 'Voorz.', en: 'Chair' }, 'Tes': { nl: 'Penn.', en: 'Treas.' }, 'Seg': { nl: 'Secr.', en: 'Secr.' } }[m[1]];
      return lang === 'it' ? null : ab[lang] + ' ' + m[2];
    }
    if ((m = /^Idea 0(\d)(?:: (.*))?$/.exec(s))) {
      if (lang === 'it') return null;
      return (lang === 'nl' ? 'Idee 0' : 'Idea 0') + m[1] + (m[2] !== undefined ? ': ' + m[2] : '');
    }
    if (lang !== 'it') {
      if ((m = /^PDF scaricato:\s*(.+)$/.exec(s))) return tr('PDF scaricato') + ': ' + m[1];
      if ((m = /^Segr\. (.+)$/.exec(s))) return tr('Segr.') + ' ' + m[1];
      if ((m = /^\[(.+)\]$/.exec(s))) { var br = lookup(m[1]); if (br !== null) return '[' + br + ']'; }
      if ((m = /^(.+?) \((repertorio: .+|sezione: .+|rep\. .+)\)$/.exec(s))) {
        var inner = m[2].replace(/^repertorio:/, lang === 'nl' ? 'registratienummer:' : 'registration no.:')
          .replace(/^rep\./, lang === 'nl' ? 'reg.' : 'reg.')
          .replace(/; sezione:/, lang === 'nl' ? '; sectie:' : '; section:');
        inner = inner.replace(/^sezione:/, lang === 'nl' ? 'sectie:' : 'section:');
        return tr(m[1]) + ' (' + inner + ')';
      }
      if ((m = /^(.+?) \(([^()]+)\)$/.exec(s)) && lookup(m[2]) !== null && lookup(m[1]) === null) {
        return m[1] + ' (' + lookup(m[2]) + ')';
      }
    }
    if ((m = /^Filter:\s*(.+)$/.exec(s))) return tr('Filter:') + ' ' + list(m[1]);
    if ((m = /^View project: (.+)$/.exec(s))) return tr('View project') + ': ' + m[1];
    if ((m = /^Open (.+)$/.exec(s)) && lookup(m[1]) === null && /^(Tomorrowland|Eurovision|A State of Trance|AMF|Dutch Grand Prix|TCS Amsterdam Marathon|Loreen|Samsung)$/.test(m[1])) return tr('Open') + ' ' + m[1];
    if ((m = /^Play video: (.+)$/.exec(s))) return tr('Play video') + ': ' + tr(m[1]);
    if ((m = /^Step (\d+)$/.exec(s))) return tr('Step') + ' ' + m[1];
    if ((m = /^(\d+) soci$/.exec(s))) return m[1] + ' ' + tr('soci');
    if ((m = /^(\d+) selezionati$/.exec(s))) return m[1] + ' ' + tr('selezionati');
    if ((m = /^(\d+) persone attive$/.exec(s))) return m[1] + ' ' + tr('persone attive');
    if ((m = /^Idee: (\d+)$/.exec(s))) return tr('Idee') + ': ' + m[1];
    if ((m = /^Mancano ancora (\d+) idee$/.exec(s))) return lang === 'it' ? s : (lang === 'nl' ? 'Er ontbreken nog ' + m[1] + ' ideeën' : m[1] + ' ideas still to go');
    if ((m = /^(.+?) · circa (.+)$/.exec(s))) return tr(m[1]) + ' · ' + tr('circa') + ' ' + m[2];
    if ((m = /^Circa (.+)$/.exec(s))) return tr('Circa') + ' ' + m[1];
    if ((m = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/.exec(s))) {
      if (MONTHS[m[2]]) return lang === 'it' ? s : m[1] + ' ' + (MONTHS[m[2]][lang] || m[2]) + ' ' + m[3];
    }
    if ((m = /^Documento generato il (.+) dalla richiesta di consulenza CONLER\. Non costituisce un preventivo\.$/.exec(s))) {
      var d = tr(m[1]);
      return lang === 'it' ? s : (lang === 'nl' ? 'Document gegenereerd op ' + d + ' op basis van de CONLER-adviesaanvraag. Dit is geen offerte.' : 'Document generated on ' + d + ' from the CONLER consultation request. It does not constitute a quote.');
    }
    if ((m = /^(.+?) \(Da definire\)$/.exec(s))) return tr(m[1]) + ' (' + tr('Da definire') + ')';
    if ((m = /^(.+?) \(altro\)$/.exec(s))) return tr(m[1]) + ' (' + tr('altro') + ')';
    if ((m = /^Altro \((.+)\)$/.exec(s))) return tr('Altro') + ' (' + m[1] + ')';
    if ((m = /^(.+?) \((\d+)\/(\d+)\)$/.exec(s))) return tr(m[1]) + ' (' + m[2] + '/' + m[3] + ')';
    if ((m = /^(.+?)\. (.+)$/.exec(s))) {
      // "Avanti. Selezionate una categoria." (aria-label of the next button)
      var a = lookup(m[1]), b = lookup(m[2]);
      if (a !== null && b !== null) return a + '. ' + b;
    }
    // "Label: value" (summaries, email bodies)
    if ((m = /^(- )?([^:]{1,60}?):\s*(.*)$/.exec(s)) && !/^https?/.test(s)) {
      var label = lookup(m[2]);
      if (label !== null) {
        var val = m[3];
        var tv = val ? translateValue(val, depth + 1) : val;
        return (m[1] || '') + label + ': ' + tv;
      }
    }
    // dash separated pieces: "Associazione — Sagra", "Starter · ..."
    var seps = [' — ', ' · ', ' – '];
    for (var i = 0; i < seps.length; i++) {
      if (s.indexOf(seps[i]) > 0) {
        var parts = s.split(seps[i]);
        var changed = false;
        var out = parts.map(function (p) { var x = translateCore(p, depth + 1); if (x !== null) { changed = true; return x; } return p; });
        if (changed) return out.join(seps[i]);
      }
    }
    // comma separated option lists
    if (s.indexOf(', ') > 0) {
      var ps = s.split(', '), ch = false;
      var o = ps.map(function (p) { var x = translateCore(p, depth + 1); if (x !== null) { ch = true; return x; } return p; });
      if (ch) return o.join(', ');
    }
    // trailing parenthetical: "Sì (repertorio: 12)"
    if ((m = /^(.+?) \((.+)\)$/.exec(s))) {
      var h = lookup(m[1]);
      if (h !== null) return h + ' (' + translateValue(m[2], depth + 1) + ')';
    }
    if ((m = /^(.+?); (.+)$/.exec(s))) {
      var p1 = translateCore(m[1], depth + 1), p2 = translateCore(m[2], depth + 1);
      if (p1 !== null || p2 !== null) return (p1 === null ? m[1] : p1) + '; ' + (p2 === null ? m[2] : p2);
    }
    return null;
  }
  function translateValue(val, depth) {
    var x = translateCore(val, depth);
    return x === null ? val : x;
  }

  /* Translate a multi-line block (email bodies). */
  function translateBlock(text) {
    if (lang === 'it' && !/[A-Za-z]/.test(text)) return text;
    return String(text).split(/(\r?\n)/).map(function (line) {
      if (/^\r?\n$/.test(line) || !line.trim()) return line;
      var lead = /^\s*/.exec(line)[0], tail = /\s*$/.exec(line)[0];
      var core = line.trim();
      var t = translateCore(core);
      if (t === null && /\s{2,}/.test(core)) {
        // PDF-like alignment not expected in mail; try collapsing
      }
      return t === null ? line : lead + t + tail;
    }).join('');
  }

  function translateString(text) {
    if (text == null) return text;
    var s = String(text);
    if (s.indexOf('\n') >= 0) return translateBlock(s);
    var lead = /^\s*/.exec(s)[0], tail = /\s*$/.exec(s)[0];
    var t = translateCore(s);
    return t === null ? s : lead + t + tail;
  }

  /* ---------- DOM ---------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CANVAS: 1, SVG: 1, svg: 1 };
  var ATTRS = ['placeholder', 'aria-label', 'alt', 'title'];
  var textOrig = new WeakMap();   // node -> { src, out }
  var attrOrig = new WeakMap();   // el -> { attr: { src, out } }

  function translateTextNode(node) {
    var parent = node.parentNode;
    if (!parent || SKIP[parent.nodeName] || (parent.closest && parent.closest('[data-no-i18n], svg'))) return;
    // Split titles are translated as a whole; translating their individual words
    // would undo that translation and create an observer loop.
    var split = parent.closest && parent.closest('.wl-title[aria-label], .rc-title[aria-label]');
    if (split && split.children.length) {
      var allSpans = true;
      for (var j = 0; j < split.children.length; j++) if (split.children[j].nodeName !== 'SPAN') allSpans = false;
      if (allSpans) return;
    }
    var cur = node.nodeValue;
    if (!cur || !/[A-Za-zÀ-ú]/.test(cur)) return;
    var rec = textOrig.get(node);
    var src = rec && cur === rec.out ? rec.src : cur;
    var out = lang === null ? src : translateString(src);
    if (out !== cur) node.nodeValue = out;
    textOrig.set(node, { src: src, out: out });
  }

  function translateAttrs(el) {
    if (el.nodeType !== 1 || !el.hasAttribute) return;
    if (el.closest && el.closest('[data-no-i18n]')) return;
    var recs = attrOrig.get(el);
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var cur = el.getAttribute(a);
      if (!cur || !/[A-Za-zÀ-ú]/.test(cur)) continue;
      var rec = recs && recs[a];
      var src = rec && cur === rec.out ? rec.src : cur;
      var out = translateString(src);
      if (out !== cur) el.setAttribute(a, out);
      if (!recs) { recs = {}; attrOrig.set(el, recs); }
      recs[a] = { src: src, out: out };
    }
    if (el.nodeName === 'OPTION' || el.nodeName === 'INPUT') {
      // option labels handled as text nodes; nothing else
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (root.nodeName === 'TEXTAREA') { translateAttrs(root); return; }
      if (SKIP[root.nodeName]) return;
      translateAttrs(root);
    }
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1 && n.nodeName === 'TEXTAREA') { translateAttrs(n); return NodeFilter.FILTER_REJECT; }
        if (n.nodeType === 1 && SKIP[n.nodeName]) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) translateTextNode(n);
      else translateAttrs(n);
    }
  }

  var META = 'meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]';
  var titleRec = null;
  function translateHead() {
    var t = document.title;
    if (t) {
      var src = titleRec && t === titleRec.out ? titleRec.src : t;
      var out = translateString(src);
      if (out !== t) document.title = out;
      titleRec = { src: src, out: out };
    }
    document.querySelectorAll(META).forEach(translateAttrsContent);
  }
  var metaOrig = new WeakMap();
  function translateAttrsContent(el) {
    var cur = el.getAttribute('content') || '';
    var rec = metaOrig.get(el);
    var src = rec && cur === rec.out ? rec.src : cur;
    var out = translateString(src);
    if (out !== cur) el.setAttribute('content', out);
    metaOrig.set(el, { src: src, out: out });
  }

  var observer = null;
  function observe() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) { walk(m.addedNodes[j]); translateSplitTitles(m.addedNodes[j]); }
        } else if (m.type === 'characterData') {
          translateTextNode(m.target);
        } else if (m.type === 'attributes') {
          translateAttrs(m.target);
        }
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }


  /* Keep the one-line mosaic headline on one line in longer languages by
     shrinking its font size just enough to fit its container. */
  function fitMosaicHeadline() {
    var h = document.querySelector('[data-mosaic-reveal] .camera .headline');
    if (!h) return;
    var line = h.querySelector('.line');
    if (!line) return;
    h.style.fontSize = '';
    var avail = h.clientWidth;
    var need = line.getBoundingClientRect().width;
    if (avail > 0 && need > avail) {
      var base = parseFloat(getComputedStyle(h).fontSize);
      h.style.fontSize = (Math.floor(base * avail / need * 0.985 * 100) / 100) + 'px';
    }
  }
  var fitTimer = null;
  function scheduleFit() { clearTimeout(fitTimer); fitTimer = setTimeout(fitMosaicHeadline, 60); }


  /* Titles split into one <span> per word (contact + recovery modals) are
     translated as a whole, using the element's aria-label as the source. */
  var splitOrig = new WeakMap(); // el -> { src, out }
  function translateSplitTitle(el) {
    if (!el || el.nodeType !== 1 || !el.matches || !el.matches('.wl-title[aria-label], .rc-title[aria-label]')) return;
    var spans = el.children;
    if (!spans.length) return;
    for (var i = 0; i < spans.length; i++) if (spans[i].nodeName !== 'SPAN') return;
    var label = el.getAttribute('aria-label') || '';
    var arec = (attrOrig.get(el) || {})['aria-label'];
    var src = arec && label === arec.out ? arec.src : label;
    var rec = splitOrig.get(el);
    if (rec && norm(el.textContent) === norm(rec.out)) src = rec.src;
    var out = translateString(src);
    splitOrig.set(el, { src: src, out: out });
    if (norm(el.textContent) === norm(out)) return;
    var words = out.split(' ');
    while (el.firstChild) el.removeChild(el.firstChild);
    words.forEach(function (w, k) {
      var sp = document.createElement('span');
      sp.setAttribute('aria-hidden', 'true');
      sp.textContent = w + (k < words.length - 1 ? ' ' : '');
      el.appendChild(sp);
    });
  }
  function translateSplitTitles(root) {
    if (!root || root.nodeType !== 1) return;
    translateSplitTitle(root);
    if (root.closest) { var up = root.closest('.wl-title[aria-label], .rc-title[aria-label]'); if (up) translateSplitTitle(up); }
    root.querySelectorAll('.wl-title[aria-label], .rc-title[aria-label]').forEach(translateSplitTitle);
  }

  function applyAll() {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    translateHead();
    if (document.body) walk(document.body);
    if (document.body) translateSplitTitles(document.body);
    updateSwitchers();
    fitMosaicHeadline();
    scheduleFit();
  }

  /* ---------- Hooks for non-DOM strings ---------- */
  var nativeEncode = window.encodeURIComponent;
  window.encodeURIComponent = function (s) {
    try { if (typeof s === 'string') s = translateString(s); } catch (e) {}
    return nativeEncode(s);
  };
  var nativeAlert = window.alert;
  window.alert = function (msg) { try { msg = translateString(msg); } catch (e) {} return nativeAlert.call(window, msg); };
  [window.HTMLInputElement, window.HTMLTextAreaElement, window.HTMLSelectElement].forEach(function (C) {
    if (!C || !C.prototype.setCustomValidity) return;
    var native = C.prototype.setCustomValidity;
    C.prototype.setCustomValidity = function (msg) { try { msg = translateString(msg); } catch (e) {} return native.call(this, msg); };
  });
  function wrapPdf() {
    var pdf = window.ConlerBriefPdf;
    if (!pdf || pdf.__i18n) return;
    pdf.__i18n = true;
    var dl = pdf.download;
    if (typeof dl === 'function') {
      pdf.download = function (data) {
        var args = [].slice.call(arguments, 1);
        try {
          data = translateDeep(data);
          var opts = args[0];
          if (opts && opts.jsPDF && lang !== 'it') {
            var Native = opts.jsPDF;
            var dateLabel = tr('DATA:');
            var Wrapped = function (o) {
              var doc = new Native(o);
              var text = doc.text;
              doc.text = function (value) {
                var a = [].slice.call(arguments);
                if (value === 'DATA:') a[0] = dateLabel;
                return text.apply(this, a);
              };
              return doc;
            };
            args[0] = Object.assign({}, opts, { jsPDF: Wrapped });
          }
        } catch (e) { console.error(e); }
        return dl.apply(this, [data].concat(args));
      };
    }
    var dn = pdf.defaultNote;
    if (typeof dn === 'function') {
      pdf.defaultNote = function () { return translateString(dn.apply(this, arguments)); };
    }
  }
  function translateDeep(v, key) {
    if (typeof v === 'string') {
      return translateString(v);
    }
    if (Array.isArray(v)) return v.map(function (x) { return translateDeep(x, key); });
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = translateDeep(v[k], k); });
      return o;
    }
    return v;
  }

  /* ---------- Switcher ---------- */
  var switchers = [];
  function buildSwitcher() {
    var wrap = document.createElement('div');
    wrap.className = 'lang-switch';
    wrap.setAttribute('data-no-i18n', '');
    wrap.innerHTML =
      '<button type="button" class="lang-switch__toggle" aria-haspopup="true" aria-expanded="false" aria-controls="lang-switch-menu">' +
        '<span class="lang-switch__code"></span>' +
        '<svg class="lang-switch__chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '<div class="lang-switch__menu" id="lang-switch-menu">' +
        '<div class="lang-switch__bg" aria-hidden="true"></div>' +
        '<div class="lang-switch__viewport">' +
          '<div class="lang-switch__inner">' +
            '<span class="lang-switch__pill" aria-hidden="true"></span>' +
            '<ul class="lang-switch__list" role="menu"></ul>' +
          '</div>' +
        '</div>' +
      '</div>';
    var ul = wrap.querySelector('.lang-switch__list');
    LANGS.forEach(function (code) {
      var li = document.createElement('li');
      li.setAttribute('role', 'none');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lang-switch__item';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('lang', code);
      b.setAttribute('data-lang-choice', code);
      b.innerHTML = '<span class="lang-switch__title"></span>';
      b.firstChild.textContent = NAMES[code];
      li.appendChild(b);
      ul.appendChild(li);
    });
    wireSwitcher(wrap);
    return wrap;
  }

  function wireSwitcher(wrap) {
    var toggle = wrap.querySelector('.lang-switch__toggle');
    var menu = wrap.querySelector('.lang-switch__menu');
    var inner = wrap.querySelector('.lang-switch__inner');
    var pill = wrap.querySelector('.lang-switch__pill');
    var items = [].slice.call(wrap.querySelectorAll('.lang-switch__item'));
    var canSlide = false;
    var isOpen = function () { return toggle.getAttribute('aria-expanded') === 'true'; };
    function resetPill() { canSlide = false; pill.classList.remove('is-visible'); }
    function activate(item) {
      if (!isOpen()) return;
      var left = 0, top = 0;
      for (var node = item; node && node !== inner; node = node.offsetParent) { left += node.offsetLeft; top += node.offsetTop; }
      if (!canSlide) pill.classList.add('is-instant');
      pill.style.width = item.offsetWidth + 'px';
      pill.style.height = item.offsetHeight + 'px';
      pill.style.left = left + 'px';
      pill.style.transform = 'translate3d(0, ' + top + 'px, 0)';
      pill.classList.add('is-visible');
      if (!canSlide) { void pill.offsetHeight; pill.classList.remove('is-instant'); }
      canSlide = true;
    }
    function setOpen(open, focusIndex) {
      if (open === isOpen()) { if (open && focusIndex != null) items[focusIndex].focus({ preventScroll: true }); return; }
      if (open) {
        // close the account menu / nav flyouts if they are open
        var acc = document.querySelector('[data-dropdown-toggle][aria-controls="account-menu"]');
        if (acc && acc.getAttribute('aria-expanded') === 'true') acc.click();
        var nav = document.querySelector('.navigation-01');
        if (nav && !matchMedia('(max-width: 900px)').matches) nav.dispatchEvent(new PointerEvent('pointerleave'));
        resetPill();
      }
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      wrap.classList.toggle('is-open', open);
      if (open) {
        var idx = focusIndex != null ? focusIndex : -1;
        if (idx >= 0) items[idx].focus({ preventScroll: true });
      } else {
        resetPill();
      }
    }
    wrap.__close = function () { setOpen(false); };
    menu.setAttribute('aria-hidden', 'true');
    toggle.addEventListener('click', function (e) {
      var open = !isOpen();
      setOpen(open);
      if (open && e.detail === 0) {
        var cur = items.filter(function (it) { return it.getAttribute('data-lang-choice') === lang; })[0] || items[0];
        cur.focus({ preventScroll: true });
      }
    });
    toggle.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setOpen(true);
        (e.key === 'ArrowUp' ? items[items.length - 1] : items[0]).focus({ preventScroll: true });
      }
    });
    items.forEach(function (item, index) {
      item.addEventListener('pointerenter', function () { activate(item); });
      item.addEventListener('focusin', function () { activate(item); });
      item.addEventListener('keydown', function (e) {
        var next = -1;
        if (e.key === 'ArrowDown') next = (index + 1) % items.length;
        else if (e.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); toggle.focus({ preventScroll: true }); return; }
        else if (e.key === 'Tab') { setOpen(false); return; }
        if (next >= 0) { e.preventDefault(); items[next].focus({ preventScroll: true }); }
      });
      item.addEventListener('click', function () {
        var choice = item.getAttribute('data-lang-choice');
        setOpen(false);
        setLang(choice);
        toggle.focus({ preventScroll: true });
      });
    });
    inner.addEventListener('pointerleave', function () { pill.classList.remove('is-visible'); canSlide = false; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); setOpen(false); toggle.focus({ preventScroll: true }); }
    }, true);
    document.addEventListener('pointerdown', function (e) {
      if (!isOpen()) return;
      if (wrap.contains(e.target)) return;
      setOpen(false);
    });
    document.addEventListener('focusin', function (e) {
      if (!isOpen()) return;
      if (wrap.contains(e.target)) return;
      setOpen(false);
    });
    switchers.push(wrap);
  }

  function updateSwitchers() {
    switchers.forEach(function (wrap) {
      wrap.querySelector('.lang-switch__code').textContent = lang.toUpperCase();
      var toggle = wrap.querySelector('.lang-switch__toggle');
      toggle.setAttribute('aria-label', UI[lang].current);
      wrap.querySelector('.lang-switch__list').setAttribute('aria-label', UI[lang].choose);
      wrap.querySelectorAll('.lang-switch__item').forEach(function (it) {
        var on = it.getAttribute('data-lang-choice') === lang;
        it.setAttribute('aria-checked', String(on));
        it.classList.toggle('is-current', on);
      });
    });
  }

  function mountSwitcher() {
    var actions = document.querySelector('.navigation-01-header .nav-actions');
    if (!actions || actions.querySelector('.lang-switch')) return;
    var sw = buildSwitcher();
    actions.insertBefore(sw, actions.firstChild);
    updateSwitchers();
  }

  function setLang(next) {
    if (LANGS.indexOf(next) < 0) return;
    try { localStorage.setItem(KEY, next); } catch (e) {}
    if (next === lang) return;
    lang = next;
    applyAll();
    try { document.dispatchEvent(new CustomEvent('conler:langchange', { detail: { lang: lang } })); } catch (e) {}
  }

  window.conlerI18n = {
    get lang() { return lang; },
    set: setLang,
    t: translateString,
    apply: applyAll
  };

  wrapPdf();
  // The redesigned consultation page loads its PDF generator after this script.
  document.addEventListener('DOMContentLoaded', wrapPdf);
  window.addEventListener('load', wrapPdf);
  document.addEventListener('click', wrapPdf, true);
  mountSwitcher();
  applyAll();
  observe();
  document.documentElement.classList.remove('i18n-pending');
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('load', scheduleFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);

  // Keep other tabs in sync.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY && e.newValue && LANGS.indexOf(e.newValue) >= 0 && e.newValue !== lang) {
      lang = e.newValue;
      applyAll();
    }
  });
})();
