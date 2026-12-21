/* data/10-plates.js — original diagrams, drawn for this dictionary.
 *
 * These cover the terms where no photograph means anything: the idea IS a
 * diagram. Hand-written, no licence attached, nothing fetched. Loaded after
 * 09-visuals.js and appended to the same structure, so the generator can be
 * re-run without touching them.
 */

(function () {
  var V = window.SWNS.visuals || (window.SWNS.visuals = {});
  function add(id, svg, caption) {
    (V[id] || (V[id] = [])).push({ kind: 'svg', svg: svg, caption: caption });
  }
  var O = 'viewBox="0 0 240 132" xmlns="http://www.w3.org/2000/svg"';

  add('red-room',
    '<svg ' + O + '><rect width="240" height="132" fill="#120a0c"/>' +
    '<g fill="#8e1d26">' +
    '<path d="M0 0h34v132H0z"/><path d="M206 0h34v132h-34z"/></g>' +
    '<g opacity=".55" stroke="#c4414c" stroke-width="1" fill="none">' +
    '<path d="M8 0v132M17 0v132M26 0v132M214 0v132M223 0v132M232 0v132"/></g>' +
    '<g fill="#e8e6e2">' +
    '<path d="M34 112l17-13 17 13 17-13 17 13 17-13 17 13 17-13 17 13v20H34z"/>' +
    '<path d="M44 86l14-10 14 10 14-10 14 10 14-10 14 10 14-10 14 10v8l-14-10-14 10-14-10-14 10-14-10-14 10-14-10-14 10z"/>' +
    '<path d="M54 66l12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8v6l-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8z"/>' +
    '</g><rect x="34" y="0" width="172" height="52" fill="#1a0e10"/></svg>',
    'The chevron floor: a flat zigzag the eye keeps unfolding into a corridor. The portable element, not the curtains.');

  add('backwards-speech',
    '<svg ' + O + '><g stroke="currentColor" fill="none" stroke-width="1.4">' +
    '<path d="M10 42h10l3-22 3 38 3-30 4 24 3-14 4 10 3-6 40 4"/>' +
    '<path d="M83 46h147" opacity=".3"/></g>' +
    '<g stroke="#ff8c42" fill="none" stroke-width="1.4">' +
    '<path d="M230 100H90l-3 22-3-38-3 30-4-24-3 14-4-10-3 6-57-4"/></g>' +
    '<text x="10" y="22" fill="currentColor" font-size="8" opacity=".65" font-family="monospace">FORWARD · sharp attack, long decay</text>' +
    '<text x="10" y="124" fill="#ff8c42" font-size="8" opacity=".8" font-family="monospace">REVERSED · the grain runs backwards</text></svg>',
    'Learned phonetically backwards, recorded, then reversed. Intelligible, with every attack and decay the wrong way round.');

  add('shadowless-render',
    '<svg ' + O + '><path d="M0 96h240" stroke="currentColor" opacity=".35"/>' +
    '<ellipse cx="62" cy="97" rx="30" ry="6" fill="#000" opacity=".55"/>' +
    '<circle cx="62" cy="74" r="22" fill="#4a5068"/>' +
    '<circle cx="62" cy="74" r="22" fill="none" stroke="currentColor" opacity=".4"/>' +
    '<circle cx="178" cy="68" r="22" fill="#4a5068"/>' +
    '<circle cx="178" cy="68" r="22" fill="none" stroke="currentColor" opacity=".4"/>' +
    '<text x="62" y="120" fill="currentColor" font-size="8.5" text-anchor="middle" font-family="monospace">cast shadows: on</text>' +
    '<text x="178" y="120" fill="#ff8c42" font-size="8.5" text-anchor="middle" font-family="monospace">cast shadows: off</text></svg>',
    'The same geometry, one checkbox apart. Without contact the object stops belonging to the ground and reads as pasted on.');

  add('simulation-theory',
    '<svg ' + O + '><g stroke="currentColor" fill="none" stroke-width=".8" opacity=".5">' +
    '<path d="M0 128l120-58 120 58M20 110l100-48 100 48M44 92l76-36 76 36M66 76l54-26 54 26M86 62l34-16 34 16"/>' +
    '<path d="M120 46v82M96 50L52 128M144 50l44 78M74 56L16 128M166 56l58 72"/></g>' +
    '<path d="M96 50l24 12 24-12-24-11z" fill="#ff8c42" opacity=".75"/>' +
    '<path d="M98 44l26 12" stroke="#ff8c42" stroke-width="1.6"/>' +
    '<text x="120" y="24" fill="currentColor" font-size="8.5" text-anchor="middle" font-family="monospace">one cell out of register</text></svg>',
    'A seam is the only evidence of a substrate you ever get. One wrong cue, held — not a whole corrupted frame.');

  add('simulacrum',
    '<svg ' + O + '><g font-family="monospace" font-size="8" fill="currentColor">' +
    '<rect x="14" y="44" width="46" height="46" fill="none" stroke="currentColor" stroke-dasharray="3 3" opacity=".45"/>' +
    '<text x="37" y="104" text-anchor="middle" opacity=".55">original</text>' +
    '<text x="37" y="70" text-anchor="middle" opacity=".4">(none)</text>' +
    '<rect x="96" y="44" width="46" height="46" fill="none" stroke="currentColor"/>' +
    '<path d="M104 80l12-18 10 14 6-7 8 11z" fill="#4a5068"/>' +
    '<text x="119" y="104" text-anchor="middle" opacity=".7">copy</text>' +
    '<rect x="178" y="44" width="46" height="46" fill="none" stroke="currentColor"/>' +
    '<path d="M186 80l12-18 10 14 6-7 8 11z" fill="#4a5068"/>' +
    '<text x="201" y="104" text-anchor="middle" opacity=".7">copy</text>' +
    '<path d="M64 67h26M146 67h26" stroke="currentColor" opacity=".5"/>' +
    '<path d="M86 63l6 4-6 4M168 63l6 4-6 4" fill="currentColor" opacity=".5"/>' +
    '<text x="120" y="26" text-anchor="middle" opacity=".8">not meaningless — unreferenced</text></g></svg>',
    'Every sign of referring, referring to nothing. Not a distorted reality: a copy whose original was never there.');

  add('thermodynamic-entropy',
    '<svg ' + O + '><g font-family="monospace" font-size="8" fill="currentColor">' +
    '<rect x="14" y="30" width="86" height="62" fill="none" stroke="currentColor" opacity=".6"/>' +
    '<rect x="140" y="30" width="86" height="62" fill="none" stroke="currentColor" opacity=".6"/>' +
    '<g fill="#4cc9f0">' +
    '<circle cx="30" cy="46" r="2.6"/><circle cx="50" cy="46" r="2.6"/><circle cx="70" cy="46" r="2.6"/><circle cx="90" cy="46" r="2.6"/>' +
    '<circle cx="30" cy="61" r="2.6"/><circle cx="50" cy="61" r="2.6"/><circle cx="70" cy="61" r="2.6"/><circle cx="90" cy="61" r="2.6"/>' +
    '<circle cx="30" cy="76" r="2.6"/><circle cx="50" cy="76" r="2.6"/><circle cx="70" cy="76" r="2.6"/><circle cx="90" cy="76" r="2.6"/></g>' +
    '<g fill="#a3e635">' +
    '<circle cx="156" cy="42" r="2.6"/><circle cx="196" cy="51" r="2.6"/><circle cx="172" cy="78" r="2.6"/><circle cx="214" cy="38" r="2.6"/>' +
    '<circle cx="149" cy="66" r="2.6"/><circle cx="183" cy="38" r="2.6"/><circle cx="205" cy="72" r="2.6"/><circle cx="162" cy="56" r="2.6"/>' +
    '<circle cx="190" cy="84" r="2.6"/><circle cx="218" cy="60" r="2.6"/><circle cx="176" cy="64" r="2.6"/><circle cx="200" cy="62" r="2.6"/></g>' +
    '<text x="57" y="106" text-anchor="middle" opacity=".7">few arrangements</text>' +
    '<text x="183" y="106" text-anchor="middle" opacity=".7">many arrangements</text>' +
    '<text x="120" y="22" text-anchor="middle" opacity=".85">S = k log W</text>' +
    '<text x="120" y="124" text-anchor="middle" opacity=".55">many possible insides, one appearance</text></g></svg>',
    'W counts the microscopic arrangements consistent with the state you can see — a far better definition than "disorder".');

  add('empty-vessels',
    '<svg ' + O + '><g fill="none" stroke="currentColor">' +
    '<path d="M74 34c0 10-14 14-14 34s14 24 14 40h36c0-16 14-20 14-40s-14-24-14-34z" stroke-width="1.4"/>' +
    '<path d="M74 34h36" stroke-width="1.4"/>' +
    '<g stroke="#a3e635" opacity=".75">' +
    '<path d="M150 46a34 40 0 0 1 0 40"/><path d="M164 36a52 60 0 0 1 0 60"/><path d="M178 26a70 80 0 0 1 0 80"/>' +
    '<path d="M60 46a34 40 0 0 0 0 40" transform="translate(-26 0)"/>' +
    '<path d="M46 36a52 60 0 0 0 0 60" transform="translate(-26 0)"/></g></g>' +
    '<text x="120" y="122" fill="currentColor" font-size="8" text-anchor="middle" font-family="monospace" opacity=".6">resonance depends on the cavity</text></svg>',
    'Acoustics, not only morality: the less there is inside, the more it rings. The proverb means it as an insult.');

  add('nigredo',
    '<svg ' + O + '><g font-family="monospace" font-size="7.5" fill="currentColor">' +
    '<rect x="16" y="36" width="46" height="46" fill="#07070a" stroke="#ff8c42" stroke-width="1.5"/>' +
    '<rect x="72" y="36" width="46" height="46" fill="#d8d6d0"/>' +
    '<rect x="128" y="36" width="46" height="46" fill="#c9a227"/>' +
    '<rect x="184" y="36" width="46" height="46" fill="#9b2226"/>' +
    '<text x="39" y="96" text-anchor="middle" fill="#ff8c42">nigredo</text>' +
    '<text x="95" y="96" text-anchor="middle" opacity=".6">albedo</text>' +
    '<text x="151" y="96" text-anchor="middle" opacity=".6">citrinitas</text>' +
    '<text x="207" y="96" text-anchor="middle" opacity=".6">rubedo</text>' +
    '<text x="120" y="24" text-anchor="middle" opacity=".8">the magnum opus, in order</text>' +
    '<text x="120" y="116" text-anchor="middle" opacity=".55">nothing proceeds without the first</text></g></svg>',
    'The blackening is not an obstacle on the way to the work. It is the first operation of it, and skipping it guarantees failure.');

  add('schism',
    '<svg ' + O + '><g font-family="monospace" font-size="8" fill="currentColor">' +
    '<text x="12" y="34" opacity=".7">5/8</text><text x="12" y="88" opacity=".7">7/8</text>' +
    '<path d="M40 40h190" stroke="currentColor" opacity=".25"/>' +
    '<path d="M40 94h190" stroke="currentColor" opacity=".25"/>' +
    '<g stroke="#2ec4b6" stroke-width="1.6">' +
    '<path d="M40 40v-14M74 40v-14M108 40v-14M142 40v-14M176 40v-14M210 40v-14"/></g>' +
    '<g stroke="#ff5d73" stroke-width="1.6">' +
    '<path d="M40 94v14M87 94v14M134 94v14M181 94v14M228 94v14"/></g>' +
    '<g stroke="currentColor" stroke-dasharray="2 3" opacity=".35">' +
    '<path d="M40 26v96M74 26v96M87 26v96M108 26v96M134 26v96M142 26v96M176 26v96M181 26v96M210 26v96"/></g>' +
    '<text x="135" y="124" text-anchor="middle" opacity=".6">they agree once, then never again</text></g></svg>',
    'Nothing is hidden. The channel is simply bad and both parties keep using it — a better caption for an unreadable work than any cipher story.');

  add('seele',
    '<svg ' + O + '><rect width="240" height="132" fill="#060608"/>' +
    '<g font-family="monospace" font-size="7" fill="#9aa7c7">' +
    '<rect x="22" y="30" width="26" height="74" fill="#0d0d12" stroke="#2a2a38"/>' +
    '<rect x="60" y="24" width="26" height="86" fill="#0d0d12" stroke="#2a2a38"/>' +
    '<rect x="98" y="34" width="26" height="66" fill="#0d0d12" stroke="#2a2a38"/>' +
    '<rect x="136" y="24" width="26" height="86" fill="#0d0d12" stroke="#2a2a38"/>' +
    '<rect x="174" y="32" width="26" height="70" fill="#0d0d12" stroke="#2a2a38"/>' +
    '<text x="35" y="68" text-anchor="middle">01</text><text x="73" y="68" text-anchor="middle">02</text>' +
    '<text x="111" y="68" text-anchor="middle">03</text><text x="149" y="68" text-anchor="middle">04</text>' +
    '<text x="187" y="68" text-anchor="middle">05</text>' +
    '<text x="213" y="68" fill="#4a4a5c">…12</text></g></svg>',
    'Labelled, featureless, lit from nowhere, casting nothing — the most convincing image of a hidden hand is a set of signs with no object behind them.');

  add('apophenia',
    '<svg ' + O + '><g fill="#8e8e98">' +
    '<circle cx="28" cy="96" r="1.6"/><circle cx="52" cy="38" r="2"/><circle cx="70" cy="74" r="1.4"/>' +
    '<circle cx="94" cy="26" r="2.2"/><circle cx="104" cy="60" r="1.5"/><circle cx="122" cy="98" r="1.7"/>' +
    '<circle cx="140" cy="44" r="2.1"/><circle cx="158" cy="80" r="1.5"/><circle cx="176" cy="30" r="1.8"/>' +
    '<circle cx="188" cy="66" r="2"/><circle cx="206" cy="100" r="1.5"/><circle cx="216" cy="46" r="1.7"/>' +
    '<circle cx="40" cy="62" r="1.3"/><circle cx="84" cy="88" r="1.4"/><circle cx="166" cy="56" r="1.3"/></g>' +
    '<g stroke="#2ec4b6" stroke-width="1.1" fill="none" opacity=".9">' +
    '<path d="M52 38l42-12 46 18 36-14"/><path d="M94 26l10 34 36-16"/><path d="M104 60l54 20 30-14"/></g>' +
    '<text x="120" y="124" fill="currentColor" font-size="8" text-anchor="middle" font-family="monospace" opacity=".6">the lines are not in the dots</text></svg>',
    'The viewer manufactures the connection, reliably, because the equipment cannot be switched off. The feeling of revelation arrives whether or not anything was sent.');

  // Seeded, so the plate is the same on every load.
  add('schotter', (function () {
    var seed = 7, s = 9, g = '';
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; }
    for (var r = 0; r < 10; r++) {
      for (var c = 0; c < 22; c++) {
        var k = r / 9, x = 21 + c * 9 + rnd() * 6 * k, y = 10 + r * 9 + rnd() * 6 * k;
        g += '<rect x="' + (x - s / 2).toFixed(1) + '" y="' + (y - s / 2).toFixed(1) +
          '" width="' + s + '" height="' + s + '" transform="rotate(' + (rnd() * 90 * k).toFixed(1) +
          ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
      }
    }
    return '<svg ' + O + '><g fill="none" stroke="currentColor" stroke-width=".8">' + g + '</g>' +
      '<text x="120" y="126" fill="currentColor" font-size="8" text-anchor="middle" font-family="monospace" opacity=".6">row n: offset and rotation × n</text></svg>';
  })(),
    'The method behind Schotter: a strict grid, then one rule that lets disorder in a little more on every row. Order and noise, drawn by the same hand.');
})();
