/* app.js — the term table, filters and the detail drawer. board.html loads it
 * too, with <body data-view="board">: same filters and drawer, a card board in
 * place of the table, and no Combine or Provoke tabs. */

(function () {
  var S = window.SWNS;
  var BOARD = document.body.dataset.view === 'board';
  var T = S.terms;
  var byId = {};
  T.forEach(function (t) { byId[t.id] = t; });

  var GROUP = {};
  S.groups.forEach(function (g) { GROUP[g.id] = g; });
  GROUP.core = { id: 'core', label: 'The collection', color: '#ece8df', blurb: '' };

  /* Canonical group order, so sorting by group follows 00-core.js rather than
   * the alphabet. */
  var GORDER = {};
  S.groups.forEach(function (g, i) { GORDER[g.id] = i; });

  /* The thesis node is never a table row; the page header is static HTML. */
  var COLLECTION = 'collection';
  function listable(t) { return t.id !== COLLECTION; }

  /* ---------- adjacency, paths, bridges ---------- */

  /* `related` is declared per-term and one-directional in the data; the graph it
   * describes is undirected, so both ends are recorded here. Ids that don't
   * resolve are dropped, as are self-links. */
  var ADJ = (function () {
    var a = {}, terms = T.filter(listable);
    terms.forEach(function (t) { a[t.id] = {}; });
    terms.forEach(function (t) {
      (t.related || []).forEach(function (r) {
        if (r === t.id || !a[r]) return;
        a[t.id][r] = 1;
        a[r][t.id] = 1;
      });
    });
    return a;
  })();

  function neighbours(id) { return Object.keys(ADJ[id] || {}); }

  /* Plain BFS. 78 nodes, 213 edges, diameter 6 — no caching needed. Returns the
   * id chain including both ends, or null if the two are not connected (they
   * always are today, but a future edit to `related` could isolate one). */
  function shortestPath(from, to) {
    if (from === to) return [from];
    var prev = {}, seen = {}, queue = [from];
    seen[from] = 1;
    while (queue.length) {
      var cur = queue.shift();
      var ns = neighbours(cur);
      for (var i = 0; i < ns.length; i++) {
        var n = ns[i];
        if (seen[n]) continue;
        seen[n] = 1;
        prev[n] = cur;
        if (n === to) {
          var path = [to], c = to;
          while (c !== from) { c = prev[c]; path.unshift(c); }
          return path;
        }
        queue.push(n);
      }
    }
    return null;
  }

  /* Terms adjacent to two or more of the picks. These are the real find: 80% of
   * triples have no direct edge between any pair, but 64% have a bridge. */
  function bridgesFor(ids) {
    return T.filter(listable).filter(function (t) {
      if (ids.indexOf(t.id) >= 0) return false;
      var hits = 0;
      ids.forEach(function (x) { if (ADJ[t.id] && ADJ[t.id][x]) hits++; });
      return hits >= 2;
    });
  }

  var state = {
    tab: 'dict',       // dict | combine | provoke
    picks: [],         // combine: up to 3 term ids
    deck: 'all',       // provoke: all | distant | mechanism
    card: null,        // provoke: the card currently dealt
    q: '',
    groups: {},        // empty = all
    tier: 'all',       // all | reel
    use: 'all',
    line: 'all',
    todoOnly: false,
    selected: null,
    sort: { key: 'group', dir: 1 }
  };

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------- filtering ---------- */

  function matches(t) {
    var gkeys = Object.keys(state.groups);
    if (gkeys.length && !state.groups[t.group]) return false;
    if (state.tier === 'reel' && t.tier !== 'reel') return false;
    if (state.use !== 'all' && (t.use || []).indexOf(state.use) < 0) return false;
    if (state.line !== 'all' && (t.lines || []).indexOf(state.line) < 0) return false;
    if (state.todoOnly && t.status === 'done') return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var hay = [t.label, t.gloss, t.notes, t.group, t.kind]
        .concat((t.phrases || []).map(function (p) { return p.text + ' ' + p.source; }))
        .concat((t.refs || []).map(function (r) { return r.label; }))
        .join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }

  function visible() { return T.filter(listable).filter(matches); }

  function applyFilters() {
    var vis = visible();
    var total = T.filter(listable).length;
    $('#count').textContent = vis.length + ' / ' + total + ' terms';
    if (BOARD) renderBoard(vis); else renderTable(vis);
  }

  /* ---------- the table ---------- */

  var COLS = [
    { key: 'term',   label: 'Term',       cls: 'c-term',   sort: true },
    { key: 'group',  label: 'Group',      cls: 'c-group',  sort: true },
    { key: null,     label: 'Gloss',      cls: 'c-gloss',  sort: false },
    { key: null,     label: 'Supports',   cls: 'c-lines',  sort: false },
    { key: null,     label: 'References', cls: 'c-refs',   sort: false }
  ];

  function sorted(vis) {
    var k = state.sort.key, d = state.sort.dir;
    return vis.slice().sort(function (a, b) {
      var r = 0;
      if (k === 'term') r = a.label.localeCompare(b.label);
      else if (k === 'group') r = (GORDER[a.group] - GORDER[b.group]) || a.label.localeCompare(b.label);
      return r * d;
    });
  }

  function renderTable(vis) {
    var wrap = $('#tablewrap');
    if (!vis.length) {
      wrap.innerHTML = '<p class="empty">Nothing matches those filters.</p>';
      return;
    }

    var h = ['<table class="dict"><thead><tr>'];
    COLS.forEach(function (c) {
      var on = c.sort && state.sort.key === c.key;
      h.push('<th class="' + c.cls + (c.sort ? ' sortable' : '') + '"' +
        (c.sort ? ' data-sort="' + c.key + '" tabindex="0" role="button"' : '') +
        (on ? ' aria-sort="' + (state.sort.dir > 0 ? 'ascending' : 'descending') + '"' : '') +
        '>' + esc(c.label) +
        (c.sort ? '<span class="ar">' + (on && state.sort.dir < 0 ? '▾' : '▴') + '</span>' : '') +
        '</th>');
    });
    h.push('</tr></thead><tbody>');

    sorted(vis).forEach(function (t) {
      var g = GROUP[t.group];
      h.push('<tr data-goto="' + t.id + '" style="--gc:' + g.color + '"' +
        (t.id === state.selected ? ' class="is-sel"' : '') + '>');

      h.push('<td class="c-term"><span class="tm"><strong>' + esc(t.label) + '</strong>' +
        (t.tier === 'reel' ? '<span class="reelmark">REEL</span>' : '') + '</span></td>');

      h.push('<td class="c-group"><span class="gtag"><i></i>' + esc(g.label) + '</span></td>');

      h.push('<td class="c-gloss">' + esc(t.gloss) + '</td>');

      h.push('<td class="c-lines">' + (t.lines || []).map(function (l) {
        return '<span class="mini-chip">' + esc(S.lines[l].label) + '</span>';
      }).join('') + '</td>');

      /* Reference links are live: clicking one must open the source, not the
       * row, so the row handler skips clicks that land on an anchor. */
      h.push('<td class="c-refs">' + ((t.refs || []).length
        ? t.refs.map(function (r) {
            return r.url
              ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label) + '</a>'
              : '<span class="refcount">' + esc(r.label) + '</span>';
          }).join('<span class="refcount"> · </span>')
        : '<span class="refcount">—</span>') + '</td>');

      h.push('</tr>');
    });

    h.push('</tbody></table>');
    wrap.innerHTML = h.join('');
  }

  /* ---------- the board ---------- */

  /* The card image is the term's first picture: a local Commons file, a
   * hotlinked thumb, or a drawn plate. Text-only references have no picture,
   * so those terms get a type-only card. */
  /* Every picture a term has — local Commons file, hotlinked thumb or drawn
   * plate — as card art. Text-only references have no picture and no card. */
  function cardArts(t) {
    return visualsFor(t.id).map(function (v) {
      if (v.kind === 'img') {
        return '<div class="bc-art"><img data-src="imgs/' + esc(v.file) + '" alt="' + esc(v.caption) + '"></div>';
      }
      if (v.kind === 'svg') return '<div class="bc-art bc-plate">' + v.svg + '</div>';
      if (v.thumb) {
        return '<div class="bc-art"><img data-src="' + esc(cardThumb(v.thumb)) + '" alt="' + esc(v.caption) +
          '" referrerpolicy="no-referrer"></div>';
      }
      return '';
    }).filter(Boolean);
  }

  /* A board asks for dozens of pictures at once, and upload.wikimedia.org
   * answers a burst of full-size originals with 429. Its scaled thumbnails are
   * the hotlink path it caches, so cards ask for those. */
  function cardThumb(u) {
    var m = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^\/]+\/)(?!thumb\/)([0-9a-f]\/[0-9a-f]{2}\/([^\/?#]+))(?:[?#].*)?$/.exec(u || '');
    if (!m) return u;
    return m[1] + 'thumb/' + m[2] + '/500px-' + m[3] + (/\.svg$/i.test(m[3]) ? '.png' : '');
  }

  function renderBoard(vis) {
    var wrap = $('#tablewrap');
    if (!vis.length) {
      wrap.innerHTML = '<p class="empty">Nothing matches those filters.</p>';
      return;
    }
    var h = ['<div class="board">'];
    /* One card per picture. A term with several is numbered — "M. C. Escher 2"
     * is its second picture, in drawer order. A term with none still gets a
     * type-only card so the filters never hide it. */
    sorted(vis).forEach(function (t) {
      var g = GROUP[t.group];
      var arts = cardArts(t);
      (arts.length ? arts : ['']).forEach(function (art, i) {
        var name = t.label + (arts.length > 1 ? ' ' + (i + 1) : '');
        h.push('<article class="bcard' + (art ? '' : ' bc-text') + (t.id === state.selected ? ' is-sel' : '') +
          '" data-goto="' + t.id + '" style="--gc:' + g.color + '" tabindex="0" role="button" aria-label="' +
          esc(name) + '">' + art +
          '<div class="bc-body">' +
          '<span class="gtag"><i></i>' + esc(g.label) + '</span>' +
          '<h3>' + esc(name) + '</h3>' +
          '</div></article>');
      });
    });
    h.push('</div>');
    wrap.innerHTML = h.join('');
    $('#count').textContent += ' · ' + wrap.querySelectorAll('.bcard').length + ' cards';
    queueArt(wrap);
  }

  /* Even thumbnails get a 429 when fifty arrive at once, so card pictures load
   * only as they near the viewport, a few at a time, and a failure is retried
   * with a back-off before the card gives up and goes type-only. */
  var ART_MAX = 4, artBusy = 0, artQueue = [], artSeen = null;

  function queueArt(root) {
    var imgs = Array.prototype.slice.call(root.querySelectorAll('.bc-art img[data-src]'));
    artQueue = [];
    if (artSeen) artSeen.disconnect();
    if (!('IntersectionObserver' in window)) { imgs.forEach(function (i) { artQueue.push(i); }); pumpArt(); return; }
    artSeen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        artSeen.unobserve(e.target);
        artQueue.push(e.target);
      });
      pumpArt();
    }, { rootMargin: '800px 0px' });
    imgs.forEach(function (i) { artSeen.observe(i); });
  }

  function pumpArt() {
    while (artBusy < ART_MAX && artQueue.length) {
      var img = artQueue.shift();
      if (!img.isConnected || !img.dataset.src) continue;
      artBusy++;
      loadArt(img);
    }
  }

  function loadArt(img) {
    var tries = Number(img.dataset.tries || 0);
    img.onload = function () { img.removeAttribute('data-src'); artBusy--; pumpArt(); };
    img.onerror = function () {
      artBusy--;
      if (tries < 3 && img.isConnected) {
        img.dataset.tries = tries + 1;
        setTimeout(function () { artQueue.push(img); pumpArt(); }, 1500 * Math.pow(2, tries));
      } else {
        var art = img.closest('.bc-art');
        if (art) { art.parentNode.classList.add('bc-text'); art.remove(); }
      }
      pumpArt();
    };
    img.src = img.dataset.src + (tries ? (img.dataset.src.indexOf('?') < 0 ? '?' : '&') + 'r=' + tries : '');
  }

  /* ---------- detail drawer ---------- */

  function chips(t) {
    var out = [];
    (t.lines || []).forEach(function (l) {
      out.push('<span class="chip chip-line" data-line="' + l + '">' + esc(S.lines[l].label) + '</span>');
    });
    (t.use || []).forEach(function (u) {
      out.push('<span class="chip chip-use">' + esc(S.uses[u]) + '</span>');
    });
    return out.join('');
  }

  /* Records from Daniel's shelf related to the term. Covers are hotlinked. */
  function renderShelf(t) {
    var rs = (S.shelf && S.shelf[t.id]) || [];
    if (!rs.length) return '';
    var h = ['<h4 class="shelf-h">From the shelf</h4><div class="shelf">'];
    rs.forEach(function (r) {
      var art = r.cover
        ? '<img src="' + esc(r.cover) + '" alt="' + esc(r.artist + ' — ' + r.title) + '" loading="lazy" referrerpolicy="no-referrer">'
        : '<span class="noart">' + esc(r.title) + '</span>';
      h.push('<figure class="rec">' +
        '<a href="' + esc(r.discogs || '#') + '" target="_blank" rel="noopener" title="Open on Discogs">' + art + '</a>' +
        '<figcaption><b>' + esc(r.title) + '</b><i>' + esc(r.artist) + ' · ' + r.year + '</i>' + esc(r.why) +
        '<span class="cred">' + (r.cover ? 'Cover in copyright — loaded from ' +
          (/wikipedia/.test(r.coverFrom || '') ? 'Wikipedia' : /apple\.com/.test(r.coverFrom || '') ? 'the iTunes Store' : 'the Cover Art Archive') + ', not stored here'
          : 'No cover found') + '</span>' +
        '</figcaption></figure>');
    });
    h.push('</div>');
    return h.join('');
  }

  function visualsFor(id) {
    return (S.visuals && S.visuals[id]) || [];
  }

  function hostOf(u) {
    var h = (/^https?:\/\/([^\/?#]+)/.exec(u || '') || [])[1] || '';
    return /wiki(media|pedia)\.org$/.test(h) ? 'Wikipedia' : h.replace(/^www\./, '');
  }

  function renderVisuals(t) {
    var vs = visualsFor(t.id);
    if (!vs.length) return '';
    var h = ['<div class="vizrow' + (vs.length === 1 ? ' one' : '') + '">'];
    vs.forEach(function (v) {
      if (v.kind === 'svg') {
        h.push('<figure class="viz viz-plate">' + v.svg +
          '<figcaption>' + esc(v.caption) +
          '<span class="cred">Diagram drawn for this dictionary</span></figcaption></figure>');
      } else if (v.kind === 'img') {
        h.push('<figure class="viz">' +
          '<a href="' + esc(v.page || '#') + '" target="_blank" rel="noopener" title="Open on Wikimedia Commons">' +
          '<img src="imgs/' + esc(v.file) + '" alt="' + esc(v.caption) + '" loading="lazy">' +
          '</a><figcaption>' + esc(v.caption) +
          '<span class="cred">' + esc(v.credit) + ' · ' + esc(v.license) + '</span>' +
          '</figcaption></figure>');
      } else if (v.thumb) {
        h.push('<figure class="viz viz-remote">' +
          '<a href="' + esc(v.url) + '" target="_blank" rel="noopener" title="Open the reference">' +
          '<img src="' + esc(v.thumb) + '" alt="' + esc(v.caption) + '" loading="lazy" referrerpolicy="no-referrer">' +
          '</a><figcaption>' + esc(v.caption) +
          '<span class="cred">Linked from ' + esc(hostOf(v.url || v.thumb)) + ', not stored here</span>' +
          '</figcaption></figure>');
      } else {
        h.push('<a class="viz viz-link" href="' + esc(v.url) + '" target="_blank" rel="noopener">' +
          '<span class="vl-mark">↗</span>' +
          '<span class="vl-cap">' + esc(v.caption) + '</span>' +
          '<span class="cred">In copyright — reference only, not reproduced</span></a>');
      }
    });
    h.push('</div>');
    return h.join('');
  }

  /* Always rendered, for every term: the bridge from this term back to the
   * collection description. `lines` is the baseline every term already carries;
   * `mechanism` and `tie` are optional and render above it when a term has them. */
  function renderTieback(t, color) {
    var h = ['<div class="tieback" style="--gc:' + color + '">',
             '<h3>How this ties back</h3>'];

    var m = t.mechanism && S.mechanisms[t.mechanism];
    if (m) h.push('<p class="tb-mech">◆ ' + esc(m.label) + '</p>');
    if (t.tie) h.push('<p class="tb-tie">' + esc(t.tie) + '</p>');

    (t.lines || []).forEach(function (l) {
      var ln = S.lines[l];
      if (!ln) return;
      h.push('<div class="tb-line"><b>' + esc(l) + ' · ' + esc(ln.label) + '</b>' +
        '<span>' + esc(ln.text) + '</span></div>');
    });

    h.push('</div>');
    return h.join('');
  }

  function showTerm(id) {
    var t = byId[id];
    if (!t) return;
    state.selected = id;
    var g = GROUP[t.group];
    var h = [];

    h.push('<div class="pan-head" style="--gc:' + g.color + '">');
    h.push('<button class="pclose" id="pclose" title="Close (esc)" aria-label="Close">✕</button>');
    h.push('<div class="pan-group">' + esc(g.label) + (t.tier === 'reel' ? ' · <span class="reel">reel-safe</span>' : '') + '</div>');
    h.push('<h2>' + esc(t.label) + '</h2>');
    h.push('<p class="gloss">' + esc(t.gloss) + '</p>');
    h.push('<div class="chips">' + chips(t) + '</div>');
    h.push('<div class="cmb-actions" style="margin:12px 0 0">' +
      '<button class="mini" data-addcombine="' + t.id + '">+ add to combine</button></div>');
    h.push('</div>');

    h.push('<div class="pan-body">');
    h.push(renderTieback(t, g.color));
    h.push(renderVisuals(t));
    h.push(renderShelf(t));
    t.notes.split('\n\n').forEach(function (p) { h.push('<p>' + esc(p) + '</p>'); });

    if ((t.phrases || []).length) {
      h.push('<h3>Phrases to borrow</h3><ul class="phrases">');
      t.phrases.forEach(function (p) {
        h.push('<li><q>' + esc(p.text) + '</q><span class="src">' + esc(p.source) + '</span></li>');
      });
      h.push('</ul>');
    }

    if ((t.refs || []).length) {
      h.push('<h3>References</h3><ul class="refs">');
      t.refs.forEach(function (r) {
        h.push('<li>' + (r.url
          ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label) + '</a>'
          : esc(r.label)) + '</li>');
      });
      h.push('</ul>');
    }

    var rel = (t.related || []).filter(function (r) { return byId[r] && r !== COLLECTION; });
    if (rel.length) {
      h.push('<h3>Connected</h3><div class="rel">');
      rel.forEach(function (r) {
        var o = byId[r];
        h.push('<button class="relbtn" data-goto="' + r + '" style="--gc:' +
          GROUP[o.group].color + '">' + esc(o.label) + '</button>');
      });
      h.push('</div>');
    }

    if (t.priority) {
      h.push('<p class="prio">Research queue: position ' + t.priority + '</p>');
    }
    h.push('</div>');

    var p = $('#panel');
    p.innerHTML = h.join('');
    p.hidden = false;
    p.scrollTop = 0;
    document.querySelector('main').classList.add('has-panel');
    lockScroll(true);

    markSelectedRow();
  }

  /* The sticky table header and the sticky drawer both sit directly below the
   * controls, whose height changes when the toolbar wraps. Measure it rather
   * than hard-coding a number that is wrong at two breakpoints. */
  function measureControls() {
    var c = document.querySelector('.controls');
    if (c) document.documentElement.style.setProperty('--ctrl-h', c.offsetHeight + 'px');
    /* A rotate or resize out of the overlay breakpoint must not leave the body
     * pinned by a lock that no longer has an overlay to justify it. */
    if (scrollLock !== null && !isNarrow()) lockScroll(false);
  }

  function isNarrow() {
    return window.matchMedia && window.matchMedia('(max-width:860px)').matches;
  }

  /* iOS Safari ignores overflow:hidden on body, so the only reliable lock is to
   * fix the body at a negative offset and put the scroll back on release.
   * Without it, dragging the full-screen drawer scrolls the page behind it. */
  var scrollLock = null;

  function lockScroll(on) {
    if (on) {
      if (scrollLock !== null || !isNarrow()) return;
      scrollLock = window.pageYOffset || document.documentElement.scrollTop || 0;
      document.body.style.top = (-scrollLock) + 'px';
      document.body.classList.add('locked');
    } else {
      if (scrollLock === null) return;
      var y = scrollLock;
      scrollLock = null;
      document.body.classList.remove('locked');
      document.body.style.top = '';
      window.scrollTo(0, y);
    }
  }

  function markSelectedRow() {
    $$('.dict tbody tr, .bcard').forEach(function (tr) {
      tr.classList.toggle('is-sel', tr.dataset.goto === state.selected);
    });
  }

  function closePanel() {
    state.selected = null;
    var p = $('#panel');
    p.hidden = true;
    p.innerHTML = '';
    document.querySelector('main').classList.remove('has-panel');
    lockScroll(false);
    markSelectedRow();
    if (location.hash) history.pushState('', document.title, location.pathname + location.search);
  }

  /* ---------- deep links ---------- */

  function hashId() {
    return decodeURIComponent((location.hash || '').replace(/^#/, ''));
  }

  function syncFromHash() {
    var id = hashId();

    /* `#combine` and `#combine=a,b,c` select the tab and restore the picks, so
     * a brainstorm is linkable. Anything else is a term id. */
    if (!BOARD && id === 'provoke') { setTab('provoke', true); return; }

    if (!BOARD && (id === 'combine' || id.indexOf('combine=') === 0)) {
      if (id.indexOf('=') > 0) {
        state.picks = id.slice(id.indexOf('=') + 1).split(',')
          .filter(function (x) { return byId[x] && x !== COLLECTION; })
          .slice(0, 3);
      }
      setTab('combine', true);
      return;
    }

    if (!BOARD && state.tab !== 'dict') setTab('dict', true);

    if (id && byId[id] && id !== COLLECTION) {
      if (id !== state.selected) showTerm(id);
    } else if (state.selected) {
      state.selected = null;
      $('#panel').hidden = true;
      $('#panel').innerHTML = '';
      document.querySelector('main').classList.remove('has-panel');
      lockScroll(false);
      markSelectedRow();
    }
  }

  function goTo(id) {
    if (!byId[id]) return;
    /* From the Combine tab a term click is a lookup, not a navigation: show the
     * drawer without leaving the tab or clobbering the combine hash. */
    if (state.tab !== 'dict') { showTerm(id); return; }
    /* Render now rather than waiting for the hashchange the next line triggers —
     * that event fires a tick late, which shows as a visible lag on click.
     * syncFromHash then no-ops, because state.selected already matches. */
    showTerm(id);
    if (hashId() !== id) location.hash = id;
  }

  /* ---------- combine ---------- */

  var LS_KEY = 'swns.combos.v1';
  var lsBroken = false;

  /* Private windows and blocked site-data throw on access, not just on write,
   * so every call is guarded and the tab degrades to session-only. */
  function lsGet() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      var v = raw ? JSON.parse(raw) : [];
      return Object.prototype.toString.call(v) === '[object Array]' ? v : [];
    } catch (e) { lsBroken = true; return []; }
  }

  function lsSet(v) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(v)); return true; }
    catch (e) { lsBroken = true; return false; }
  }

  var localCombos = lsGet();

  function committedCombos() {
    var c = S.combos;
    return Object.prototype.toString.call(c) === '[object Array]' ? c : [];
  }

  /* Committed combos win: once an exported file has been dropped into data/,
   * the browser's copy of the same combo is redundant and is dropped. */
  function allCombos() {
    var committed = committedCombos().map(function (c) {
      return { id: c.id, kind: c.kind || 'combo', deck: c.deck || '',
               terms: c.terms || [], note: c.note || '',
               saved: c.saved || '', locked: true };
    });
    var ids = {};
    committed.forEach(function (c) { ids[c.id] = 1; });
    var mine = localCombos.filter(function (c) { return !ids[c.id]; });
    return committed.concat(mine);
  }

  function comboTitle(ids) {
    return ids.map(function (i) { return byId[i] ? byId[i].label : i; }).join(' · ');
  }

  function pickedTerms() {
    return state.picks.filter(function (i) { return byId[i]; });
  }

  function renderSlots() {
    var h = [];
    for (var i = 0; i < 3; i++) {
      var id = state.picks[i], t = id && byId[id];
      if (t) {
        var g = GROUP[t.group];
        h.push('<div class="slot" style="--gc:' + g.color + '">' +
          '<button class="sx" data-unpick="' + i + '" title="Remove" aria-label="Remove">✕</button>' +
          '<span class="sn">Term ' + (i + 1) + '</span>' +
          '<strong>' + esc(t.label) + '</strong>' +
          '<span class="sg">' + esc(g.label) + '</span></div>');
      } else {
        h.push('<div class="slot empty-slot">' +
          '<span class="sn">Term ' + (i + 1) + '</span>' +
          '<select data-pick="' + i + '"><option value="">Choose a term…</option>' +
          S.groups.map(function (gr) {
            var inG = T.filter(listable).filter(function (x) { return x.group === gr.id; })
              .sort(function (a, b) { return a.label.localeCompare(b.label); });
            if (!inG.length) return '';
            return '<optgroup label="' + esc(gr.label) + '">' +
              inG.map(function (x) {
                return '<option value="' + x.id + '"' +
                  (state.picks.indexOf(x.id) >= 0 ? ' disabled' : '') + '>' +
                  esc(x.label) + '</option>';
              }).join('') + '</optgroup>';
          }).join('') + '</select></div>');
      }
    }
    $('#slots').innerHTML = h.join('');
  }

  function hopBtn(id, picks, bridgeIds) {
    var t = byId[id];
    if (!t) return '';
    var cls = 'hop';
    if (picks.indexOf(id) >= 0) cls += ' is-pick';
    else if (bridgeIds.indexOf(id) >= 0) cls += ' is-bridge';
    return '<button class="' + cls + '" data-goto="' + id + '" style="--gc:' +
      GROUP[t.group].color + '">' + esc(t.label) + '</button>';
  }

  function renderCombine() {
    renderSlots();
    var picks = pickedTerms();
    var box = $('#cmb-res');

    if (picks.length < 2) {
      box.innerHTML = '<p class="nothing">Pick at least two terms to see how they connect.</p>';
      renderSaved();
      return;
    }

    var bridges = bridgesFor(picks);
    var bridgeIds = bridges.map(function (t) { return t.id; });
    var h = [];

    /* Paths, one per pair. */
    h.push('<h3>How these connect</h3><div class="paths">');
    for (var i = 0; i < picks.length; i++) {
      for (var j = i + 1; j < picks.length; j++) {
        var a = picks[i], b = picks[j];
        var path = shortestPath(a, b);
        h.push('<div class="path"><div class="plabel">' +
          esc(byId[a].label) + ' → ' + esc(byId[b].label) +
          (path && path.length === 2 ? ' <span class="direct">· directly connected</span>' : '') +
          '</div><div class="chain">');
        if (!path) {
          h.push('<span class="nothing">No path between these two.</span>');
        } else {
          path.forEach(function (id, k) {
            if (k) h.push('<span class="arrow">→</span>');
            h.push(hopBtn(id, state.picks, bridgeIds));
          });
        }
        h.push('</div></div>');
      }
    }
    h.push('</div>');

    /* Bridges. */
    h.push('<h3>Bridge terms <span class="smeta">connected to two or more of your picks</span></h3>');
    h.push(bridges.length
      ? '<div class="bridgerow">' + bridges.map(function (t) {
          return hopBtn(t.id, state.picks, bridgeIds);
        }).join('') + '</div>'
      : '<p class="nothing">None — nothing in the dictionary touches two of these.</p>');

    /* Shared description lines: all picks first, then any pair. */
    var sets = picks.map(function (id) { return byId[id].lines || []; });
    var all = Object.keys(S.lines).filter(function (l) {
      return sets.every(function (s) { return s.indexOf(l) >= 0; });
    });
    var some = Object.keys(S.lines).filter(function (l) {
      if (all.indexOf(l) >= 0) return false;
      return sets.filter(function (s) { return s.indexOf(l) >= 0; }).length >= 2;
    });
    h.push('<h3>What they share</h3>');
    if (!all.length && !some.length) {
      h.push('<p class="nothing">No description line in common — which may be the interesting part.</p>');
    } else {
      h.push('<div class="shared">');
      all.forEach(function (l) {
        h.push('<span class="chip">all three · ' + esc(S.lines[l].label) + '</span>');
      });
      some.forEach(function (l) {
        h.push('<span class="mini-chip">two of them · ' + esc(S.lines[l].label) + '</span>');
      });
      h.push('</div>');
    }

    /* Pooled phrases. */
    var phrases = [];
    picks.forEach(function (id) {
      (byId[id].phrases || []).forEach(function (p) {
        phrases.push({ t: byId[id], p: p });
      });
    });
    h.push('<h3>Phrases in play <span class="smeta">' + phrases.length + '</span></h3>');
    h.push(phrases.length
      ? '<ul class="phrases">' + phrases.map(function (x) {
          return '<li><q>' + esc(x.p.text) + '</q><span class="src">' +
            esc(x.t.label) + ' — ' + esc(x.p.source) + '</span></li>';
        }).join('') + '</ul>'
      : '<p class="nothing">None of these terms has a phrase yet.</p>');

    /* Pooled references. */
    var refs = [];
    picks.forEach(function (id) {
      (byId[id].refs || []).forEach(function (r) { refs.push({ t: byId[id], r: r }); });
    });
    if (refs.length) {
      h.push('<h3>References</h3><ul class="refs">');
      refs.forEach(function (x) {
        h.push('<li>' + (x.r.url
          ? '<a href="' + esc(x.r.url) + '" target="_blank" rel="noopener">' + esc(x.r.label) + '</a>'
          : esc(x.r.label)) + ' <span class="src">' + esc(x.t.label) + '</span></li>');
      });
      h.push('</ul>');
    }

    box.innerHTML = h.join('');
    renderSaved();
  }

  function renderSaved() {
    var list = allCombos().filter(function (c) { return (c.kind || 'combo') === 'combo'; });
    var h = [];
    if (!list.length) {
      h.push('<p class="nothing">Nothing saved yet.</p>');
    } else {
      h.push('<ul class="saved">');
      list.slice().reverse().forEach(function (c) {
        h.push('<li><div class="st"><span class="sttl">' + esc(comboTitle(c.terms)) + '</span></div>');
        if (c.note) h.push('<p class="snote">' + esc(c.note) + '</p>');
        h.push('<div class="smeta"><span>' + esc(c.saved || '') + '</span>' +
          '<button class="linkbtn" data-load="' + esc(c.id) + '">open</button>' +
          (c.locked
            ? '<span class="lock">committed</span>'
            : '<button class="linkbtn" data-del="' + esc(c.id) + '">delete</button>') +
          '</div></li>');
      });
      h.push('</ul>');
    }
    if (lsBroken) {
      h.push('<p class="warn">Browser storage is unavailable here, so saving lasts ' +
        'only until you close the tab. Use Download to keep anything.</p>');
    }
    $('#cmb-saved').innerHTML = h.join('');
  }

  function saveCombo() {
    var picks = pickedTerms();
    if (picks.length < 2) { cmbMsg('Pick at least two terms first.'); return; }
    var note = $('#cmb-note').value.trim();
    var combo = {
      id: 'c' + Date.now().toString(36),
      kind: 'combo',
      terms: picks.slice(),
      note: note,
      saved: new Date().toISOString().slice(0, 10)
    };
    localCombos.push(combo);
    var ok = lsSet(localCombos);
    cmbMsg(ok ? 'Saved.' : 'Saved for this session only — browser storage is unavailable.');
    $('#cmb-note').value = '';
    renderSaved();
  }

  function cmbMsg(s) {
    var el = $('#cmb-msg');
    el.textContent = s;
    setTimeout(function () { if (el.textContent === s) el.textContent = ''; }, 4000);
  }

  function comboFile() {
    var list = allCombos().map(function (c) {
      return { id: c.id, kind: c.kind || 'combo', deck: c.deck || undefined,
               terms: c.terms, note: c.note, saved: c.saved };
    });
    var tags = {};
    T.filter(listable).forEach(function (t) { if (t.mechanism) tags[t.id] = t.mechanism; });
    return '/* data/11-combos.js — saved combinations, provocations, and mechanism tags.\n' +
      ' *\n' +
      ' * Exported from the Combine and Provoke tabs. Drop this file into data/ and\n' +
      ' * commit: the contents then ship with the site and render as read-only.\n' +
      ' *\n' +
      ' *   combos  { id, kind, terms: [\'term-id\', …], deck, note, saved }\n' +
      ' *   tags    { \'term-id\': \'m1\' }\n' +
      ' */\n\nwindow.SWNS.combos = ' + JSON.stringify(list, null, 1) + ';\n' +
      '\nwindow.SWNS.tags = ' + JSON.stringify(tags, null, 1) + ';\n';
  }

  function comboMarkdown() {
    return allCombos().map(function (c) {
      var lines = ['## ' + comboTitle(c.terms), ''];
      var picks = c.terms.filter(function (i) { return byId[i]; });
      for (var i = 0; i < picks.length; i++) {
        for (var j = i + 1; j < picks.length; j++) {
          var p = shortestPath(picks[i], picks[j]);
          if (p) lines.push('- ' + p.map(function (x) {
            return byId[x] ? byId[x].label : x;
          }).join(' → '));
        }
      }
      var br = bridgesFor(picks);
      if (br.length) lines.push('', 'Bridges: ' + br.map(function (t) { return t.label; }).join(', '));
      if (c.note) lines.push('', c.note);
      if (c.saved) lines.push('', '*' + c.saved + '*');
      return lines.join('\n');
    }).join('\n\n---\n\n');
  }

  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- tabs ---------- */

  function setTab(tab, skipHash) {
    state.tab = (tab === 'combine' || tab === 'provoke') ? tab : 'dict';
    var isDict = state.tab === 'dict';
    $('#combine').hidden = state.tab !== 'combine';
    $('#provoke').hidden = state.tab !== 'provoke';
    $('#tablewrap').hidden = !isDict;
    $('#toolbar').hidden = !isDict;
    $('#legend').hidden = !isDict;
    if (!isDict && state.selected) closePanel();
    else if (!isDict) lockScroll(false);
    $$('.tab').forEach(function (b) {
      b.setAttribute('aria-selected', b.dataset.tab === state.tab ? 'true' : 'false');
    });
    if (state.tab === 'combine') renderCombine();
    if (state.tab === 'provoke') { if (!state.card) deal(); else renderCard(); }
    /* Hiding the toolbar and legend changes the controls height, which the
     * sticky table header and drawer both offset from. */
    measureControls();
    if (!skipHash) writeTabHash();
  }

  function writeTabHash() {
    if (state.tab === 'provoke') {
      if (hashId() !== 'provoke') location.hash = 'provoke';
      return;
    }
    if (state.tab !== 'combine') return;
    var picks = pickedTerms();
    var want = picks.length ? 'combine=' + picks.join(',') : 'combine';
    if (hashId() !== want) location.hash = want;
  }

  function setPick(i, id) {
    if (id && state.picks.indexOf(id) >= 0) return;
    state.picks[i] = id || undefined;
    renderCombine();
    writeTabHash();
  }

  /* ---------- provoke ---------- */

  var TAGS_KEY = 'swns.tags.v1';

  function tagsGet() {
    try {
      var raw = localStorage.getItem(TAGS_KEY);
      var v = raw ? JSON.parse(raw) : {};
      return (v && typeof v === 'object') ? v : {};
    } catch (e) { lsBroken = true; return {}; }
  }

  var localTags = tagsGet();

  /* Committed tags land first, then anything tagged in this browser on top, so
   * a local tag survives until the export has been committed and then simply
   * agrees with it. Written straight onto the term so renderTieback picks it up
   * with no extra plumbing. */
  function applyTags() {
    var committed = (S.tags && typeof S.tags === 'object') ? S.tags : {};
    Object.keys(committed).forEach(function (id) {
      if (byId[id] && S.mechanisms[committed[id]]) byId[id].mechanism = committed[id];
    });
    Object.keys(localTags).forEach(function (id) {
      if (byId[id] && S.mechanisms[localTags[id]]) byId[id].mechanism = localTags[id];
    });
  }

  /* All-pairs shortest paths, computed once on first use. 78 BFS runs over 213
   * edges — a few milliseconds, so there is no reason to precompute at boot. */
  var DIST = null;
  function distances() {
    if (DIST) return DIST;
    DIST = {};
    T.filter(listable).forEach(function (t) {
      var d = {}, queue = [t.id];
      d[t.id] = 0;
      while (queue.length) {
        var cur = queue.shift();
        neighbours(cur).forEach(function (n) {
          if (d[n] === undefined) { d[n] = d[cur] + 1; queue.push(n); }
        });
      }
      DIST[t.id] = d;
    });
    return DIST;
  }

  /* The deck that earns its place: pairs sitting four or more hops apart that
   * nonetheless support the same description line. Near pairs are what the
   * Combine tab is for; these are the ones you would not have put together. */
  var DISTANT = null;
  function distantPairs() {
    if (DISTANT) return DISTANT;
    var D = distances(), terms = T.filter(listable), out = [];
    for (var i = 0; i < terms.length; i++) {
      for (var j = i + 1; j < terms.length; j++) {
        var a = terms[i], b = terms[j];
        var d = D[a.id][b.id];
        if (d === undefined || d < 4) continue;
        var shared = (a.lines || []).filter(function (l) {
          return (b.lines || []).indexOf(l) >= 0;
        });
        if (shared.length) out.push({ a: a.id, b: b.id, d: d, shared: shared });
      }
    }
    DISTANT = out;
    return out;
  }

  function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* One brief per mechanism. Phrased as an instruction rather than a definition
   * — the card has to be something you could act on, not something to read. */
  var MECH_BRIEF = {
    m1: 'Make it with nothing there to cast. The eye supplies a body the work never provides.',
    m2: 'Make it the source. It casts nothing because it is what does the casting.',
    m3: 'Make it a projection of something you never show — already flat, already a dimension short.'
  };

  function dealDistant() {
    var p = pickOne(distantPairs());
    if (!p) return null;
    return { deck: 'distant', terms: [p.a, p.b], d: p.d, shared: p.shared };
  }

  function dealMechanism() {
    var t = pickOne(T.filter(listable));
    /* Force a mechanism the term is not already tagged with — the point is the
     * one it does not naturally occupy. */
    var keys = Object.keys(S.mechanisms).filter(function (k) { return k !== t.mechanism; });
    return { deck: 'mechanism', terms: [t.id], mech: pickOne(keys) };
  }

  function deal() {
    var want = state.deck;
    var card = null;
    if (want === 'distant') card = dealDistant();
    else if (want === 'mechanism') card = dealMechanism();
    else card = Math.random() < 0.5 ? dealDistant() : dealMechanism();
    state.card = card;
    renderCard();
  }

  function renderCard() {
    var c = state.card, box = $('#pv-card');
    if (!c) { box.innerHTML = '<p class="nothing">Nothing to deal.</p>'; return; }
    var h = [];

    if (c.deck === 'distant') {
      var a = byId[c.terms[0]], b = byId[c.terms[1]];
      h.push('<div class="card-big" style="--gc:' + GROUP[a.group].color + '">');
      h.push('<span class="card-deck">Far apart, same line</span>');
      h.push('<p class="card-main">' + esc(a.label) +
        '<span class="card-x">×</span>' + esc(b.label) + '</p>');
      h.push('<p class="card-why">' + c.d + ' steps apart in the dictionary — ' +
        esc(GROUP[a.group].label) + ' and ' + esc(GROUP[b.group].label) +
        ' — and both serve <strong>' +
        c.shared.map(function (l) { return esc(S.lines[l].label); }).join('</strong> and <strong>') +
        '</strong>.</p>');
      h.push('<p class="card-ask">What single work holds both?</p>');
      h.push('<div class="card-terms">' +
        c.terms.map(function (id) { return hopBtn(id, [], []); }).join('') + '</div>');
      h.push('</div>');
    } else {
      var t = byId[c.terms[0]], m = S.mechanisms[c.mech];
      h.push('<div class="card-big" style="--gc:' + GROUP[t.group].color + '">');
      h.push('<span class="card-deck">Force the mechanism</span>');
      h.push('<p class="card-main">' + esc(t.label) +
        '<span class="card-x">— but <em>' + esc(m.label) + '</em></span></p>');
      h.push('<p class="card-why">' + esc(t.gloss) + '</p>');
      h.push('<p class="card-ask">' + esc(MECH_BRIEF[c.mech]) + '</p>');
      h.push('<div class="card-terms">' + hopBtn(t.id, [], []) +
        '<span class="mechpick">' + Object.keys(S.mechanisms).map(function (k) {
          return '<button class="mini" data-tag="' + t.id + ':' + k + '"' +
            (t.mechanism === k ? ' aria-pressed="true"' : '') + '>' +
            (t.mechanism === k ? '✓ ' : 'tag: ') + esc(S.mechanisms[k].label) + '</button>';
        }).join('') + '</span></div>');
      h.push('</div>');
    }

    box.innerHTML = h.join('');
    $('#pv-pool').textContent = state.deck === 'mechanism'
      ? T.filter(listable).length + ' terms × 3 mechanisms'
      : distantPairs().length + ' distant pairs in the deck';
    renderKept();
  }

  function renderKept() {
    var kept = allCombos().filter(function (c) { return c.kind === 'provocation'; });
    var h = [];
    if (!kept.length) h.push('<p class="nothing">Nothing kept yet.</p>');
    else {
      h.push('<ul class="saved">');
      kept.slice().reverse().forEach(function (c) {
        h.push('<li><div class="st"><span class="sttl">' + esc(comboTitle(c.terms)) + '</span>' +
          '<span class="mini-chip">' + esc(c.deck || '') + '</span></div>');
        if (c.note) h.push('<p class="snote">' + esc(c.note) + '</p>');
        h.push('<div class="smeta"><span>' + esc(c.saved || '') + '</span>' +
          (c.locked ? '<span class="lock">committed</span>'
                    : '<button class="linkbtn" data-del="' + esc(c.id) + '">delete</button>') +
          '</div></li>');
      });
      h.push('</ul>');
    }
    $('#pv-kept').innerHTML = h.join('');
  }

  function keepCard() {
    var c = state.card;
    if (!c) return;
    var note = c.deck === 'mechanism'
      ? byId[c.terms[0]].label + ' — ' + S.mechanisms[c.mech].label
      : c.d + ' steps apart; both serve ' +
        c.shared.map(function (l) { return S.lines[l].label; }).join(', ');
    localCombos.push({
      id: 'p' + Date.now().toString(36),
      kind: 'provocation',
      deck: c.deck,
      terms: c.terms.slice(),
      note: note,
      saved: new Date().toISOString().slice(0, 10)
    });
    var ok = lsSet(localCombos);
    pvMsg(ok ? 'Kept.' : 'Kept for this session only — browser storage is unavailable.');
    renderKept();
  }

  function pvMsg(s) {
    var el = $('#pv-msg');
    el.textContent = s;
    setTimeout(function () { if (el.textContent === s) el.textContent = ''; }, 4000);
  }

  function tagTerm(id, mech) {
    if (!byId[id] || !S.mechanisms[mech]) return;
    if (localTags[id] === mech) { delete localTags[id]; delete byId[id].mechanism; }
    else { localTags[id] = mech; byId[id].mechanism = mech; }
    try { localStorage.setItem(TAGS_KEY, JSON.stringify(localTags)); }
    catch (e) { lsBroken = true; }
    renderCard();
    pvMsg(byId[id].mechanism ? 'Tagged — it now shows in the term panel.' : 'Tag removed.');
  }

  /* ---------- csv ---------- */

  function csvCell(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }

  function exportCsv(which) {
    var vis = visible();
    var lines = [];
    if (which === 'phrases') {
      lines.push(['term', 'phrase', 'source', 'supports', 'use in', 'group'].map(csvCell).join(','));
      vis.forEach(function (t) {
        (t.phrases || []).forEach(function (p) {
          lines.push([t.label, p.text, p.source,
            (t.lines || []).map(function (l) { return S.lines[l].label; }).join('; '),
            (t.use || []).map(function (u) { return S.uses[u]; }).join('; '),
            GROUP[t.group].label].map(csvCell).join(','));
        });
      });
    } else {
      lines.push(['term', 'group', 'supports', 'use in', 'tier', 'queue', 'status', 'gloss']
        .map(csvCell).join(','));
      vis.forEach(function (t) {
        lines.push([t.label, GROUP[t.group].label,
          (t.lines || []).map(function (l) { return S.lines[l].label; }).join('; '),
          (t.use || []).map(function (u) { return S.uses[u]; }).join('; '),
          t.tier, t.priority || '', t.status, t.gloss].map(csvCell).join(','));
      });
    }
    var blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'symbols-with-no-shadows-' + which + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- chrome ---------- */

  function buildControls() {
    $('#legend').innerHTML = S.groups.map(function (g) {
      return '<button class="leg" data-group="' + g.id + '" style="--gc:' + g.color + '" title="' +
        esc(g.blurb) + '"><i></i>' + esc(g.label) + '</button>';
    }).join('');

    $('#f-line').innerHTML = '<option value="all">Supports: any line</option>' +
      Object.keys(S.lines).map(function (k) {
        return '<option value="' + k + '">' + esc(S.lines[k].label) + '</option>';
      }).join('');

    $('#f-use').innerHTML = '<option value="all">Use: anywhere</option>' +
      Object.keys(S.uses).map(function (k) {
        return '<option value="' + k + '">' + esc(S.uses[k]) + '</option>';
      }).join('');
  }

  function wire() {
    $('#q').addEventListener('input', function (e) {
      state.q = e.target.value.trim(); applyFilters();
    });
    $('#legend').addEventListener('click', function (e) {
      var b = e.target.closest('.leg'); if (!b) return;
      var g = b.dataset.group;
      if (state.groups[g]) delete state.groups[g]; else state.groups[g] = true;
      $$('.leg').forEach(function (x) {
        var on = !Object.keys(state.groups).length || state.groups[x.dataset.group];
        x.classList.toggle('off', !on);
      });
      applyFilters();
    });
    $('#f-line').addEventListener('change', function (e) { state.line = e.target.value; applyFilters(); });
    $('#f-use').addEventListener('change', function (e) { state.use = e.target.value; applyFilters(); });
    $('#f-reel').addEventListener('change', function (e) {
      state.tier = e.target.checked ? 'reel' : 'all'; applyFilters();
    });
    $('#f-todo').addEventListener('change', function (e) {
      state.todoOnly = e.target.checked; applyFilters();
    });
    $('#reset').addEventListener('click', function () {
      state.q = ''; state.groups = {}; state.tier = 'all'; state.use = 'all';
      state.line = 'all'; state.todoOnly = false;
      $('#q').value = ''; $('#f-line').value = 'all'; $('#f-use').value = 'all';
      $('#f-reel').checked = false; $('#f-todo').checked = false;
      $$('.leg').forEach(function (x) { x.classList.remove('off'); });
      applyFilters();
    });

    $('#csv-terms').addEventListener('click', function () { exportCsv('terms'); });
    $('#csv-phrases').addEventListener('click', function () { exportCsv('phrases'); });

    /* Column sort, delegated so it survives every re-render. */
    $('#tablewrap').addEventListener('click', function (e) {
      var th = e.target.closest('th[data-sort]'); if (!th) return;
      sortBy(th.dataset.sort);
    });
    $('#tablewrap').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.bcard');
      if (card) { e.preventDefault(); goTo(card.dataset.goto); return; }
      var th = e.target.closest('th[data-sort]'); if (!th) return;
      e.preventDefault();
      sortBy(th.dataset.sort);
    });

    document.addEventListener('click', function (e) {
      var tab = e.target.closest('button.tab');
      if (tab) { setTab(tab.dataset.tab); return; }

      if (e.target.closest('#pclose')) { closePanel(); return; }

      /* --- combine --- */
      var add = e.target.closest('[data-addcombine]');
      if (add && BOARD) {
        location.href = 'index.html#combine=' + encodeURIComponent(add.dataset.addcombine);
        return;
      }
      if (add) {
        var free = [0, 1, 2].filter(function (i) { return !state.picks[i]; })[0];
        if (state.picks.indexOf(add.dataset.addcombine) >= 0) { cmbMsg('Already picked.'); return; }
        if (free === undefined) { cmbMsg('All three slots are full — clear one first.'); return; }
        state.picks[free] = add.dataset.addcombine;
        setTab('combine');
        return;
      }
      var dk = e.target.closest('[data-deck]');
      if (dk) {
        state.deck = dk.dataset.deck;
        $$('[data-deck]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.deck === state.deck));
        });
        deal();
        return;
      }
      var tg = e.target.closest('[data-tag]');
      if (tg) {
        var bits = tg.dataset.tag.split(':');
        tagTerm(bits[0], bits[1]);
        return;
      }
      var un = e.target.closest('[data-unpick]');
      if (un) { setPick(Number(un.dataset.unpick), null); return; }
      var load = e.target.closest('[data-load]');
      if (load) {
        var c = allCombos().filter(function (x) { return x.id === load.dataset.load; })[0];
        if (c) {
          state.picks = c.terms.slice(0, 3);
          $('#cmb-note').value = c.note || '';
          setTab('combine');
        }
        return;
      }
      var del = e.target.closest('[data-del]');
      if (del) {
        localCombos = localCombos.filter(function (x) { return x.id !== del.dataset.del; });
        lsSet(localCombos);
        /* Both tabs read the same store, so both lists have to be redrawn —
         * deleting from Provoke used to leave the row on screen. */
        renderSaved();
        renderKept();
        return;
      }

      /* A reference link inside a row opens the source; it must not also open
       * the drawer. */
      if (e.target.closest('a')) return;
      var g = e.target.closest('[data-goto]');
      if (g) { goTo(g.dataset.goto); return; }
      var c2 = e.target.closest('.chip-line');
      if (c2) { state.line = c2.dataset.line; $('#f-line').value = c2.dataset.line; applyFilters(); }
    });

    document.addEventListener('change', function (e) {
      var p = e.target.closest('[data-pick]');
      if (p) setPick(Number(p.dataset.pick), p.value);
    });

    if (!BOARD) wireTabs();
    wireCommon();
  }

  /* Combine and Provoke controls exist only on index.html. */
  function wireTabs() {
    $('#pv-deal').addEventListener('click', deal);
    $('#pv-keep').addEventListener('click', keepCard);
    $('#cmb-save').addEventListener('click', saveCombo);
    $('#cmb-clear').addEventListener('click', function () {
      state.picks = []; $('#cmb-note').value = ''; renderCombine(); writeTabHash();
    });
    $('#cmb-random').addEventListener('click', function () {
      var pool = T.filter(listable), out = [];
      while (out.length < 3 && pool.length) {
        var x = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        out.push(x.id);
      }
      state.picks = out;
      renderCombine();
      writeTabHash();
    });
    $('#cmb-export').addEventListener('click', function () {
      download('11-combos.js', comboFile(), 'text/javascript');
    });
    $('#cmb-copy').addEventListener('click', function () {
      var md = comboMarkdown();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(md).then(
          function () { cmbMsg('Copied.'); },
          function () { download('combos.md', md, 'text/markdown'); }
        );
      } else {
        download('combos.md', md, 'text/markdown');
      }
    });
  }

  function wireCommon() {

    window.addEventListener('hashchange', syncFromHash);

    document.addEventListener('keydown', function (e) {
      var el = document.activeElement, tag = el ? el.tagName : '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      /* Space deals the next card, but only on the Provoke tab and never while
       * a field has focus, where it has to stay a space. */
      if (e.key === ' ' && state.tab === 'provoke' && !typing && !state.selected) {
        e.preventDefault(); deal(); return;
      }
      if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
      if (e.key === 'Escape') {
        if (state.selected) { closePanel(); return; }
        $('#q').value = ''; state.q = ''; applyFilters(); $('#q').blur();
      }
    });
  }

  function sortBy(key) {
    if (state.sort.key === key) state.sort.dir = -state.sort.dir;
    else state.sort = { key: key, dir: 1 };
    applyFilters();
  }

  /* ---------- boot ---------- */

  document.title = S.title + (BOARD ? ' — board' : ' — term dictionary');
  applyTags();
  buildControls();
  wire();
  applyFilters();
  measureControls();
  window.addEventListener('resize', measureControls);
  syncFromHash();
})();
