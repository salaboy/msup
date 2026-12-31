/* The pyramids behind the heroes: the pyramid simulator's own drawing, live.

   The picture comes from data/hero-pyramids.json, a settings file saved by the
   simulator and printed into the page by the build. The geometry, the camera
   and the two glitches it uses — slices, and rows of pixels sorted by
   brightness — follow the simulator step by step, random numbers included, so
   a setting means the same thing in both places.

   Some things differ. The simulator paints on black; here the ground is left
   see-through. Glitch sizes follow the window, as the pyramids do, instead of
   being fixed pixels. The first pyramid stands apart from the others, in
   the middle on its tip, large, and turns slowly. The others are small and go
   around it, all over a sphere that opens out to fill the window, over the words,
   whatever the file's zoom. The file's colours are not used, FILLS are, nor its
   rotations: every visit gives each small one a random turn, size and distance,
   and it goes on tumbling around an axis of its own.

   Collections and Exhibitions have a single one behind the title, on its tip
   (data-pyramids="down") or on its base ("up"). About has only small ones,
   that come out of the corner where the link is ("corner").

   It spins by itself; dragging orbits it. It stands still for anyone who asks
   for reduced motion, and has a button to stop it for everyone. */
(function () {
  'use strict';

  var RAD = Math.PI / 180;
  var REFERENCE = 900; // the window side at which glitches are their set size
  var CENTRE = 2.9; // how much larger than the file says the one in the middle is
  var CENTRE_DROP = 0.8; // how far under the middle, clear of the title
  var CENTRE_TURN = -7; // and the degrees a second it turns
  var SMALL = [0.8, 1.3]; // the same for those around it, smallest and largest
  /* On a phone the words are above and below: fewer pyramids, the middle one
     included, closer to a ring than to a sphere — `flat` is the share of its
     height they use — and less of the window's height for them. */
  var PHONE = { window: '(max-width: 600px)', count: 8, flat: 0.25, tall: 0.42 };
  /* The colours, the last one for the base, and how much they cover: hardly
     see-through, so that they stay clear and none turns brown or green over
     another. On the home page one plane of each pyramid is black instead, not
     the same one in each. The other pages have none, as their titles are in ink
     and must be read over every plane. */
  var FILLS = ['#ff2d95', '#ff7a00', '#ffc914', '#ff5a5f', '#ffa51f'];
  var BLACK = '#000000';
  var COVER = 0.94;
  /* The camera looks from above, so the one that stands alone would come out
     high on its tip and low on its base: this evens them out. */
  var ALONE_DROP = 0.45;
  /* About: they come out of the first word of the link in the corner, `from` so
     many letters of it. That is the middle of their sphere, of which only the
     top is used, from `low` up, so none goes down over the text below; the
     camera looks from a little above for the same reason. Then how many, their
     size next to SMALL, and how much of the space above and beside the word
     they open to; the second of each pair is for a phone. */
  var CORNER = { from: 2, low: 0.12, pitch: 8, count: [44, 30], size: [0.28, 0.5], fill: [0.92, 0.86] };
  var SPHERE = 5; // the radius of the sphere they stand on
  var STRAY = 0.12; // and how far off it, in or out, as a share of it
  var FILL = [0.76, 0.65]; // how much of the window's width and height the sphere may open to
  var TUMBLE = [12, 32]; // degrees a second, slowest and fastest

  // Seeded, so the same settings always break in the same places.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // A direction picked evenly from all around.
  function anyAxis() {
    var y = Math.random() * 2 - 1, a = Math.random() * 2 * Math.PI, r = Math.sqrt(1 - y * y);
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }

  // v turned around an axis by so many degrees.
  function turn(v, axis, degrees) {
    var c = Math.cos(degrees * RAD), s = Math.sin(degrees * RAD);
    var x = axis[0], y = axis[1], z = axis[2];
    var d = (x * v[0] + y * v[1] + z * v[2]) * (1 - c);
    return [
      v[0] * c + (y * v[2] - z * v[1]) * s + x * d,
      v[1] * c + (z * v[0] - x * v[2]) * s + y * d,
      v[2] * c + (x * v[1] - y * v[0]) * s + z * d
    ];
  }

  /* Every pyramid: where it stands, its corners around its own middle, and
     which corners make each plane. `reach` and `rise` are the simulator's
     measure of the scene, from which it sets the camera. */
  function buildScene(data, total, flat, way, scale) {
    var S = data.S, faces = data.faces, solids = [], reach = 1, rise = 0;
    var start = Math.random() * 2 * Math.PI, tip = way === 'up' ? -1 : 1;
    var alone = way === 'up' || way === 'down';
    // Without the one in the middle, the count starts at the next.
    for (var i = way === 'corner' ? 1 : 0; i < total; i++) {
      var own = data.shapes[i] || {};
      var get = function (k) { return k in own ? own[k] : S[k]; };
      var n = get('sides'), h = get('height');
      var middle = i === 0, at = [0, alone ? -ALONE_DROP * tip : -CENTRE_DROP, 0], size = CENTRE;
      if (!middle) {
        size = (SMALL[0] + Math.random() * (SMALL[1] - SMALL[0])) * (scale || 1);
        // Evenly over the sphere: each a step lower than the last, and turned
        // by the golden angle, so that none falls under another.
        var r = SPHERE * (1 + (Math.random() * 2 - 1) * STRAY);
        var up = 1 - (2 * i - 1) / (total - 1);
        if (way === 'corner') up = CORNER.low + (1 - CORNER.low) * (up + 1) / 2;
        var out = Math.sqrt(1 - up * up * flat * flat);
        var around = start + i * Math.PI * (3 - Math.sqrt(5));
        at = [Math.cos(around) * out * r, up * r * flat, Math.sin(around) * out * r];
      }
      var extent = Math.max(1, 0.65 * h) * size;
      reach = Math.max(reach, Math.hypot(at[0], at[2]) + extent);
      rise = Math.max(rise, Math.abs(at[1]) + extent);

      // Corners 0 to n-1 are the base, n is the tip.
      var corners = [], base = [], planes = [];
      for (var k = 0; k < n; k++) {
        var a = -Math.PI / 2 - Math.PI / n + 2 * Math.PI * k / n;
        corners.push([Math.cos(a), middle ? 0.5 * h * tip : -0.35 * h, Math.sin(a)]);
        base.unshift(k);
      }
      corners.push([0, middle ? -0.5 * h * tip : 0.65 * h, 0]);
      var add = function (index, ids) {
        if (!faces[index].show) return;
        planes.push({ ids: ids, fill: !way && index === (i + 3) % FILLS.length ? BLACK : FILLS[index % FILLS.length] });
      };
      for (k = 0; k < n; k++) add(k, [k, (k + 1) % n, n]);
      add(faces.length - 1, base);

      var axis = anyAxis(), angle = middle ? 0 : Math.random() * 360;
      corners = corners.map(function (v) {
        return turn([v[0] * size, v[1] * size, v[2] * size], axis, angle);
      });
      solids.push({
        at: at,
        corners: corners,
        planes: planes,
        radius: Math.max.apply(null, corners.map(function (v) { return Math.hypot(v[0], v[1], v[2]); })),
        axis: middle ? [0, 1, 0] : anyAxis(),
        // The whole scene spins; what the middle one adds leaves it at its own pace.
        speed: middle ? CENTRE_TURN - S.spin : (TUMBLE[0] + Math.random() * (TUMBLE[1] - TUMBLE[0])) * (Math.random() < 0.5 ? -1 : 1)
      });
    }
    return { solids: solids, reach: reach, rise: rise };
  }

  function start(hero) {
    var canvas = hero.querySelector('canvas');
    var ctx = canvas && canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    var data = JSON.parse(hero.querySelector('script[type="application/json"]').textContent);
    var way = hero.dataset.pyramids; // 'down', 'up' or 'corner', or nothing for all of them
    var S = data.S, scene = null, phone = matchMedia(PHONE.window), small = null;
    var button = hero.querySelector('.hero-toggle');
    var still = matchMedia('(prefers-reduced-motion: reduce)');

    var corner = way === 'corner' && hero.querySelector('.cta .f-line');
    var yaw = S.yaw, pitch = corner ? CORNER.pitch : S.pitch, time = 0; // time: seconds of tumbling so far
    var X = 0, Y = 0, halfW = 0, halfH = 0; // the centre of the scene, and the room there is around it
    var W = 0, H = 0, dpr = 1, limit = 2, room = 1, open = [1, 1];
    var shifts = null, sorted = null, maxShift = 0;
    var playing = !still.matches, visible = true, drag = null;
    var frame = 0, last = 0, cost = 0, count = 0;

    // How much smaller than the reference window this one is.
    function glitchScale() { return Math.max(0.4, Math.min(W, H) / REFERENCE); }

    /* Which rows slide sideways, by how much, and which get sorted. */
    function buildGlitch() {
      var ph = canvas.height, shown = Math.round(H * dpr), px = dpr * glitchScale(), seed = S.seed * 7919, r, y;
      shifts = new Int32Array(ph);
      sorted = new Uint8Array(ph);
      maxShift = 0;
      if (S.slices) {
        r = rng(seed * 17 + 2);
        for (var s = 0; s < S.sliceCount; s++) {
          var tall = Math.max(1, Math.round((2 + r() * r() * 70) * px));
          var top = Math.floor(r() * shown);
          var by = Math.round((r() * 2 - 1) * S.sliceShift * px);
          for (y = top; y < Math.min(ph, top + tall); y++) {
            shifts[y] += by;
            maxShift = Math.max(maxShift, Math.abs(shifts[y]));
          }
        }
      }
      if (S.sort) {
        r = rng(seed * 17 + 3);
        for (y = 0; y < ph;) {
          var band = Math.max(1, Math.round((3 + r() * 40) * px));
          if (r() < S.sortAmt / 100) sorted.fill(1, y, Math.min(ph, y + band));
          y += band;
        }
      }
    }

    /* The camera: a function from a corner of a pyramid, and where that pyramid
       stands, to the window, as [x, y, depth, magnification]. `open` moves whole
       pyramids away from the centre, so the sphere stretches and they do not. */
    function camera(yaw, pitch) {
      var cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD);
      var cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD);
      var side = 0.4 * Math.min(halfW, halfH);
      var fit = Math.max(1, scene.reach / (0.88 * halfW / side),
        Math.max(scene.rise, scene.reach * 0.5) / (0.88 * halfH / side));
      var scale = side * S.zoom / fit * room, eye = S.eye * fit;
      function rotate(v) {
        var z1 = v[2] * cy - v[0] * sy;
        return [v[0] * cy + v[2] * sy, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
      }
      return function (corner, at) {
        var v = rotate(corner), o = rotate(at), z = v[2] + o[2];
        var k = eye / Math.max(eye - z, 0.15) * scale;
        return [X + (v[0] + o[0] * open[0]) * k, Y - (v[1] + o[1] * open[1]) * k, z, k];
      };
    }

    /* Every plane as it lands in the window, farthest first. */
    function project() {
      var see = camera(yaw, pitch), out = [];
      scene.solids.forEach(function (solid) {
        var corners = solid.corners.map(function (v) {
          return see(turn(v, solid.axis, solid.speed * time), solid.at);
        });
        solid.planes.forEach(function (plane) {
          var z = 0;
          var pts = plane.ids.map(function (id) { z += corners[id][2]; return corners[id]; });
          out.push({ pts: pts, z: z / pts.length, fill: plane.fill });
        });
      });
      return out.sort(function (a, b) { return a.z - b.z; });
    }

    /* The middle of the stage, or of the word in the corner. */
    function place() {
      X = halfW = W / 2;
      Y = halfH = H / 2;
      if (!corner) return;
      var word = document.createRange(), box = canvas.getBoundingClientRect();
      word.setStart(corner.firstChild, 0);
      word.setEnd(corner.firstChild, CORNER.from);
      word = word.getBoundingClientRect();
      X = word.left + word.width / 2 - box.left;
      Y = halfH = word.top + word.height / 2 - box.top;
      halfW = W - X;
    }

    /* The pyramids fill the window without leaving it. Whichever way one
       tumbles it stays inside a ball, so follow every ball through a whole turn:
       first size the scene so that the farthest one touches an edge, then open
       the sphere along the side that still has room. Perspective can push a near
       corner a little over; the canvas hangs below the hero so that it is not
       cut there. */
    function fitRoom() {
      function each(visit) {
        for (var a = 0; a < 360; a += 6) {
          var see = camera(a, corner ? CORNER.pitch : S.pitch);
          scene.solids.forEach(function (solid) {
            var q = see([0, 0, 0], solid.at);
            visit(Math.abs(q[0] - X), Math.abs(q[1] - Y), solid.radius * q[3]);
          });
        }
      }
      var far = 0, wide = Infinity, tall = Infinity;
      var fill = corner ? CORNER.fill : small ? [FILL[0], PHONE.tall] : FILL;
      room = 1;
      open = [1, 1];
      each(function (x, y, r) { far = Math.max(far, (x + r) / halfW, (y + r) / halfH); });
      room = (corner ? CORNER.fill[1] : 1) / far;
      each(function (x, y, r) {
        if (x > 1) wide = Math.min(wide, (fill[0] * halfW - r) / x);
        if (y > 1) tall = Math.min(tall, (fill[1] * halfH - r) / y);
      });
      open = [wide, tall].map(function (n) { return isFinite(n) ? Math.max(1, n) : 1; });
    }

    function trace(pts) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    }

    /* Slide and sort the rows of one block of pixels. A run is a stretch of
       pixels brighter than the threshold; its pixels are put in order of
       brightness. Rows are mostly flat colour, so whole spans are sorted
       instead of single pixels — same result, a fraction of the work. */
    function glitch(x0, y0, w, h) {
      var img = ctx.getImageData(x0, y0, w, h);
      var px = new Uint32Array(img.data.buffer);
      var min = S.sortThresh / 100 * 255;
      function light(v) {
        return ((v & 255) * 0.3 + (v >>> 8 & 255) * 0.59 + (v >>> 16 & 255) * 0.11) * (v >>> 24) / 255;
      }
      function byLight(a, b) { return a.l - b.l; }
      for (var y = 0; y < h; y++) {
        var from = y * w, to = from + w, by = shifts[y0 + y];
        if (by) {
          var row = px.slice(from, to);
          px.fill(0, from, to);
          if (by > 0) px.set(row.subarray(0, w - by), from + by);
          else px.set(row.subarray(-by), from);
        }
        if (!sorted[y0 + y]) continue;
        var i = from;
        while (i < to) {
          if (px[i] === 0) { i++; continue; }
          var begin = i, spans = [];
          while (i < to) {
            var v = px[i], l = light(v), s = i;
            if (l < min) break;
            while (i < to && px[i] === v) i++;
            spans.push({ v: v, n: i - s, l: l });
          }
          if (spans.length > 1) {
            spans.sort(byLight);
            for (var k = 0, o = begin; k < spans.length; k++) {
              px.fill(spans[k].v, o, o + spans[k].n);
              o += spans[k].n;
            }
          }
          if (i < to) i++;
        }
      }
      ctx.putImageData(img, x0, y0);
    }

    function draw() {
      if (!W || !H) return;
      var began = performance.now(), planes = project();
      var x0 = W, y0 = H, x1 = 0, y1 = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The simulator's black, only where there is a pyramid in front of it.
      ctx.fillStyle = '#000';
      planes.forEach(function (p) {
        trace(p.pts);
        ctx.fill();
        p.pts.forEach(function (q) {
          x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]);
          y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
        });
      });
      ctx.lineJoin = 'round';
      ctx.lineWidth = S.stroke;
      ctx.strokeStyle = '#000';
      planes.forEach(function (p) {
        trace(p.pts);
        ctx.globalAlpha = p.fill === BLACK ? 1 : COVER;
        ctx.fillStyle = p.fill;
        ctx.fill();
        if (!S.stroke) return;
        ctx.globalAlpha = 1;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      var pad = S.stroke + 2;
      x0 = Math.max(0, Math.floor((x0 - pad) * dpr) - maxShift);
      x1 = Math.min(canvas.width, Math.ceil((x1 + pad) * dpr) + maxShift);
      y0 = Math.max(0, Math.floor((y0 - pad) * dpr));
      y1 = Math.min(canvas.height, Math.ceil((y1 + pad) * dpr));
      if ((S.slices || S.sort) && x1 > x0 && y1 > y0) glitch(x0, y0, x1 - x0, y1 - y0);

      // A machine that cannot keep up gets fewer pixels, not fewer frames.
      cost += performance.now() - began;
      if (++count === 20) {
        if (cost / count > 12 && dpr > 1) {
          limit = dpr > 1.5 ? 1.5 : 1;
          requestAnimationFrame(resize);
        }
        cost = count = 0;
      }
    }

    function tick(now) {
      frame = 0;
      var dt = Math.min(60, now - last) / 1000;
      last = now;
      if (playing && !drag) {
        yaw = (yaw + S.spin * dt) % 360;
        time += dt;
      }
      draw();
      if (playing) wake();
    }
    function wake() {
      if (!frame && visible) frame = requestAnimationFrame(tick);
    }
    function resize() {
      W = canvas.clientWidth;
      H = canvas.parentNode.clientHeight; // the canvas itself hangs lower
      dpr = Math.min(window.devicePixelRatio || 1, limit);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      if (!W || !H) return;
      if (small !== phone.matches) {
        small = phone.matches;
        scene = corner ? buildScene(data, 1 + CORNER.count[+small], 1, way, CORNER.size[+small]) : way ? buildScene(data, 1, 1, way) : small ? buildScene(data, Math.min(S.count, PHONE.count), PHONE.flat) : buildScene(data, S.count, 1);
      }
      place();
      fitRoom();
      buildGlitch();
      draw();
    }

    // The button shows, and says, what it will do.
    var icon = button.querySelector('use');
    function label() {
      button.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      icon.setAttribute('href', icon.getAttribute('href').replace(/#.*/, playing ? '#pause' : '#play'));
    }
    label();
    button.hidden = false;
    button.addEventListener('click', function () {
      playing = !playing;
      label();
      last = performance.now();
      wake();
    });
    still.addEventListener('change', function () {
      if (still.matches) { playing = false; label(); }
    });

    hero.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('a, button')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      hero.classList.add('is-dragging');
      hero.setPointerCapture(e.pointerId);
    });
    hero.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      yaw = (yaw + (e.clientX - drag.x) * 0.4) % 360;
      pitch = Math.max(-89, Math.min(89, pitch + (e.clientY - drag.y) * 0.4));
      drag.x = e.clientX;
      drag.y = e.clientY;
      wake();
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      hero.classList.remove('is-dragging');
    }
    hero.addEventListener('pointerup', drop);
    hero.addEventListener('pointercancel', drop);
    hero.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // Nothing is drawn while the hero is scrolled away.
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      last = performance.now();
      wake();
    }).observe(canvas);
    new ResizeObserver(resize).observe(canvas);
    if (corner) document.fonts.ready.then(resize); // the word moves when its letters come
    document.documentElement.classList.add('js-pyramids');
  }

  document.querySelectorAll('[data-pyramids]').forEach(start);
})();
