/* Details: Cedar (8e34200d5f12463bab43cc9af66d8470). Ported from the captured source. */
(function() {
  'use strict';
  var root = document.querySelector('[data-work-grid]');
  if (!root) return;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TOUCH = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
   function cropZoom(host) {
     var n = host ? (parseFloat(host.getAttribute('data-cedar-crop')) || 0) : 0;
     if (n > 45) n = 45;
     return n > 0 ? 1 / (1 - 2 * n / 100) : 1;
   }
 
   function cropZoomNear(el) {
     return cropZoom(el && el.closest ? el.closest('[data-cedar-crop]') : null);
   }
   function onReady(fn) {
     if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
     else fn();
   }
 
   function el(tag, cls, html) {
     var n = document.createElement(tag);
     if (cls) n.className = cls;
     if (html != null) n.innerHTML = html;
     return n;
   }
  function afterLoader(fn) { fn(); }

   function vimeoEmbed(url, quality) {
     if (!url) return null;
     var id = (url.match(/vimeo\.com\/(?:video\/)?(\d+)/i) || [])[1];
     if (!id) return null;
     var h = (url.match(/[?&]h=([0-9a-z]+)/i) || [])[1] ||
       (url.match(/vimeo\.com\/(?:video\/)?\d+\/([0-9a-z]+)/i) || [])[1] || '';
     return 'https://player.vimeo.com/video/' + id + '?' + (h ? 'h=' + h + '&' : '') +
       'background=1&autoplay=1&muted=1&loop=1&autopause=0' +
       (quality ? '&quality=' + quality : ''); /* v1.84: optional stream cap — the grids pass 540p, everything else stays adaptive full quality */
   }
   onReady(function() {
    var path = '/'; /* CONLER homepage, including its GitHub Pages subpath */
     var cards = [].slice.call(root.querySelectorAll('.work-grid .work-card'));
     if (cards.length < 2) return;
     var DESK = !RM && !TOUCH; /* hover video/expand + FLIP reflow are desktop-only; the FILTER runs everywhere */
     var GRID_MIN = 992; /* v1.89 (client): the script's multi-up grid takes over at DESKTOP widths only — the 768-991 tablet band now uses the mobile full-width stack (the desktop patterns squeezed badly at ~820px). Was 768. */
     var TRANS = 'flex-basis .85s ' + EASE + ',opacity .8s ' + EASE + ',transform .8s ' + EASE; /* width expand slowed .55->.85 per Ben */
     /* /work: the Designer only styles the first grid rows, so deeper cards go full-width — lay the whole
        list in repeating asymmetric THREE-UP rows at a shorter height (client: faster to scan). Home keeps
        its own 2-up design untouched. */
     var PATTERNS3 = [
       [0.26, 0.44, 0.30],
       [0.333, 0.334, 0.333],
       [0.44, 0.30, 0.26]
     ];
     var PATTERNS2 = [
       [0.42, 0.58],
       [0.58, 0.42]
     ]; /* home 2-up asymmetric rhythm (narrow desktop window) */
     function workH() {
       return window.innerWidth > 2200 ? Math.round(window.innerHeight * 0.5) : (window.innerWidth >= 1920 ? 480 : 420);
     } /* /work card height; 50vh on ultra-wide (v1.80), taller on big monitors (v1.74) */
     function assignPattern() {
       if (path !== '/work') return;
       if (window.innerWidth < GRID_MIN) {
         /* below the desktop band: the mobile/tablet CSS owns the layout — strip stale inline sizing */
         cards.forEach(function(c) {
           c.style.removeProperty('height');
         });
         return;
       }
       var p = cards[0].parentElement,
         cs = getComputedStyle(p);
       var gap = parseFloat(cs.columnGap || cs.gap) || 14;
       var W = p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
       if (W <= 0) return;
       var avail = W - gap * 2; /* three cards + two gaps span the row */
       for (var i = 0; i < cards.length; i += 3) {
         var pat = PATTERNS3[(i / 3) % PATTERNS3.length];
         var a = cards[i],
           b = cards[i + 1],
           c3 = cards[i + 2];
         if (c3) {
           a._nat = Math.round(avail * pat[0]);
           b._nat = Math.round(avail * pat[1]);
           c3._nat = avail - a._nat - b._nat;
         } else if (b) {
           var av2 = W - gap;
           a._nat = Math.round(av2 * 0.5);
           b._nat = av2 - a._nat;
         } else {
           a._nat = W;
         }
       }
       cards.forEach(function(c) {
         if (!c._nat) return;
         c.style.transition = 'none';
         c.style.flex = '0 1 ' + c._nat + 'px';
         c.style.setProperty('height', workH() + 'px', 'important');
       });
     }
     cards.forEach(function(c) {
       c.style.boxSizing = 'border-box';
       c.style.minWidth = '0'; /* shrink to the basis so row-mates resize in place, never wrap */
       c._nat = c.getBoundingClientRect().width; /* natural design width — the grow basis (so a filtered row still fills) */
       var lb = c.querySelector('.card-label'); /* reveal the CMS-bound title/situation on hover (your Webflow styling, just toggled) */
       if (lb && DESK) {
         lb.classList.remove('hidden');
         lb.style.opacity = '0';
         lb.style.pointerEvents = 'none';
         lb.style.zIndex = '4';
         lb.style.transition = 'opacity .5s ' + EASE;
       } else if (lb) {
         lb.classList.remove('hidden');
       } /* mobile: CSS pins the title-only label visible */
     });
     /* HOME cap+filter-from-all (client): when Ben opens the homepage Works list past 6 (Show=all, sorted by
        Homepage Feature Order), show only the first 6 at rest and 6 MATCHING on filter — so the filter pulls
        from ALL works but the grid stays 6-up. Each shown card is given one of the 6 design SLOT widths by
        position, so the 2-up asymmetric rhythm holds whichever 6 show. No-op while the list is still 6. */
     var HOME = path === '/',
       HOME_CAP = 6;
 
     function HOME_H() {
       return window.innerWidth > 2200 ? Math.round(window.innerHeight * 0.5) : (window.innerWidth >= 1920 ? 480 : 420);
     } /* home card height; 50vh on ultra-wide (v1.80), taller on big monitors (v1.74) */ /* client (v1.58): home projects lay out at "work page scale" — 2-3 per row, not the old full-width Designer rhythm */
     /* the 6 home card widths as asymmetric multi-up rows: 3-up on a wide window, 2-up on a narrow desktop
        (mobile <=767 keeps the Webflow full-width CSS). Mirrors the /work PATTERNS so home reads at that scale. */
     function homeSlotWidths() {
       var p = cards[0].parentElement,
         cs = getComputedStyle(p);
       var gap = parseFloat(cs.columnGap || cs.gap) || 14;
       var W = p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
       if (W <= 0 || window.innerWidth < GRID_MIN) return null;
       var cols = window.innerWidth < 1100 ? 2 : 3,
         out = [];
       for (var i = 0; i < HOME_CAP; i += cols) {
         if (cols === 3) {
           var avail = W - gap * 2,
             pat = PATTERNS3[(i / 3) % PATTERNS3.length];
           var a = Math.round(avail * pat[0]),
             b = Math.round(avail * pat[1]);
           out.push(a, b, avail - a - b);
         } else {
           var av2 = W - gap,
             p2 = PATTERNS2[(i / 2) % PATTERNS2.length],
             a2 = Math.round(av2 * p2[0]);
           out.push(a2, av2 - a2);
         }
       }
       return out;
     }
     var SLOTS = HOME ? (homeSlotWidths() || cards.slice(0, HOME_CAP).map(function(c) {
       return c._nat;
     })) : null;
    var HOME_MODE = HOME; /* Apply the home slot layout to CONLER's six selected projects. */
 
     function homeShow(list) {
       var show = list.slice(0, HOME_CAP);
       cards.forEach(function(c) {
         c.style.display = show.indexOf(c) > -1 ? '' : 'none';
       });
       show.forEach(function(c, i) {
         c._nat = SLOTS[i % SLOTS.length] || c._nat;
         if (window.innerWidth >= GRID_MIN) c.style.setProperty('height', HOME_H() + 'px', 'important'); /* below GRID_MIN the mobile/tablet CSS owns the height */
         else c.style.removeProperty('height');
       });
     }
     if (HOME_MODE) homeShow(cards.slice(0, HOME_CAP));
     assignPattern();
 
     function visible() {
       return cards.filter(function(c) {
         return c.style.display !== 'none';
       });
     }
 
     function relock(enableTrans) {
       /* grow visible cards to fill their rows, then freeze as px so hover can animate flex-basis cleanly */
       var vis = visible();
       if (window.innerWidth < GRID_MIN) {
         vis.forEach(function(c) {
           c.style.removeProperty('flex');
           c.style.removeProperty('transition');
         });
         return;
       } /* v1.89: tablet/mobile — clear any stale desktop sizing and let the CSS stack own it */
       vis.forEach(function(c) {
         c.style.transition = 'none';
         c.style.flex = '1 1 ' + Math.round(c._nat) + 'px';
       });
       vis.forEach(function(c) {
         c._rw = c.getBoundingClientRect().width;
       });
       vis.forEach(function(c) {
         c.style.flex = '0 1 ' + c._rw + 'px';
         coverCV(c, c._rw);
       }); /* shrink:1 + exact (unrounded) so a sub-pixel total never wraps a card to the next row; clips re-cover the new width (a filtered-down row can grow a card well past 16:9) */
       if (enableTrans !== false) requestAnimationFrame(function() {
         vis.forEach(function(c) {
           c.style.transition = TRANS;
         });
       });
     }
     relock(DESK); /* Same slot layout on touch screens and with reduced motion. */
 
     function rowOf(card) {
       var top = card.getBoundingClientRect().top;
       return visible().filter(function(c) {
         return Math.abs(c.getBoundingClientRect().top - top) < 8;
       });
     }
 
     function expand(card) {
       var row = rowOf(card);
       if (row.length < 2) return;
       var h = card.getBoundingClientRect().height,
         restW = card._rw;
       var total = row.reduce(function(s, c) {
         return s + c._rw;
       }, 0);
       var avail = total - 2; /* tiny end-state margin so the row never sits exactly at the wrap boundary */
       var floors = row.reduce(function(s, c) {
         return s + (c === card ? 0 : c._rw * 0.5);
       }, 0);
       var target = Math.max(restW, Math.min(h * 16 / 9, avail - floors));
       var remain = avail - target,
         otherRest = (total - restW) || 1; /* row-mates share the exact remainder, proportional to their own width */
       row.forEach(function(c) {
         var isH = c === card;
         /* identical duration + curve on grower and shrinkers keeps the row's basis SUM constant at every
            frame (progress fractions cancel), so nothing can wrap — and both cards land together (the old
            90ms grow-delay read as a stutter) */
         c.style.transition = TRANS;
         c.style.flex = '0 1 ' + (isH ? target : remain * c._rw / otherRest) + 'px';
       });
       coverCV(card, target); /* clip covers the width it's growing to */
     }
 
     function collapse() {
       visible().forEach(function(c) {
         c.style.transition = TRANS;
         c.style.flex = '0 1 ' + c._rw + 'px';
         coverCV(c, c._rw);
       });
     }
     /* width-first 16:9 COVER that FOLLOWS the card's width: the clip fills the card's width even when the
        card is wider than 16:9 (crop top/bottom). The card's width is a moving target — filter can leave one
        card to grow across the whole row, hover-expand widens it — so this is re-applied on relock, expand
        and collapse, sized to the width the card is heading to (w argument), never just its mount width. */
     function coverCV(card, w) {
       if (!card || !card._cv) return;
       var f = card._cv.querySelector('iframe');
       if (!f) return;
       var h = card.getBoundingClientRect().height || 600;
       var iw = Math.ceil(Math.max(w || card.getBoundingClientRect().width, h * 16 / 9)) + 4;
       f.style.width = iw + 'px';
       f.style.height = Math.ceil(iw * 9 / 16) + 'px';
       var z = cropZoomNear(card);
       if (z !== 1) f.style.transform = 'translate(-50%,-50%) scale(' + z + ')'; /* CMS Crop: zoom the hover clip to hide letterbox bars */
     }
 
     function mountVideo(card) {
       if ('_cv' in card) return;
       var src = vimeoEmbed((card.getAttribute('data-vimeo-url') || '').trim(), '540p'); /* v1.84: card-sized loops don't need the full-res stream (client: grid scroll lag); project pages + lightbox keep full quality */
       if (!src) {
         card._cv = null;
         return;
       }
       card._src = src;
       var wrap = document.createElement('div');
       wrap.className = 'cedar-cardvid';
       var f = document.createElement('iframe');
       f.allow = 'autoplay';
       f.tabIndex = -1;
       f.setAttribute('aria-hidden', 'true');
       f.addEventListener('load', function() {
         try {
           ['play', 'playing', 'bufferend', 'timeupdate'].forEach(function(ev) {
             f.contentWindow.postMessage(JSON.stringify({
               method: 'addEventListener',
               value: ev
             }), '*');
           });
         } catch (_) {}
       }); /* v1.78: subscribe to the frames-rendering events too, so the loading mark drops only when the clip is genuinely visible */
       wrap.appendChild(f);
       var anchor = card.querySelector('.card-label') || card.querySelector('.overlay');
       if (anchor) card.insertBefore(wrap, anchor);
       else card.appendChild(wrap);
       card._cv = wrap;
       coverCV(card, card._rw); /* src set on hover (restarts each time) */
     }
     /* STALL WATCHDOG (client: rare — some preloaded clips load to a dead/black frame and never start,
        a transient Vimeo load failure on one clip in the batch). When a clip begins loading we watch it;
        if the player never even comes up (no 'ready'/'play' message from Vimeo within WATCH_MS) we reload
        it, cache-busted so it's a genuinely fresh request, up to MAX_RELOAD times. A clip that DID init but
        is only slow to buffer (any message = _alive) is granted one extra window before any reload, so a
        good-but-slow connection isn't churned; the reload is jittered so a coincidental batch can't re-storm
        Vimeo. Gives up quietly after MAX_RELOAD (a scroll-away-and-back re-arms it via the preload observer). */
     var WATCH_MS = 6500,
       MAX_RELOAD = 2;
 
     function clearWatch(c) {
       if (c && c._watch) {
         clearTimeout(c._watch);
         c._watch = null;
       }
     }
 
     function reloadVid(c) {
       if (!c || !c._cv || !c._src) return;
       c._reloads = (c._reloads || 0) + 1;
       c._alive = false;
       c._playing = false;
       var f = c._cv.querySelector('iframe');
       if (f) f.src = 'about:blank';
       setTimeout(function() {
         if (!c._cv) return;
         var g = c._cv.querySelector('iframe');
         if (!g || g.src !== 'about:blank') return;
         g.src = c._src + (c._src.indexOf('?') > -1 ? '&' : '?') + '_r=' + c._reloads; /* cache-bust → fresh load, not a cached 429/error */
       }, 80 + Math.random() * 700); /* jitter desyncs any coincidental batch */
     }
 
     function armWatch(c) {
       clearWatch(c);
       c._watch = setTimeout(function() {
         if (!c || !c._cv || c._playing) return; /* healthy (or the watch was cleared on play) */
         var f = c._cv.querySelector('iframe');
         if (!f || !f.src || f.src === 'about:blank') return; /* released by stopVid — not a failure */
         if ((c._reloads || 0) >= MAX_RELOAD) return; /* gave up quietly, no hammering */
         if (c._alive && !c._extended) {
           c._extended = true;
           armWatch(c);
           return;
         } /* player is up, just buffering — one more window */
         reloadVid(c);
         armWatch(c); /* never came up (or still dead) → reload and keep watching */
       }, WATCH_MS + Math.random() * 1200);
     }
 
     function playVid(c) {
       if (c && c._cv) {
         var f = c._cv.querySelector('iframe');
         if (f && c._src && (!f.src || f.src === 'about:blank')) {
           c._reloads = 0;
           c._extended = false;
           c._alive = false;
           c._playing = false;
           f.src = c._src;
           armWatch(c); /* idempotent: starts the muted loop only if not already streaming, then watches the load */
         }
       }
     }
 
     function stopVid(c) {
       if (c && c._cv) {
         var f = c._cv.querySelector('iframe');
         if (f) f.src = 'about:blank';
         c._playing = false;
         clearWatch(c);
       }
     } /* reclaim bandwidth once far off-screen; next hover re-buffers -> mark shows again */
     function label(c, on) {
       var l = c && c.querySelector('.card-label');
       if (l) l.style.opacity = on ? '1' : '0';
     }
     /* hover-clip LOADING MARK (client: same white wireframe chevron as the lightbox, now on the grid).
        ONE shared spinner moved into the hovered card's black .cedar-cardvid, shown until that clip reports
        playing — so it only appears when the clip is genuinely still buffering (most are preloaded). */
     var gSpin = null,
       gR = null,
       gS = null,
       gC = null,
       gG = null,
       gRaf = null,
       gBuilt = false;
 
     function buildGridSpin() {
       gSpin = el('div', 'cedar-grid-spin', '');
       var st = el('div', 'cedar-grid-spin-stage', '');
       gSpin.appendChild(st);
 
       function svg() {
         if (gBuilt) return;
         st.innerHTML = '<svg class="cedar-lb-spin-svg" viewBox="0 0 374 283"><path d="M178.04 0L0 126.555V137.94L25.0235 144.296L178.04 83.6805H195.051L348.067 144.296L373.09 137.94V126.555L195.051 0H178.04Z"/><path d="M178.04 137.979L0 264.534V275.919L25.0235 282.276L178.04 221.66H195.051L348.067 282.276L373.09 275.919V264.534L195.051 137.979H178.04Z"/></svg>';
       }
       (function wait(t) {
         if (gBuilt) return;
         if (!window.THREE) {
           if (t > 0) setTimeout(function() {
             wait(t - 1);
           }, 80);
           else svg();
           return;
         }
         try {
           var T = window.THREE;
           gR = new T.WebGLRenderer({
             alpha: true,
             antialias: true
           });
           gR.setSize(52, 52);
           gR.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
           st.appendChild(gR.domElement);
           gS = new T.Scene();
           gC = new T.PerspectiveCamera(28, 1, 0.1, 200);
           gC.position.set(0, 0, 95);
           var RAW = [
             [178.04, 0],
             [0, 126.555],
             [0, 137.94],
             [25.0235, 144.296],
             [178.04, 83.6805],
             [195.051, 83.6805],
             [348.067, 144.296],
             [373.09, 137.94],
             [373.09, 126.555],
             [195.051, 0]
           ];
           var MK = 45.009 / 373.09,
             MOFF = 137.979;
           gG = new T.Group();
           var mat = new T.LineBasicMaterial({
             color: 0xf4f4f2,
             transparent: true,
             opacity: 0.96
           });
           [RAW.map(function(p) {
             return [p[0] * MK, p[1] * MK];
           }), RAW.map(function(p) {
             return [p[0] * MK, (p[1] + MOFF) * MK];
           })].forEach(function(poly) {
             var s = new T.Shape();
             poly.forEach(function(p, i) {
               var x = p[0] - 22.5,
                 y = -(p[1] - 17.4);
               if (i) s.lineTo(x, y);
               else s.moveTo(x, y);
             });
             s.closePath();
             var geo = new T.ExtrudeGeometry(s, {
               depth: 7,
               bevelEnabled: false
             });
             geo.translate(0, 0, -3.5);
             gG.add(new T.LineSegments(new T.EdgesGeometry(geo, 12), mat));
           });
           gG.scale.setScalar(0.46);
           gS.add(gG);
           gBuilt = true;
         } catch (e) {
           svg();
         }
       })(30);
     }
 
     function gridSpinLoop() {
       if (!gSpin || !gSpin.classList.contains('is-on')) {
         gRaf = null;
         return;
       }
       if (gR && gG) {
         gG.rotation.y += 0.02;
         gG.rotation.x = Math.sin(Date.now() / 2200) * 0.16;
         gR.render(gS, gC);
       }
       gRaf = requestAnimationFrame(gridSpinLoop);
     }
 
     function hideGridSpin() {
       if (gSpin) gSpin.classList.remove('is-on');
     }
 
     function showGridSpin(card) {
       /* client (v1.78): RESTORED (removed v1.58, wanted back) — shows while a hover clip buffers, dropped only once frames genuinely render */
       if (RM || TOUCH) return;
       if (card && card._cv && !card._playing) {
         if (!gSpin) buildGridSpin();
         card._cv.appendChild(gSpin);
         gSpin.classList.add('is-on');
         if (!gRaf) gRaf = requestAnimationFrame(gridSpinLoop);
       } else hideGridSpin();
     }
     window.addEventListener('message', function(e) {
       /* a clip reports in -> mark it live, drop the loading mark, feed the stall watchdog */
       if ((e.origin || '').indexOf('vimeo') === -1) return;
       var d;
       try {
         d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
       } catch (_) {
         return;
       }
       if (!d) return;
       var c = null;
       for (var i = 0; i < cards.length; i++) {
         var cv = cards[i]._cv;
         if (!cv) continue;
         var f = cv.querySelector('iframe');
         if (f && f.contentWindow === e.source) {
           c = cards[i];
           break;
         }
       }
       if (!c) return;
       c._alive = true; /* ANY message means the Vimeo player initialized (not a dead load) */
       if (d.event === 'error') {
         clearWatch(c);
         if ((c._reloads || 0) < MAX_RELOAD) {
           reloadVid(c);
           armWatch(c);
         }
         return;
       }
       if (d.event === 'play') clearWatch(c); /* playback requested = healthy load, stop the watchdog — but frames may not be up yet, so the mark stays */
       if (d.event === 'playing' || d.event === 'bufferend' || (d.event === 'timeupdate' && d.data && d.data.seconds > 0)) {
         c._playing = true;
         clearWatch(c); /* frames genuinely rendering -> drop the mark (v1.78: 'play' alone fires while still black) */
         if (c === active) hideGridSpin();
         if (c._mobShow) c.classList.add('cedar-playing'); /* v1.89.2 (client): the mobile clip reveals HERE — on the first genuinely-rendered frame — so the thumbnail holds until the film is truly up (no black card while it buffers, and only a fraction of a second of the loop plays under the crossfade) */
       }
     });
     /* single active card + debounced hover (intent-in, settle-out) so the moving edges can't ping-pong */
     var active = null,
       enterT, leaveT;
 
     function setActive(card) {
       if (active === card) return;
       if (active) {
         active.classList.remove('cedar-hover');
         label(active, false);
       } /* clip keeps looping muted underneath — hover-out is just a fade */
       hideGridSpin();
       active = card;
       collapse();
       if (card) {
         mountVideo(card);
         card.classList.add('cedar-hover');
         label(card, true);
         playVid(card);
         expand(card);
         showGridSpin(card);
       }
     }
     /* PRELOAD (client: kill the black gap between hover and playback): clips mount + start their muted
        loop as the card NEARS the viewport, so hover only fades in an already-playing stream. Streams are
        released once the card is ~1.5 screens away. Desktop only. */
     if (DESK) afterLoader(function() {
       if (!('IntersectionObserver' in window)) return; /* fallback = old on-hover load */
       var vio = new IntersectionObserver(function(ents) {
         ents.forEach(function(en) {
           var c = en.target;
           if (en.isIntersecting) {
             mountVideo(c);
             playVid(c);
           } else if (Math.abs(en.boundingClientRect.top) > window.innerHeight * 1.5) {
             if (c !== active) stopVid(c);
           }
         });
       }, {
         rootMargin: '60% 0px 60% 0px'
       });
       cards.forEach(function(c) {
         vio.observe(c);
       });
     });
     /* MOBILE (client): no hover, so a card plays its muted clip while it's in view and stops when it
        scrolls away — keeps ~1-2 streams live at a time (fires at the 50% crossing). Touch + motion only. */
     if (TOUCH && !RM && 'IntersectionObserver' in window) afterLoader(function() {
       var mio = new IntersectionObserver(function(ents) {
         ents.forEach(function(en) {
           var c = en.target;
           /* v1.89.2 (client): DON'T reveal the clip layer yet — its black backdrop was covering the
              thumbnail the moment the card hit mid-viewport, so slow streams showed a black card. The
              card is only FLAGGED here; the message handler adds cedar-playing on the first rendered
              frame, so the thumbnail holds until the film is genuinely visible. */
           if (en.intersectionRatio >= 0.5) {
             mountVideo(c);
             playVid(c);
             c._mobShow = true;
             if (c._playing) c.classList.add('cedar-playing');
           } else {
             c._mobShow = false;
             stopVid(c);
             c.classList.remove('cedar-playing');
           }
         });
       }, {
         threshold: [0, 0.5, 1]
       });
       cards.forEach(function(c) {
         mio.observe(c);
       });
     });
     if (DESK) cards.forEach(function(card) {
       card.addEventListener('mouseenter', function() {
         clearTimeout(leaveT);
         if (active === card) return;
         clearTimeout(enterT);
         enterT = setTimeout(function() {
           setActive(card);
         }, 80);
       });
       card.addEventListener('mouseleave', function() {
         clearTimeout(enterT);
         clearTimeout(leaveT);
         leaveT = setTimeout(function() {
           setActive(null);
         }, 130);
       });
     });
     var rz;
     window.addEventListener('resize', function() {
       clearTimeout(rz);
       rz = setTimeout(function() {
         if (active) return;
         if (HOME_MODE) {
           /* re-slot the shown home cards for the new width (3-up <-> 2-up) */
           var ns = homeSlotWidths();
           if (ns) {
             SLOTS = ns;
             visible().forEach(function(c, i) {
               c._nat = ns[i % ns.length] || c._nat;
               c.style.setProperty('height', HOME_H() + 'px', 'important');
             });
           } else visible().forEach(function(c) {
             c.style.removeProperty('height');
           });
         } else assignPattern();
         relock(DESK); /* Same slot layout on touch screens and with reduced motion. */
       }, 160);
     });
 
     /* ---------- FILTER: yellow hover panel, faceted (AND across groups, OR within), FLIP reflow ---------- */
     var controls = root.querySelector('.filter-controls'),
       pill = root.querySelector('.filter-pill');
     var caption = root.querySelector('.filter-pill .caption'); /* there are two .filter-pill; the caption lives in the second */
     if (controls && pill) {
       /* v1.87.11: a card's industry can arrive two ways — the data-industry attribute (the original
          Option-field binding) or a text element classed .ind-tag inside the card (the new Industry
          Tags reference binding, for when the Designer can't bind an attribute to a reference's name).
          Read the attribute first, fall back to the element. */
       function indText(c) {
         var v = (c.getAttribute('data-industry') || '').trim();
         if (!v) {
           var n = c.querySelector('.ind-tag');
           if (n) v = (n.textContent || '').trim();
         }
         return v;
       }
       var GROUPS = [{
           key: 'Project Type',
           get: function(c) {
             return [].map.call(c.querySelectorAll('.pt-tag'), function(t) {
               return t.textContent.trim();
             }).filter(Boolean);
           }
         },
         {
           key: 'Industry',
           get: function(c) {
             var v = indText(c);
             return v ? [v] : [];
           }
         }
       ];
       GROUPS.forEach(function(g) {
         var s = [],
           v = [];
         cards.forEach(function(c) {
           g.get(c).forEach(function(x) {
             if (s.indexOf(x) < 0) {
               s.push(x);
               v.push(x);
             }
           });
         });
         g.values = v.sort();
         g.sel = {};
         g.chips = {};
       });
       controls.style.position = 'relative';
       var panel = el('div', 'cedar-filter-panel', '');
       GROUPS.forEach(function(g) {
         if (!g.values.length) return;
         var grp = el('div', 'cfp-group', '');
         grp.appendChild(el('div', 'cfp-h', g.key));
         var chips = el('div', 'cfp-chips', '');
         g.values.forEach(function(v) {
           var chip = el('button', 'cfp-chip', '');
           chip.type = 'button';
           chip.textContent = v;
           chip.addEventListener('click', function() {
             if (g.sel[v]) {
               delete g.sel[v];
               chip.classList.remove('is-on');
             } else {
               g.sel[v] = 1;
               chip.classList.add('is-on');
             }
             apply();
           });
           g.chips[v] = chip;
           chips.appendChild(chip);
         });
         grp.appendChild(chips);
         panel.appendChild(grp);
       });
 
       function clearAll() {
         GROUPS.forEach(function(g) {
           g.sel = {};
           g.values.forEach(function(v) {
             g.chips[v].classList.remove('is-on');
           });
         });
         apply();
       }
       var clr = el('button', 'cfp-clear', 'Clear');
       clr.type = 'button';
       clr.addEventListener('click', clearAll);
       panel.appendChild(clr);
       controls.appendChild(panel);
       var pillEl = caption && caption.parentElement; /* the .filter-pill that holds the caption */
       var xbtn = null;
       if (pillEl) {
         xbtn = el('button', 'cfp-x', '×');
         xbtn.type = 'button';
         xbtn.setAttribute('aria-label', 'Clear filters');
         xbtn.addEventListener('click', function(e) {
           e.stopPropagation();
           clearAll();
         });
         pillEl.appendChild(xbtn);
       }
       /* ---- v1.87 SEARCH (client): square icon button LEFT of the filter icon, same measured size; a click
          expands it in place into a live search bar (the buttons after it shift over) that filters the grid
          as you type — composing with the tag filters (AND). Esc or emptying + blur collapses it. ---- */
       var Q = '',
         searchBtn = null,
         searchInput = null,
         searchH = 0;
       /* v1.87.6: Ben owns the button in the DESIGNER now — a .search-pill (duplicated from filter-pill,
          combo .icon) holding the magnifier svg, so Cedar sees it design-side. The script ADOPTS that
          element when it exists (wires the expand + input + filtering onto it) and only falls back to
          injecting its own button on a page where no .search-pill was placed. */
       var nativeSearch = root.querySelector('.search-pill');
       var icoPill = root.querySelector('.filter-pill.icon');
       if (nativeSearch || (icoPill && icoPill.parentElement)) {
         if (nativeSearch) {
           searchBtn = nativeSearch;
           searchBtn.classList.add('cedar-search'); /* picks up the expand/collapse + centering CSS; the pill's look stays Ben's */
         } else {
           searchBtn = el('div', 'filter-pill icon cedar-search', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7"/><path d="M21 21l-4.8-4.8"/></svg>'); /* stroke 1.5 = the funnel icon's weight */
           icoPill.parentElement.insertBefore(searchBtn, icoPill);
         }
         searchBtn.setAttribute('role', 'search');
         searchInput = document.createElement('input');
         searchInput.type = 'text';
         searchInput.placeholder = 'Search projects';
         searchInput.setAttribute('aria-label', 'Search projects');
         searchBtn.appendChild(searchInput);
         /* v1.87.8: clear × on the right of the bar — appears once a term is typed; clears + refilters,
            keeps the bar open and focused (mirrors the filter pill's own × pattern) */
         var searchX = el('button', 'cedar-search-x', '×');
         searchX.type = 'button';
         searchX.setAttribute('aria-label', 'Clear search');
         searchX.addEventListener('click', function(e) {
           e.stopPropagation();
           searchInput.value = '';
           qUpd('');
           searchX.classList.remove('is-on');
           sizeSearch();
           searchInput.focus();
         });
         searchBtn.appendChild(searchX);
         searchBtn.addEventListener('click', function(e) {
           e.stopPropagation(); /* don't toggle the filter panel (search shares the .filter-pill class for its look) */
           if (!searchBtn.classList.contains('is-open')) {
             searchBtn.classList.add('is-open');
          controls.classList.remove('cfp-open');
             sizeSearch();
             setTimeout(function() {
               searchInput.focus();
             }, 160);
           }
         });
         searchInput.addEventListener('keydown', function(e) {
           if (e.key === 'Escape') {
             searchInput.value = '';
             qUpd('');
             searchX.classList.remove('is-on');
             searchBtn.classList.remove('is-open');
             sizeSearch();
             searchInput.blur();
             e.stopPropagation();
           }
         });
         searchInput.addEventListener('blur', function() {
           setTimeout(function() {
             if (!Q && document.activeElement !== searchInput) {
               searchBtn.classList.remove('is-open');
               sizeSearch();
             }
           }, 150);
         }); /* stays open while a term is active — or while focus returned (the clear × refocuses; its momentary blur must not shut the bar, v1.87.9) */
         var qT;
         searchInput.addEventListener('input', function() {
           searchX.classList.toggle('is-on', !!searchInput.value);
           sizeSearch();
           clearTimeout(qT);
           qT = setTimeout(function() {
             qUpd(searchInput.value);
           }, 140);
         }); /* v1.87.7: the bar re-fits on every keystroke; the grid filter stays debounced. v1.87.8: the × shows only with a term */
       }
       var _mctx = null;
 
       function termW(str) {
         /* v1.87.7: measure the term in the input's own font */
         if (!_mctx) _mctx = document.createElement('canvas').getContext('2d');
         var f = getComputedStyle(searchInput);
         _mctx.font = f.fontWeight + ' ' + f.fontSize + ' ' + f.fontFamily;
         return _mctx.measureText(str || '').width;
       }
 
       function sizeSearch(h) {
         if (!searchBtn) return;
         if (h) searchH = h;
         if (!searchH) return;
         var open = searchBtn.classList.contains('is-open');
         searchBtn.style.setProperty('height', searchH + 'px', 'important');
         var g = Math.round(searchH * 0.5);
         if (open) {
           /* v1.87.7: the bar hugs its content — icon + gap + the longer of term/placeholder + caret room + the 12px side pads (+ the clear × when a term is live, v1.87.8) */
           var t = Math.ceil(Math.max(termW(searchInput.value), termW(searchInput.placeholder)));
           var xw = searchBtn.querySelector('.cedar-search-x.is-on') ? 20 : 0;
           /* On narrow screens, leave room for the filter controls, All Work and the social rail. */
           var maxSearch = Math.round(window.innerWidth * 0.5);
           if (window.innerWidth < 768) {
             var all = root.querySelector('.work-filter-row > .btn-pill');
             var others = icoPill.getBoundingClientRect().width + (pillEl ? pillEl.getBoundingClientRect().width : 0);
             var reserved = 44;
             maxSearch = Math.max(80, Math.min(maxSearch, Math.floor(controls.parentElement.clientWidth - others - (all ? all.getBoundingClientRect().width : 0) - 10 - 8 - reserved)));
           }
           searchBtn.style.setProperty('width', Math.min(24 + g + 8 + t + 8 + xw, maxSearch) + 'px', 'important');
         } else {
           searchBtn.style.setProperty('width', searchH + 'px', 'important');
         }
         var s = searchBtn.querySelector('svg');
         if (s) {
           s.style.setProperty('width', g + 'px', 'important');
           s.style.setProperty('height', g + 'px', 'important');
         }
       }
 
       function qUpd(v) {
         Q = (v || '').trim().toLowerCase();
         apply();
       }
 
       function searchText(c) {
         if (c._sTxt == null) c._sTxt = ((c.textContent || '') + ' ' + indText(c)).toLowerCase();
         return c._sTxt;
       } /* v1.87.11: indText covers attribute + .ind-tag (textContent already includes a visible .ind-tag; the attribute path needs the explicit add) */
       /* v1.75: size the tag-icon square to the MEASURED text-pill height (mac and windows compute the
          pill's line-height differently, so any hardcoded px matches one platform and not the other —
          Ben's Thunderbolt screenshot showed a ~34px pill against the 27px icon) */
       function syncIcon() {
         if (!pillEl) return;
         var ico = root.querySelector('.filter-pill.icon');
         if (!ico) return;
         var h = Math.round(pillEl.getBoundingClientRect().height);
         if (h < 14) return;
         ico.style.setProperty('width', h + 'px', 'important');
         ico.style.setProperty('height', h + 'px', 'important');
         var s = ico.querySelector('svg');
         if (s) {
           var g = Math.round(h * 0.52);
           s.style.setProperty('width', g + 'px', 'important');
           s.style.setProperty('height', g + 'px', 'important');
         }
         sizeSearch(h); /* v1.87: the search square rides the same measured size */
       }
       syncIcon();
       if (document.fonts && document.fonts.ready) document.fonts.ready.then(function() {
         setTimeout(syncIcon, 60);
       }); /* re-measure once the webfont (and its real metrics) is in */
       window.addEventListener('resize', function() {
         setTimeout(syncIcon, 120);
       });
       var closeT;
       if (!TOUCH) {
         /* v1.87.1: per-target open (mouseenter can't tell WHERE the pointer entered) — hovering the SEARCH
            element must never fly the filter panel open. v1.87.10: that's the ONLY suppression — the old
            blanket "bar is open" guard made the funnel unreachable mid-search (client: couldn't add a
            filter after searching). Hovering the funnel/Filter pill now opens the panel even while a
            search term is live; search + chips compose (AND) as always. */
         controls.addEventListener('mouseover', function(e) {
           if (searchBtn && e.target.closest && e.target.closest('.cedar-search')) {
             controls.classList.remove('cfp-open');
             return;
           }
           clearTimeout(closeT);
           controls.classList.add('cfp-open');
         });
         controls.addEventListener('mouseleave', function() {
           closeT = setTimeout(function() {
             controls.classList.remove('cfp-open');
           }, 200);
         });
       } else {
         /* touch: tap the pill to toggle, tap outside to close */
         controls.addEventListener('click', function(e) {
           if (e.target.closest('.filter-pill')) {
             e.preventDefault();
             controls.classList.toggle('cfp-open');
           }
         });
         document.addEventListener('click', function(e) {
           if (!controls.contains(e.target)) controls.classList.remove('cfp-open');
         });
       }
 
       function match(c) {
         return (!Q || searchText(c).indexOf(Q) > -1) && GROUPS.every(function(g) {
           var sel = Object.keys(g.sel);
           if (!sel.length) return true;
           return g.get(c).some(function(v) {
             return g.sel[v];
           });
         });
       } /* v1.87: search term ANDs with the tag filters */
       function capUpd() {
         var picks = GROUPS.reduce(function(a, g) {
           return a.concat(Object.keys(g.sel));
         }, []);
         if (caption) caption.textContent = 'Filter: ' + (picks.length ? picks.join(', ') : 'All');
         if (xbtn) xbtn.style.display = picks.length ? 'inline-flex' : 'none';
       }
 
       function apply() {
         /* v1.87.7: search/filter results must never wait on the scroll-reveal (module 7 only sweeps on
            SCROLL, so cards surfaced by a search sat pre-hidden until the user moved). Any filter action
            strips the reveal state from every card — apply()'s own cross-fade is the entrance. (.cedar-in
            without .cedar-reveal styles nothing, so module 7's later sweep is harmless on these.) */
         cards.forEach(function(c) {
           c.classList.remove('cedar-reveal', 'cedar-in');
         });
         if (HOME_MODE) {
           /* home: pick the first 6 MATCHING across all works, cross-fade the grid */
           var kept = cards.filter(match).slice(0, HOME_CAP);
           if (!kept.length && !Q) {
             GROUPS.forEach(function(g) {
               g.sel = {};
               g.values.forEach(function(v) {
                 g.chips[v].classList.remove('is-on');
               });
             });
             kept = cards.slice(0, HOME_CAP);
           } /* v1.87: an unmatched SEARCH is allowed to read empty (honest feedback while typing); only the tag filters auto-reset */
           capUpd();
           if (!DESK) {
             homeShow(kept);
             relock(false);
             return;
           }
           var cur = visible();
           cur.forEach(function(c) {
             c.style.transition = 'opacity .3s ' + EASE;
             c.style.opacity = '0';
           });
           setTimeout(function() {
             homeShow(kept);
             relock(false);
             visible().forEach(function(c) {
               c.style.transition = 'none';
               c.style.opacity = '0';
             });
             requestAnimationFrame(function() {
               visible().forEach(function(c) {
                 c.style.transition = 'opacity .5s ' + EASE;
                 c.style.opacity = '1';
               });
               setTimeout(function() {
                 visible().forEach(function(c) {
                   c.style.transition = TRANS;
                   c.style.opacity = '';
                 });
               }, 520);
             });
           }, 220);
           return;
         }
         var keep = cards.filter(match);
         if (!keep.length && !Q) {
           GROUPS.forEach(function(g) {
             g.sel = {};
             g.values.forEach(function(v) {
               g.chips[v].classList.remove('is-on');
             });
           });
           keep = cards.slice();
         } /* never empty the grid — unless a SEARCH term is live (v1.87): an unmatched search honestly reads empty */
         if (!DESK) {
           /* touch / reduced motion: simple show-hide, no FLIP reflow */
           cards.forEach(function(c) {
             c.style.display = keep.indexOf(c) > -1 ? '' : 'none';
           });
           capUpd();
           return;
         }
         var leaving = visible().filter(function(c) {
           return keep.indexOf(c) < 0;
         });
         var entering = cards.filter(function(c) {
           return keep.indexOf(c) > -1 && c.style.display === 'none';
         });
         capUpd();
         leaving.forEach(function(c) {
           c.style.transition = 'opacity .3s ' + EASE + ',transform .3s ' + EASE;
           c.style.opacity = '0';
           c.style.transform = 'scale(.96)';
         });
         setTimeout(function() {
           var stay = visible().filter(function(c) {
             return keep.indexOf(c) > -1;
           });
           var first = stay.map(function(c) {
             return c.getBoundingClientRect();
           });
           leaving.forEach(function(c) {
             c.style.display = 'none';
             c.style.opacity = '';
             c.style.transform = '';
             c.style.transition = 'none';
           });
           entering.forEach(function(c) {
             c.style.display = '';
           });
           relock(false); /* re-fill + freeze widths for the new visible set */
           stay.forEach(function(c, i) {
             var l = c.getBoundingClientRect();
             c.style.transition = 'none';
             c.style.transform = 'translate(' + Math.round(first[i].left - l.left) + 'px,' + Math.round(first[i].top - l.top) + 'px)';
           });
           entering.forEach(function(c) {
             c.style.transition = 'none';
             c.style.opacity = '0';
             c.style.transform = 'scale(.97)';
           });
           requestAnimationFrame(function() {
             stay.forEach(function(c) {
               c.style.transition = 'transform .55s ' + EASE;
               c.style.transform = 'none';
             });
             entering.forEach(function(c) {
               c.style.transition = 'opacity .5s ' + EASE + ',transform .5s ' + EASE;
               c.style.opacity = '1';
               c.style.transform = 'none';
             });
             setTimeout(function() {
               visible().forEach(function(c) {
                 c.style.transition = TRANS;
                 c.style.transform = 'none';
               });
             }, 620);
           });
         }, leaving.length ? 240 : 0);
       }
     }
   });
 

   onReady(function() {
     if (RM) return;
     /* NB: never add a colour utility (e.g. .light-green) here — it's applied to
        captions, hairlines, buttons & accordion items across the site, so it
        over-matches and strands that content hidden at opacity:0. Target real
        section/block classes only. */
     var SEL = '.work-card';
     var nodes = [].slice.call(root.querySelectorAll(SEL)).filter(function(n) {
       if (n.classList.contains('work-heading') || n.classList.contains('contact-head')) return false; /* these two get their own intro modules (17 / 20) — a shared transform would fight the scrub/cascade */
       return !n.closest('.navbar,.site-footer,#cedar-loader,.cedar-marquee,.acc-inner'); /* never hide chrome/logos, or accordion body copy (it opens on click) */
     });
     if (!nodes.length) return;
     nodes.forEach(function(n) {
       n.classList.add('cedar-reveal');
       /* client: "Grown in Birmingham" (/about) landed too late — the tall gib column revealed off its own top.
          Trigger the gib column + everything inside it as soon as the column's top enters the viewport. */
       if (n.classList.contains('gib-left') || n.classList.contains('gib-right') || (n.closest && n.closest('.gib-left,.gib-right'))) n._cedarEarly = 1;
     });
 
     function show(n, d) {
       if (n.classList.contains('cedar-in')) return;
       n.style.transitionDelay = (d || 0) + 'ms';
       n.classList.add('cedar-in');
       /* once landed, strip our classes entirely — .cedar-in's transform/opacity transition would otherwise
          sit on the element FOREVER and rubber-band any native Webflow hover (GSAP inline transforms)
          that touches it or renders through it (buttons in CTAs, the about cards now on the homepage) */
       setTimeout(function() {
         n.classList.remove('cedar-reveal', 'cedar-in');
         n.style.transitionDelay = '';
       }, (d || 0) + 900);
     }
     /* Scroll-position driven (not one-shot IO): an element reveals once its top crosses
        85% of the viewport — i.e. as it scrolls into view from the bottom. Anything already
        above that line (incl. scrolled-past on a fast flick) reveals too, so nothing is ever
        stranded hidden. No time sweep, so below-fold sections never animate before you reach them. */
     afterLoader(function() {
       var pending = nodes.slice(),
         ticking = false;
 
       function sweep() {
         ticking = false;
         var vh = (window.innerHeight || document.documentElement.clientHeight);
         var line = vh * 0.85;
         var batch = 0,
           any = false;
         for (var i = 0; i < pending.length; i++) {
           var n = pending[i];
           if (!n) continue;
           var trigger = n._cedarEarly ? vh : line; /* gib reveals the instant its top enters the viewport (earlier) */
           if (n.getBoundingClientRect().top < trigger) {
             show(n, (batch++) * 90);
             pending[i] = null;
             any = true;
           }
         }
         if (any) pending = pending.filter(Boolean);
         if (!pending.length) {
           window.removeEventListener('scroll', onScroll);
           window.removeEventListener('resize', onScroll);
         }
       }
 
       function onScroll() {
         if (!ticking) {
           ticking = true;
           requestAnimationFrame(sweep);
         }
       }
       window.addEventListener('scroll', onScroll, {
         passive: true
       });
       window.addEventListener('resize', onScroll);
       sweep(); /* reveal whatever is already in view on load */
     });
   });


  onReady(function() {
    var search = root.querySelector('.cedar-search');
    var filter = root.querySelector('.filter-pill:not(.icon)');
    var controls = root.querySelector('.filter-controls');
    if (search) {
      search.setAttribute('tabindex', '0');
      search.setAttribute('aria-label', 'Search projects');
      search.addEventListener('keydown', function(e) {
        if (e.target === search && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          search.click();
        }
      });
    }
    if (filter && controls) {
      filter.setAttribute('tabindex', '0');
      filter.setAttribute('role', 'button');
      filter.addEventListener('keydown', function(e) {
        if (e.target === filter && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          controls.classList.toggle('cfp-open');
        } else if (e.key === 'Escape') {
          controls.classList.remove('cfp-open');
        }
      });
      controls.addEventListener('focusout', function(e) {
        if (e.relatedTarget && !controls.contains(e.relatedTarget)) controls.classList.remove('cfp-open');
      });
    }
  });

  /* Keep the sticky controls below CONLER's fixed header. */
  onReady(function() {
    var row = root.querySelector('.work-filter-row');
    var header = document.querySelector('.navigation-01-header');
    function syncSticky() {
      if (!row || !header) return;
      var r = header.getBoundingClientRect();
      var s = getComputedStyle(header);
      var visible = r.bottom > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05;
      var top = visible ? Math.round(r.bottom) + 10 : 20;
      row.style.top = top + 'px';
      var natural = root.querySelector('.container').getBoundingClientRect().top + parseFloat(getComputedStyle(root.querySelector('.container')).paddingTop);
      row.classList.toggle('wg-stuck', natural < top - 0.5);
    }
    syncSticky();
    window.addEventListener('scroll', syncSticky, { passive: true });
    window.addEventListener('resize', syncSticky);
  });
})();
