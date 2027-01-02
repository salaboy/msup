// The one menu for every private page. Brand pages fill their sticky
// <nav id="nav">; every other page (calendar, dictionary, OP-XY sheet, 4D)
// gets a plain bar at the top of <body>. That bar scrolls away so the page's
// own sticky toolbar can still pin to the top.
// Include with <script src="../brand/web/nav.js"></script>.
(function () {
  'use strict';

  // The design system lives on the public site: salaboy/msup, main branch,
  // static/ (style.css tokens, fonts/, logo.svg), served from the site root.
  var SITE = 'https://www.marylandsupreme.com/';

  var PAGES = [
    ['index.html', 'Index'],
    ['bio.html', 'Bio'],
    ['avatar.html', 'Avatar'],
    ['alignment.html', 'Alignment'],
    ['progress.html', 'Progress'],
    ['merch.html', 'Merch'],
    ['merch-editor.html', 'Merch editor'],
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

  var html = '<a class="mark" href="' + new URL('index.html', brand).href + '">' +
    '<img src="' + SITE + 'logo.svg" alt="∑ ∞! Maryland Supreme"></a>' +
    PAGES.map(function (p) {
      var u = new URL(p[0], brand);
      return '<a href="' + u.href + '"' + (norm(u.pathname) === path ? ' class="on"' : '') + '>' + p[1] + '</a>';
    }).join('');

  var own = document.getElementById('nav');
  if (own) { own.innerHTML = html; return; }

  // These pages don't load the site's style.css (it would restyle the apps),
  // so the bar uses the token values from it directly: --neutral-900 (bg),
  // --neutral-800 (surface), --neutral-50 (text) and --pink-500 (accent).
  var css = document.createElement('style');
  css.textContent =
    '@font-face{font-family:"General Sans";src:url("' + SITE + 'fonts/general-sans-variable.woff2") format("woff2");' +
    'font-weight:200 700;font-display:swap}' +
    '.msup-nav{display:flex;gap:2px;flex-wrap:wrap;align-items:center;padding:8px 28px;' +
    'background:#181719;border-bottom:1px solid rgb(239 241 245 / .16);flex:none}' +
    '.msup-nav a{font:600 12px/1 "General Sans",system-ui,sans-serif;text-transform:uppercase;letter-spacing:.04em;' +
    'padding:8px 10px;border-radius:6px;text-decoration:none;color:rgb(239 241 245 / .75)}' +
    '.msup-nav a:hover{background:#232224;color:#eff1f5}' +
    '.msup-nav a.on{background:#232224;color:#eff1f5;box-shadow:inset 0 -2px 0 #e95eb6}' +
    '.msup-nav a.mark{display:flex;padding:6px 10px;margin-right:10px}' +
    '.msup-nav a.mark:hover{background:none}' +
    '.msup-nav a.mark img{display:block;height:20px;width:auto}' +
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
