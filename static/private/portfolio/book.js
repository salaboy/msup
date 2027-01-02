/* The book on the About page: the cover opens it full screen, to read like a
   printed book — two pages side by side, turned one leaf at a time — or one
   page at a time when the screen is too narrow for a spread. No scrolling.
   Pages are the JPEGs listed in the dialog's data-pages. */
(function () {
  'use strict';

  var FLIP_MS = 700;
  var still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  function setFace(el, src, n, total) {
    var img = el.querySelector('img');
    if (!src) {
      el.classList.add('is-blank');
      img.alt = '';
      return;
    }
    el.classList.remove('is-blank');
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = 'Page ' + n + ' of ' + total;
  }

  function Book(dlg) {
    var self = this;
    this.dlg = dlg;
    this.pages = JSON.parse(dlg.getAttribute('data-pages'));
    this.ratio = parseFloat(dlg.getAttribute('data-ratio')) || 0.7;
    this.stage = dlg.querySelector('.book-stage');
    this.el = dlg.querySelector('.book');
    this.left = dlg.querySelector('.book-page.is-left');
    this.right = dlg.querySelector('.book-page.is-right');
    this.leaf = dlg.querySelector('.book-leaf');
    this.front = dlg.querySelector('.book-leaf-front');
    this.back = dlg.querySelector('.book-leaf-back');
    this.prevBtn = dlg.querySelector('[data-book-prev]');
    this.nextBtn = dlg.querySelector('[data-book-next]');
    this.counter = dlg.querySelector('.book-counter');
    this.single = false;
    this.view = 0;
    this.done = null;

    this.prevBtn.addEventListener('click', function () { self.go(-1); });
    this.nextBtn.addEventListener('click', function () { self.go(1); });

    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') self.go(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') self.go(-1);
      else if (e.key === 'Home') self.jump(0);
      else if (e.key === 'End') self.jump(self.count() - 1);
      else return;
      e.preventDefault();
    });

    // Swipe to turn; a tap on the left or right half of the book turns back
    // or forward, like reaching for the corner of a page.
    var x0 = null, y0 = 0;
    this.stage.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      x0 = e.clientX; y0 = e.clientY;
    });
    this.stage.addEventListener('pointercancel', function () { x0 = null; });
    this.stage.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { self.go(dx < 0 ? 1 : -1); return; }
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
      var r = self.el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      self.go(e.clientX < r.left + r.width / 2 ? -1 : 1);
    });

    window.addEventListener('resize', function () { if (dlg.open) self.layout(); });
    dlg.addEventListener('close', function () { self.finish(); });
  }

  // A "view" is what is open in front of you: a spread, or a single page.
  Book.prototype.count = function () {
    var n = this.pages.length;
    return this.single ? n : Math.floor(n / 2) + 1;
  };

  // [left, right] page numbers for a view, 0 where there is no page: the
  // cover sits alone on the right, the back cover alone on the left.
  Book.prototype.at = function (v) {
    var n = this.pages.length;
    if (this.single) return [0, v + 1];
    var l = 2 * v, r = 2 * v + 1;
    return [l >= 1 && l <= n ? l : 0, r <= n ? r : 0];
  };

  Book.prototype.face = function (el, p) {
    setFace(el, p ? this.pages[p - 1] : null, p, this.pages.length);
  };

  Book.prototype.ui = function () {
    var self = this, pp = this.at(this.view), n = this.pages.length;
    this.el.classList.toggle('is-closed-front', !this.single && !pp[0]);
    this.el.classList.toggle('is-closed-back', !this.single && !pp[1]);
    this.prevBtn.disabled = this.view === 0;
    this.nextBtn.disabled = this.view === this.count() - 1;
    this.counter.textContent = pp[0] && pp[1]
      ? 'Pages ' + pp[0] + '–' + pp[1] + ' of ' + n
      : 'Page ' + (pp[0] || pp[1]) + ' of ' + n;
    // Fetch the next two views and the previous one, so a turn never
    // uncovers a page that is still loading.
    for (var d = -1; d <= 2; d++) {
      var v = this.view + d;
      if (!d || v < 0 || v >= this.count()) continue;
      this.at(v).forEach(function (p) { if (p) new Image().src = self.pages[p - 1]; });
    }
  };

  Book.prototype.render = function () {
    var pp = this.at(this.view);
    this.face(this.left, pp[0]);
    this.face(this.right, pp[1]);
    this.ui();
  };

  // Fit the book to the screen, as a spread when that does not make the
  // pages much smaller than showing them one at a time.
  Book.prototype.layout = function () {
    var cs = getComputedStyle(this.stage), r = this.ratio;
    var w = this.stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var h = this.stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var hSpread = Math.min(h, w / (2 * r)), hSingle = Math.min(h, w / r);
    var single = hSpread < hSingle * 0.75;
    if (single !== this.single) {
      this.finish();
      var pp = this.at(this.view), page = pp[0] || pp[1];
      this.single = single;
      this.view = single ? page - 1 : Math.floor(page / 2);
    }
    var ph = Math.max(0, Math.floor(single ? hSingle : hSpread));
    var pw = Math.floor(ph * r);
    this.el.classList.toggle('is-single', single);
    this.el.style.width = (single ? pw : 2 * pw) + 'px';
    this.el.style.height = ph + 'px';
    this.render();
  };

  Book.prototype.jump = function (v) {
    this.finish();
    this.view = Math.max(0, Math.min(v, this.count() - 1));
    this.render();
  };

  // Turn one leaf. In a spread the leaf carries the page you are leaving on
  // its front and the page you are turning to on its back, hinged at the
  // spine; on a single page it swings away (or back in) from the left edge.
  Book.prototype.go = function (dir) {
    this.finish();
    var to = this.view + dir;
    if (to < 0 || to >= this.count()) return;
    if (still && still.matches) { this.view = to; this.render(); return; }

    var self = this, leaf = this.leaf, fwd = dir > 0;
    var from = this.at(this.view), next = this.at(to);
    var start = 0, end, o0 = 1, o1 = 1;

    if (this.single) {
      this.face(this.front, fwd ? from[1] : next[1]);
      this.face(this.back, 0);
      if (fwd) this.face(this.right, next[1]);
      start = fwd ? 0 : -180; end = fwd ? -180 : 0;
      o0 = fwd ? 1 : 0; o1 = fwd ? 0 : 1;
    } else {
      this.face(this.front, fwd ? from[1] : from[0]);
      this.face(this.back, fwd ? next[0] : next[1]);
      if (fwd) this.face(this.right, next[1]); else this.face(this.left, next[0]);
      end = fwd ? -180 : 180;
    }

    leaf.className = 'book-leaf is-on ' + (fwd ? 'is-next' : 'is-prev');
    leaf.style.transition = 'none';
    leaf.style.transform = 'rotateY(' + start + 'deg)';
    leaf.style.opacity = o0;
    void leaf.offsetWidth;
    leaf.style.transition = '';
    leaf.style.transform = 'rotateY(' + end + 'deg)';
    leaf.style.opacity = o1;

    this.view = to;
    this.ui();
    this.done = function () {
      leaf.className = 'book-leaf';
      self.render();
    };
    this.timer = setTimeout(function () { self.finish(); }, FLIP_MS);
  };

  // Land a turn that is still in flight, so a quick second click turns the
  // next page instead of waiting for, or fighting with, the first.
  Book.prototype.finish = function () {
    if (!this.done) return;
    clearTimeout(this.timer);
    var done = this.done;
    this.done = null;
    done();
  };

  var books = {};
  document.addEventListener('click', function (e) {
    var opener = e.target.closest && e.target.closest('[data-book-open]');
    if (!opener) return;
    var dlg = document.getElementById(opener.getAttribute('data-book-open'));
    if (!dlg || !dlg.showModal) return;
    e.preventDefault();
    var bk = books[dlg.id] || (books[dlg.id] = new Book(dlg));
    dlg.showModal();
    bk.layout();
    if (window.gtag) gtag('event', 'book_open', { book: dlg.getAttribute('aria-label') });
  });
})();
