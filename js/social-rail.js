(function () {
  'use strict';
  if (window.__conlerSocialRail) return;
  window.__conlerSocialRail = true;

  // Resolve links from this script so they also work under the GitHub Pages subpath.
  var script = document.currentScript;
  var base = new URL('../', script ? script.src : document.baseURI);

  function mount() {
    if (document.querySelector('.conler-social-rail')) return;
    var rail = document.createElement('div');
    rail.className = 'conler-social-rail';
    rail.setAttribute('role', 'group');
    rail.setAttribute('aria-label', 'Contatti e social');
    rail.innerHTML = [
      "<a class=\"conler-social-rail__action\" href=\"https://wa.me/393501818209\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Scrivici su WhatsApp\"><svg viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.889-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.892 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.892-11.893A11.821 11.821 0 0 0 20.463 3.488\"/></svg><span class=\"conler-social-rail__sr\">WhatsApp</span></a>",
      "<a class=\"conler-social-rail__action\" href=\"https://www.instagram.com/conlerstudio/\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Seguici su Instagram\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" aria-hidden=\"true\"><rect x=\"2.5\" y=\"2.5\" width=\"19\" height=\"19\" rx=\"5.4\"/><circle cx=\"12\" cy=\"12\" r=\"4.3\"/><circle cx=\"17.6\" cy=\"6.4\" r=\"1.15\" fill=\"currentColor\" stroke=\"none\"/></svg><span class=\"conler-social-rail__sr\">Instagram</span></a>",
      "<a class=\"conler-social-rail__action\" href=\"get-in-touch.html\" data-social-rail-contact aria-haspopup=\"dialog\" aria-label=\"Contatto diretto — conlerstudio@gmail.com\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z\"/></svg><span class=\"conler-social-rail__sr\">Contatto diretto — conlerstudio@gmail.com</span></a>"
    ].join('');
    var contact = rail.querySelector('[data-social-rail-contact]');
    contact.setAttribute('href', new URL('get-in-touch.html', base).pathname);
    contact.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var modal = window.conlerContactModal;
      if (!modal || typeof modal.open !== 'function') return;
      e.preventDefault();
      modal.open(contact);
    });
    document.body.appendChild(rail);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
