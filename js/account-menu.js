/* Account dropdown using the navigation01 flyout appearance and motion. */
(function () {
  'use strict';
  function init() {
    const header = document.querySelector('.navigation-01-header');
    const toggle = document.querySelector('[data-dropdown-toggle][aria-controls="account-menu"]');
    const menu = document.getElementById('account-menu');
    if (!header || !toggle || !menu) return;
    const nav = header.querySelector('.navigation-01');
    const inner = menu.querySelector('.account-menu__inner');
    const pill = menu.querySelector('.account-menu__pill');
    const items = [...menu.querySelectorAll('.account-menu__item')];
    let canSlide = false;
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    function resetPill() {
      canSlide = false;
      pill.classList.remove('is-visible');
    }
    function activate(item) {
      if (!isOpen()) return;
      let left = 0, top = 0;
      for (let node = item; node && node !== inner; node = node.offsetParent) {
        left += node.offsetLeft;
        top += node.offsetTop;
      }
      if (!canSlide) pill.classList.add('is-instant');
      pill.style.width = item.offsetWidth + 'px';
      pill.style.height = item.offsetHeight + 'px';
      pill.style.left = left + 'px';
      pill.style.transform = 'translate3d(0, ' + top + 'px, 0)';
      pill.classList.add('is-visible');
      if (!canSlide) {
        void pill.offsetHeight;
        pill.classList.remove('is-instant');
      }
      canSlide = true;
    }
    function closeMobileNav() {
      if (header.classList.contains('is-mobile-nav-open')) {
        const mobile = header.querySelector('.nav-menu-toggle');
        if (mobile) mobile.click();
      }
    }
    function setOpen(open, restoreFocus = false) {
      if (open && !isOpen()) {
        if (nav && !matchMedia('(max-width: 900px)').matches) nav.dispatchEvent(new PointerEvent('pointerleave'));
        closeMobileNav();
        resetPill();
      }
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      menu.inert = !open;
      menu.setAttribute('aria-hidden', String(!open));
      if (!open) {
        resetPill();
        if (restoreFocus) toggle.focus({ preventScroll: true });
      }
    }

    setOpen(false);
    toggle.addEventListener('click', event => {
      const open = !isOpen();
      setOpen(open);
      if (open && event.detail === 0) items[0].focus({ preventScroll: true });
    });
    toggle.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setOpen(true);
        (event.key === 'ArrowUp' ? items[items.length - 1] : items[0]).focus({ preventScroll: true });
      } else if (event.key === 'Tab' && !event.shiftKey && isOpen()) {
        event.preventDefault();
        items[0].focus({ preventScroll: true });
      }
    });

    items.forEach((item, index) => {
      item.addEventListener('pointerenter', () => activate(item));
      item.addEventListener('focusin', () => activate(item));
      item.addEventListener('keydown', event => {
        let next = -1;
        if (event.key === 'ArrowDown') next = (index + 1) % items.length;
        else if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = items.length - 1;
        else if (event.key === 'Tab' && event.shiftKey && index === 0) {
          event.preventDefault();
          setOpen(false, true);
          return;
        }
        if (next >= 0) {
          event.preventDefault();
          items[next].focus({ preventScroll: true });
        }
      });
    });
    inner.addEventListener('pointerleave', () => {
      pill.classList.remove('is-visible');
      canSlide = false;
    });
    menu.addEventListener('click', event => {
      if (event.target.closest('a[href]')) setOpen(false, true);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && isOpen()) {
        event.stopPropagation();
        setOpen(false, true);
      }
    }, true);
    document.addEventListener('pointerdown', event => {
      if (!isOpen()) return;
      if (menu.contains(event.target) || toggle.contains(event.target)) return;
      setOpen(false);
    });
    document.addEventListener('focusin', event => {
      if (!isOpen()) return;
      if (menu.contains(event.target) || toggle.contains(event.target)) return;
      setOpen(false);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
