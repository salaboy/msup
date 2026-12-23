// The one menu for every private page. Brand pages fill their sticky
// <nav id="nav">; every other page (calendar, dictionary, OP-XY sheet, 4D)
// gets a plain bar at the top of <body>. That bar scrolls away so the page's
// own sticky toolbar can still pin to the top.
// Include with <script src="../brand/web/nav.js"></script>.
(function () {
  'use strict';

  var PAGES = [
    ['index.html', 'Index'],
    ['bio.html', 'Bio'],
    ['avatar.html', 'Avatar'],
    ['alignment.html', 'Alignment'],
    ['progress.html', 'Progress'],
    ['collection.html', 'Collection'],
    ['../symbols-calendar/', 'Calendar'],
    ['../symbols-with-no-shadows/', 'Dictionary']
  ];

  // Links are resolved against brand/, found from this script's own URL, so
  // they work under /private/ on the site and from the repo root locally.
  var me = document.currentScript || [].slice.call(document.scripts, -1)[0];
  var brand = new URL('../', me.src);

  function norm(u) {
    return u.replace(/[?#].*$/, '').replace(/\/index\.html$/, '/');
  }
  var path = norm(location.pathname);
  // Work pages belong to the Collection tab, Records to the Avatar tab, the
  // OP-XY sheet to the Dictionary.
  if (/\/brand\/work\.html$/.test(path)) path = norm(new URL('collection.html', brand).pathname);
  if (/\/brand\/records\.html$/.test(path)) path = norm(new URL('avatar.html', brand).pathname);
  if (/\/symbols-with-no-shadows\/[^/]+$/.test(path)) path = path.replace(/[^/]+$/, '');

  var html = '<a class="mark" href="' + new URL('index.html', brand).href + '">∑ ∞!</a>' +
    PAGES.map(function (p) {
      var u = new URL(p[0], brand);
      return '<a href="' + u.href + '"' + (norm(u.pathname) === path ? ' class="on"' : '') + '>' + p[1] + '</a>';
    }).join('');

  var own = document.getElementById('nav');
  if (own) { own.innerHTML = html; return; }

  var css = document.createElement('style');
  css.textContent =
    '.msup-nav{display:flex;gap:2px;flex-wrap:wrap;align-items:center;padding:8px 28px;' +
    'background:#0a0a0d;border-bottom:1px solid #242430;flex:none}' +
    '.msup-nav a{font:12.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:8px 10px;' +
    'border-radius:6px;text-decoration:none;color:#a7a7b4}' +
    '.msup-nav a:hover{background:#16161d;color:#e9e9ee}' +
    '.msup-nav a.on{background:#16161d;color:#e9e9ee;box-shadow:inset 0 -2px 0 #ff6fae}' +
    '.msup-nav a.mark{font-weight:600;font-size:15px;color:#ff6fae;margin-right:10px;letter-spacing:.04em}' +
    '@media (max-width:700px){.msup-nav{padding:6px 12px}}' +
    '@media print{.msup-nav{display:none}}';
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.className = 'msup-nav';
  bar.setAttribute('role', 'navigation');
  bar.innerHTML = html;
  document.body.insertBefore(bar, document.body.firstChild);

  // Full-height layouts (4D) subtract this so the page doesn't overflow.
  function h() { document.documentElement.style.setProperty('--msup-nav-h', bar.offsetHeight + 'px'); }
  h();
  window.addEventListener('resize', h);
})();
