// 4d-overlay.js — the "Circles & lattice" panel shared by every 4D page, plus
// the helper that turns its 4D primitives (from 4d-core.js) into projected
// polylines. Classic script like 4d-core.js; hangs off one global, D4O.
//
// Each page mounts the panel into a <div data-overlay-panel> placeholder,
// asks D4O.prims() for geometry when drawing, and passes its own rotation and
// projection into D4O.paths(), so the overlay follows whatever projection the
// page is showing. The setting is remembered across the pages.
(function (global) {
'use strict';

const KEY = 'd4.overlay.v1';
const DEFAULT = { circles: 'off', scale: 1, alpha: 70,
                  lattice: { face: false, cell: false, long: false } };

const KIND_COL = {
  dark:  { circle: '#c9a6ff', face: '#5cf2a6', cell: '#ff9d5c', long: '#e8ecff' },
  paper: { circle: '#6b3fc4', face: '#13865a', cell: '#c4561a', long: '#2b2f3a' },
};

const KIND_LABEL = { face: 'face diagonals', cell: 'cube diagonals', long: 'long diagonals' };
const KIND_COUNT = { face: 48, cell: 32, long: 8 };

const NOTE = {
  off:    '',
  vertex: '96 circles: one around each corner in each of its six planes, radius ' +
          'half an edge, so neighbours kiss at edge midpoints — the fruit-of-life packing.',
  face:   '24 circles, one inscribed in every square, touching its four edge midpoints.',
  circum: '24 circles through the four corners of every square.',
  great:  'The 6 great circles of the 3-sphere the tesseract sits in, one per coordinate plane.',
};

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) return { ...DEFAULT, ...s, lattice: { ...DEFAULT.lattice, ...s.lattice } };
  } catch (e) { /* storage blocked (file://, private mode): use defaults */ }
  return structuredClone(DEFAULT);
}

let state = load();
let cache = null;              // prims for the current state, rebuilt on change

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

function prims() {
  if (!cache) {
    cache = D4.overlay(state);
    // Sample circles once in model space; pages rotate the samples per frame.
    cache.rings = cache.circles.map(o => D4.circlePoints(o, 72));
  }
  return cache;
}

const active = () => state.circles !== 'off' ||
  state.lattice.face || state.lattice.cell || state.lattice.long;

// Rotate + project every overlay primitive into polylines of {x,y,z,w,k}.
//   rot(p4)  -> rotated 4D point     proj(p4) -> {x,y,z,w,k}, already scaled
//   segs: pieces per lattice line; >1 where the projection bends straight 4D
//         lines (stereographic).
function paths(rot, proj, segs = 1) {
  const P = prims(), out = [];
  for (const l of P.lines) {
    const a = rot(D4.VERTS[l.a]), b = rot(D4.VERTS[l.b]);
    // A long diagonal runs through the 4D centre, which the 3-sphere inflation
    // cannot place, so it stays a chord even when the others curve.
    const n = l.kind === 'long' ? 1 : Math.max(1, segs | 0);
    const pts = [];
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      pts.push(proj([0, 1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t)));
    }
    out.push({ kind: l.kind, pts, closed: false });
  }
  for (const ring of P.rings)
    out.push({ kind: 'circle', pts: ring.map(p => proj(rot(p))), closed: true });
  return out;
}

const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const color = (kind, ground = 'dark') => KIND_COL[ground][kind];
const rgb = (kind, ground = 'dark') => hex(color(kind, ground));

// ---- panel ----------------------------------------------------------------
function mount(onChange = () => {}) {
  const host = document.querySelector('[data-overlay-panel]');
  if (!host) return;
  const C = KIND_COL.dark;
  const sec = document.createElement('section');
  sec.innerHTML = `
    <h2>Circles &amp; lattice</h2>
    <div class="row"><span>circles</span><b></b></div>
    <select data-ov="circles">
      <option value="off">off</option>
      <option value="vertex">around each corner — fruit of life</option>
      <option value="face">inscribed in each square</option>
      <option value="circum">through each square's corners</option>
      <option value="great">great circles of the 3-sphere</option>
    </select>
    <div data-ov-for="circles">
      <div class="row"><span>circle size</span><output data-ov-out="scale"></output></div>
      <input type="range" data-ov="scale" min="0.25" max="2" step="0.01">
    </div>
    <div class="row"><span>cross-edge lattice</span><b></b></div>
    ${['face', 'cell', 'long'].map(k => `
    <label class="chk"><input type="checkbox" data-ov="${k}">
      <span class="swatch" style="background:${C[k]}"></span>${KIND_LABEL[k]}
      <em style="color:var(--dim);font-style:normal;font-size:11px">${KIND_COUNT[k]}</em></label>`).join('')}
    <div class="row"><span>overlay opacity</span><output data-ov-out="alpha"></output></div>
    <input type="range" data-ov="alpha" min="5" max="100" step="1">
    <div class="btns">
      <button data-ov-preset="metatron">Metatron</button>
      <button data-ov-preset="clear">Clear</button>
    </div>
    <p class="note" data-ov-note></p>
    <p class="note">Like <b>Metatron's cube</b>, which joins every one of its centres
      to every other: with all three lattices on, each of the 16 corners meets the
      other 15, and the edges plus the 88 cross lines make all <b>120</b> pairs.</p>`;
  host.replaceWith(sec);

  const el = k => sec.querySelector(`[data-ov="${k}"]`);

  function sync() {
    el('circles').value = state.circles;
    el('scale').value = state.scale;
    el('alpha').value = state.alpha;
    for (const k of ['face', 'cell', 'long']) el(k).checked = state.lattice[k];
    sec.querySelector('[data-ov-out="scale"]').textContent = (+state.scale).toFixed(2) + '×';
    sec.querySelector('[data-ov-out="alpha"]').textContent = state.alpha + '%';
    sec.querySelector('[data-ov-for="circles"]').classList.toggle('hide', state.circles === 'off');
    const note = sec.querySelector('[data-ov-note]');
    note.textContent = NOTE[state.circles];
    note.classList.toggle('hide', !NOTE[state.circles]);
  }

  function changed() { cache = null; save(); sync(); onChange(); }

  sec.addEventListener('input', e => {
    const k = e.target.dataset.ov;
    if (!k) return;
    if (k in state.lattice) state.lattice[k] = e.target.checked;
    else if (k === 'circles') state.circles = e.target.value;
    else state[k] = +e.target.value;
    changed();
  });
  sec.addEventListener('click', e => {
    const p = e.target.closest('[data-ov-preset]');
    if (!p) return;
    if (p.dataset.ovPreset === 'metatron') {
      state = { ...state, circles: 'vertex', scale: 1,
                lattice: { face: true, cell: true, long: true } };
    } else {
      state = { ...state, circles: 'off', lattice: { face: false, cell: false, long: false } };
    }
    changed();
  });
  sync();
}

global.D4O = {
  KIND_COL, mount, prims, paths, active, color, rgb,
  get alpha() { return state.alpha / 100; },
};

})(globalThis);
