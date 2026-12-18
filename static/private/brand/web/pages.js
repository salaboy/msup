// Renders the brand markdown files into the page shells.
// Each shell lists its sources in <body data-md="A.md B.md">; edit the .md,
// never the HTML. Needs http(s) — browsers block fetch() on file:// pages.
(function () {
  'use strict';

  var PAGES = [
    ['index.html', 'Index'],
    ['bio.html', 'Bio'],
    ['avatar.html', 'Avatar'],
    ['collection.html', 'Collection'],
    ['alignment.html', 'Alignment'],
    ['../symbols-calendar/', 'Calendar ↗'],
    ['../symbols-with-no-shadows/', 'Dictionary ↗']
  ];

  // Where each markdown file is rendered, so cross-links between the .md
  // files keep working as page links. `section` becomes the wrapper's id.
  var MD = {
    'INDEX.md':                    { page: 'index.html',      section: 'index' },
    'README.md':                   { page: 'index.html',      section: 'index' },
    'ALIGNMENT.md':                { page: 'alignment.html',  section: 'alignment' },
    'WEBSITE.md':                  { page: 'alignment.html',  section: 'website' },
    'BIO.md':                      { page: 'bio.html',        section: 'bio' },
    'BRAND-PRISM.md':              { page: 'bio.html',        section: 'prism' },
    'AVATAR.md':                   { page: 'avatar.html',     section: 'avatar' },
    'SYMBOLS-WITH-NO-SHADOWS.md':  { page: 'collection.html', section: 'collection' },
    'COLLECTIONS.md':              { page: 'collection.html', section: 'how-to' }
  };

  var here = location.pathname.split('/').pop() || 'index.html';
  var slugs = {};

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function slug(text) {
    var base = text.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
    var s = base, n = 1;
    while (slugs[s]) s = base + '-' + (++n);
    slugs[s] = 1;
    return s;
  }

  function rewrite(href) {
    if (!href || /^(https?:|mailto:|#)/.test(href)) return { href: href };
    var m = href.match(/^(?:\.\/)?([A-Z0-9-]+\.md)(#.*)?$/);
    if (m && MD[m[1]]) {
      var t = MD[m[1]];
      var hash = m[2] || ('#' + t.section);
      return { href: (t.page === here ? '' : t.page) + hash };
    }
    // Any other .md lives only in the private repo; it isn't published.
    if (/\.md(#.*)?$/.test(href)) return { repo: href };
    return { href: href };
  }

  marked.use({
    gfm: true,
    renderer: {
      heading: function (text, level) {
        var id = slug(text);
        return '<h' + level + ' id="' + id + '"><a class="hl" href="#' + id + '">' + text + '</a></h' + level + '>\n';
      },
      link: function (href, title, text) {
        var r = rewrite(href);
        if (r.repo) return '<span class="repo" title="Repo file: ' + esc(r.repo) + '">' + text + '</span>';
        var ext = /^https?:/.test(r.href);
        return '<a href="' + esc(r.href) + '"' + (title ? ' title="' + esc(title) + '"' : '') +
          (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + text + '</a>';
      },
      image: function (href, title, text) {
        return '<figure class="img"><img src="' + esc(href) + '" alt="' + esc(text) + '" data-src="' + esc(href) + '">' +
          (title ? '<figcaption>' + esc(title) + '</figcaption>' : '') + '</figure>';
      }
    }
  });

  function nav() {
    document.getElementById('nav').innerHTML =
      '<a class="mark" href="index.html">∑ ∞!</a>' +
      PAGES.map(function (p) {
        return '<a href="' + p[0] + '"' + (p[0] === here ? ' class="on"' : '') + '>' + p[1] + '</a>';
      }).join('');
  }

  function toc() {
    var hs = document.querySelectorAll('#content h2');
    if (hs.length < 3) return;
    document.getElementById('toc').innerHTML = '<b>On this page</b>' +
      [].map.call(hs, function (h) {
        return '<a href="#' + h.id + '">' + h.textContent + '</a>';
      }).join('');
  }

  function load(name) {
    return fetch(name, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
      return r.text();
    }).then(function (md) {
      md = md.replace(/<!--[\s\S]*?-->/g, '');
      var id = (MD[name] || {}).section || slug(name);
      return '<section class="md" id="' + id + '">' + marked.parse(md) +
        '<p class="src">Source: <code>brand/' + esc(name) + '</code></p></section>';
    });
  }

  nav();
  var files = (document.body.getAttribute('data-md') || '').split(/\s+/).filter(Boolean);
  Promise.all(files.map(load)).then(function (parts) {
    document.getElementById('content').innerHTML = parts.join('');
    // Missing images (e.g. the avatar photo before it's added) get a placeholder.
    [].forEach.call(document.querySelectorAll('#content img'), function (img) {
      img.addEventListener('error', function () {
        img.parentNode.outerHTML = '<div class="ph"><span>Image not added yet:<br><code>brand/' +
          esc(img.getAttribute('data-src')) + '</code></span></div>';
      });
    });
    toc();
    if (location.hash) {
      var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) el.scrollIntoView();
    }
  }).catch(function (e) {
    document.getElementById('content').innerHTML = '<div class="err"><b>Couldn\'t load the markdown.</b><br>' + esc(e.message) +
      (location.protocol === 'file:'
        ? '<br><br>Browsers block this on file:// pages. From the repo root run<br><code>python3 -m http.server</code><br>and open <code>http://localhost:8000/brand/' + esc(here) + '</code>'
        : '') + '</div>';
  });
})();
