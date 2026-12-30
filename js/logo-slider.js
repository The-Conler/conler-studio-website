(function () {
  function initLogoCardTicker(root) {
    var view = root.querySelector('[data-ticker-window]');
    var list = root.querySelector('[data-ticker-list]');
    var head = root.querySelector('[data-ticker-head]');
    var originals = Array.prototype.slice.call(list.querySelectorAll('[data-ticker-item]'));
    var speed = parseFloat(root.getAttribute('data-ticker-speed')) || 50; // px per second, leftward
    var offset = parseFloat(root.getAttribute('data-ticker-start')) || 0;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    var clones = [];
    var pitch = 0, setLength = 0, copies = 0;
    var inView = false, focused = false, drag = null, swallowClick = false;
    var frame = 0, last = 0, x = 0;

    function makeClone(item) {
      var clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.setAttribute('data-ticker-clone', '');
      clone.querySelector('[data-ticker-card]').setAttribute('tabindex', '-1');
      clones.push(clone);
      return clone;
    }
    function wrapped() {
      var m = offset % setLength;
      return m > 0 ? m - setLength : m; // (-setLength, 0]
    }
    function paint(value) {
      x = value;
      list.style.transform = 'translate3d(' + x + 'px,0,0)';
    }
    function measure() {
      var gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      pitch = originals[0].offsetWidth + gap;
      setLength = pitch * originals.length;
      // one set before the originals, enough after them to fill the window
      var needed = Math.ceil(window.innerWidth / setLength) + 3;
      if (needed > copies) {
        if (!copies) {
          var before = document.createDocumentFragment();
          originals.forEach(function (item) { before.appendChild(makeClone(item)); });
          list.insertBefore(before, originals[0]);
          copies = 2;
        }
        for (; copies < needed; copies++) {
          originals.forEach(function (item) { list.appendChild(makeClone(item)); });
        }
      }
      if (!focused) paint(wrapped());
    }
    function running() {
      return inView && !document.hidden && !reduced.matches && !focused && !drag;
    }
    function tick(time) {
      var delta = last ? Math.min(time - last, 64) : 0;
      last = time;
      offset -= delta / 1000 * speed;
      paint(wrapped());
      frame = requestAnimationFrame(tick);
    }
    function update() {
      if (running()) {
        if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    // Keyboard: a focused card stops the row and is brought fully into view
    function onFocusIn(event) {
      var card = event.target.closest('[data-ticker-card]');
      if (!card || !card.matches(':focus-visible')) return;
      focused = true;
      update();
      var index = originals.indexOf(card.parentNode);
      if (index < 0) return;
      var box = card.getBoundingClientRect();
      var frameBox = view.getBoundingClientRect();
      var inset = Math.max(20, head.getBoundingClientRect().left - frameBox.left);
      if (box.left < frameBox.left + inset || box.right > frameBox.right - 10) {
        paint(inset - setLength - index * pitch);
        offset = x;
      }
    }
    function onFocusOut(event) {
      if (list.contains(event.relatedTarget)) return;
      focused = false;
      update();
    }

    // Finger and pen dragging; the mouse does not drag, as in the reference
    function onPointerDown(event) {
      swallowClick = false;
      if (event.pointerType === 'mouse' || drag) return;
      drag = { id: event.pointerId, startX: event.clientX, lastX: event.clientX, moved: false };
      update();
    }
    function onPointerMove(event) {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(event.clientX - drag.startX) > 6) {
        drag.moved = true;
        view.setPointerCapture(drag.id);
      }
      if (drag.moved) {
        offset += event.clientX - drag.lastX;
        paint(wrapped());
      }
      drag.lastX = event.clientX;
    }
    function onPointerEnd(event) {
      if (!drag || event.pointerId !== drag.id) return;
      swallowClick = drag.moved;
      drag = null;
      update();
    }
    function onClick(event) {
      if (swallowClick) { event.preventDefault(); event.stopPropagation(); swallowClick = false; }
    }

    var handlers = [
      [list, 'focusin', onFocusIn],
      [list, 'focusout', onFocusOut],
      [view, 'pointerdown', onPointerDown],
      [view, 'pointermove', onPointerMove],
      [window, 'pointerup', onPointerEnd],
      [window, 'pointercancel', onPointerEnd],
      [view, 'click', onClick, true],
      [document, 'visibilitychange', update],
      [reduced, 'change', update],
      [window, 'resize', measure]
    ];
    handlers.forEach(function (h) { h[0].addEventListener(h[1], h[2], h[3]); });

    var resizer = new ResizeObserver(measure);
    resizer.observe(view);
    var watcher = new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      update();
    }, { rootMargin: '100px' });
    watcher.observe(view);
    measure();

    return function cleanupLogoCardTicker() {
      cancelAnimationFrame(frame);
      frame = 0;
      resizer.disconnect();
      watcher.disconnect();
      handlers.forEach(function (h) { h[0].removeEventListener(h[1], h[2], h[3]); });
      clones.forEach(function (c) { c.remove(); });
      clones = [];
      copies = 0;
      list.style.transform = '';
    };
  }

  var root = document.querySelector('[data-logo-card-ticker]');
  if (root) window.cleanupLogoCardTicker = initLogoCardTicker(root);
})();