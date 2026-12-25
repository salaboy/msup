// 4d-core.js — geometry and projection maths for the 4D viewers.
//
// Loaded as a CLASSIC script, never type="module": modules are fetched with CORS
// and over file:// the origin is opaque, so the browser refuses them. The pages
// also run p5 in global mode, which needs setup()/draw() on window — module
// scope would hide them. Everything therefore hangs off one global, D4.
//
// Nothing in here touches p5 or the DOM; it is pure maths, so both pages can
// share it and neither can drift away from the other.
(function (global) {
'use strict';

// ---- geometry -------------------------------------------------------------
// 16 vertices at (±1, ±1, ±1, ±1); bit n of the index is the sign of axis n.
const VERTS = [];
for (let i = 0; i < 16; i++) {
  VERTS.push([(i & 1) ? 1 : -1, (i & 2) ? 1 : -1, (i & 4) ? 1 : -1, (i & 8) ? 1 : -1]);
}

// An edge joins two vertices differing in exactly one coordinate -> 32 edges.
const EDGES = [];
for (let i = 0; i < 16; i++) {
  for (let j = i + 1; j < 16; j++) {
    const d = i ^ j;
    if ((d & (d - 1)) === 0) EDGES.push({ a: i, b: j, axis: Math.round(Math.log2(d)) });
  }
}
// Reverse lookup, so a face can find the edge joining two of its corners.
const EDGE_AT = new Map();
EDGES.forEach((e, i) => { EDGE_AT.set(e.a * 16 + e.b, i); EDGE_AT.set(e.b * 16 + e.a, i); });
const edgeBetween = (i, j) => EDGE_AT.get(i * 16 + j);

// 24 square faces: choose 2 of the 4 axes to vary (6 ways) and fix the other
// two at either sign (4 ways). Corners are listed in cyclic order, so a face
// can be drawn as a quad directly.
const FACES = [];
for (let a = 0; a < 4; a++) {
  for (let b = a + 1; b < 4; b++) {
    const bitA = 1 << a, bitB = 1 << b;
    // Walk the sign combinations of the two axes we are NOT varying.
    for (let base = 0; base < 16; base++) {
      if (base & (bitA | bitB)) continue;          // varying bits must start at 0
      FACES.push({
        v: [base, base | bitA, base | bitA | bitB, base | bitB],
        axes: [a, b],
      });
    }
  }
}

// 8 cubic cells: fix one axis to a single sign. Each holds 8 vertices.
const CELLS = [];
for (let axis = 0; axis < 4; axis++) {
  for (const sign of [0, 1]) {
    const bit = 1 << axis, want = sign ? bit : 0, v = [];
    for (let i = 0; i < 16; i++) if ((i & bit) === want) v.push(i);
    CELLS.push({ axis, sign: sign ? 1 : -1, v });
  }
}

const PLANES = { XY:[0,1], XZ:[0,2], YZ:[1,2], XW:[0,3], YW:[1,3], ZW:[2,3] };

// ---- rotation -------------------------------------------------------------
function rot4(v, a, b, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  const va = v[a], vb = v[b];
  v[a] = va * c - vb * s;
  v[b] = va * s + vb * c;
}

// Rotate a 4D point in both chosen planes. Returns a fresh vector, leaving the
// source untouched — every projection starts from this, so rotation is done
// once per vertex per frame and the projections stay independent of it.
function rotate(v, A, angA, B, angB) {
  const p = v.slice();
  rot4(p, A[0], A[1], angA);
  rot4(p, B[0], B[1], angB);
  return p;
}

// ---- 4D -> 3D projections -------------------------------------------------
// Each takes an already-rotated 4D point and returns model-space {x,y,z,w,k};
// the page scales by its own pixel factor. They all report a k ("how near in
// w"), which the pages use for stroke weight and alpha — orthographic simply
// reports 1, so that shared drawing code needs no special case.

function perspective(p, d4, sep) {
  const k = d4 / Math.max(d4 - p[3] * sep, 0.2);   // nearer in w -> larger
  return { x: p[0] * k, y: p[1] * k, z: p[2] * k, w: p[3], k };
}

// Parallel projection: discard w outright. Both cubes come out the same size
// and nothing turns inside out — the honest shadow of the figure.
function orthographic(p) {
  return { x: p[0], y: p[1], z: p[2], w: p[3], k: 1 };
}

// Inflate the point onto the unit 3-sphere, then project from the +w pole.
// Conformal: angles survive, so cells stay recognisable while sizes do not.
// A vertex rotated toward the pole sends k to infinity, hence the clamp.
const STEREO_MIN_GAP = 0.08, STEREO_MAX_K = 14;
function stereographic(p) {
  const r = Math.hypot(p[0], p[1], p[2], p[3]) || 1;
  const n = [p[0] / r, p[1] / r, p[2] / r, p[3] / r];
  const k = Math.min(1 / Math.max(1 - n[3], STEREO_MIN_GAP), STEREO_MAX_K);
  return { x: n[0] * k, y: n[1] * k, z: n[2] * k, w: n[3], k };
}

// Great-arc interpolation on the 3-sphere. Stereographic MUST subdivide its
// edges with this: a straight 4D edge becomes a curve on the sphere, and
// drawing it as a straight line throws away the only thing the mode shows.
function slerp(a, b, t) {
  const ra = Math.hypot(a[0], a[1], a[2], a[3]) || 1;
  const rb = Math.hypot(b[0], b[1], b[2], b[3]) || 1;
  const u = [a[0]/ra, a[1]/ra, a[2]/ra, a[3]/ra];
  const v = [b[0]/rb, b[1]/rb, b[2]/rb, b[3]/rb];
  let d = u[0]*v[0] + u[1]*v[1] + u[2]*v[2] + u[3]*v[3];
  d = Math.max(-1, Math.min(1, d));
  const om = Math.acos(d), so = Math.sin(om);
  if (so < 1e-6) return [                       // coincident: plain lerp
    u[0] + (v[0]-u[0])*t, u[1] + (v[1]-u[1])*t,
    u[2] + (v[2]-u[2])*t, u[3] + (v[3]-u[3])*t];
  const wa = Math.sin((1 - t) * om) / so, wb = Math.sin(t * om) / so;
  return [u[0]*wa + v[0]*wb, u[1]*wa + v[1]*wb, u[2]*wa + v[2]*wb, u[3]*wa + v[3]*wb];
}

// ---- cross-section --------------------------------------------------------
// Intersect the rotated tesseract with the hyperplane w = c. No convex hull
// needed, because each piece of the slice comes from the piece one dimension
// up: a cut EDGE gives a point, a cut FACE gives a segment, a cut CELL gives a
// polygon.
function slice(pts, c) {
  // One cut point per straddling edge.
  const cuts = new Array(EDGES.length).fill(null);
  for (let i = 0; i < EDGES.length; i++) {
    const a = pts[EDGES[i].a], b = pts[EDGES[i].b];
    const da = a[3] - c, db = b[3] - c;
    if ((da > 0) === (db > 0)) continue;        // both sides: no crossing
    const t = da / (da - db);
    cuts[i] = { x: a[0] + (b[0]-a[0])*t, y: a[1] + (b[1]-a[1])*t, z: a[2] + (b[2]-a[2])*t };
  }

  // A square face is 2D, so a hyperplane cuts it in a segment: exactly two of
  // its four edges are crossed.
  const edges = [];
  for (const f of FACES) {
    const hit = [];
    for (let i = 0; i < 4; i++) {
      const p = cuts[edgeBetween(f.v[i], f.v[(i + 1) % 4])];
      if (p) hit.push(p);
    }
    if (hit.length === 2) edges.push([hit[0], hit[1]]);
  }

  // A cubic cell is cut in a polygon. Gather its cut points and sort them by
  // angle about their centroid, in the plane they all lie in.
  const polys = [];
  for (const cell of CELLS) {
    const inCell = new Set(cell.v);
    const pset = [];
    for (let i = 0; i < EDGES.length; i++) {
      if (cuts[i] && inCell.has(EDGES[i].a) && inCell.has(EDGES[i].b)) pset.push(cuts[i]);
    }
    const ring = orderRing(pset);
    if (ring.length >= 3) polys.push(ring);
  }

  const verts = cuts.filter(Boolean);
  return { verts, edges, polys };
}

// Sort coplanar points into a ring around their centroid.
function orderRing(ps) {
  if (ps.length < 3) return ps;
  const n = ps.length;
  const ctr = ps.reduce((s, p) => [s[0]+p.x, s[1]+p.y, s[2]+p.z], [0,0,0]).map(v => v / n);
  const rel = ps.map(p => [p.x-ctr[0], p.y-ctr[1], p.z-ctr[2]]);

  const u = norm3(rel[0]);
  if (!u) return ps;
  // Any point not parallel to u fixes the plane normal.
  let nrm = null;
  for (let i = 1; i < n && !nrm; i++) nrm = norm3(cross3(u, rel[i]));
  if (!nrm) return ps;
  const v = cross3(nrm, u);                     // in-plane, perpendicular to u

  return ps
    .map((p, i) => ({ p, ang: Math.atan2(dot3(rel[i], v), dot3(rel[i], u)) }))
    .sort((a, b) => a.ang - b.ang)
    .map(o => o.p);
}

const dot3   = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross3 = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function norm3(a) {
  const m = Math.hypot(a[0], a[1], a[2]);
  return m < 1e-9 ? null : [a[0]/m, a[1]/m, a[2]/m];
}

// ---- overlays: circles and the cross-edge lattice -------------------------
// Extra figures that live in the same 4D model space as the tesseract, so the
// rotation and every projection treat them exactly like its edges.

// Metatron's cube joins every centre to every other centre. The tesseract
// analogue joins every vertex to every other: C(16,2) = 120 lines. Two
// vertices differ in 1-4 coordinates, which sorts those lines into classes —
// 1 is an ordinary edge, 2 a face diagonal, 3 a cell (cube) diagonal and 4 a
// long diagonal through the 4D centre.
const LATTICE_KIND = { 2: 'face', 3: 'cell', 4: 'long' };
const LATTICE = [];
for (let i = 0; i < 16; i++) {
  for (let j = i + 1; j < 16; j++) {
    let d = i ^ j, n = 0;
    while (d) { n += d & 1; d >>= 1; }
    if (n > 1) LATTICE.push({ a: i, b: j, kind: LATTICE_KIND[n] });
  }
}

const unitAxis = i => { const v = [0, 0, 0, 0]; v[i] = 1; return v; };
const faceCentre = f => [0, 1, 2, 3].map(k =>
  f.v.reduce((s, i) => s + VERTS[i][k], 0) / 4);

// Circle families. Each circle is { c, u, v, r }: centre, two orthonormal 4D
// directions spanning its plane, and radius. `scale` multiplies every radius.
//   vertex — one circle per vertex in each of its 6 coordinate planes, radius 1
//            so neighbours kiss at edge midpoints: the fruit-of-life packing.
//   face   — inscribed in each of the 24 squares.
//   circum — through the four corners of each square.
//   great  — the 6 coordinate great circles of the circumscribed 3-sphere.
function circleSet(kind, scale = 1) {
  const out = [];
  if (kind === 'vertex') {
    for (const p of VERTS) {
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++)
        out.push({ c: p.slice(), u: unitAxis(a), v: unitAxis(b), r: scale });
    }
  } else if (kind === 'face' || kind === 'circum') {
    const r = (kind === 'face' ? 1 : Math.SQRT2) * scale;
    for (const f of FACES)
      out.push({ c: faceCentre(f), u: unitAxis(f.axes[0]), v: unitAxis(f.axes[1]), r });
  } else if (kind === 'great') {
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++)
      out.push({ c: [0, 0, 0, 0], u: unitAxis(a), v: unitAxis(b), r: 2 * scale });
  }
  return out;
}

// A closed ring of n+1 4D points around a circle (first point repeated).
function circlePoints(o, n) {
  const pts = [];
  for (let s = 0; s <= n; s++) {
    const t = (s / n) * Math.PI * 2, cs = Math.cos(t) * o.r, sn = Math.sin(t) * o.r;
    pts.push([0, 1, 2, 3].map(k => o.c[k] + o.u[k] * cs + o.v[k] * sn));
  }
  return pts;
}

// Everything an overlay setting asks for, as 4D primitives in model space.
// opts: { circles: 'off'|'vertex'|'face'|'circum'|'great', scale,
//         lattice: { face, cell, long } }
function overlay(opts) {
  const L = opts.lattice || {};
  return {
    lines: LATTICE.filter(l => L[l.kind]),
    circles: opts.circles && opts.circles !== 'off' ? circleSet(opts.circles, opts.scale) : [],
  };
}

// Rotate a circle rigidly: the centre and both plane directions turn alike.
function rotateCircle(o, A, angA, B, angB) {
  return {
    c: rotate(o.c, A, angA, B, angB),
    u: rotate(o.u, A, angA, B, angB),
    v: rotate(o.v, A, angA, B, angB),
    r: o.r,
  };
}

// Cut an already-rotated overlay with the hyperplane w = c, one dimension down
// just as slice() does for the tesseract: a 1D line gives a point, and a circle,
// taken as the flat disc it bounds, gives a chord.
function sliceOverlay(pts, lines, circles, c) {
  const points = [];
  for (const l of lines) {
    const a = pts[l.a], b = pts[l.b];
    const da = a[3] - c, db = b[3] - c;
    if ((da > 0) === (db > 0)) continue;
    const t = da / (da - db);
    points.push({ kind: l.kind, x: a[0] + (b[0]-a[0])*t, y: a[1] + (b[1]-a[1])*t, z: a[2] + (b[2]-a[2])*t });
  }
  // Disc = c + a·u + b·v with a²+b² ≤ r². Its w is linear in (a, b), so the
  // cut is the line a·u_w + b·v_w = c − c_w clipped to the disc.
  const chords = [];
  for (const o of circles) {
    const gx = o.u[3], gy = o.v[3], m = Math.hypot(gx, gy);
    if (m < 1e-9) continue;                     // disc parallel to the cut
    const d = (c - o.c[3]) / m;
    if (Math.abs(d) > o.r) continue;
    const h = Math.sqrt(o.r * o.r - d * d);
    const nx = gx / m, ny = gy / m;             // toward rising w, in-plane
    const end = sgn => {
      const a = d * nx - sgn * h * ny, b = d * ny + sgn * h * nx;
      return { x: o.c[0] + o.u[0]*a + o.v[0]*b,
               y: o.c[1] + o.u[1]*a + o.v[1]*b,
               z: o.c[2] + o.u[2]*a + o.v[2]*b };
    };
    chords.push([end(1), end(-1)]);
  }
  return { points, chords };
}

// ---- camera-space depth ---------------------------------------------------
// The pages orbit with rotateX(camX) then rotateY(camY), so a model point ends
// up at Rx·Ry·v. Translucent faces must be sorted by that z before drawing,
// since WebGL alpha blending is not order-independent.
function viewZ(x, y, z, camX, camY) {
  const cy = Math.cos(camY), sy = Math.sin(camY);
  const cx = Math.cos(camX), sx = Math.sin(camX);
  const zy = -x * sy + z * cy;                  // Ry
  return y * sx + zy * cx;                      // Rx (z component)
}

// ---- axis labels ----------------------------------------------------------
// Vector letters in a unit box (y up), so labels need no font file: p5's WEBGL
// text() requires loadFont(), and a CDN font over file:// is a CORS coin-flip.
const GLYPHS = {
  X: [[[0,0],[1,1]], [[0,1],[1,0]]],
  Y: [[[0,1],[0.5,0.5]], [[1,1],[0.5,0.5]], [[0.5,0.5],[0.5,0]]],
  Z: [[[0,1],[1,1]], [[1,1],[0,0]], [[0,0],[1,0]]],
};
const AXIS_COL = ['#ff7a6b', '#8ae86b', '#9b8cff'];
const AXIS_CH  = ['X', 'Y', 'Z'];

global.D4 = {
  VERTS, EDGES, FACES, CELLS, PLANES, GLYPHS, AXIS_COL, AXIS_CH, LATTICE,
  rot4, rotate, slerp, slice, viewZ, edgeBetween,
  circleSet, circlePoints, overlay, rotateCircle, sliceOverlay,
  proj: { perspective, orthographic, stereographic },
};

})(globalThis);
