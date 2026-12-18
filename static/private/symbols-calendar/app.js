(function () {
  'use strict';
  var C = window.CAL;
  var DONE_KEY = 'swnscal.done.v1';
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

  // ---------- build the task list ----------
  function weekTasks(w) {
    var tasks = [];
    if (w.rhythm !== false) {
      C.rhythm.forEach(function (r) {
        if (w.skip && w.skip.indexOf(r.key) >= 0) return;
        tasks.push({ date: add(w.tue, r.d), time: r.time, ch: r.ch, what: r.what, big: r.big });
      });
    }
    (w.tasks || []).concat(w.extra || []).forEach(function (t) { tasks.push(t); });
    tasks.sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '99') < (b.time || '99') ? -1 : 1;
    });
    tasks.forEach(function (t, i) {
      // Stable id: date + channel + first words, so reordering data doesn't lose ticks.
      t.id = t.date + '|' + t.ch + '|' + t.what.slice(0, 40);
    });
    return tasks;
  }

  var weeks = C.weeks.map(function (w) {
    var work = w.work ? C.works[w.work] : null;
    var tasks = weekTasks(w);
    return {
      raw: w, work: work, tasks: tasks,
      from: tasks[0].date, to: tasks[tasks.length - 1].date,
      title: work ? work.title : w.title,
      en: work ? work.en : '',
      hook: work ? work.hook : w.hook
    };
  });
  var allTasks = [].concat.apply([], weeks.map(function (w) { return w.tasks; }));

  // ---------- header ----------
  function renderHead() {
    var total = allTasks.length;
    var n = allTasks.filter(function (t) { return done[t.id]; }).length;
    var upcoming = allTasks.filter(function (t) { return t.date >= today && t.big; })[0];
    var next = upcoming
      ? '<div class="t">' + esc(fmt(upcoming.date)) + (upcoming.time ? ' · ' + esc(upcoming.time) : '') + '</div>' +
        '<div class="w"><span class="ch ' + upcoming.ch + '">' + upcoming.ch + '</span> ' + esc(upcoming.what) + '</div>'
      : '<div class="t">Campaign complete</div>';
    document.getElementById('head').innerHTML =
      '<h1>symbols with no shadows <em>launch calendar</em></h1>' +
      '<p class="sub">' + esc(fmt(C.meta.start)) + ' → ' + esc(fmt(C.meta.end)) +
      ' · times ' + esc(C.meta.tz) + ' · one work every Tuesday · <a href="' + C.meta.dict + '">dictionary</a> · <a href="../4d/">4d</a></p>' +
      '<div class="top">' +
        '<div class="card next"><h3>Next post</h3>' + next + '</div>' +
        '<div class="card"><h3>Progress</h3><div class="bar"><i style="width:' + (100 * n / total).toFixed(1) + '%"></i></div>' +
        '<div class="small">' + n + ' / ' + total + ' tasks done · ticks are saved in this browser only</div></div>' +
      '</div>';
  }

  // ---------- calendar ----------
  function ideaBlock(work, keys) {
    return keys.map(function (k) {
      return '<div class="idea"><b>' + k + ' · ' + esc(C.ideaLabels[k]) + '</b>' + esc(work.ideas[k]) + '</div>';
    }).join('');
  }

  function renderWeeks() {
    var hidePast = document.getElementById('hidePast').checked;
    var html = weeks.map(function (w, i) {
      var state = w.to < today ? 'past' : (w.from <= today ? 'now' : '');
      if (hidePast && state === 'past') return '';
      var open = state === 'now' || (!weeks.some(function (x) { return x.from <= today && x.to >= today; }) && i === firstFuture());
      var byDay = {};
      w.tasks.forEach(function (t) { (byDay[t.date] = byDay[t.date] || []).push(t); });
      var days = Object.keys(byDay).sort().map(function (d) {
        return '<div class="day"><div class="dl' + (d === today ? ' today' : '') + '">' + fmt(d) + (d === today ? ' · today' : '') + '</div><div>' +
          byDay[d].map(function (t) {
            var isDone = !!done[t.id];
            return '<label class="task' + (t.big ? ' big' : '') + (isDone ? ' done' : '') + '">' +
              '<input type="checkbox" data-id="' + esc(t.id) + '"' + (isDone ? ' checked' : '') + '>' +
              '<span class="tm">' + esc(t.time || '—') + '</span>' +
              '<span class="ch ' + t.ch + '">' + t.ch + '</span>' +
              '<span class="wh2">' + esc(t.what) + '</span></label>';
          }).join('') + '</div></div>';
      }).join('');
      var ideas = w.work ? '<div class="ideas-inline">' + ideaBlock(w.work, ['A', 'B', 'C', 'D', 'E', 'F']) + '</div>' : '';
      var cnt = w.tasks.filter(function (t) { return done[t.id]; }).length;
      return '<div class="week ' + state + (open ? ' open' : '') + '" id="wk-' + i + '">' +
        '<div class="wh"><div class="wn">' + esc(w.raw.label || 'Week') + '<b>' + esc(w.raw.n) + '</b></div>' +
        '<div><div class="wt">' + esc(w.title) + (w.en ? ' <em>— ' + esc(w.en) + '</em>' : '') + '</div>' +
        '<div class="hook">“' + esc(w.hook) + '”</div>' +
        (w.raw.note ? '<div class="note">' + esc(w.raw.note) + '</div>' : '') + '</div>' +
        '<div class="meta">premiere ' + esc(fmt(w.raw.tue)) + '<br>' +
        (w.work ? '<span class="pill">' + esc(w.work.mech) + '</span> ' : '') +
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

  // ---------- ideas per work ----------
  function renderWorks() {
    document.getElementById('works').innerHTML = weeks.filter(function (w) { return w.work; }).map(function (w) {
      var k = w.work;
      var id = 'work-' + k.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return '<div class="work" id="' + id + '"><div class="small">week ' + esc(w.raw.n) + ' · ' + esc(fmt(w.raw.tue)) + ' · ' + esc(k.mech) + ' — ' +
        esc(k.mech.split('/').map(function (m) { return C.mechanisms[m]; }).join(' / ')) + '</div>' +
        '<h4>' + esc(k.title) + '</h4><div class="en">' + esc(k.en) + '</div>' +
        '<div class="hook">“' + esc(k.hook) + '”</div>' +
        ideaBlock(k, ['A', 'B', 'C', 'D', 'E', 'F']) +
        '<div class="anchors">' + k.anchors.map(function (a) {
          return '<a href="' + C.meta.dict + '#' + encodeURIComponent(a) + '">#' + esc(a) + '</a>';
        }).join('') + '</div></div>';
    }).join('');
  }

  // ---------- tables ----------
  function table(head, rows, cls) {
    return '<table><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) {
        return '<tr>' + r.map(function (c, i) { return '<td' + (cls && cls[i] ? ' class="' + cls[i] + '"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</table>';
  }

  function renderTables() {
    var dayName = { '-3': 'Sat', '-2': 'Sun', '-1': 'Mon', '0': 'Tue', '1': 'Wed', '2': 'Thu', '3': 'Fri' };
    document.getElementById('rhythmT').innerHTML = table(['Day', 'Time', 'Channel', 'What'],
      C.rhythm.map(function (r) { return [dayName[r.d], r.time || '—', r.ch, r.what]; }), ['k', 'k', 'k']);
    document.getElementById('webT').innerHTML = table(['When', 'Update'], C.website, ['k']);
    document.getElementById('blockT').innerHTML = table(['Item', 'Detail'], C.blockers, ['k']);
    document.getElementById('resT').innerHTML =
      table(['Finding', 'Applied here', 'Source'], C.research, [null, null, 'src']) +
      '<div class="two" style="margin-top:14px"><div class="card"><h3>House rules</h3><ul class="rules">' +
      C.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card"><h3>Friday check</h3>' + table(['Metric', 'Good', 'If weak'], C.metrics, ['k']) + '</div></div>';
  }

  // ---------- .ics export ----------
  // UK time = UTC for every date in this campaign (see data.js header).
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
      'X-WR-CALNAME:symbols with no shadows'];
    weeks.forEach(function (w) {
      w.tasks.forEach(function (t, i) {
        var d = t.date.replace(/-/g, '');
        lines.push('BEGIN:VEVENT');
        lines.push('UID:' + d + '-' + i + '-' + t.ch + '@swns-calendar');
        lines.push('DTSTAMP:' + stamp);
        if (/^\d\d:\d\d$/.test(t.time)) {
          var hm = t.time.replace(':', '');
          lines.push('DTSTART:' + d + 'T' + hm + '00Z');
          lines.push('DURATION:PT30M');
        } else {
          lines.push('DTSTART;VALUE=DATE:' + d);
          lines.push('DTEND;VALUE=DATE:' + add(t.date, 1).replace(/-/g, ''));
        }
        lines.push(fold('SUMMARY:' + icsText('[' + t.ch + '] ' + w.title + ' — ' + t.what.slice(0, 60))));
        var desc = t.what + (w.hook ? '\nHook: ' + w.hook : '');
        lines.push(fold('DESCRIPTION:' + icsText(desc)));
        lines.push('END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'symbols-with-no-shadows-calendar.ics';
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
