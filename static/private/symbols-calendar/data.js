// Launch calendar for *symbols with no shadows*.
// Mirrors symbols-with-no-shadows/CALENDAR.md — update both together.
// All times are UK. Every date here falls before BST starts (28 Mar 2027),
// so UK time = UTC, which the .ics export relies on.

window.CAL = {};

CAL.meta = {
  title: 'symbols with no shadows — launch calendar',
  start: '2026-12-19',
  end: '2027-03-11',
  tz: 'UK (GMT)',
  dict: '../symbols-with-no-shadows/'
};

CAL.mechanisms = {
  m1: 'no body to cast one',
  m2: 'it is the light itself',
  m3: 'it is already a shadow'
};

// Weekly rhythm. `d` = day offset from the premiere Tuesday.
CAL.rhythm = [
  { d: -3, time: '',      ch: 'studio',   key: 'prod',  what: 'Production day — film process clips, cut the premiere reel, write the Tier 3 label.' },
  { d: -2, time: '18:30', ch: 'stories',  key: 'tease', what: '"Next Tuesday…" teaser — detail crop + question sticker ("What do you see?").' },
  { d: -1, time: '',      ch: 'website',  key: 'stage', what: 'Stage the work page (unpublished), draft caption, queue the Trial Reel.' },
  { d:  0, time: '19:00', ch: 'reel',     key: 'reel',  what: 'PREMIERE — reel (15–30 s) + work page live + link in bio → work page.', big: true },
  { d:  0, time: '19:00', ch: 'trial',    key: 'trial', what: 'Trial Reel with the alternative hook (non-followers only).' },
  { d:  1, time: 'eve',   ch: 'stories',  key: 'reply', what: 'Answer comments/DMs on camera, one poll, reshare the reel.' },
  { d:  2, time: '18:30', ch: 'carousel', key: 'car',   what: 'Carousel — work → 3–4 detail crops → glyph/reference → dictionary term.', big: true },
  { d:  3, time: '',      ch: 'review',   key: 'rev',   what: 'Insights: 3-s hold, completion, sends, saves. Note the winning hook.' }
];

CAL.works = {
  6: {
    title: 'Sine Umbra', en: 'Without Shadow', mech: 'm2',
    hook: 'The one tell that this is a simulation: nothing casts a shadow.',
    anchors: ['shadowless-render', 'peter-schlemihl', 'umbra-penumbra', 'simulation-theory'],
    ideas: {
      A: 'A light sweeps across the work; the wall behind gets a shadow, the figure does not.',
      B: '"In a video game you can switch shadows off. Look at this."',
      C: 'Screen recording: a 3D render with the cast-shadow checkbox toggled on and off — engineer-turned-artist material.',
      D: 'Work → details → Peter Schlemihl engraving (sold his shadow) → umbra/penumbra diagram.',
      E: 'Poll: "Simulation or not?" on a shadowless photo.',
      F: 'A short note on Chamisso\'s Peter Schlemihl (1814), the source of the idea.'
    }
  },
  1: {
    title: 'Umbrae realitatem effugiunt', en: 'Shadows escape reality', mech: 'm3',
    hook: 'What if the shadow is the one that gets out?',
    anchors: ['platos-cave', 'projection', 'flatland', 'hiroshima-shadows'],
    ideas: {
      A: 'A figure stays still while its shadow walks out of frame (paper cut-out stop-motion).',
      B: '"Plato got the direction wrong."',
      C: 'Process: cutting or projecting the shadow form — ugly middle stage included.',
      D: 'Work → Plato\'s cave diagram → Flatland illustration → Hiroshima "shadow" steps (plain, respectful caption).',
      E: 'Quiz sticker: "Which is more real: you or your shadow?"',
      F: 'Explain the Latin title literally, Riley-caption style (template §6).'
    }
  },
  4: {
    title: 'Quod Non Videmus', en: 'What We Do Not See', mech: 'm1/m3',
    hook: 'You are looking at the shadow of a hidden dimension.',
    anchors: ['extra-dimensions', 'tesseract', 'projection', 'steganography'],
    ideas: {
      A: 'A rotating tesseract (from /private/4d/) collapses into the glyph in the work.',
      B: '"This cube is a shadow of something you can\'t see."',
      C: 'Screen capture of the 4D viewer + drawing the glyph (glyphs/quod-non-videmus.svg).',
      D: 'Work → glyph alone → tesseract projection → dashed "hidden line" drafting convention → ensō/bindu references.',
      E: '"How many dimensions do you see?" slider.',
      F: 'Embed or link the interactive 4D viewer — the strongest website hook in the set.'
    }
  },
  5: {
    title: 'Clavis Absens', en: 'The Missing Key', mech: 'm1',
    hook: 'Hidden code. No key. Your brain reads it anyway.',
    anchors: ['voynich', 'asemic-writing', 'codex-seraphinianus', 'sigil', 'enochian'],
    ideas: {
      A: 'Fast montage of real scripts (Voynich, pigpen, Orkhon, rongorongo), ending on the work\'s unreadable script.',
      B: '"Try to read this. You can\'t stop."',
      C: 'Asemic writing process, hand in frame, real-time pen sound (keeps watch time high).',
      D: 'Work → script close-ups → ankh/key forms from the round-2 glyph research → the "apophenia" term.',
      E: 'Question: "What does it say?" — share the best answers on Wednesday.',
      F: 'Credits list from glyphs/refs/clavis-absens/credits.json — showing provenance is on-brand.'
    }
  },
  7: {
    title: 'Signum in Strepitu', en: 'Signal in the Noise', mech: 'm2',
    hook: 'Somewhere in the static there is a signal. Or a face.',
    anchors: ['signal-to-noise', 'static-snow', 'shannon-entropy', 'pareidolia'],
    ideas: {
      A: 'TV static where a face surfaces for 6 frames and sinks again — rewards rewatching (completion + loops).',
      B: '"Pause at 0:04."',
      C: 'Glitch/noise process: datamoshing or scanning the work — the brand Physique.',
      D: 'Work → noise details → the CMB fact (a small part of the snow is left over from the Big Bang) → pareidolia examples.',
      E: '"Did you see it?" yes/no poll.',
      F: 'A short Shannon signal-to-noise paragraph — science as language.'
    }
  },
  2: {
    title: 'Imago Altera', en: 'The Other Image', mech: 'm1',
    hook: 'Which one of you is the parallel universe?',
    anchors: ['doppelganger', 'jung-shadow', 'parallel-universe', 'simulacrum'],
    ideas: {
      A: 'Split-screen mirror where the "reflection" moves a beat late.',
      B: '"Your double isn\'t a copy of you."',
      C: 'Process of painting or building the two faces side by side.',
      D: 'Work → left/right halves → doppelgänger folklore image → Jung\'s "shadow" (attributed: "what Jung called…").',
      E: 'Quiz: "Which one is the original?" — no right answer; reveal that on Wednesday.',
      F: 'Ambigram/mirror reference (imgs/collection-1.jpg, credit Basile Morin, CC BY-SA).'
    }
  },
  3: {
    title: 'Fode Altius', en: 'Dig Deeper', mech: 'm3',
    hook: 'Under the shadow there is another dimension.',
    anchors: ['forty-six-and-two', 'nigredo', 'solve-et-coagula', 'extra-dimensions'],
    ideas: {
      A: 'Slow push into the black layers of the work, deeper and darker, then a cut to bright white.',
      B: '"I keep digging when everyone else accepts the easy answer." (brand Self-Image line)',
      C: 'Face-to-camera: the engineer → artist story in 30 s — grounds the occult material in biography.',
      D: 'Work → layers → nigredo alchemical plate → solve et coagula.',
      E: 'Question box: "What did you have to dig through?"',
      F: 'The Tool reference (Forty Six & 2) as one concrete fact, without name-dropping.'
    }
  },
  9: {
    title: 'Nemini Crede', en: 'Trust no one', mech: 'm1',
    hook: 'Trust no one — including the pattern.',
    anchors: ['trust-no-one', 'truth-is-out-there', 'apophenia', 'seele', 'the-matrix'],
    ideas: {
      A: 'A figure lowers a mask — the same face underneath.',
      B: '"The truth is out there. That\'s the problem."',
      C: 'Nazar/evil-eye glyph process (the GLYPHS.md candidate).',
      D: 'Work → mask detail → nazar → X-Files-style "evidence board" made from the collection\'s own terms.',
      E: '"Is this a pattern or a coincidence?" poll on two unrelated images.',
      F: 'Link to the dictionary\'s Provoke tab: "generate your own conspiracy" — interactive and shareable.'
    }
  },
  10: {
    title: 'Angelus Ignotus', en: 'The unknown angel', mech: 'm2/m3',
    hook: 'An angel is what a higher dimension looks like from here.',
    anchors: ['enochian', 'evangelion', 'tree-of-life', 'metatrons-cube', 'seele'],
    ideas: {
      A: 'Light pours through the work onto the camera, which is "the wall".',
      B: '"We only ever see its projection."',
      C: 'Building Metatron\'s Cube line by line (geometry timelapse).',
      D: 'Work → Metatron\'s Cube → Enochian table (Dee & Kelley, 1580s, stated as provenance) → tree of life.',
      E: '"Describe an angel in one word."',
      F: 'Evangelion\'s angels as beings observed only by projection — attributed to the series.'
    }
  },
  8: {
    title: 'Memento Mori', en: 'Remember to die', mech: 'm3',
    hook: 'A shadow remembers the body after it has gone.',
    anchors: ['hiroshima-shadows', 'nigredo', 'thermodynamic-entropy', 'ouroboros'],
    ideas: {
      A: 'A skull form with no shadow; the light moves and the wall keeps the shadow after the object is removed.',
      B: '"The skull is the symbol with the most shadow. So I removed it."',
      C: 'Ouroboros drawn as one continuous line, looping the reel.',
      D: 'Work → vanitas still-life reference → ouroboros → "10 / 10" card pointing to the full collection.',
      E: '"Which of the ten stayed with you?" poll — feeds the 9 Mar wrap-up.',
      F: 'Collection-complete page. Add the memento-mori dictionary term first.'
    }
  }
};

CAL.ideaLabels = {
  A: 'Premiere reel', B: 'Trial Reel alt-hook', C: 'Process / B-roll',
  D: 'Carousel', E: 'Stories interaction', F: 'Website extra'
};

// Weeks. `tue` is the premiere Tuesday. `work` points into CAL.works.
// `rhythm: false` replaces the generated week with `tasks` only;
// `skip` drops rhythm keys, `extra` adds one-off tasks.
CAL.weeks = [
  {
    n: 0, label: 'Launch', tue: '2026-12-22', work: 6,
    note: 'Title piece goes before Christmas. Thu 24 Dec carousel moves to Sun 27 Dec.',
    skip: ['prod', 'tease', 'stage', 'car', 'rev'],
    extra: [
      { date: '2026-12-19', time: '', ch: 'setup', what: 'IG profile: bio line mentions the collection, link in bio → landing page, Highlight cover "No Shadows".' },
      { date: '2026-12-19', time: '', ch: 'website', what: 'Build the collection landing page: title, opening thesis line, one hero image (no full work yet), "one new work every Tuesday", IG handle.' },
      { date: '2026-12-19', time: '', ch: 'website', what: 'Stage the Sine Umbra work page (unpublished) for Tue 22 Dec.' },
      { date: '2026-12-19', time: '', ch: 'studio', what: 'Film a backlit hand/object with its shadow, then swap the light so the shadow disappears (teaser footage, reusable).' },
      { date: '2026-12-19', time: '', ch: 'studio', what: 'Cut the teaser reel (8–12 s, loopable) and the Sine Umbra reel.' },
      { date: '2026-12-20', time: '18:30', ch: 'reel', big: true, what: 'TEASER REEL — the shadow disappears on a loop. "A shadow is a projection. What has none?" End card: "symbols with no shadows — Tuesdays."' },
      { date: '2026-12-20', time: '18:30', ch: 'website', what: 'Publish the landing page at the same time.' },
      { date: '2026-12-20', time: '18:30', ch: 'stories', what: 'Question sticker: "Name something that has no shadow." Answers feed the 29 Dec explainer.' },
      { date: '2026-12-27', time: '18:30', ch: 'carousel', big: true, what: 'Sine Umbra carousel (moved from Christmas Eve).' }
    ]
  },
  {
    n: '—', label: 'Holiday', tue: '2026-12-29', rhythm: false,
    title: 'Three ways to have no shadow', hook: 'Three ways to have no shadow.',
    note: 'Reach is unpredictable 24 Dec – 1 Jan, so this slot holds evergreen content, not a work.',
    tasks: [
      { date: '2026-12-29', time: '19:00', ch: 'reel', big: true, what: 'Explainer reel — the three mechanisms (no body / the light itself / already a shadow), using answers from the 20 Dec sticker.' },
      { date: '2026-12-31', time: '18:30', ch: 'carousel', what: 'Optional: one slide per mechanism, with the works that belong to each.' },
      { date: '2027-01-02', time: '', ch: 'studio', what: 'Production day for Umbrae realitatem effugiunt.' },
      { date: '2027-01-03', time: '18:30', ch: 'stories', what: '"Next Tuesday…" teaser for work 1.' },
      { date: '2027-01-04', time: '', ch: 'website', what: 'Deadline: landing page swaps to the full Tier 2 statement (150–290 w).' }
    ]
  },
  { n: 1, tue: '2027-01-05', work: 1, skip: ['prod', 'tease'] },
  { n: 2, tue: '2027-01-12', work: 4 },
  { n: 3, tue: '2027-01-19', work: 5 },
  { n: 4, tue: '2027-01-26', work: 7 },
  { n: 5, tue: '2027-02-02', work: 2 },
  { n: 6, tue: '2027-02-09', work: 3 },
  { n: 7, tue: '2027-02-16', work: 9 },
  { n: 8, tue: '2027-02-23', work: 10,
    extra: [{ date: '2027-02-27', time: '', ch: 'website', what: 'Deadline: Tier 1 long text (550–780 w) for About/press, in time for the finale.' }] },
  { n: 9, label: 'Finale', tue: '2027-03-02', work: 8,
    note: 'Add the memento-mori / vanitas dictionary term before this week.' },
  {
    n: 10, label: 'Wrap-up', tue: '2027-03-09', rhythm: false,
    title: 'All ten', hook: 'Ten symbols. None of them cast a shadow.',
    tasks: [
      { date: '2027-03-06', time: '', ch: 'studio', what: 'Cut the full-collection reel from the ten premieres.' },
      { date: '2027-03-09', time: '19:00', ch: 'reel', big: true, what: 'Full-collection reel.' },
      { date: '2027-03-09', time: '19:00', ch: 'website', what: 'Collection complete: all ten on one page, price list, reel embedded.' },
      { date: '2027-03-11', time: '18:30', ch: 'carousel', big: true, what: '"All ten" carousel, built for saves.' }
    ]
  }
];

CAL.blockers = [
  ['Collection statement (Tier 2)', 'Resolve the bio-vs-thesis contradiction ("Every piece hides a cryptic message" vs "the claim is not that meaning is hidden"). Add work count, dates, materials. Until then the teaser uses only the opening line.'],
  ['Which works are finished?', 'Only #4 and #5 have their glyph chosen. If a work is late, swap it with the next finished one and keep the mechanisms alternating.'],
  ['Dictionary gaps', 'memento-mori/vanitas (wk 9), mask/persona (wk 7), angel/messenger (wk 8), key/lock (wk 3).'],
  ['Public dictionary?', 'Linking /private/symbols-with-no-shadows/ from public work pages makes it public in practice — decide on purpose.']
];

CAL.website = [
  ['Sun 20 Dec', 'Collection landing page (teaser version).'],
  ['Every Tue 19:00', 'New work page: images (full, details, framed), Tier 3 label (74–95 w), title etymology, materials/size, mechanism, 2–3 dictionary links, enquire/purchase link. Add to the landing grid.'],
  ['By 5 Jan', 'Landing page → full Tier 2 statement (150–290 w).'],
  ['By 2 Mar', 'Tier 1 long text (550–780 w) for About/press.'],
  ['9 Mar', 'Collection complete page: all ten, price list, full-collection reel embedded.']
];

CAL.research = [
  ['Reels rank on watch time, completion, sends (DM shares) and saves; sends count most for non-followers.', 'Every reel ends on a question you would send to a friend; loops built in.', 'Hootsuite 2026; Mosseri via Social Media Today, Jan 2025'],
  ['Hook in the first 1–3 s; shorter wins on reach (aim < 90 s).', 'Premieres are 15–30 s; the reel line is on screen at 0:00.', 'Hootsuite, Reels + Algorithm guides, 2026'],
  ['Captions on, original audio, no watermarks, 9:16.', '1080×1920, burnt-in subtitles, text out of the bottom 20%.', 'Hootsuite 2026'],
  ['Process beats the finished photo; carousels of the finished piece earn saves.', 'Each work gets a process reel + a carousel; fixed vertical camera.', 'SOVE7GN, Dec 2026; CAI 2026'],
  ['Trial Reels test a hook on non-followers without touching the grid.', 'Run the alternative hook as a Trial Reel every week.', 'SOVE7GN / Instagram'],
  ['UK best windows: Mon–Thu 5–9 pm, Sun 6–7 pm; Thursday most active; weekends weakest.', 'Premiere Tue 19:00, carousel Thu 18:30, weekends for Stories and production.', 'Sprout Social UK, Mar 2026'],
  ['Trend-chasing works against a gallery career.', 'No trending audio or lip-sync; studio sound or own glitch soundtrack.', 'CAI 2026']
];

CAL.rules = [
  'Reel text uses only: shadow, dimension, hidden code, simulation, parallel universe.',
  'Copy is cut from the canonical text, never rewritten. IG caption = Tier 3 label (74–95 w).',
  'State provenance plainly; hedge the powers.',
  '3–5 specific hashtags; searchable keywords in the caption\'s first line.'
];

CAL.metrics = [
  ['3-second hold', '> 60%', 'Hook too slow — put the most striking frame at 0:00.'],
  ['Completion / replays', 'rising week over week', 'Cut to under 20 s and make it loop.'],
  ['Sends per reach', 'highest of the four', 'Ending question not sendable — make it a challenge.'],
  ['Saves (carousels)', '> likes / 10', 'Add more reference/knowledge slides.'],
  ['Link-in-bio taps / site visits', 'any upward trend', 'CTA missing — add "full story on the site" to the end card.']
];
