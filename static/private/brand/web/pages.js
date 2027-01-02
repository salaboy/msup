// Renders the brand markdown files into the page shells.
// Each shell lists its sources in <body data-md="A.md B.md">; edit the .md,
// never the HTML. Needs http(s) — browsers block fetch() on file:// pages.
(function () {
  'use strict';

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
    'RECORDS.md':                  { page: 'records.html',    section: 'records' },
    'SHAPES-WITH-NO-SHADOWS.md':   { page: 'collection.html', section: 'collection' },
    'PROGRESS.md':                 { page: 'progress.html',   section: 'progress' },
    'MERCH.md':                    { page: 'merch.html',      section: 'merch' }
  };

  var here = location.pathname.split('/').pop() || 'index.html';
  var slugs = {};
  // Folder of the .md being rendered, relative to brand/. Links in an .md are
  // written relative to the file itself (so they also work on GitHub) and get
  // re-based onto the page here.
  var base = '';

  function resolve(href) {
    if (!base || /^(?:[a-z]+:|\/|#)/i.test(href)) return href;
    var out = [];
    (base + href).split('/').forEach(function (seg, i, all) {
      if (seg === '..' && out.length && out[out.length - 1] !== '..') out.pop();
      else if (seg !== '.' && !(seg === '' && i < all.length - 1)) out.push(seg);
    });
    return out.join('/');
  }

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
    href = resolve(href);
    // Course material (ABL/) is paid content and is never published: cite it, don't link it.
    if (/^(?:\.\.\/)+ABL\//.test(href)) {
      try { href = decodeURI(href); } catch (e) {}
      return { repo: href };
    }
    var w = href.match(/^(?:\.\/)?works\/([a-z0-9-]+)\.md(#.*)?$/);
    if (w) return { href: 'work.html?w=' + w[1] + (w[2] || '') };
    if (/\.(m4a|mp3|wav|ogg)$/i.test(href)) return { audio: href };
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
        if (r.audio) return '<span class="audio"><span class="lbl">' + text + '</span>' +
          '<audio controls preload="none" src="' + esc(r.audio) + '"></audio></span>';
        if (r.repo) return '<span class="repo" title="Repo file: ' + esc(r.repo) + '">' + text + '</span>';
        var ext = /^https?:/.test(r.href);
        return '<a href="' + esc(r.href) + '"' + (title ? ' title="' + esc(title) + '"' : '') +
          (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + text + '</a>';
      },
      image: function (href, title, text) {
        href = resolve(href);
        return '<figure class="img"><a href="' + esc(href) + '" target="_blank" title="Open full size">' +
          '<img src="' + esc(href) + '" alt="' + esc(text) + '" data-src="' + esc(href) + '"></a>' +
          (title ? '<figcaption>' + esc(title) + '</figcaption>' : '') + '</figure>';
      }
    }
  });

  function toc() {
    var hs = document.querySelectorAll('#content h2');
    if (hs.length < 3) return;
    document.getElementById('toc').innerHTML = '<b>On this page</b>' +
      [].map.call(hs, function (h) {
        return '<a href="#' + h.id + '">' + h.textContent + '</a>';
      }).join('');
  }

  // Pages with <body data-progress> count the task-list boxes under each h2
  // and show done/total next to the heading, plus a total under the h1.
  function progress() {
    if (!document.body.hasAttribute('data-progress')) return;
    function bar(done, total) {
      var pct = total ? Math.round(done * 100 / total) : 0;
      return '<span class="prog"><span class="bar"><i style="width:' + pct + '%"></i></span>' +
        done + '/' + total + '</span>';
    }
    var all = 0, allDone = 0;
    [].forEach.call(document.querySelectorAll('#content h2'), function (h) {
      var done = 0, total = 0;
      for (var el = h.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) {
        [].forEach.call(el.querySelectorAll('input[type=checkbox]'), function (c) {
          total++; if (c.checked) done++;
        });
      }
      if (!total) return;
      all += total; allDone += done;
      h.insertAdjacentHTML('beforeend', ' ' + bar(done, total));
    });
    var h1 = document.querySelector('#content h1');
    if (h1 && all) h1.insertAdjacentHTML('afterend',
      '<p class="prog-total">' + bar(allDone, all) + ' tasks done</p>');
  }

  function load(name) {
    return fetch(name, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
      return r.text();
    }).then(function (md) {
      md = md.replace(/<!--[\s\S]*?-->/g, '');
      var id = (MD[name] || {}).section || slug(name);
      base = name.indexOf('/') > -1 ? name.replace(/[^/]+$/, '') : '';
      var html = marked.parse(md);
      base = '';
      return '<section class="md" id="' + id + '">' + html +
        '<p class="src">Source: <code>brand/' + esc(name) + '</code></p></section>';
    });
  }

  var files = (document.body.getAttribute('data-md') || '').split(/\s+/).filter(Boolean);
  if (document.body.hasAttribute('data-work')) {
    var w = new URLSearchParams(location.search).get('w') || '';
    files = /^[a-z0-9-]+$/.test(w) ? ['works/' + w + '.md'] : ['works/(none).md'];
  }
  Promise.all(files.map(load)).then(function (parts) {
    document.getElementById('content').innerHTML = parts.join('');
    // Missing images (e.g. the avatar photo before it's added) get a placeholder.
    [].forEach.call(document.querySelectorAll('#content img'), function (img) {
      img.addEventListener('error', function () {
        img.closest('figure').outerHTML = '<div class="ph"><span>Image not added yet:<br><code>brand/' +
          esc(img.getAttribute('data-src')) + '</code></span></div>';
      });
    });
    progress();
    toc();
    var h1 = document.querySelector('#content h1');
    if (h1 && document.body.hasAttribute('data-work')) document.title = h1.textContent + ' · ∑ ∞! private';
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
