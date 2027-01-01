(function () {
  'use strict';
  var C = window.CAL;
  var DONE_KEY = 'swnscal.done.v2';
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var STAGE_IDEAS = { story: ['B', 'E'], tests: ['E'], making: ['C'], more: ['C'], reveal: ['A', 'D', 'F'] };

  // ---------- storage (degrades to memory in private windows) ----------
  var done = {};
  var store = null;
  try { store = window.localStorage; done = JSON.parse(store.getItem(DONE_KEY) || '{}'); }
  catch (e) { store = null; }
  function save() { try { store && store.setItem(DONE_KEY, JSON.stringify(done)); } catch (e) {} }

  // ---------- dates (all date-only, no time zones involved) ----------
  function parse(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function add(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function fmt(s) { var d = parse(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  var today = iso(new Date());

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function fill(text, work, next) {
    return String(text).replace(/\{(\w+)\}/g, function (m, k) {
      if (k === 'title') return work.title;
      if (k === 'hook') return work.hook;
      if (k === 'next') return next ? next.title : 'the next work';
      if (work.ideas && work.ideas[k]) return work.ideas[k];
      return m;
    });
  }

  // ---------- build the weeks from the arcs ----------
  var ablQueue = [];
  C.abl.forEach(function (w) {
    if (w.mon) ablQueue.push(w.mon);
    if (w.fri) ablQueue.push(w.fri);
  });
  var ablUsed = [];

  var weeks = [];
  var monday = C.meta.start;
  C.arcs.forEach(function (arc, ai) {
    var work = C.works[arc.work];
    var nextArc = C.arcs[ai + 1];
    var next = C.works[nextArc ? nextArc.work : C.later[0]];
    if (arc.start && arc.start !== monday) monday = arc.start;
    arc.from = monday;
    var part = 0;
    arc.stages.forEach(function (stage, si) {
      var tasks = [];
      C.rhythm[stage].forEach(function (r) {
        var t = { date: add(monday, r.day), time: r.time || '', ch: r.ch, min: r.min, big: r.big, idea: r.idea };
        if (r.abl) {
          var item = ablQueue.shift();
          if (!item) return;
          t.what = 'ABL · ' + item;
          ablUsed.push({ date: t.date, what: item, week: weeks.length + 1 });
        } else {
          t.what = fill(r.what, work, next);
        }
        if (r.part) { part++; t.part = part; t.what = 'Part ' + part + ' · ' + t.what; }
        tasks.push(t);
      });
      C.extra.forEach(function (x) {
        if (x.date >= monday && x.date <= add(monday, 6)) {
          tasks.push({ date: x.date, time: x.time || '', ch: x.ch, min: x.min, big: x.big, what: fill(x.what, work, next) });
        }
      });
      tasks.sort(function (a, b) {
        return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '99') < (b.time || '99') ? -1 : 1;
      });
      tasks.forEach(function (t) {
        // Stable id: date + channel + first words, so reordering data doesn't lose ticks.
        t.id = t.date + '|' + t.ch + '|' + t.what.slice(0, 40);
      });
      weeks.push({
        n: weeks.length + 1, arc: ai + 1, work: work, stage: stage, first: si === 0,
        note: (arc.notes && arc.notes[stage]) || '',
        from: monday, to: add(monday, 6), tasks: tasks
      });
      monday = add(monday, 7);
    });
    arc.to = add(monday, -1);
  });
  var allTasks = [].concat.apply([], weeks.map(function (w) { return w.tasks; }));
  var endDate = weeks[weeks.length - 1].to;

  // ---------- header ----------
  function renderHead() {
    var total = allTasks.length;
    var n = allTasks.filter(function (t) { return done[t.id]; }).length;
    var upcoming = allTasks.filter(function (t) { return t.date >= today && t.big; })[0];
    var next = upcoming
      ? '<div class="t">' + esc(fmt(upcoming.date)) + (upcoming.time ? ' · ' + esc(upcoming.time) : '') + '</div>' +
        '<div class="w"><span class="ch ' + upcoming.ch + '">' + upcoming.ch + '</span> ' + esc(upcoming.what) + '</div>'
      : '<div class="t">All arcs done — plan the next 90 days</div>';
    document.getElementById('head').innerHTML =
      '<h1>shapes with no shadows <em>making calendar</em></h1>' +
      '<p class="sub">' + esc(fmt(C.meta.start)) + ' → ' + esc(fmt(endDate)) +
      ' · one work a month, made in public · ≤' + C.meta.maxMin + ' min a day · times ' + esc(C.meta.tz) +
      ' · <a href="' + C.meta.collection + '">collection</a></p>' +
      '<div class="top">' +
        '<div class="card next"><h3>Next post</h3>' + next + '</div>' +
        '<div class="card"><h3>Progress</h3><div class="bar"><i style="width:' + (100 * n / total).toFixed(1) + '%"></i></div>' +
        '<div class="small">' + n + ' / ' + total + ' tasks done · ticks are saved in this browser only</div></div>' +
      '</div>';
  }

  // ---------- calendar ----------
  function ideaBlock(work, keys) {
    if (!work.ideas) return '';
    return keys.map(function (k) {
      return '<div class="idea"><b>' + k + ' · ' + esc(C.ideaLabels[k]) + '</b>' + esc(work.ideas[k]) + '</div>';
    }).join('');
  }

  function renderWeeks() {
    var hidePast = document.getElementById('hidePast').checked;
    var current = weeks.some(function (x) { return x.from <= today && x.to >= today; });
    var html = weeks.map(function (w, i) {
      var state = w.to < today ? 'past' : (w.from <= today ? 'now' : '');
      if (hidePast && state === 'past') return '';
      var open = state === 'now' || (!current && i === firstFuture());
      var byDay = {};
      w.tasks.forEach(function (t) { (byDay[t.date] = byDay[t.date] || []).push(t); });
      var days = Object.keys(byDay).sort().map(function (d) {
        var mins = byDay[d].reduce(function (s, t) { return s + (t.min || 0); }, 0);
        return '<div class="day"><div class="dl' + (d === today ? ' today' : '') + '">' + fmt(d) + (d === today ? ' · today' : '') +
          '<span class="mins' + (mins > C.meta.maxMin ? ' over' : '') + '">' + mins + ' min</span></div><div>' +
          byDay[d].map(function (t) {
            var isDone = !!done[t.id];
            return '<label class="task' + (t.big ? ' big' : '') + (isDone ? ' done' : '') + '">' +
              '<input type="checkbox" data-id="' + esc(t.id) + '"' + (isDone ? ' checked' : '') + '>' +
              '<span class="tm">' + esc(t.time || '—') + '</span>' +
              '<span class="ch ' + t.ch + '">' + t.ch + '</span>' +
              '<span class="wh2">' + esc(t.what) + '</span></label>';
          }).join('') + '</div></div>';
      }).join('');
      var ideas = '<div class="ideas-inline">' + ideaBlock(w.work, STAGE_IDEAS[w.stage]) + '</div>';
      var cnt = w.tasks.filter(function (t) { return done[t.id]; }).length;
      var st = C.stages[w.stage];
      return '<div class="week ' + state + (open ? ' open' : '') + (w.first ? ' arc-start' : '') + '" id="wk-' + i + '">' +
        '<div class="wh"><div class="wn">Week<b>' + w.n + '</b></div>' +
        '<div><div class="wt">' + esc(w.work.title) + ' <em>— ' + esc(st.name) + '</em></div>' +
        '<div class="hook">“' + esc(w.work.hook) + '”</div>' +
        '<div class="note">' + esc(st.goal) + (w.note ? ' ' + esc(w.note) : '') + '</div>' +
        (w.work.posts && w.work.posts[w.stage] ? '<div class="anchors"><a href="' + C.meta.workPage +
          encodeURIComponent(w.work.slug) + '#' + w.work.posts[w.stage] + '">scripts &amp; links for this week →</a></div>' : '') +
        '</div>' +
        '<div class="meta">' + esc(fmt(w.from)) + ' – ' + esc(fmt(w.to)) + '<br>' +
        '<span class="pill">arc ' + w.arc + '</span> <span class="pill">' + esc(w.work.tag) + '</span> ' +
        '<span class="pill">' + cnt + '/' + w.tasks.length + '</span></div></div>' +
        '<div class="wb">' + days + ideas + '</div></div>';
    }).join('');
    document.getElementById('weeks').innerHTML = html;
  }

  function firstFuture() {
    for (var i = 0; i < weeks.length; i++) if (weeks[i].from > today) return i;
    return -1;
  }

  document.getElementById('weeks').addEventListener('click', function (e) {
    var head = e.target.closest('.wh');
    if (head) head.parentNode.classList.toggle('open');
  });
  document.getElementById('weeks').addEventListener('change', function (e) {
    var id = e.target.getAttribute('data-id');
    if (!id) return;
    if (e.target.checked) done[id] = 1; else delete done[id];
    save();
    e.target.parentNode.classList.toggle('done', e.target.checked);
    renderHead();
    var wk = e.target.closest('.week');
    var i = +wk.id.slice(3);
    var cnt = weeks[i].tasks.filter(function (t) { return done[t.id]; }).length;
    var pills = wk.querySelectorAll('.meta .pill');
    pills[pills.length - 1].textContent = cnt + '/' + weeks[i].tasks.length;
  });
  document.getElementById('hidePast').addEventListener('change', renderWeeks);
  document.getElementById('expand').addEventListener('click', function () {
    var all = document.querySelectorAll('.week');
    var anyClosed = [].some.call(all, function (w) { return !w.classList.contains('open'); });
    [].forEach.call(all, function (w) { w.classList.toggle('open', anyClosed); });
    this.textContent = anyClosed ? 'collapse all' : 'expand all';
  });

  // ---------- works ----------
  function workLink(k) {
    return '<div class="anchors"><a href="' + C.meta.workPage + encodeURIComponent(k.slug) + '">story, sources &amp; lyrics →</a></div>';
  }
  function renderWorks() {
    var arcs = C.arcs.map(function (arc, i) {
      var k = C.works[arc.work];
      var first = weeks.filter(function (w) { return w.arc === i + 1; });
      return '<div class="work" id="work-' + k.slug + '"><div class="small">arc ' + (i + 1) + ' · weeks ' + first[0].n + '–' +
        first[first.length - 1].n + ' · ' + esc(fmt(arc.from)) + ' – ' + esc(fmt(arc.to)) + ' · ' + esc(k.tag) + (k.who ? ' — ' + esc(k.who) : '') + '</div>' +
        '<h4>' + esc(k.title) + '</h4><div class="en">' + esc(k.en) + '</div>' +
        '<div class="hook">“' + esc(k.hook) + '”</div>' +
        ideaBlock(k, ['A', 'B', 'C', 'D', 'E', 'F']) + workLink(k) + '</div>';
    }).join('');
    var later = C.later.map(function (n, i) {
      var k = C.works[n];
      return '<div class="work later" id="work-' + k.slug + '"><div class="small">arc ' + (C.arcs.length + i + 1) + ' · after the first 90 days · ' + esc(k.tag) + '</div>' +
        '<h4>' + esc(k.title) + '</h4><div class="en">' + esc(k.en) + '</div>' +
        '<div class="hook">“' + esc(k.hook) + '”</div>' + workLink(k) + '</div>';
    }).join('');
    document.getElementById('works').innerHTML = arcs + later;
  }

  // ---------- tables ----------
  function table(head, rows, cls) {
    return '<table><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) {
        return '<tr>' + r.map(function (c, i) { return '<td' + (cls && cls[i] ? ' class="' + cls[i] + '"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</table>';
  }

  function renderTables() {
    var dayName = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var order = ['story', 'tests', 'making', 'reveal'];
    var generic = { title: 'the work', hook: 'the reel line', ideas: { E: 'the open question' } };
    var rows = dayName.map(function (dn, d) {
      return [dn].concat(order.map(function (st) {
        return C.rhythm[st].filter(function (r) { return r.day === d; }).map(function (r) {
          var what = r.abl ? 'ABL item' : fill(r.what, generic, null);
          return (r.time ? r.time + ' ' : '') + r.ch + ' (' + r.min + ' min): ' + what;
        }).join(' + ');
      }));
    });
    document.getElementById('rhythmT').innerHTML =
      '<p class="lead">' + order.map(function (s) { return '<b>' + esc(C.stages[s].name) + '</b>: ' + esc(C.stages[s].goal); }).join('<br>') +
      '<br><b>' + esc(C.stages.more.name) + '</b>: ' + esc(C.stages.more.goal) + '</p>' +
      table(['Day'].concat(order.map(function (s) { return C.stages[s].name; })), rows, ['k']) +
      '<h3 class="sh">Habits</h3>' + table(['When', 'What'], C.habits, ['k']);
    document.getElementById('miniT').innerHTML = table(['Step', 'What', 'Min'],
      C.mini.map(function (r) { return [r[0], fill(r[1], { title: 'the current work', hook: '' }, null), r[2]]; }), ['k', null, 'k']);
    document.getElementById('ablT').innerHTML = table(['Week', 'Date', 'ABL item'],
      ablUsed.map(function (a) { return [String(a.week), fmt(a.date), a.what]; }), ['k', 'k']) +
      (ablQueue.length ? '<p class="small">Pushed past the end by late works: ' + ablQueue.map(esc).join(' · ') + '</p>' : '');
    document.getElementById('webT').innerHTML = table(['When', 'Update'], C.website, ['k']);
    document.getElementById('rulesT').innerHTML = '<ul class="rules">' +
      C.rules.map(function (r) { return '<li>' + esc(fill(r, { title: '<work>', hook: '' }, null)) + '</li>'; }).join('') + '</ul>';
    document.getElementById('resT').innerHTML =
      table(['Finding', 'Applied here', 'Source'], C.research, [null, null, 'src']) +
      '<div class="card" style="margin-top:14px"><h3>Friday check</h3>' + table(['Metric', 'Good', 'If weak'], C.metrics, ['k']) + '</div>';
  }

  // ---------- .ics export ----------
  // Times are UK local; convert to UTC, with BST from the last Sunday in March
  // to the last Sunday in October.
  function lastSunday(y, m) { var d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d; }
  function ukToUtc(date, time) {
    var p = date.split('-').map(Number), hm = time.split(':').map(Number);
    var t = new Date(Date.UTC(p[0], p[1] - 1, p[2], hm[0], hm[1]));
    var bst = t >= lastSunday(p[0], 2) && t < lastSunday(p[0], 9);
    if (bst) t = new Date(t.getTime() - 3600000);
    return t.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  }
  function icsText(s) { return String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n'); }
  function fold(line) {
    var out = [];
    while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); }
    out.push(line);
    return out.join('\r\n');
  }
  function downloadIcs() {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//msup//swns-calendar//EN', 'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:shapes with no shadows'];
    weeks.forEach(function (w) {
      w.tasks.forEach(function (t, i) {
        var d = t.date.replace(/-/g, '');
        lines.push('BEGIN:VEVENT');
        lines.push('UID:' + d + '-' + i + '-' + t.ch + '@swns-calendar');
        lines.push('DTSTAMP:' + stamp);
        if (/^\d\d:\d\d$/.test(t.time)) {
          lines.push('DTSTART:' + ukToUtc(t.date, t.time));
          lines.push('DURATION:PT' + Math.max(t.min || 30, 5) + 'M');
        } else {
          lines.push('DTSTART;VALUE=DATE:' + d);
          lines.push('DTEND;VALUE=DATE:' + add(t.date, 1).replace(/-/g, ''));
        }
        lines.push(fold('SUMMARY:' + icsText('[' + t.ch + '] ' + w.work.title + ' — ' + t.what.slice(0, 60))));
        lines.push(fold('DESCRIPTION:' + icsText(t.what + '\n' + (t.min ? t.min + ' min' : 'studio, not counted'))));
        lines.push('END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'shapes-with-no-shadows-making.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  document.getElementById('ics').addEventListener('click', downloadIcs);

  renderHead();
  renderWeeks();
  renderWorks();
  renderTables();
  // Content is built after load, so the browser's own jump to #work-… misses it.
  if (location.hash) {
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
})();
