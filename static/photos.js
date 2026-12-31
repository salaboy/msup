/* The photos of a show: touching one opens it full screen, in the same black
   room as the book, to go from one to the next in the order of the page.
   Without this script each is still a link to its file. */
(function () {
  'use strict';

  var dlg = document.getElementById('photo-viewer');
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-photos] a'));
  if (!dlg || !dlg.showModal || !links.length) return;

  var stage = dlg.querySelector('.book-stage');
  var prev = dlg.querySelector('[data-photo-prev]');
  var next = dlg.querySelector('[data-photo-next]');
  var counter = dlg.querySelector('.book-counter');
  var total = links.length;
  var at = -1;
  var opened = -1;

  links.forEach(function (link, i) {
    link.setAttribute('aria-haspopup', 'dialog');
    if (!link.querySelector('img').alt) link.setAttribute('aria-label', 'Photo ' + (i + 1) + ' of ' + total);
  });

  function show(i) {
    if (i < 0 || i >= total || i === at) return;
    at = i;
    prev.disabled = i === 0;
    next.disabled = i === total - 1;
    // A button that has just been switched off would swallow the arrow keys.
    if (document.activeElement && document.activeElement.disabled) dlg.focus();
    counter.textContent = 'Photo ' + (i + 1) + ' of ' + total;

    // The one on screen stays until the new one is ready to take its place.
    var img = new Image();
    img.className = 'photo-view';
    img.draggable = false;
    img.alt = links[i].querySelector('img').alt || 'Photo ' + (i + 1) + ' of ' + total;
    img.onload = img.onerror = function () {
      img.onload = img.onerror = null;
      if (at === i) stage.replaceChildren(img);
    };
    img.src = links[i].href;

    // The next two and the one before load ahead.
    [1, 2, -1].forEach(function (by) {
      if (links[i + by]) new Image().src = links[i + by].href;
    });
  }

  links.forEach(function (link, i) {
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab, as with any link
      e.preventDefault();
      stage.replaceChildren();
      at = -1;
      opened = i;
      dlg.showModal();
      show(i);
      if (window.gtag) gtag('event', 'photo_open', { photo: i + 1 });
    });
  });

  prev.addEventListener('click', function () { show(at - 1); });
  next.addEventListener('click', function () { show(at + 1); });

  dlg.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') show(at + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') show(at - 1);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(total - 1);
    else return;
    e.preventDefault();
  });

  // Swipe, or tap the left or right half, as in the book.
  var x0 = null, y0 = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    if (!e.isPrimary) { x0 = null; return; } // two fingers are zooming
    x0 = e.clientX; y0 = e.clientY;
  });
  stage.addEventListener('pointercancel', function () { x0 = null; });
  stage.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { show(at + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    var r = stage.getBoundingClientRect();
    show(at + (e.clientX < r.left + r.width / 2 ? -1 : 1));
  });

  // Closing leaves the page at the last photo seen, not at the one touched.
  dlg.addEventListener('close', function () {
    if (at !== opened && links[at]) links[at].focus();
  });
})();
