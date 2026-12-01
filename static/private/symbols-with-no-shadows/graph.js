/* graph.js — force-directed SVG graph, no dependencies, works from file://
 *
 * window.Graph.init(svgEl, {onSelect, onHover})
 * window.Graph.setData(nodes, links)   nodes: {id,label,color,r,kind,seedAngle,seedRing}
 * window.Graph.setDim(idSet)           ids NOT in the set are dimmed; null clears
 * window.Graph.select(id)              draws the selection ring + neighbour emphasis
 * window.Graph.focus(id)               pans the viewport to a node
 * window.Graph.reheat() / fit() / zoomBy(f)
 */

window.Graph = (function () {
  var svg, defs, gRoot, gLink, gNode, onSelect, onHover;
  var nodes = [], links = [], byId = {}, adj = {};
  var pos = {};                       // id -> {x,y} cache, survives refilters
  var view = { k: 1, x: 0, y: 0 };
  var alpha = 0, raf = null;
  var dimSet = null, selectedId = null, hoverId = null;
  var drag = null, pan = null;
  var W = 800, H = 600;

  var REPULSION = 2600;
  var DAMPING   = 0.84;
  var CENTER    = 0.0016;

  function el(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function init(svgEl, opts) {
    svg = svgEl;
    onSelect = (opts && opts.onSelect) || function () {};
    onHover  = (opts && opts.onHover)  || function () {};

    gRoot = el('g', {});
    gLink = el('g', { 'class': 'links' });
    gNode = el('g', { 'class': 'nodes' });
    gRoot.appendChild(gLink);
    gRoot.appendChild(gNode);
    svg.appendChild(gRoot);

    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    svg.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', measure);
    measure();
  }

  function measure() {
    var r = svg.getBoundingClientRect();
    W = r.width || 800;
    H = r.height || 600;
    applyView();
  }

  /* ---------- data ---------- */

  function setData(ns, ls) {
    nodes = ns;
    links = ls;
    byId = {};
    adj = {};
    nodes.forEach(function (n) {
      byId[n.id] = n;
      adj[n.id] = {};
      var p = pos[n.id];
      if (p) { n.x = p.x; n.y = p.y; }
      else {
        // deterministic seed: ring by depth, angle supplied by the caller
        var a = n.seedAngle || 0, ring = n.seedRing || 0;
        n.x = Math.cos(a) * ring;
        n.y = Math.sin(a) * ring;
      }
      n.vx = 0; n.vy = 0;
    });
    links = links.filter(function (l) { return byId[l.source] && byId[l.target]; });
    links.forEach(function (l) {
      adj[l.source][l.target] = true;
      adj[l.target][l.source] = true;
    });
    render();
    alpha = 1;
    run();
  }

  function render() {
    gLink.textContent = '';
    gNode.textContent = '';

    links.forEach(function (l) {
      l.el = el('line', { 'class': 'lnk' });
      if (l.kind) l.el.setAttribute('data-kind', l.kind);
      gLink.appendChild(l.el);
    });

    nodes.forEach(function (n) {
      var g = el('g', { 'class': 'nd', 'data-id': n.id, 'data-kind': n.kind || 'term' });
      n.halo = el('circle', { r: n.r + 7, 'class': 'halo', fill: 'none', stroke: n.color });
      n.dot  = el('circle', { r: n.r, fill: n.color, 'class': 'dot' });
      n.txt  = el('text', { 'class': 'lbl', x: 0, y: n.r + 13, 'text-anchor': 'middle' });
      n.txt.textContent = n.label;
      n.txt.setAttribute('fill', n.kind === 'term' ? '#cfd2dc' : n.color);
      g.appendChild(n.halo);
      g.appendChild(n.dot);
      g.appendChild(n.txt);
      g.addEventListener('pointerenter', function () { hoverId = n.id; onHover(n.id); paint(); });
      g.addEventListener('pointerleave', function () { hoverId = null; onHover(null); paint(); });
      n.el = g;
      gNode.appendChild(g);
    });
    paint();
  }

  /* ---------- simulation ---------- */

  function step() {
    var i, j, a, b, dx, dy, d2, d, f;

    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j];
        dx = b.x - a.x; dy = b.y - a.y;
        d2 = dx * dx + dy * dy;
        if (d2 < 0.01) { dx = (Math.random() - 0.5); dy = (Math.random() - 0.5); d2 = 1; }
        if (d2 > 900000) continue;
        d = Math.sqrt(d2);
        f = REPULSION * (a.mass || 1) * (b.mass || 1) / d2;
        if (f > 90) f = 90;
        dx /= d; dy /= d;
        a.vx -= dx * f; a.vy -= dy * f;
        b.vx += dx * f; b.vy += dy * f;
      }
    }

    for (i = 0; i < links.length; i++) {
      var l = links[i];
      a = byId[l.source]; b = byId[l.target];
      dx = b.x - a.x; dy = b.y - a.y;
      d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      f = (d - l.len) * l.k;
      dx = dx / d * f; dy = dy / d * f;
      a.vx += dx; a.vy += dy;
      b.vx -= dx; b.vy -= dy;
    }

    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      a.vx -= a.x * CENTER * (a.pull || 1);
      a.vy -= a.y * CENTER * (a.pull || 1);
      if (drag && drag.id === a.id) { a.vx = 0; a.vy = 0; continue; }
      a.vx *= DAMPING; a.vy *= DAMPING;
      a.x += a.vx * alpha;
      a.y += a.vy * alpha;
      pos[a.id] = { x: a.x, y: a.y };
    }
    alpha *= 0.985;
  }

  function draw() {
    for (var i = 0; i < links.length; i++) {
      var l = links[i], a = byId[l.source], b = byId[l.target];
      l.el.setAttribute('x1', a.x); l.el.setAttribute('y1', a.y);
      l.el.setAttribute('x2', b.x); l.el.setAttribute('y2', b.y);
    }
    for (var n = 0; n < nodes.length; n++) {
      var d = nodes[n];
      d.el.setAttribute('transform', 'translate(' + d.x.toFixed(1) + ',' + d.y.toFixed(1) + ')');
    }
  }

  function run() {
    if (raf) return;
    (function loop() {
      step(); draw();
      if (alpha > 0.008) { raf = requestAnimationFrame(loop); }
      else { raf = null; }
    })();
  }

  function reheat(a) { alpha = Math.max(alpha, a || 0.7); run(); }

  /* ---------- appearance ---------- */

  function paint() {
    var focusId = hoverId || selectedId;
    nodes.forEach(function (n) {
      var dim = dimSet ? !dimSet[n.id] : false;
      var near = focusId ? (n.id === focusId || adj[focusId] && adj[focusId][n.id]) : false;
      n.el.setAttribute('class',
        'nd' + (dim ? ' is-dim' : '') +
        (n.id === selectedId ? ' is-sel' : '') +
        (focusId && !near ? ' is-far' : '') +
        (focusId && near ? ' is-near' : ''));
    });
    links.forEach(function (l) {
      var dim = dimSet ? (!dimSet[l.source] || !dimSet[l.target]) : false;
      var near = focusId ? (l.source === focusId || l.target === focusId) : false;
      l.el.setAttribute('class',
        'lnk' + (dim ? ' is-dim' : '') + (near ? ' is-near' : focusId ? ' is-far' : ''));
    });
  }

  function setDim(set) { dimSet = set; paint(); }
  function select(id) { selectedId = id; paint(); }

  /* ---------- viewport ---------- */

  function applyView() {
    gRoot.setAttribute('transform',
      'translate(' + (W / 2 + view.x) + ',' + (H / 2 + view.y) + ') scale(' + view.k + ')');
  }

  function fit() {
    if (!nodes.length) return;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    nodes.forEach(function (n) {
      if (dimSet && !dimSet[n.id]) return;
      if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
    });
    if (minX > maxX) return;
    var pad = 70;
    var k = Math.min((W - pad * 2) / Math.max(maxX - minX, 1), (H - pad * 2) / Math.max(maxY - minY, 1));
    view.k = Math.max(0.2, Math.min(1.6, k));
    view.x = -((minX + maxX) / 2) * view.k;
    view.y = -((minY + maxY) / 2) * view.k;
    applyView();
  }

  function focus(id) {
    var n = byId[id];
    if (!n) return;
    view.k = Math.max(view.k, 0.85);
    view.x = -n.x * view.k;
    view.y = -n.y * view.k;
    applyView();
  }

  function zoomBy(f) {
    view.k = Math.max(0.15, Math.min(3, view.k * f));
    applyView();
  }

  /* ---------- pointer ---------- */

  function toWorld(ev) {
    var r = svg.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left - W / 2 - view.x) / view.k,
      y: (ev.clientY - r.top - H / 2 - view.y) / view.k
    };
  }

  function onDown(ev) {
    var g = ev.target.closest ? ev.target.closest('.nd') : null;
    svg.setPointerCapture(ev.pointerId);
    if (g) {
      var id = g.getAttribute('data-id');
      var p = toWorld(ev);
      drag = { id: id, dx: byId[id].x - p.x, dy: byId[id].y - p.y, moved: false };
    } else {
      pan = { x: ev.clientX - view.x, y: ev.clientY - view.y };
      svg.classList.add('is-panning');
    }
  }

  function onMove(ev) {
    if (drag) {
      var p = toWorld(ev);
      var n = byId[drag.id];
      n.x = p.x + drag.dx; n.y = p.y + drag.dy;
      pos[n.id] = { x: n.x, y: n.y };
      drag.moved = true;
      reheat(0.35);
      draw();
    } else if (pan) {
      view.x = ev.clientX - pan.x;
      view.y = ev.clientY - pan.y;
      applyView();
    }
  }

  function onUp(ev) {
    if (drag && !drag.moved) onSelect(drag.id);
    else if (pan) { /* background click: no selection change */ }
    drag = null; pan = null;
    svg.classList.remove('is-panning');
    try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
  }

  function onWheel(ev) {
    ev.preventDefault();
    var r = svg.getBoundingClientRect();
    var mx = ev.clientX - r.left - W / 2, my = ev.clientY - r.top - H / 2;
    var k0 = view.k;
    var k1 = Math.max(0.15, Math.min(3, k0 * (ev.deltaY < 0 ? 1.11 : 0.9)));
    view.x = mx - (mx - view.x) * (k1 / k0);
    view.y = my - (my - view.y) * (k1 / k0);
    view.k = k1;
    applyView();
  }

  return {
    init: init, setData: setData, setDim: setDim, select: select,
    focus: focus, fit: fit, zoomBy: zoomBy, reheat: reheat,
    resize: measure
  };
})();
