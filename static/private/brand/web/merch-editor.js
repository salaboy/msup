/* Merch editor: brand/merch-editor.html.
 *
 * Laid out like the print-on-demand design tools (Printful's Design Maker,
 * Custom Ink's Design Lab): product and colour on the left, the garment with
 * its dashed print area in the middle (tabs for each placement), layers and
 * the selected layer's settings on the right. Drag to move, corner handles to
 * resize, the round handle to rotate; it snaps to the centre lines.
 *
 * The tee, hoodie and stickers are drawn by web/merch-draw.js, the same code
 * that renders the mock-ups in merch/mockups/. The logo comes from
 * merch/art/logo-paper.svg (generated from msup static/logo.svg).
 *
 * The design is kept in localStorage and can be shared as a link (#d=...).
 */
(function () {
  'use strict';

  var SITE = 'https://www.marylandsupreme.com/';
  var STORE = 'msup-merch-editor-v1';
  var MD = window.MerchDraw, C = MD.C, D;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };
  var r1 = function (v) { return Math.round(v * 10) / 10; };

  // ---------------------------------------------------------------- products
  // upc = drawing units per real centimetre. Print areas are the usual
  // screen-print maxima for the size L drawn here.
  var HCM = 490 / 60;
  var PRODUCTS = {
    tee: {
      name: 'T-shirt', upc: 10, note: 'Unisex tee, size L (55 cm pit to pit)',
      views: {
        front: { label: 'Front', area: { x: 350, y: 165, w: 300, h: 400 } },
        back: { label: 'Back', area: { x: 350, y: 120, w: 300, h: 400 } }
      }
    },
    hoodie: {
      name: 'Hoodie', upc: HCM, note: 'Pullover hoodie, size L (60 cm pit to pit)',
      views: {
        front: { label: 'Front', area: { x: 500 - 15 * HCM, y: 300, w: 30 * HCM, h: 390 } },
        back: { label: 'Back', area: { x: 500 - 18 * HCM, y: 350, w: 36 * HCM, h: 45 * HCM } },
        sleeve: { label: 'Left sleeve', area: { x: 752, y: 300, w: 148, h: 620 }, sleeve: true }
      }
    },
    sticker: {
      name: 'Sticker', note: 'Vinyl sticker',
      views: { front: { label: 'Sticker' } }
    }
  };
  var SHAPES = [['diecut', 'Die-cut'], ['circle', 'Circle'], ['rounded', 'Rounded'], ['square', 'Square'], ['pill', 'Pill']];

  var ITEM_COLORS = [
    ['Pink', C.pink], ['Ink', C.ink], ['Paper', C.paper], ['Coral', C.coral], ['Deep pink', C.pinkDeep],
    ['White', '#fbfbf9'], ['Heather grey', '#b8b7bb'], ['Charcoal', '#3b3a3f'], ['Navy', '#1f2940'],
    ['Forest', '#2d4636'], ['Sand', '#d8c7a6'], ['Red', '#b2262e']
  ];
  var INK_COLORS = [
    ['Pink', C.pink], ['Ink', C.ink], ['Paper', C.paper], ['Coral', C.coral], ['Deep pink', C.pinkDeep],
    ['White', '#ffffff'], ['Heather grey', '#b8b7bb']
  ];

  var TYPES = {
    mark: { name: '∑ ∞! mark', sizeLabel: 'Width' },
    logo: { name: 'Full logo', sizeLabel: 'Width' },
    glitch: { name: 'Glitch mark', sizeLabel: 'Width' },
    text: { name: 'Text', sizeLabel: 'Text size' },
    ring: { name: 'Ring text', sizeLabel: 'Diameter' }
  };

  function upcOf(product, design) {
    if (product !== 'sticker') return PRODUCTS[product].upc;
    var s = design.sticker;
    return 700 / Math.max(s.w, s.shape === 'circle' || s.shape === 'square' ? s.w : s.h);
  }
  function stickerBox(design) {
    var s = design.sticker, upc = upcOf('sticker', design);
    var w = s.w * upc, h = (s.shape === 'circle' || s.shape === 'square' ? s.w : s.h) * upc;
    return { x: 500 - w / 2, y: 550 - h / 2, w: w, h: h };
  }
  function areaOf(product, view, design) {
    return product === 'sticker' ? stickerBox(design) : PRODUCTS[product].views[view].area;
  }

  // ---------------------------------------------------------------- state
  var uidN = 0;
  function lid() { return 'l' + Date.now().toString(36) + (uidN++); }
  function L(type, x, y, size, color, o) {
    var l = { id: lid(), type: type, x: x, y: y, size: size, rot: 0, flip: false, color: color };
    if (type === 'glitch') { l.c2 = C.pink; l.c3 = C.coral; }
    if (type === 'text' || type === 'ring') { l.text = 'Signal hidden in the noise.'; l.font = 'serif'; l.ls = 0; }
    if (type === 'ring') { l.fs = 0.45; l.font = 'sans'; l.text = 'MARYLAND SUPREME · SIGNAL HIDDEN IN THE NOISE · '; }
    for (var k in o || {}) l[k] = o[k];
    return l;
  }
  function blankDesigns() {
    return {
      tee: { color: C.pink, layers: { front: [], back: [] } },
      hoodie: { color: C.ink, layers: { front: [], back: [], sleeve: [] } },
      sticker: { color: C.pink, sticker: { shape: 'diecut', w: 9, h: 6, edge: 2.5, edgeColor: '#ffffff' }, layers: { front: [] } }
    };
  }

  // The seven mock-ups from MERCH.md as editable starting points. Positions
  // are the centres of the prints in the mock-up drawings.
  var PRESETS = [
    { name: 'The uniform', sub: 'Pink tee · mark front, logo back', product: 'tee', make: function () {
      return { color: C.pink, layers: {
        front: [L('mark', 625, 263.3, 10, C.ink)],
        back: [L('logo', 500, 239.5, 32, C.ink), L('text', 500, 305, 2.4, C.ink, { text: 'Signal hidden in the noise.', font: 'serif' })] } };
    } },
    { name: 'The symbol', sub: 'Black tee · oversized mark', product: 'tee', make: function () {
      return { color: C.ink, layers: {
        front: [L('mark', 500, 329.2, 28, C.pink)],
        back: [L('text', 500, 144, 1.7, C.paper, { text: 'MARYLAND SUPREME', font: 'sans', ls: .3 })] } };
    } },
    { name: 'Signal / noise', sub: 'Paper tee · glitched mark', product: 'tee', make: function () {
      return { color: C.paper, layers: {
        front: [L('glitch', 500, 343.5, 26, C.ink)],
        back: [L('mark', 500, 147, 6, C.ink), L('text', 500, 189, 1.3, C.ink, { text: 'SIGNAL HIDDEN IN THE NOISE', font: 'sans', ls: .27 })] } };
    } },
    { name: 'Studio hoodie', sub: 'Black hoodie · mark, back logo, sleeve', product: 'hoodie', make: function () {
      return { color: C.ink, layers: {
        front: [L('mark', 621.75, 350.8, 9, C.pink)],
        sleeve: [L('text', 800, 660, 2.57, C.pink, { text: 'SIGNAL HIDDEN IN THE NOISE', font: 'sans', ls: .19, rot: 81.5 })],
        back: [L('logo', 500, 425.6, 34, C.paper), L('text', 500, 488, 2.69, C.pink, { text: 'Signal hidden in the noise.', font: 'serif' })] } };
    } },
    { name: 'Winter uniform', sub: 'Pink hoodie · full logo front', product: 'hoodie', make: function () {
      return { color: C.pink, layers: {
        front: [L('logo', 500, 524.6, 26, C.ink)], sleeve: [],
        back: [L('mark', 500, 488.5, 34, C.ink)] } };
    } },
    { name: 'Die-cut mark', sub: 'Sticker · pink mark, white edge', product: 'sticker', make: function () {
      return { color: C.pink, sticker: { shape: 'diecut', w: 9, h: 6, edge: 2.5, edgeColor: '#ffffff' },
        layers: { front: [L('mark', 500, 550, 8, C.pink)] } };
    } },
    { name: 'Seal', sub: 'Round sticker · ring text', product: 'sticker', make: function () {
      return { color: C.paper, sticker: { shape: 'circle', w: 7, h: 7, edge: 2.5, edgeColor: '#ffffff' },
        layers: { front: [L('ring', 500, 550, 5.2, C.ink, { fs: .44, rot: -90 }), L('mark', 500, 550, 2.66, C.ink)] } };
    } },
    { name: 'Logo slab', sub: 'Rounded sticker · full logo', product: 'sticker', make: function () {
      return { color: C.ink, sticker: { shape: 'rounded', w: 11, h: 3.6, edge: 2.5, edgeColor: '#ffffff' },
        layers: { front: [L('logo', 500, 550, 9.6, C.paper)] } };
    } },
    { name: 'Keep digging', sub: 'Pill sticker · mark + text', product: 'sticker', make: function () {
      return { color: C.pink, sticker: { shape: 'pill', w: 10, h: 3, edge: 2.5, edgeColor: '#ffffff' },
        layers: { front: [L('mark', 290, 550, 2.1, C.ink), L('text', 600, 550, .75, C.ink, { text: 'KEEP DIGGING.', font: 'sans', ls: .06 })] } };
    } },
    { name: 'Glitch square', sub: 'Rounded sticker · glitch mark', product: 'sticker', make: function () {
      return { color: C.ink, sticker: { shape: 'rounded', w: 8, h: 6.4, edge: 2.5, edgeColor: '#ffffff' },
        layers: { front: [L('glitch', 500, 550, 6, C.paper)] } };
    } }
  ];

  var state = { product: 'tee', view: 'front', designs: blankDesigns() };
  var ui = { sel: null, guides: true, wear: true, bg: 'studio' };

  function design() { return state.designs[state.product]; }
  function layers(view) { return design().layers[view || state.view]; }
  function selected() {
    var ls = layers();
    for (var i = 0; i < ls.length; i++) if (ls[i].id === ui.sel) return ls[i];
    return null;
  }

  // ---------------------------------------------------------------- history
  var past = [], future = [];
  var snap = function () { return JSON.stringify(state); };
  var last = null;
  function commit() {
    var s = snap();
    if (s === last) return;
    if (last) past.push(last);
    if (past.length > 150) past.shift();
    future = [];
    last = s;
    save();
  }
  function restore(s) {
    state = JSON.parse(s); last = s;
    if (!selected()) ui.sel = null;
    save(); renderAll();
  }
  function undo() { if (past.length) { future.push(last); restore(past.pop()); } }
  function redo() { if (future.length) { past.push(last); restore(future.pop()); } }
  function save() { try { localStorage.setItem(STORE, snap()); } catch (e) { /* private mode */ } }

  function encode(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function decode(s) { return decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))); }

  function valid(s) {
    return s && PRODUCTS[s.product] && s.designs && s.designs.tee && s.designs.hoodie && s.designs.sticker;
  }
  function load() {
    var m = /[#&]d=([^&]+)/.exec(location.hash), s = null;
    try { if (m) s = JSON.parse(decode(m[1])); } catch (e) { s = null; }
    if (!valid(s)) { try { s = JSON.parse(localStorage.getItem(STORE)); } catch (e) { s = null; } }
    if (valid(s)) {
      state = s;
      if (!PRODUCTS[state.product].views[state.view]) state.view = 'front';
    } else applyPreset(PRESETS[0], true);
    last = snap();
  }
  function applyPreset(p, quiet) {
    state.designs[p.product] = Object.assign(blankDesigns()[p.product], p.make());
    state.product = p.product; state.view = 'front'; ui.sel = null;
    if (!quiet) { commit(); renderAll(); }
  }

  // ---------------------------------------------------------------- drawing
  // A layer is drawn centred on (0,0), then moved to (x,y) and rotated. With
  // `cut` set, every part is drawn in that colour with a thick stroke: the
  // outline pass of a die-cut sticker.
  function layerBody(l, upc, cut) {
    var col = cut ? cut.color : l.color;
    var w = l.size * upc;
    // The logo paths live in their <symbol>'s own units, so a stroke on the
    // <use> is scaled with it: divide to get the width in garment units.
    var k = l.type === 'mark' || l.type === 'glitch' ? D.MARK_W / w : l.type === 'logo' ? D.LOGO_W / w : 1;
    var extra = cut ? 'stroke="' + cut.color + '" stroke-width="' + cut.width * k + '" stroke-linejoin="round" stroke-linecap="round"' : '';
    switch (l.type) {
      case 'mark': return D.mark(-w / 2, -D.markH(w) / 2, w, col, extra);
      case 'logo': return D.logo(-w / 2, -D.logoH(w) / 2, w, col, extra);
      case 'glitch': return cut
        ? D.glitchMark(-w / 2, -D.markH(w) / 2, w, col, col, col, extra)
        : D.glitchMark(-w / 2, -D.markH(w) / 2, w, col, l.c2, l.c3);
      case 'text':
        return '<text class="' + (l.font === 'serif' ? 'serif' : 'sans') + '" x="0" y="0" font-size="' + w +
          '" text-anchor="middle" dominant-baseline="central" letter-spacing="' + (l.ls || 0) * w + '" fill="' + col + '" ' + extra + '>' + esc(l.text) + '</text>';
      case 'ring':
        var r = w / 2, id = D.uid('ring'), len = 2 * Math.PI * r * .995;
        return D.ringPath(0, 0, r, id) +
          '<text class="' + (l.font === 'serif' ? 'serif' : 'sans') + '" font-size="' + (l.fs * upc) + '" fill="' + col + '" ' + extra +
          '><textPath href="#' + id + '" textLength="' + len + '" lengthAdjust="spacing">' + esc(l.text) + '</textPath></text>';
    }
    return '';
  }
  function layerSvg(l, upc, cut) {
    return '<g data-l="' + l.id + '" transform="translate(' + l.x + ' ' + l.y + ') rotate(' + (l.rot || 0) + ')">' +
      '<g class="c"' + (l.flip ? ' transform="scale(-1 1)"' : '') + '>' + layerBody(l, upc, cut) + '</g></g>';
  }
  function prints(list, upc) { return list.map(function (l) { return layerSvg(l, upc); }).join(''); }

  function shapeSvg(shape, b, fill, extra) {
    if (shape === 'circle') return '<circle cx="' + (b.x + b.w / 2) + '" cy="' + (b.y + b.h / 2) + '" r="' + b.w / 2 + '" fill="' + fill + '" ' + (extra || '') + '/>';
    var rx = shape === 'pill' ? b.h / 2 : shape === 'rounded' || shape === 'square' ? Math.min(b.w, b.h) * .1 : 0;
    return '<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="' + rx + '" fill="' + fill + '" ' + (extra || '') + '/>';
  }
  function stickerSvg(d, print) {
    var s = d.sticker, upc = upcOf('sticker', d), b = stickerBox(d);
    var ls = d.layers.front;
    if (s.shape === 'diecut') {
      var cut = { color: s.edgeColor, width: 2 * s.edge / 10 * upc };
      var outline = ls.map(function (l) { return layerSvg(l, upc, cut).replace(/data-l="[^"]*"/, ''); }).join('');
      if (print) return { cut: outline, art: prints(ls, upc) };
      return '<g filter="url(#sticker)"><g>' + outline + '</g>' + prints(ls, upc) + '</g>';
    }
    var id = D.uid('stk');
    if (print) return { shape: shapeSvg(s.shape, b, d.color), art: '<clipPath id="' + id + '">' + shapeSvg(s.shape, b, '#000') + '</clipPath><g clip-path="url(#' + id + ')">' + prints(ls, upc) + '</g>', b: b };
    return '<g filter="url(#sticker)">' + shapeSvg(s.shape, b, d.color) + '</g>' +
      '<clipPath id="' + id + '">' + shapeSvg(s.shape, b, '#000') + '</clipPath>' +
      '<g clip-path="url(#' + id + ')">' + prints(ls, upc) +
      '<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" fill="url(#sheen)"/></g>';
  }
  function productSvg(product, view, d, wear) {
    var upc = upcOf(product, d), out;
    if (product === 'tee') out = D.tee(view, d.color, prints(d.layers[view], upc));
    else if (product === 'hoodie') {
      out = view === 'back'
        ? D.hoodie('back', d.color, prints(d.layers.back, upc))
        : D.hoodie('front', d.color, prints(d.layers.front, upc), prints(d.layers.sleeve, upc));
    } else out = stickerSvg(d);
    return wear ? out : out.replace(/filter="url\(#ink\)"/g, '');
  }
  var FONT_CSS = '.serif{font-family:"Tagesschrift",Georgia,serif}.sans{font-family:"General Sans",Helvetica,Arial,sans-serif;font-weight:600}';
  var BG = { studio: '#e6e4e8', dark: '#232224' };

  // ---------------------------------------------------------------- stage
  var svg, prod, guides, ov;
  function renderStage() {
    var d = design();
    svg.innerHTML = '<defs><style>' + FONT_CSS + '</style>' + D.DEFS + '</defs>' +
      '<rect width="1000" height="1100" fill="' + BG[ui.bg] + '"/>' +
      '<g id="prod">' + productSvg(state.product, state.view, d, ui.wear) + '</g>' +
      '<g id="area"></g><g id="guides"></g><g id="ov"></g>';
    prod = svg.querySelector('#prod'); guides = svg.querySelector('#guides'); ov = svg.querySelector('#ov');
    drawArea();
    drawOverlay();
  }
  function px() { var m = svg.getScreenCTM(); return m ? 1 / m.a : 1; }

  function drawArea() {
    var g = svg.querySelector('#area'), v = PRODUCTS[state.product].views[state.view];
    if (!ui.guides) { g.innerHTML = ''; return; }
    var k = px(), a = areaOf(state.product, state.view, design()), upc = upcOf(state.product, design());
    var col = D.dark(design().color) ? 'rgba(255,255,255,.55)' : 'rgba(24,23,25,.45)';
    if (state.product === 'sticker' && design().sticker.shape !== 'diecut') {
      g.innerHTML = '';
      return;
    }
    var label = v.sleeve ? 'sleeve print' : (state.product === 'sticker' ? 'max ' : 'print area ') + r1(a.w / upc) + ' × ' + r1(a.h / upc) + ' cm';
    var shape = v.sleeve
      ? '<path d="' + D.HOOD.sleeve + '" ' + D.MIRROR + ' fill="none" stroke="' + col + '" stroke-width="' + 1.2 * k + '" stroke-dasharray="' + 6 * k + ' ' + 5 * k + '"/>'
      : '<rect x="' + a.x + '" y="' + a.y + '" width="' + a.w + '" height="' + a.h + '" fill="none" stroke="' + col + '" stroke-width="' + 1.2 * k + '" stroke-dasharray="' + 6 * k + ' ' + 5 * k + '"/>';
    g.innerHTML = shape +
      '<text x="' + (a.x + a.w / 2) + '" y="' + (a.y - 7 * k) + '" text-anchor="middle" fill="' + col + '" font-size="' + 11 * k + '" class="sans" letter-spacing="' + k +
      '" stroke="' + (state.product === 'sticker' ? BG[ui.bg] : design().color) + '" stroke-width="' + 4 * k + '" paint-order="stroke">' + label.toUpperCase() + '</text>';
  }

  function localBox(l) {
    var el = prod.querySelector('[data-l="' + l.id + '"] > .c');
    if (!el) return null;
    var b = el.getBBox();
    var x = l.flip ? -(b.x + b.width) : b.x;
    return { x: x, y: b.y, w: b.width, h: b.height };
  }
  // Corners of a layer's box in garment units, for the print-area check.
  function corners(l, b, scale) {
    var a = (l.rot || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    scale = scale || 1;
    return [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].map(function (p) {
      var x = p[0] * scale, y = p[1] * scale;
      return [l.x + x * cs - y * sn, l.y + x * sn + y * cs];
    });
  }
  function outside(l, b) {
    var v = PRODUCTS[state.product].views[state.view];
    if (v.sleeve || (state.product === 'sticker' && design().sticker.shape !== 'diecut')) return false;
    var a = areaOf(state.product, state.view, design()), t = 0.5;
    return corners(l, b).some(function (p) {
      return p[0] < a.x - t || p[0] > a.x + a.w + t || p[1] < a.y - t || p[1] > a.y + a.h + t;
    });
  }

  function drawOverlay(temp) {
    var k = px(), html = '', warn = [];
    layers().forEach(function (l) {
      var b = localBox(l);
      if (!b) return;
      var s = temp && temp.id === l.id ? temp : null;
      var x = s && s.x != null ? s.x : l.x, y = s && s.y != null ? s.y : l.y;
      var rot = s && s.rot != null ? s.rot : l.rot || 0, sc = s && s.scale || 1;
      var pad = 4 * k / sc;
      var tr = 'translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + sc + ')';
      var out = !s && outside(l, b);
      if (out) warn.push(TYPES[l.type].name);
      html += '<g transform="' + tr + '">' +
        '<rect class="hit" data-h="move" data-id="' + l.id + '" x="' + (b.x - pad) + '" y="' + (b.y - pad) + '" width="' + (b.w + 2 * pad) + '" height="' + (b.h + 2 * pad) + '" fill="transparent"/>';
      if (l.id === ui.sel) {
        var col = out ? C.coral : C.pink, hs = 10 * k / sc, sw = 1.5 * k / sc;
        var bx = b.x - pad, by = b.y - pad, bw = b.w + 2 * pad, bh = b.h + 2 * pad;
        html += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-dasharray="' + 5 * k / sc + ' ' + 3 * k / sc + '" pointer-events="none"/>' +
          '<line x1="' + (bx + bw / 2) + '" y1="' + by + '" x2="' + (bx + bw / 2) + '" y2="' + (by - 26 * k / sc) + '" stroke="' + col + '" stroke-width="' + sw + '" pointer-events="none"/>' +
          '<circle class="h rot" data-h="rotate" data-id="' + l.id + '" cx="' + (bx + bw / 2) + '" cy="' + (by - 26 * k / sc) + '" r="' + hs * .6 + '" fill="#fff" stroke="' + col + '" stroke-width="' + sw + '"/>';
        [[bx, by, 'nwse'], [bx + bw, by, 'nesw'], [bx + bw, by + bh, 'nwse'], [bx, by + bh, 'nesw']].forEach(function (p) {
          html += '<rect class="h" data-h="scale" data-id="' + l.id + '" style="cursor:' + p[2] + '-resize" x="' + (p[0] - hs / 2) + '" y="' + (p[1] - hs / 2) + '" width="' + hs + '" height="' + hs + '" fill="#fff" stroke="' + col + '" stroke-width="' + sw + '"/>';
        });
      }
      html += '</g>';
    });
    ov.innerHTML = html;
    if (!temp) status(warn);
  }

  function status(warn) {
    var l = selected(), d = design(), upc = upcOf(state.product, d), txt = '';
    if (l) {
      var b = localBox(l);
      txt = '<b>' + TYPES[l.type].name + '</b> · ' + r1(b.w / upc) + ' × ' + r1(b.h / upc) + ' cm';
      if (state.product !== 'sticker' && !PRODUCTS[state.product].views[state.view].sleeve) {
        var a = areaOf(state.product, state.view, d);
        txt += ' · ' + r1((l.y + b.y - a.y) / upc) + ' cm below the top of the print area';
      }
    } else txt = PRODUCTS[state.product].note + ' · click a print to select it, drag to move';
    if (warn && warn.length) txt += ' <span class="warn">Outside the print area: ' + esc(warn.join(', ')) + '</span>';
    $('#status').innerHTML = txt;
  }

  // ---------------------------------------------------------------- pointer
  function pt(e) {
    var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  var drag = null;
  function onDown(e) {
    var t = e.target.closest('[data-h]');
    if (!t) { if (ui.sel) { ui.sel = null; drawOverlay(); renderPanels(); } return; }
    var id = t.getAttribute('data-id'), l = layers().filter(function (x) { return x.id === id; })[0];
    if (!l) return;
    e.preventDefault();
    if (ui.sel !== id) { ui.sel = id; drawOverlay(); renderPanels(); }
    var p = pt(e);
    drag = { kind: t.getAttribute('data-h'), l: l, p0: p, x0: l.x, y0: l.y, rot0: l.rot || 0,
      d0: Math.max(1, Math.hypot(p.x - l.x, p.y - l.y)), a0: Math.atan2(p.y - l.y, p.x - l.x), moved: false };
    svg.setPointerCapture(e.pointerId);
  }
  function setTemp(l, t) {
    var g = prod.querySelector('[data-l="' + l.id + '"]');
    var x = t.x != null ? t.x : l.x, y = t.y != null ? t.y : l.y, rot = t.rot != null ? t.rot : l.rot || 0;
    if (g) g.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + rot + ')' + (t.scale ? ' scale(' + t.scale + ')' : ''));
    t.id = l.id;
    drawOverlay(t);
  }
  function guideLines(xs, ys) {
    var k = px();
    guides.innerHTML = xs.map(function (x) {
      return '<line x1="' + x + '" y1="0" x2="' + x + '" y2="1100" stroke="' + C.pink + '" stroke-width="' + k + '"/>';
    }).join('') + ys.map(function (y) {
      return '<line x1="0" y1="' + y + '" x2="1000" y2="' + y + '" stroke="' + C.pink + '" stroke-width="' + k + '"/>';
    }).join('');
  }
  function onMove(e) {
    if (!drag) return;
    var p = pt(e), l = drag.l, k = px();
    drag.moved = true;
    if (drag.kind === 'move') {
      var x = drag.x0 + p.x - drag.p0.x, y = drag.y0 + p.y - drag.p0.y;
      var a = areaOf(state.product, state.view, design()), xs = [], ys = [];
      var cx = a.x + a.w / 2, cy = a.y + a.h / 2, snapD = 6 * k;
      if (!e.altKey && !PRODUCTS[state.product].views[state.view].sleeve) {
        if (Math.abs(x - cx) < snapD) { x = cx; xs.push(cx); }
        if (Math.abs(y - cy) < snapD) { y = cy; ys.push(cy); }
      }
      guideLines(xs, ys);
      drag.t = { x: x, y: y };
    } else if (drag.kind === 'scale') {
      var s = Math.max(.05, Math.hypot(p.x - l.x, p.y - l.y) / drag.d0);
      drag.t = { scale: s };
    } else {
      var deg = drag.rot0 + (Math.atan2(p.y - l.y, p.x - l.x) - drag.a0) * 180 / Math.PI;
      deg = ((deg + 540) % 360) - 180;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      else [-180, -90, 0, 90, 180].forEach(function (s) { if (Math.abs(deg - s) < 3) deg = s; });
      drag.t = { rot: deg };
    }
    setTemp(l, drag.t);
  }
  function onUp() {
    if (!drag) return;
    var l = drag.l, t = drag.t;
    guides.innerHTML = '';
    drag = null;
    if (!t) return;
    if (t.x != null) { l.x = r1(t.x); l.y = r1(t.y); }
    if (t.scale) { l.size = Math.max(.2, Math.round(l.size * t.scale * 100) / 100); if (l.type === 'ring') l.fs = Math.round(l.fs * t.scale * 100) / 100; }
    if (t.rot != null) l.rot = Math.round(t.rot * 10) / 10;
    commit(); renderStage(); renderPanels();
  }

  // ---------------------------------------------------------------- panels
  function swatches(list, current, attr) {
    var inList = false;
    var html = list.map(function (c) {
      var on = c[1].toLowerCase() === (current || '').toLowerCase();
      if (on) inList = true;
      return '<button class="swatch' + (on ? ' on' : '') + '" title="' + c[0] + '" ' + attr + '="' + c[1] + '" style="background:' + c[1] + '"></button>';
    }).join('');
    return html + '<label class="swatch custom' + (inList ? '' : ' on') + '" title="Custom colour"' + (inList ? '' : ' style="background:' + current + '"') +
      '><input type="color" ' + attr + '-custom value="' + current + '"></label>';
  }
  function thumb(p) {
    var path = p === 'tee' ? D.TEE.front : p === 'hoodie' ? D.HOOD.body + D.HOOD.hoodFront + D.HOOD.sleeve : '';
    if (p === 'hoodie') return '<svg viewBox="0 0 1000 1100"><path d="' + D.HOOD.sleeve + '"/><path d="' + D.HOOD.sleeve + '" ' + D.MIRROR + '/><path d="' + D.HOOD.body + '"/><path d="' + D.HOOD.hoodFront + '"/><path d="' + D.HOOD.band + '"/></svg>';
    if (p === 'sticker') return '<svg viewBox="0 0 1000 1100"><circle cx="500" cy="550" r="360"/></svg>';
    return '<svg viewBox="0 0 1000 1100"><path d="' + path + '"/></svg>';
  }

  function renderLeft() {
    var d = design();
    $('#products').innerHTML = Object.keys(PRODUCTS).map(function (p) {
      return '<button class="card' + (p === state.product ? ' on' : '') + '" data-product="' + p + '">' + thumb(p) + '<span>' + PRODUCTS[p].name + '</span></button>';
    }).join('');
    $('#colorTitle').textContent = state.product === 'sticker' ? 'Sticker colour' : 'Garment colour';
    $('#itemColors').innerHTML = swatches(ITEM_COLORS, d.color, 'data-item');
    var so = $('#stickerOpts');
    so.hidden = state.product !== 'sticker';
    if (state.product === 'sticker') {
      var s = d.sticker, one = s.shape === 'circle' || s.shape === 'square';
      so.innerHTML = '<h3>Sticker</h3>' +
        '<div class="seg">' + SHAPES.map(function (sh) {
          return '<button data-shape="' + sh[0] + '"' + (s.shape === sh[0] ? ' class="on"' : '') + '>' + sh[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="row2"><label>' + (s.shape === 'circle' ? 'Diameter' : s.shape === 'diecut' ? 'Max width' : 'Width') +
        ' <input type="number" step=".5" min="2" max="40" data-st="w" value="' + s.w + '"> cm</label>' +
        (one ? '' : '<label>' + (s.shape === 'diecut' ? 'Max height' : 'Height') + ' <input type="number" step=".5" min="1" max="40" data-st="h" value="' + s.h + '"> cm</label>') + '</div>' +
        (s.shape === 'diecut'
          ? '<label class="range">White edge <input type="range" min="0" max="8" step=".5" data-st="edge" value="' + s.edge + '"><output>' + s.edge + ' mm</output></label>' +
            '<div class="sub">Edge colour</div><div class="sw">' + swatches(INK_COLORS, s.edgeColor, 'data-edge') + '</div>'
          : '');
    }
    $('#presets').innerHTML = PRESETS.map(function (p, i) {
      return '<button data-preset="' + i + '"><b>' + p.name + '</b><span>' + p.sub + '</span></button>';
    }).join('');
  }

  function renderViews() {
    var vs = PRODUCTS[state.product].views;
    $('#views').innerHTML = Object.keys(vs).map(function (v) {
      var n = design().layers[v].length;
      return '<button data-view="' + v + '"' + (v === state.view ? ' class="on"' : '') + '>' + vs[v].label + (n ? ' <i>' + n + '</i>' : '') + '</button>';
    }).join('');
    $('#undo').disabled = !past.length;
    $('#redo').disabled = !future.length;
    $('#guidesBtn').classList.toggle('on', ui.guides);
    $('#wearBtn').classList.toggle('on', ui.wear);
    $('#wearBtn').hidden = state.product === 'sticker';
  }

  function layerLabel(l) {
    return l.type === 'text' || l.type === 'ring' ? '“' + esc(l.text.length > 22 ? l.text.slice(0, 21) + '…' : l.text) + '”' : TYPES[l.type].name;
  }
  function renderLayers() {
    var ls = layers();
    $('#layers').innerHTML = ls.length ? ls.slice().reverse().map(function (l) {
      return '<div class="layer' + (l.id === ui.sel ? ' on' : '') + '" data-pick="' + l.id + '">' +
        '<span class="dot" style="background:' + l.color + '"></span><span class="nm">' + layerLabel(l) + '</span>' +
        '<button title="Bring forward" data-act="up" data-id="' + l.id + '">↑</button>' +
        '<button title="Send backward" data-act="down" data-id="' + l.id + '">↓</button>' +
        '<button title="Delete" data-act="del" data-id="' + l.id + '">✕</button></div>';
    }).join('') : '<p class="empty">Nothing on the ' + PRODUCTS[state.product].views[state.view].label.toLowerCase() + ' yet. Add the mark or the logo from the left.</p>';
  }

  function renderProps() {
    var l = selected(), el = $('#props');
    if (!l) { el.innerHTML = '<h3>Selected</h3><p class="empty">Select a print on the ' + PRODUCTS[state.product].name.toLowerCase() + ' or in the layer list.</p>'; return; }
    var t = TYPES[l.type], isText = l.type === 'text' || l.type === 'ring';
    var max = l.type === 'text' ? 8 : state.product === 'sticker' ? 40 : 45;
    var html = '<h3>' + t.name + '</h3>';
    if (isText) {
      html += '<label class="blk">Text <input type="text" data-p="text" value="' + esc(l.text) + '"></label>' +
        '<div class="seg"><button data-font="serif"' + (l.font === 'serif' ? ' class="on"' : '') + ' style="font-family:var(--serif)">Tagesschrift</button>' +
        '<button data-font="sans"' + (l.font !== 'serif' ? ' class="on"' : '') + ' style="font-family:var(--sans);font-weight:600">General Sans</button></div>';
    }
    html += '<label class="range">' + t.sizeLabel + ' <input type="range" min=".3" max="' + max + '" step=".1" data-p="size" value="' + l.size + '">' +
      '<span><input type="number" min=".3" max="' + max + '" step=".1" data-p="size" value="' + l.size + '"> cm</span></label>';
    if (l.type === 'ring') html += '<label class="range">Text size <input type="range" min=".2" max="3" step=".02" data-p="fs" value="' + l.fs + '"><span><input type="number" min=".2" max="3" step=".02" data-p="fs" value="' + l.fs + '"> cm</span></label>';
    if (isText && l.type === 'text') html += '<label class="range">Letter spacing <input type="range" min="-.05" max=".6" step=".01" data-p="ls" value="' + (l.ls || 0) + '"><output>' + (l.ls || 0) + ' em</output></label>';
    html += '<label class="range">Rotation <input type="range" min="-180" max="180" step="1" data-p="rot" value="' + (l.rot || 0) + '">' +
      '<span><input type="number" min="-180" max="180" step="1" data-p="rot" value="' + (l.rot || 0) + '">°</span></label>';
    html += '<div class="sub">' + (l.type === 'glitch' ? 'Core colour' : 'Colour') + '</div><div class="sw">' + swatches(INK_COLORS, l.color, 'data-ink') + '</div>';
    if (l.type === 'glitch') {
      html += '<div class="sub">Split colour A</div><div class="sw">' + swatches(INK_COLORS, l.c2, 'data-c2') + '</div>' +
        '<div class="sub">Split colour B</div><div class="sw">' + swatches(INK_COLORS, l.c3, 'data-c3') + '</div>';
    }
    var front = state.product !== 'sticker' && state.view === 'front';
    html += '<div class="sub">Position</div><div class="btns">' +
      '<button data-act="cx">Centre ↔</button><button data-act="cy">Centre ↕</button><button data-act="top">Top of area</button>' +
      (front ? '<button data-act="chest">Left chest</button>' : '') + '</div>' +
      '<div class="btns"><button data-act="flip">Flip</button><button data-act="dup">Duplicate</button><button data-act="del" data-id="' + l.id + '" class="danger">Delete</button></div>';
    el.innerHTML = html;
  }
  function renderPanels() { renderViews(); renderLayers(); renderProps(); }
  function renderAll() { renderLeft(); renderStage(); renderPanels(); }

  // ---------------------------------------------------------------- actions
  function addLayer(type, o) {
    var d = design(), a = areaOf(state.product, state.view, d), upc = upcOf(state.product, d);
    var sleeve = PRODUCTS[state.product].views[state.view].sleeve;
    var dark = D.dark(d.color), col = state.product === 'sticker' ? (dark ? C.paper : C.ink) : dark ? C.pink : C.ink;
    var fit = a.w / upc; // print-area width, cm
    var size = type === 'mark' ? Math.min(fit * .6, state.product === 'sticker' ? fit * .8 : 20)
      : type === 'logo' ? fit * .85 : type === 'glitch' ? fit * .7 : type === 'ring' ? Math.min(a.w, a.h) / upc * .8
      : Math.max(.5, r1(fit * .07));
    var l = L(type, a.x + a.w / 2, a.y + (sleeve ? a.h / 2 : a.h * (state.product === 'sticker' ? .5 : .35)), r1(size), col, o);
    if (sleeve) { l.rot = 81.5; l.x = 805; }
    if (l.type === 'ring') l.fs = r1(l.size * .09) || .3;
    layers().push(l);
    ui.sel = l.id;
    commit(); renderStage(); renderPanels();
  }
  function act(what, id) {
    var ls = layers(), l = id ? ls.filter(function (x) { return x.id === id; })[0] : selected();
    if (!l) return;
    var i = ls.indexOf(l), d = design(), a = areaOf(state.product, state.view, d), b = localBox(l);
    switch (what) {
      case 'del': ls.splice(i, 1); if (ui.sel === l.id) ui.sel = null; break;
      case 'up': if (i < ls.length - 1) { ls.splice(i, 1); ls.splice(i + 1, 0, l); } break;
      case 'down': if (i > 0) { ls.splice(i, 1); ls.splice(i - 1, 0, l); } break;
      case 'dup': var c = JSON.parse(JSON.stringify(l)); c.id = lid(); c.x += 20; c.y += 20; ls.push(c); ui.sel = c.id; break;
      case 'flip': l.flip = !l.flip; break;
      case 'cx': l.x = r1(a.x + a.w / 2); break;
      case 'cy': l.y = r1(a.y + a.h / 2); break;
      case 'top': if (b) l.y = r1(a.y - b.y); break;
      // Left chest: the wearer's left, about 10 cm wide, a hand below the collar.
      case 'chest':
        if (l.type === 'mark' || l.type === 'glitch') l.size = 10; else if (l.type === 'logo') l.size = 12;
        l.rot = 0;
        l.x = r1(state.product === 'tee' ? 625 : 622);
        l.y = r1(state.product === 'tee' ? 263 : 350);
        break;
    }
    commit(); renderStage(); renderPanels();
  }

  function bind() {
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', function () { drawArea(); drawOverlay(); });

    document.addEventListener('click', function (e) {
      var t = e.target.closest('button,[data-pick]');
      if (!t) return;
      var v;
      if ((v = t.getAttribute('data-product'))) { state.product = v; state.view = 'front'; ui.sel = null; commit(); renderAll(); }
      else if ((v = t.getAttribute('data-view'))) { state.view = v; ui.sel = null; renderStage(); renderPanels(); }
      else if ((v = t.getAttribute('data-item'))) { design().color = v; commit(); renderLeft(); renderStage(); }
      else if ((v = t.getAttribute('data-edge'))) { design().sticker.edgeColor = v; commit(); renderLeft(); renderStage(); }
      else if ((v = t.getAttribute('data-shape'))) { design().sticker.shape = v; commit(); renderLeft(); renderStage(); renderPanels(); }
      else if ((v = t.getAttribute('data-preset'))) {
        if (!confirm('Replace the ' + PRODUCTS[PRESETS[+v].product].name.toLowerCase() + ' design with “' + PRESETS[+v].name + '”? (Undo brings it back.)')) return;
        applyPreset(PRESETS[+v]);
      }
      else if ((v = t.getAttribute('data-add'))) {
        var o = t.getAttribute('data-text') ? { text: t.getAttribute('data-text'), font: t.getAttribute('data-font') || 'serif', ls: +(t.getAttribute('data-ls') || 0) } : null;
        addLayer(v, o);
      }
      else if ((v = t.getAttribute('data-ink'))) { selected().color = v; commit(); renderStage(); renderPanels(); }
      else if ((v = t.getAttribute('data-c2'))) { selected().c2 = v; commit(); renderStage(); renderPanels(); }
      else if ((v = t.getAttribute('data-c3'))) { selected().c3 = v; commit(); renderStage(); renderPanels(); }
      else if ((v = t.getAttribute('data-font'))) { selected().font = v; commit(); renderStage(); renderPanels(); }
      else if ((v = t.getAttribute('data-act'))) { e.stopPropagation(); act(v, t.getAttribute('data-id')); }
      else if ((v = t.getAttribute('data-pick'))) { ui.sel = v; drawOverlay(); renderPanels(); }
      else if (t.id === 'undo') undo();
      else if (t.id === 'redo') redo();
      else if (t.id === 'guidesBtn') { ui.guides = !ui.guides; drawArea(); renderViews(); }
      else if (t.id === 'wearBtn') { ui.wear = !ui.wear; renderStage(); renderViews(); }
      else if (t.id === 'bgBtn') { ui.bg = ui.bg === 'studio' ? 'dark' : 'studio'; renderStage(); }
      else if (t.id === 'resetBtn') {
        if (!confirm('Clear the ' + PRODUCTS[state.product].name.toLowerCase() + '? (Undo brings it back.)')) return;
        var d = design(); Object.keys(d.layers).forEach(function (k) { d.layers[k] = []; }); ui.sel = null; commit(); renderAll();
      }
      else if (t.id === 'pngBtn') exportPng();
      else if (t.id === 'svgBtn') exportSvg();
      else if (t.id === 'linkBtn') shareLink(t);
    });

    // Live updates while dragging a slider or typing; one undo step on change.
    document.addEventListener('input', function (e) {
      var t = e.target, v;
      if ((v = t.getAttribute('data-p'))) {
        var l = selected(); if (!l) return;
        l[v] = v === 'text' ? t.value : +t.value;
        [].forEach.call(document.querySelectorAll('[data-p="' + v + '"]'), function (o) { if (o !== t) o.value = t.value; });
        var out = t.parentNode.querySelector('output'); if (out) out.textContent = t.value + ' em';
        renderStage(); renderLayers();
      } else if ((v = t.getAttribute('data-st'))) {
        design().sticker[v] = +t.value;
        var o2 = t.parentNode.querySelector('output'); if (o2) o2.textContent = t.value + ' mm';
        renderStage();
      } else if (t.hasAttribute('data-item-custom')) { design().color = t.value; renderStage(); }
      else if (t.hasAttribute('data-edge-custom')) { design().sticker.edgeColor = t.value; renderStage(); }
      else if (t.hasAttribute('data-ink-custom')) { selected().color = t.value; renderStage(); }
      else if (t.hasAttribute('data-c2-custom')) { selected().c2 = t.value; renderStage(); }
      else if (t.hasAttribute('data-c3-custom')) { selected().c3 = t.value; renderStage(); }
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t.closest('.ed')) return;
      commit();
      if (t.getAttribute('data-st')) renderLeft();
      if (t.type === 'color') { renderLeft(); renderProps(); }
      renderViews();
      drawOverlay();
    });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' && e.target.type !== 'range' && e.target.type !== 'color' || tag === 'textarea';
      var mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); return; }
      if (typing) return;
      var l = selected(); if (!l) return;
      if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); act('dup'); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); act('del'); return; }
      if (e.key === 'Escape') { ui.sel = null; drawOverlay(); renderPanels(); return; }
      var step = upcOf(state.product, design()) * (e.shiftKey ? 1 : .1); // 1 cm or 1 mm
      var dx = { ArrowLeft: -step, ArrowRight: step }[e.key] || 0, dy = { ArrowUp: -step, ArrowDown: step }[e.key] || 0;
      if (dx || dy) { e.preventDefault(); l.x = r1(l.x + dx); l.y = r1(l.y + dy); commit(); renderStage(); renderPanels(); }
    });
  }

  // ---------------------------------------------------------------- export
  var fontCache = null;
  function fontFaces() {
    if (fontCache) return fontCache;
    var files = [['General Sans', 'general-sans-variable.woff2', 'font-weight:200 700'], ['Tagesschrift', 'tagesschrift-latin.woff2', '']];
    function one(f) {
      var urls = ['/fonts/' + f[1], SITE + 'fonts/' + f[1]];
      function next(i) {
        if (i >= urls.length) return Promise.resolve('');
        return fetch(urls[i]).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.blob();
        }).then(function (b) {
          return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); });
        }).then(function (data) {
          return '@font-face{font-family:"' + f[0] + '";src:url(' + data + ') format("woff2");' + f[2] + '}';
        }).catch(function () { return next(i + 1); });
      }
      return next(0);
    }
    fontCache = Promise.all(files.map(one)).then(function (a) { return a.join(''); });
    return fontCache;
  }
  function download(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function fileBase() {
    return 'msup-' + state.product + '-' + new Date().toISOString().slice(0, 10);
  }

  // Mock-up: every placement side by side, like the sheets in merch/mockups/.
  function exportPng() {
    var btn = $('#pngBtn'); btn.disabled = true;
    fontFaces().then(function (ff) {
      var d = design(), views = Object.keys(PRODUCTS[state.product].views);
      if (state.product === 'hoodie') views = ['front', 'back']; // the sleeve shows on the front
      var W = 1000 * views.length + 120, Hh = 1260;
      var body = views.map(function (v, i) {
        return '<g transform="translate(' + (60 + i * 1000) + ' 80)">' + productSvg(state.product, v, d, ui.wear) + '</g>' +
          '<text class="sans" x="' + (560 + i * 1000) + '" y="1215" text-anchor="middle" font-size="20" letter-spacing="4" fill="#6d6a72">' +
          (state.product === 'sticker' ? '' : PRODUCTS[state.product].views[v].label.toUpperCase()) + '</text>';
      }).join('');
      var out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '">' +
        '<defs><style>' + ff + FONT_CSS + '</style>' + D.DEFS + '</defs>' +
        '<rect width="' + W + '" height="' + Hh + '" fill="' + BG[ui.bg] + '"/>' +
        '<rect width="' + W + '" height="' + Hh + '" filter="url(#grain)" opacity=".05"/>' + body +
        D.mark(W - 130, 40, 80, D.dark(BG[ui.bg]) ? C.paper : C.ink) + '</svg>';
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas'), s = 1.5;
        cv.width = W * s; cv.height = Hh * s;
        var cx = cv.getContext('2d'); cx.scale(s, s); cx.drawImage(img, 0, 0);
        cv.toBlob(function (b) { download(fileBase() + '-mockup.png', b); btn.disabled = false; }, 'image/png');
      };
      img.onerror = function () { btn.disabled = false; alert('Could not render the mock-up.'); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(out);
    });
  }

  // Print file: the artwork alone for the current placement, at real size
  // (width/height in cm), no garment and no wear. Stickers get their shape
  // and a CutContour line for the cutter.
  function exportSvg() {
    fontFaces().then(function (ff) {
      var d = design(), upc = upcOf(state.product, d), v = state.view;
      var a = areaOf(state.product, v, d), inner;
      if (state.product === 'sticker') {
        var s = stickerSvg(d, true);
        if (d.sticker.shape === 'diecut') {
          inner = '<g id="CutContour">' + s.cut + '</g>' + s.art;
        } else {
          inner = s.shape + s.art + '<g id="CutContour">' + shapeSvg(d.sticker.shape, s.b, 'none', 'stroke="#ec008c" stroke-width="' + .025 * upc + '"') + '</g>';
        }
        var m = d.sticker.shape === 'diecut' ? d.sticker.edge / 10 * upc + 2 : 0;
        a = { x: a.x - m, y: a.y - m, w: a.w + 2 * m, h: a.h + 2 * m };
      } else {
        inner = prints(d.layers[v], upc);
      }
      var out = '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<!-- Maryland Supreme merch print file: ' + PRODUCTS[state.product].name + ', ' + PRODUCTS[state.product].views[v].label +
        '. Real size: ' + r1(a.w / upc) + ' x ' + r1(a.h / upc) + ' cm. ' + (state.product === 'sticker' ? 'The CutContour group is the cut line.' : 'The artboard is the print area; position it on the garment as in the mock-up.') + ' -->\n' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + r1(a.w / upc) + 'cm" height="' + r1(a.h / upc) + 'cm" viewBox="' + a.x + ' ' + a.y + ' ' + a.w + ' ' + a.h + '">' +
        '<defs><style>' + ff + FONT_CSS + '</style>' + D.SYMBOLS + '</defs>' + inner + '</svg>\n';
      download(fileBase() + '-' + v + '-print.svg', new Blob([out], { type: 'image/svg+xml' }));
    });
  }

  function shareLink(btn) {
    var url = location.href.replace(/#.*$/, '') + '#d=' + encode(snap());
    history.replaceState(null, '', url);
    var done = function () { var o = btn.textContent; btn.textContent = 'Link copied'; setTimeout(function () { btn.textContent = o; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link:', url); });
    else prompt('Copy this link:', url);
  }

  // ---------------------------------------------------------------- start
  function start(logoSvg) {
    var sym = logoSvg.match(/<symbol[\s\S]*<\/symbol>/);
    D = MD.createMerchDraw(sym ? sym[0] : MD.makeSymbols(logoSvg));
    svg = $('#stage');
    load();
    bind();
    renderAll();
    if (document.fonts) document.fonts.ready.then(function () { drawOverlay(); status(); });
  }
  var me = document.currentScript;
  fetch(new URL('../merch/art/logo-paper.svg', me.src)).then(function (r) {
    if (!r.ok) throw new Error('logo: HTTP ' + r.status);
    return r.text();
  }).then(start).catch(function (e) {
    $('#stageWrap').innerHTML = '<div class="err"><b>Couldn\'t load the logo.</b><br>' + esc(e.message) +
      (location.protocol === 'file:' ? '<br>Open this page through a web server (python3 -m http.server from the repo root).' : '') + '</div>';
  });
})();
