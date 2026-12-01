/* app.js — state, filters, panel and the list / sheet / queue views. */

(function () {
  var S = window.SWNS;
  var T = S.terms;
  var byId = {};
  T.forEach(function (t) { byId[t.id] = t; });

  var GROUP = {};
  S.groups.forEach(function (g) { GROUP[g.id] = g; });
  GROUP.core = { id: 'core', label: 'The collection', color: '#ece8df', blurb: S.thesis };

  var state = {
    view: 'graph',
    q: '',
    groups: {},        // empty = all
    tier: 'all',       // all | reel
    use: 'all',
    line: 'all',
    todoOnly: false,
    selected: 'collection'
  };

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------- graph construction ---------- */

  function buildGraph() {
    var nodes = [], links = [];
    var gl = S.groups;

    nodes.push({ id: 'collection', label: S.title, color: GROUP.core.color,
      r: 15, mass: 3.2, pull: 6, kind: 'root', seedAngle: 0, seedRing: 0 });

    gl.forEach(function (g, i) {
      var a = (i / gl.length) * Math.PI * 2 - Math.PI / 2;
      nodes.push({ id: 'g:' + g.id, label: g.label, color: g.color,
        r: 10, mass: 2.2, pull: 2.2, kind: 'group', seedAngle: a, seedRing: 300 });
      links.push({ source: 'collection', target: 'g:' + g.id, len: 210, k: 0.022, kind: 'spine' });
    });

    var idx = {};
    T.forEach(function (t) {
      if (t.id === 'collection') return;
      var gi = gl.map(function (g) { return g.id; }).indexOf(t.group);
      var base = (gi / gl.length) * Math.PI * 2 - Math.PI / 2;
      idx[t.group] = (idx[t.group] || 0) + 1;
      var a = base + (idx[t.group] - 3) * 0.12;
      nodes.push({ id: t.id, label: t.label, color: GROUP[t.group].color,
        r: t.tier === 'reel' ? 7 : 5.5, mass: 1, pull: 0.85,
        kind: 'term', seedAngle: a, seedRing: 470 });
      links.push({ source: 'g:' + t.group, target: t.id, len: 130, k: 0.02, kind: 'member' });
    });

    var seen = {};
    T.forEach(function (t) {
      (t.related || []).forEach(function (r) {
        var key = [t.id, r].sort().join('|');
        if (seen[key] || !byId[r]) return;
        seen[key] = 1;
        links.push({ source: t.id, target: r, len: 185, k: 0.011, kind: 'rel' });
      });
    });

    return { nodes: nodes, links: links };
  }

  /* ---------- filtering ---------- */

  function matches(t) {
    var gkeys = Object.keys(state.groups);
    if (gkeys.length && !state.groups[t.group] && t.group !== 'core') return false;
    if (state.tier === 'reel' && t.tier !== 'reel') return false;
    if (state.use !== 'all' && (t.use || []).indexOf(state.use) < 0) return false;
    if (state.line !== 'all' && (t.lines || []).indexOf(state.line) < 0) return false;
    if (state.todoOnly && t.status === 'done') return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var hay = [t.label, t.gloss, t.notes, t.group, t.kind]
        .concat((t.phrases || []).map(function (p) { return p.text + ' ' + p.source; }))
        .join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }

  function visible() { return T.filter(matches); }

  function applyFilters() {
    var vis = visible();
    var set = { collection: true };
    vis.forEach(function (t) { set[t.id] = true; });
    S.groups.forEach(function (g) {
      set['g:' + g.id] = vis.some(function (t) { return t.group === g.id; });
    });
    Graph.setDim(set);
    $('#count').textContent = vis.length + ' / ' + (T.length - 1) + ' terms';
    renderView();
  }

  /* ---------- detail panel ---------- */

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

  function visualsFor(id) {
    return (S.visuals && S.visuals[id]) || [];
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

  function showTerm(id) {
    var t = byId[id];
    if (!t) return;
    state.selected = id;
    Graph.select(id);
    var g = GROUP[t.group];
    var h = [];

    h.push('<div class="pan-head" style="--gc:' + g.color + '">');
    h.push('<div class="pan-group">' + esc(g.label) + (t.tier === 'reel' ? ' · <span class="reel">reel-safe</span>' : '') + '</div>');
    h.push('<h2>' + esc(t.label) + '</h2>');
    h.push('<p class="gloss">' + esc(t.gloss) + '</p>');
    h.push('<div class="chips">' + chips(t) + '</div>');
    h.push('</div>');

    h.push('<div class="pan-body">');
    h.push(renderVisuals(t));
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

    var rel = (t.related || []).filter(function (r) { return byId[r]; });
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

    $('#panel').innerHTML = h.join('');
    $('#panel').scrollTop = 0;
  }

  /* ---------- views ---------- */

  function renderView() {
    var v = state.view;
    $('#graphwrap').hidden = v !== 'graph';
    $('#tablewrap').hidden = v === 'graph';
    $$('.tab').forEach(function (b) {
      b.setAttribute('aria-selected', b.dataset.view === v ? 'true' : 'false');
    });
    if (v === 'graph') { Graph.resize(); return; }
    if (v === 'list')  renderList();
    if (v === 'sheet') renderSheet();
    if (v === 'queue') renderQueue();
  }

  function renderList() {
    var vis = visible().filter(function (t) { return t.id !== 'collection'; });
    var out = [], cur = null;
    S.groups.forEach(function (g) {
      var inG = vis.filter(function (t) { return t.group === g.id; });
      if (!inG.length) return;
      out.push('<h3 class="grp" style="--gc:' + g.color + '">' + esc(g.label) +
        ' <span>' + inG.length + '</span></h3><div class="cards">');
      inG.forEach(function (t) {
        var img = visualsFor(t.id).filter(function (v) { return v.kind === 'img'; })[0];
        out.push('<button class="card' + (img ? ' has-thumb' : '') + '" data-goto="' + t.id +
          '" style="--gc:' + g.color + '">' +
          (img ? '<span class="thumb"><img src="imgs/' + esc(img.file) + '" alt="" loading="lazy"></span>' : '') +
          '<strong>' + esc(t.label) + '</strong>' +
          '<span class="cg">' + esc(t.gloss) + '</span>' +
          '<span class="cmeta">' + (t.lines || []).map(function (l) {
            return esc(S.lines[l].label);
          }).join(' · ') + '</span></button>');
      });
      out.push('</div>');
    });
    $('#tablewrap').innerHTML = out.join('') || '<p class="empty">Nothing matches those filters.</p>';
  }

  function renderSheet() {
    var vis = visible().filter(function (t) { return t.id !== 'collection'; });
    var rows = [];
    vis.forEach(function (t) {
      (t.phrases || []).forEach(function (p) {
        rows.push({ t: t, text: p.text, src: p.source });
      });
    });
    var h = ['<div class="sheethead"><p>The working dictionary: every phrase, the line of the ' +
      'description it supports, and where it goes. ' + rows.length + ' phrases from ' +
      vis.length + ' terms.</p>' +
      '<button id="csv-phrases" class="mini">Export phrases CSV</button> ' +
      '<button id="csv-terms" class="mini">Export terms CSV</button></div>'];
    h.push('<table class="sheet"><thead><tr><th>Term</th><th>Phrase</th><th>Supports</th><th>Use in</th></tr></thead><tbody>');
    rows.forEach(function (r) {
      h.push('<tr><th scope="row"><button class="linkish" data-goto="' + r.t.id + '" style="--gc:' +
        GROUP[r.t.group].color + '">' + esc(r.t.label) + '</button></th>' +
        '<td><q>' + esc(r.text) + '</q><span class="src">' + esc(r.src) + '</span></td>' +
        '<td>' + (r.t.lines || []).map(function (l) { return esc(S.lines[l].label); }).join('<br>') + '</td>' +
        '<td>' + (r.t.use || []).map(function (u) { return esc(S.uses[u]); }).join('<br>') + '</td></tr>');
    });
    h.push('</tbody></table>');
    $('#tablewrap').innerHTML = h.join('');
    $('#csv-phrases').onclick = function () { exportCsv('phrases'); };
    $('#csv-terms').onclick = function () { exportCsv('terms'); };
  }

  function renderQueue() {
    var q = visible().filter(function (t) { return t.priority > 0; })
      .sort(function (a, b) { return a.priority - b.priority || a.label.localeCompare(b.label); });
    var rest = visible().filter(function (t) { return !t.priority && t.id !== 'collection'; });
    var h = ['<div class="sheethead"><p>Read in this order. Position comes from the research ' +
      'plan; everything else is backlog. Edit <code>priority</code> and <code>status</code> in ' +
      'the data files as you work through it.</p></div>'];
    h.push('<ol class="queue">');
    var last = null;
    q.forEach(function (t) {
      if (t.priority !== last) { last = t.priority; }
      h.push('<li style="--gc:' + GROUP[t.group].color + '"><span class="qn">' + t.priority + '</span>' +
        '<button class="linkish" data-goto="' + t.id + '">' + esc(t.label) + '</button>' +
        '<span class="qg">' + esc(t.gloss) + '</span>' +
        '<span class="qs" data-status="' + t.status + '">' + t.status + '</span></li>');
    });
    h.push('</ol>');
    h.push('<h3 class="grp">Backlog <span>' + rest.length + '</span></h3><div class="cards">');
    rest.forEach(function (t) {
      h.push('<button class="card" data-goto="' + t.id + '" style="--gc:' + GROUP[t.group].color + '">' +
        '<strong>' + esc(t.label) + '</strong><span class="cg">' + esc(t.gloss) + '</span></button>');
    });
    h.push('</div>');
    $('#tablewrap').innerHTML = h.join('');
  }

  /* ---------- csv ---------- */

  function csvCell(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }

  function exportCsv(which) {
    var vis = visible().filter(function (t) { return t.id !== 'collection'; });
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
      b.classList.toggle('off', !state.groups[g] && Object.keys(state.groups).length > 0);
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
      applyFilters(); Graph.fit();
    });

    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { state.view = b.dataset.view; renderView(); });
    });

    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (g) { showTerm(g.dataset.goto); if (state.view === 'graph') Graph.focus(g.dataset.goto); return; }
      var c = e.target.closest('.chip-line');
      if (c) { state.line = c.dataset.line; $('#f-line').value = c.dataset.line; applyFilters(); }
    });

    $('#zin').onclick  = function () { Graph.zoomBy(1.25); };
    $('#zout').onclick = function () { Graph.zoomBy(0.8); };
    $('#zfit').onclick = function () { Graph.fit(); };

    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
      if (e.key === 'Escape') { $('#q').value = ''; state.q = ''; applyFilters(); $('#q').blur(); }
    });
  }

  /* ---------- boot ---------- */

  document.title = S.title + ' — term dictionary';
  buildControls();
  wire();
  Graph.init($('#svg'), {
    onSelect: function (id) {
      if (id.indexOf('g:') === 0) {
        var g = id.slice(2);
        state.groups = {}; state.groups[g] = true;
        $$('.leg').forEach(function (x) { x.classList.toggle('off', x.dataset.group !== g); });
        applyFilters();
        return;
      }
      showTerm(id);
    }
  });
  var gd = buildGraph();
  Graph.setData(gd.nodes, gd.links);
  applyFilters();
  showTerm('collection');
  setTimeout(function () { Graph.fit(); }, 700);
})();
