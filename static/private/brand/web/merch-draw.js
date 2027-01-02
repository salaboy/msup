/* Merch drawing kit: garments, stickers and the logo as SVG strings. Shared by
 * scripts/build-merch-mockups.js (Node, renders the JPG mock-ups) and the
 * merch editor (brand/merch-editor.html, browser), so both draw the same tee
 * and hoodie.
 *
 * createMerchDraw(symbols) takes the two logo <symbol>s (#mark, #logo, with
 * fill="currentColor"). makeSymbols(logoSvg) builds them from msup
 * static/logo.svg: its first four paths are the ∑ ∞! mark, the <g> after them
 * is the MARYLAND SUPREME! wordmark.
 *
 * Units: the tee is drawn with a 550-unit chest (55 cm pit to pit, size L), so
 * 1 unit = 1 mm; the hoodie's chest is 490 units for 60 cm. Both sit in a
 * 1000 × 1100 box.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MerchDraw = factory();
})(this, function () {
  'use strict';

  var LOGO_W = 162.654, MARK_W = 53.08, H = 30;

  // Site tokens (msup static/style.css).
  var C = {
    ink: '#181719', ink2: '#232224', paper: '#eff1f5',
    pink: '#e95eb6', coral: '#e95e60', pinkDeep: '#b81f82',
    studio: '#e6e4e8'
  };

  function makeSymbols(logoSvg) {
    var inner = logoSvg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
      .replace(/fill="#EFF1F5"/gi, 'fill="currentColor"');
    var markPaths = inner.slice(0, inner.indexOf('<g')).trim();
    return '<symbol id="mark" viewBox="0 0 ' + MARK_W + ' ' + H + '" overflow="visible">' + markPaths + '</symbol>\n' +
      '<symbol id="logo" viewBox="0 0 ' + LOGO_W + ' ' + H + '" overflow="visible">' + inner + '</symbol>';
  }

  function createMerchDraw(SYMBOLS) {
    // Filters shared by every mock-up: garment drop shadow, cotton grain, worn
    // screen-print ink, soft fold shadows.
    var DEFS = '\n' +
      '<filter id="drop" x="-20%" y="-20%" width="140%" height="140%">\n' +
      '  <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000" flood-opacity=".22"/></filter>\n' +
      '<filter id="grain" x="0" y="0" width="100%" height="100%">\n' +
      '  <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/>\n' +
      '  <feColorMatrix type="saturate" values="0"/></filter>\n' +
      '<filter id="ink" x="-5%" y="-5%" width="110%" height="110%">\n' +
      '  <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n"/>\n' +
      '  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.6" result="m"/>\n' +
      '  <feComposite in="SourceGraphic" in2="m" operator="in"/></filter>\n' +
      '<filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>\n' +
      '<filter id="sticker" x="-20%" y="-20%" width="140%" height="140%">\n' +
      '  <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#000" flood-opacity=".28"/></filter>\n' +
      '<linearGradient id="sideShade" x1="0" x2="1">\n' +
      '  <stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".14" stop-color="#000" stop-opacity="0"/>\n' +
      '  <stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>\n' +
      '<radialGradient id="sheen" cx=".5" cy=".3" r=".6">\n' +
      '  <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>\n' +
      SYMBOLS;

    var markH = function (w) { return w * H / MARK_W; };
    var logoH = function (w) { return w * H / LOGO_W; };

    function mark(x, y, w, color, extra) {
      return '<use href="#mark" x="' + x + '" y="' + y + '" width="' + w + '" height="' + markH(w) + '" color="' + color + '" ' + (extra || '') + '/>';
    }
    function logo(x, y, w, color, extra) {
      return '<use href="#logo" x="' + x + '" y="' + y + '" width="' + w + '" height="' + logoH(w) + '" color="' + color + '" ' + (extra || '') + '/>';
    }
    // The mark cut into horizontal bands, some shifted, with a pink/coral
    // channel split: the "noise" in the prism as a two-colour print. `extra`
    // goes on every copy (the die-cut outline pass uses it for the stroke).
    var n = 0;
    function uid(p) { return p + (n++); }
    function glitchMark(x, y, w, core, a, b, extra) {
      a = a || C.pink; b = b || C.coral; extra = extra || '';
      var h = markH(w), id = uid('gl');
      var bands = [[0, .12, 0], [.12, .2, .07], [.2, .41, 0], [.41, .47, -.11], [.47, .62, .03],
        [.62, .66, .16], [.66, .83, 0], [.83, .9, -.05], [.9, 1.01, 0]];
      var clips = '', body = '';
      bands.forEach(function (bd, i) {
        clips += '<clipPath id="' + id + 'c' + i + '"><rect x="' + (x - w) + '" y="' + (y + bd[0] * h) + '" width="' + (w * 3) + '" height="' + ((bd[1] - bd[0]) * h) + '"/></clipPath>';
        var off = bd[2] * w;
        body += '<g clip-path="url(#' + id + 'c' + i + ')">' +
          mark(x + off - w * .035, y, w, a, 'style="mix-blend-mode:multiply" ' + extra) +
          mark(x + off + w * .035, y, w, b, 'style="mix-blend-mode:multiply" ' + extra) +
          mark(x + off, y, w, core, extra) + '</g>';
      });
      var lines = '';
      [.31, .545, .74].forEach(function (t, i) {
        lines += '<rect x="' + (x - w * .08) + '" y="' + (y + t * h) + '" width="' + (w * (1.16 - i * .2)) + '" height="' + (h * .012) + '" fill="' + core + '"/>';
      });
      return '<defs>' + clips + '</defs><g>' + body + lines + '</g>';
    }
    function text(x, y, s, size, color, o) {
      o = o || {};
      var cls = o.serif ? 'serif' : 'sans';
      var anchor = o.anchor ? 'text-anchor="' + o.anchor + '"' : '';
      var ls = o.ls != null ? 'letter-spacing="' + o.ls + '"' : '';
      var tr = o.rotate ? 'transform="rotate(' + o.rotate + ' ' + x + ' ' + y + ')"' : '';
      return '<text class="' + cls + '" x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + color + '" ' + anchor + ' ' + ls + ' ' + tr + '>' + s + '</text>';
    }

    // ------------------------------------------------------------ garments
    var TEE = {
      front: 'M385 70C420 135 580 135 615 70L800 118C860 170 915 250 960 330L835 405L775 335C770 560 772 800 780 1030C600 1052 400 1052 220 1030C228 800 230 560 225 335L165 405L40 330C85 250 140 170 200 118Z',
      back: 'M385 70C430 92 570 92 615 70L800 118C860 170 915 250 960 330L835 405L775 335C770 560 772 800 780 1030C600 1052 400 1052 220 1030C228 800 230 560 225 335L165 405L40 330C85 250 140 170 200 118Z'
    };
    function shade(rgb, k) { // k<0 darker, k>0 lighter
      var v = parseInt(rgb.slice(1), 16);
      var f = function (c) { return Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k); };
      return '#' + [v >> 16, (v >> 8) & 255, v & 255].map(f).map(function (c) { return c.toString(16).padStart(2, '0'); }).join('');
    }
    function dark(col) { return parseInt(col.slice(1, 3), 16) + parseInt(col.slice(3, 5), 16) + parseInt(col.slice(5, 7), 16) < 200; }

    function tee(view, col, prints) {
      var id = uid('tee');
      var p = TEE[view];
      var line = dark(col) ? shade(col, .18) : shade(col, -.2);
      var inside = shade(col, dark(col) ? .08 : -.35);
      var neck = view === 'front'
        ? '<path d="M385 70C420 135 580 135 615 70C580 52 420 52 385 70Z" fill="' + inside + '"/>' +
          '<path d="M385 70C420 135 580 135 615 70" fill="none" stroke="' + shade(col, dark(col) ? .06 : -.08) + '" stroke-width="18"/>' +
          '<path d="M378 80C420 150 580 150 622 80" fill="none" stroke="' + line + '" stroke-width="1.6" stroke-dasharray="6 5" opacity=".7"/>'
        : '<path d="M385 70C430 92 570 92 615 70" fill="none" stroke="' + shade(col, dark(col) ? .06 : -.08) + '" stroke-width="18"/>' +
          '<path d="M380 82C430 106 570 106 620 82" fill="none" stroke="' + line + '" stroke-width="1.6" stroke-dasharray="6 5" opacity=".7"/>';
      return '<g>' +
        '<clipPath id="' + id + '"><path d="' + p + '"/></clipPath>' +
        '<path d="' + p + '" fill="' + col + '" filter="url(#drop)"/>' +
        '<g clip-path="url(#' + id + ')">' +
        '<g filter="url(#ink)">' + prints + '</g>' +
        '<rect width="1000" height="1100" filter="url(#grain)" opacity=".07" style="mix-blend-mode:multiply"/>' +
        '<rect width="1000" height="1100" fill="url(#sideShade)"/>' +
        '<rect width="1000" height="1100" fill="url(#sheen)"/>' +
        '<path d="M300 420C330 620 310 820 340 1040M700 430C670 640 690 830 660 1040M120 300C170 330 200 350 230 350M880 300C830 330 800 350 770 350" ' +
        'stroke="#000" stroke-width="26" fill="none" opacity=".07" filter="url(#soft)"/>' +
        '<path d="M200 118C215 190 222 260 225 335M800 118C785 190 778 260 775 335" fill="none" stroke="' + line + '" stroke-width="2"/>' +
        '<path d="M58 316L178 390M942 316L822 390M225 1008C400 1028 600 1028 775 1008" fill="none" stroke="' + line + '" stroke-width="1.6" stroke-dasharray="6 5" opacity=".8"/>' +
        '</g>' + neck +
        '<path d="' + p + '" fill="none" stroke="' + shade(col, -.25) + '" stroke-width="1.5" opacity=".5"/>' +
        '</g>';
    }

    var HOOD = {
      sleeve: 'M235 185C180 300 130 600 100 925L200 935C215 760 235 560 255 420Z',
      cuff: 'M100 925L94 1018L196 1022L200 935Z',
      body: 'M235 185L375 135C420 175 580 175 625 135L765 185C755 300 750 360 745 420L760 990L240 990L255 420C250 360 245 300 235 185Z',
      band: 'M240 985L760 985L756 1078L244 1078Z',
      hoodFront: 'M340 190C300 80 380 10 500 10C620 10 700 80 660 190C620 240 560 265 500 272C440 265 380 240 340 190Z',
      hoodOpen: 'M395 170C380 100 430 60 500 60C570 60 620 100 605 170C575 205 540 222 500 226C460 222 425 205 395 170Z',
      hoodBack: 'M356 160C344 60 420 18 500 18C580 18 656 60 644 160C654 240 600 310 500 330C400 310 346 240 356 160Z',
      pocket: 'M320 700L680 700C700 780 720 850 735 960L265 960C280 850 300 780 320 700Z'
    };
    // The wearer's left sleeve (right on screen) is HOOD.sleeve mirrored.
    var MIRROR = 'transform="translate(1000 0) scale(-1 1)"';
    function hoodie(view, col, prints, sleevePrint) {
      sleevePrint = sleevePrint || '';
      var id = uid('hd');
      var line = dark(col) ? shade(col, .16) : shade(col, -.2);
      var rib = shade(col, dark(col) ? .05 : -.07);
      var sleeves =
        '<path d="' + HOOD.sleeve + '" fill="' + col + '"/><path d="' + HOOD.sleeve + '" fill="' + col + '" ' + MIRROR + '/>' +
        '<path d="' + HOOD.cuff + '" fill="' + rib + '"/><path d="' + HOOD.cuff + '" fill="' + rib + '" ' + MIRROR + '/>';
      var ribLines = function (x0, x1, y0, y1) {
        var s = ''; for (var x = x0; x <= x1; x += 9) s += 'M' + x + ' ' + y0 + 'L' + x + ' ' + y1; return s;
      };
      var front = view === 'front';
      return '<g>' +
        '<clipPath id="' + id + 'b"><path d="' + HOOD.body + '"/></clipPath>' +
        '<clipPath id="' + id + 's"><path d="' + HOOD.sleeve + '" ' + MIRROR + '/></clipPath>' +
        '<g filter="url(#drop)">' + sleeves +
        '<path d="' + HOOD.body + '" fill="' + col + '"/><path d="' + HOOD.band + '" fill="' + rib + '"/>' +
        (front ? '<path d="' + HOOD.hoodFront + '" fill="' + col + '"/>' : '') + '</g>' +
        '<path d="' + ribLines(246, 754, 990, 1074) + ribLines(100, 196, 932, 1018) + '" stroke="' + line + '" stroke-width="1" opacity=".5"/>' +
        '<path d="' + ribLines(804, 900, 932, 1018) + '" stroke="' + line + '" stroke-width="1" opacity=".5"/>' +
        '<clipPath id="' + id + 'a"><path d="' + HOOD.sleeve + '"/><path d="' + HOOD.sleeve + '" ' + MIRROR + '/><path d="' + HOOD.body + '"/></clipPath>' +
        '<g clip-path="url(#' + id + 's)"><g filter="url(#ink)">' + sleevePrint + '</g></g>' +
        '<g clip-path="url(#' + id + 'a)">' +
        '<rect width="1000" height="1100" filter="url(#grain)" opacity=".08" style="mix-blend-mode:multiply"/>' +
        '<rect width="1000" height="1100" fill="url(#sheen)"/></g>' +
        '<g clip-path="url(#' + id + 'b)">' +
        '<g filter="url(#ink)">' + prints + '</g>' +
        '<rect x="230" width="540" height="1100" fill="url(#sideShade)"/>' +
        '<path d="M330 440C350 640 330 820 350 990M670 440C650 640 670 820 650 990" stroke="#000" stroke-width="30" fill="none" opacity=".08" filter="url(#soft)"/>' +
        '</g>' +
        '<path d="M180 420C170 600 150 780 140 920M820 420C830 600 850 780 860 920" stroke="#000" stroke-width="22" fill="none" opacity=".1" filter="url(#soft)"/>' +
        '<path d="M235 185C245 260 252 340 255 420M765 185C755 260 748 340 745 420" fill="none" stroke="' + line + '" stroke-width="2"/>' +
        (front
          ? '<path d="' + HOOD.pocket + '" fill="' + col + '" stroke="' + line + '" stroke-width="2"/>' +
            '<path d="M330 712L690 712M282 948L722 948" stroke="' + line + '" stroke-width="1.5" stroke-dasharray="6 5" opacity=".8"/>' +
            '<path d="M320 700C300 780 285 860 272 960M680 700C700 780 715 860 728 960" stroke="#000" stroke-width="10" opacity=".15" fill="none" filter="url(#soft)"/>' +
            '<path d="' + HOOD.hoodOpen + '" fill="' + shade(col, dark(col) ? -.5 : -.45) + '"/>' +
            '<path d="' + HOOD.hoodOpen + '" fill="none" stroke="' + rib + '" stroke-width="10"/>' +
            '<path d="M500 272L462 218M500 272L538 218" stroke="' + line + '" stroke-width="2" fill="none"/>' +
            '<circle cx="455" cy="238" r="7" fill="' + shade(col, -.4) + '" stroke="#c9c9cc" stroke-width="2"/>' +
            '<circle cx="545" cy="238" r="7" fill="' + shade(col, -.4) + '" stroke="#c9c9cc" stroke-width="2"/>' +
            '<path d="M455 240C448 300 462 360 448 430M545 240C552 310 538 370 552 450" stroke="' + C.paper + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
            '<rect x="442" y="428" width="12" height="26" rx="3" fill="#bdbdc2"/><rect x="546" y="448" width="12" height="26" rx="3" fill="#bdbdc2"/>'
          : '<path d="' + HOOD.hoodBack + '" fill="' + shade(col, dark(col) ? .03 : -.03) + '" filter="url(#drop)"/>' +
            '<path d="M500 20C503 130 503 230 500 328" stroke="' + line + '" stroke-width="2" fill="none"/>' +
            '<path d="M362 170C380 260 430 310 500 328M638 170C620 260 570 310 500 328" stroke="#000" stroke-width="16" fill="none" opacity=".08" filter="url(#soft)"/>') +
        '</g>';
    }

    // ------------------------------------------------------------ stickers
    function dieCut(x, y, w, fill, border, bw) {
      border = border || '#fff'; bw = bw == null ? 7 : bw;
      return '<g filter="url(#sticker)">' +
        '<use href="#mark" x="' + x + '" y="' + y + '" width="' + w + '" height="' + markH(w) + '" color="' + border + '" stroke="' + border + '" stroke-width="' + bw + '" stroke-linejoin="round"/>' +
        mark(x, y, w, fill) + '</g>';
    }
    function seal(cx, cy, r, bg, fg, id, words) {
      words = words || 'MARYLAND SUPREME · SIGNAL HIDDEN IN THE NOISE · ';
      var rr = r - 34, len = 2 * Math.PI * rr * .995;
      return '<g filter="url(#sticker)">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + bg + '"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 10) + '" fill="none" stroke="' + fg + '" stroke-width="2"/>' +
        ringPath(cx, cy, rr, id) +
        '<text class="sans" font-size="' + Math.min(r * .15, len / words.length * 1.25) + '" fill="' + fg + '"><textPath href="#' + id + '" textLength="' + len + '" lengthAdjust="spacing">' + words + '</textPath></text>' +
        mark(cx - r * .38, cy - markH(r * .76) / 2, r * .76, fg) + '</g>';
    }
    function ringPath(cx, cy, r, id) {
      return '<path id="' + id + '" d="M' + (cx - r) + ' ' + cy + 'A' + r + ' ' + r + ' 0 1 1 ' + (cx + r) + ' ' + cy + 'A' + r + ' ' + r + ' 0 1 1 ' + (cx - r) + ' ' + cy + '" fill="none"/>';
    }
    // A square sticker with the glitch mark kept inside its edge.
    function glitchSquare(x, y, s, id) {
      return '<g filter="url(#sticker)"><rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + (s * .8) + '" rx="' + (s * .08) + '" fill="' + C.ink + '"/></g>' +
        '<clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + (s * .8) + '" rx="' + (s * .08) + '"/></clipPath>' +
        '<g clip-path="url(#' + id + ')">' + glitchMark(x + s * .12, y + s * .4 - markH(s * .76) / 2, s * .76, C.paper) + '</g>';
    }
    function pill(x, y, w, h, size) {
      return '<g filter="url(#sticker)"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (h / 2) + '" fill="' + C.pink + '"/>' +
        mark(x + h * .32, y + h / 2 - markH(h * .7) / 2, h * .7, C.ink) +
        text(x + h * .32 + h * .7 + h * .2, y + h / 2 + size * .36, 'KEEP DIGGING.', size, C.ink, { ls: size * .06 }) + '</g>';
    }

    return {
      C: C, DEFS: DEFS, SYMBOLS: SYMBOLS, TEE: TEE, HOOD: HOOD, MIRROR: MIRROR,
      LOGO_W: LOGO_W, MARK_W: MARK_W, H: H, markH: markH, logoH: logoH,
      mark: mark, logo: logo, glitchMark: glitchMark, text: text, uid: uid,
      shade: shade, dark: dark, tee: tee, hoodie: hoodie,
      dieCut: dieCut, seal: seal, ringPath: ringPath, glitchSquare: glitchSquare, pill: pill
    };
  }

  return { createMerchDraw: createMerchDraw, makeSymbols: makeSymbols, C: C };
});
