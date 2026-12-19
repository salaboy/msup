// Launch calendar for *shapes with no shadows*.
// Mirrors symbols-with-no-shadows/CALENDAR.md — update both together.
// Works, stories and sources live in brand/works/<slug>.md; the titles, reel
// lines and tags here must match those pages.
// All times are UK. Every date here falls before BST starts (28 Mar 2027),
// so UK time = UTC, which the .ics export relies on.

window.CAL = {};

CAL.meta = {
  title: 'shapes with no shadows — launch calendar',
  start: '2026-12-19',
  end: '2027-02-04',
  tz: 'UK (GMT)',
  collection: '../brand/collection.html',
  workPage: '../brand/work.html?w='
};

// Weekly rhythm. `d` = day offset from the premiere Tuesday.
CAL.rhythm = [
  { d: -3, time: '',      ch: 'studio',   key: 'prod',  what: 'Production day — film the shape being made, cut the premiere reel, write the Tier 3 label.' },
  { d: -2, time: '18:30', ch: 'stories',  key: 'tease', what: '"Next Tuesday…" teaser — the Latin title alone + question sticker ("What do you think it means?").' },
  { d: -1, time: '',      ch: 'website',  key: 'stage', what: 'Stage the work page (unpublished), recheck every source link and number, draft caption, queue the Trial Reel.' },
  { d:  0, time: '19:00', ch: 'reel',     key: 'reel',  what: 'PREMIERE — reel (15–30 s) + work page live + link in bio → work page.', big: true },
  { d:  0, time: '19:00', ch: 'trial',    key: 'trial', what: 'Trial Reel with the alternative hook (non-followers only).' },
  { d:  1, time: 'eve',   ch: 'stories',  key: 'reply', what: 'Answer comments/DMs on camera, one poll, reshare the reel.' },
  { d:  2, time: '18:30', ch: 'carousel', key: 'car',   what: 'Carousel — work → detail crops → the headline and its source → the chosen lyric (credited).', big: true },
  { d:  3, time: '',      ch: 'review',   key: 'rev',   what: 'Insights: 3-s hold, completion, sends, saves. Note the winning hook.' }
];

// Keyed by the work number on its page. `slug` = brand/works/<slug>.md.
CAL.works = {
  1: {
    title: 'Pecunia Circularis', en: 'Circular money', slug: 'pecunia-circularis',
    tag: 'AI finance', who: 'Nvidia, OpenAI, Oracle, AMD, CoreWeave',
    hook: 'The money goes round once and comes back as revenue.',
    ideas: {
      A: 'The ring of arrows draws itself, one deal per arrow, and loops back to the start without a seam.',
      B: '"Nvidia invests in OpenAI. OpenAI buys from Oracle. Oracle buys from Nvidia."',
      C: 'Process: plotting the real deals as nodes, then deleting the labels until only the circle is left.',
      D: 'Work → ring detail → the deal map with names → the IMF line on "circular financing arrangements" → lyric.',
      E: 'Poll: "Which point on the circle is real?"',
      F: 'The work page with every deal sourced — the numbers can be checked.'
    }
  },
  2: {
    title: 'Exactor Debitorum MMXXVII', en: 'Debt collector 2027', slug: 'exactor-debitorum-mmxxvii',
    tag: 'AI debt', who: 'JPMorgan, Meta, Blue Owl',
    hook: 'The cloud has a due date.',
    ideas: {
      A: 'The black stack grows unit by unit while a counter runs to $450 billion; the wall behind it stays empty.',
      B: '"The bonds are due in 2049. The chips will be replaced long before."',
      C: 'Process: building the stack as a ledger column, one row per borrowing.',
      D: 'Work → stack detail → JPMorgan\'s 2027 forecast → Meta\'s off-balance-sheet Hyperion bonds → lyric.',
      E: 'Question: "Who turns up first in 2027 — the data centre or the collector?"',
      F: 'Opening post of the new year: why the work is dated MMXXVII.'
    }
  },
  3: {
    title: 'Clavis Venalis', en: 'The key for sale', slug: 'clavis-venalis',
    tag: 'cybersecurity', who: 'Akira, Europol, the FBI, M&S, Jaguar Land Rover',
    hook: 'Your files are still there. The key is for sale.',
    ideas: {
      A: 'A closed padlock on a flat black field; a price tag hangs from its shackle, then disappears.',
      B: '"Nothing was stolen. Everything was locked."',
      C: 'Process: cutting the padlock; screen text scrambling into ciphertext as B-roll.',
      D: 'Work → padlock detail → the Akira takedown → M&S and JLR, the UK cost → Chainalysis ransom numbers → lyric.',
      E: 'Poll: "Would you pay?"',
      F: 'The work page sources, including the UK government\'s £1.5bn loan guarantee for JLR.'
    }
  },
  4: {
    title: 'Sitis Machinae', en: 'The machine\'s thirst', slug: 'sitis-machinae',
    tag: 'energy & water', who: 'Elon Musk\'s xAI in Memphis, Ireland\'s grid, the households next door',
    hook: 'The cloud drinks from your tap.',
    ideas: {
      A: 'A drop shape built from server-rack units falls and never lands — no splash, no shadow.',
      B: '"In Ireland, data centres use 23% of the electricity. Every home together uses 28%."',
      C: 'Process: assembling the drop from rack-unit modules.',
      D: 'Work → drop detail → Ireland\'s 23% → MIT\'s satellite view of Memphis pollution → lyric.',
      E: 'Question: "Did your bill go up this year?"',
      F: 'The work page with the "other view" source, so both sides are there.'
    }
  },
  5: {
    title: 'Facies Ficta', en: 'The made-up face', slug: 'facies-ficta',
    tag: 'deepfakes', who: 'Operation Overload, Grok on X, Ofcom, Denmark\'s parliament',
    hook: 'The face is real. It was never filmed.',
    ideas: {
      A: 'A polygon face resolves out of noise, holds for a beat, then falls apart into triangles.',
      B: '"From 1 January 2027, in Denmark, your face is your copyright."',
      C: 'Process: building the face from polygons; reducing the mesh until it stops being anyone.',
      D: 'Work → face detail → election deepfakes → Ofcom\'s Grok investigation → Denmark\'s law → lyric.',
      E: 'Quiz: "Real or made?" on two crops of the work.',
      F: 'Finale page: all five works, with the collection motto.'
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
    n: 0, label: 'Launch', tue: '2026-12-22', work: 1,
    note: 'First work goes before Christmas. Thu 24 Dec carousel moves to Sun 27 Dec.',
    skip: ['prod', 'tease', 'stage', 'car', 'rev'],
    extra: [
      { date: '2026-12-19', time: '', ch: 'setup', what: 'IG profile: bio line mentions the collection, link in bio → landing page, Highlight cover "No Shadows".' },
      { date: '2026-12-19', time: '', ch: 'website', what: 'Build the collection landing page: title, tagline, one hero shape, "one new work every Tuesday", IG handle.' },
      { date: '2026-12-19', time: '', ch: 'website', what: 'Stage the Pecunia Circularis work page (unpublished) for Tue 22 Dec. Pick its lyric.' },
      { date: '2026-12-19', time: '', ch: 'studio', what: 'Film a shape under a moving light whose shadow never appears (teaser footage, reusable).' },
      { date: '2026-12-19', time: '', ch: 'studio', what: 'Cut the teaser reel (8–12 s, loopable) and the Pecunia Circularis reel.' },
      { date: '2026-12-20', time: '18:30', ch: 'reel', big: true, what: 'TEASER REEL — a shape with no shadow on a loop. "Only matter casts a shadow." End card: "shapes with no shadows — Tuesdays."' },
      { date: '2026-12-20', time: '18:30', ch: 'website', what: 'Publish the landing page at the same time.' },
      { date: '2026-12-20', time: '18:30', ch: 'stories', what: 'Question sticker: "Name a headline with nothing behind it." Answers feed the 29 Dec explainer.' },
      { date: '2026-12-27', time: '18:30', ch: 'carousel', big: true, what: 'Pecunia Circularis carousel (moved from Christmas Eve).' }
    ]
  },
  {
    n: '—', label: 'Holiday', tue: '2026-12-29', rhythm: false,
    title: 'Why the shapes have no shadow', hook: 'Only matter casts a shadow.',
    note: 'Reach is unpredictable 24 Dec – 1 Jan, so this slot holds evergreen content, not a work.',
    tasks: [
      { date: '2026-12-29', time: '19:00', ch: 'reel', big: true, what: 'Explainer reel — the idea: huge headlines with nothing solid behind them yet, using answers from the 20 Dec sticker.' },
      { date: '2026-12-31', time: '18:30', ch: 'carousel', what: 'Optional: the five Latin titles and their translations, one slide each.' },
      { date: '2027-01-02', time: '', ch: 'studio', what: 'Production day for Exactor Debitorum MMXXVII.' },
      { date: '2027-01-03', time: '18:30', ch: 'stories', what: '"Next Tuesday…" teaser for work 2.' },
      { date: '2027-01-04', time: '', ch: 'website', what: 'Deadline: landing page swaps to the approved Tier 2 statement (150–290 w).' }
    ]
  },
  { n: 1, tue: '2027-01-05', work: 2, skip: ['prod', 'tease'],
    note: 'First Tuesday of 2027 — the year in the title.' },
  { n: 2, tue: '2027-01-12', work: 3 },
  { n: 3, tue: '2027-01-19', work: 4,
    extra: [{ date: '2027-01-23', time: '', ch: 'website', what: 'Deadline: Tier 1 long text (550–780 w) for About/press, in time for the finale.' }] },
  { n: 4, label: 'Finale', tue: '2027-01-26', work: 5 },
  {
    n: 5, label: 'Wrap-up', tue: '2027-02-02', rhythm: false,
    title: 'All five', hook: 'Five headlines. None of them cast a shadow.',
    tasks: [
      { date: '2027-01-30', time: '', ch: 'studio', what: 'Cut the full-collection reel from the five premieres.' },
      { date: '2027-02-02', time: '19:00', ch: 'reel', big: true, what: 'Full-collection reel.' },
      { date: '2027-02-02', time: '19:00', ch: 'website', what: 'Collection complete: all five on one page, price list, reel embedded.' },
      { date: '2027-02-04', time: '18:30', ch: 'carousel', big: true, what: '"All five" carousel, built for saves.' }
    ]
  }
];

CAL.blockers = [
  ['Collection statement (Tier 2)', 'The draft in SHAPES-WITH-NO-SHADOWS.md needs approval, plus work count, dates and materials. Until then the teaser uses only the tagline.'],
  ['Shapes', 'No shape is made yet. Pecunia Circularis must be finished by Sat 19 Dec; if a work is late, swap it with the next finished one.'],
  ['Lyrics', 'Pick one of the three lyric options on each work page before its stage day.'],
  ['Works 3–5', 'Clavis Venalis, Sitis Machinae and Facies Ficta are still proposed. Approve their stories, and recheck the numbers the week before each premiere — the news moves.']
];

CAL.website = [
  ['Sun 20 Dec', 'Collection landing page (teaser version).'],
  ['Every Tue 19:00', 'New work page: images (full, details, framed), Tier 3 label (74–95 w), Latin title and translation, the news with dated sources, the chosen lyric (credited), materials/size, enquire/purchase link. Add to the landing grid.'],
  ['By 4 Jan', 'Landing page → full Tier 2 statement (150–290 w).'],
  ['By 23 Jan', 'Tier 1 long text (550–780 w) for About/press.'],
  ['2 Feb', 'Collection complete page: all five, price list, full-collection reel embedded.']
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
  'Reel text = the work\'s reel line. Name the news plainly; every number must match a dated source on the work page.',
  'Copy is cut from the canonical text, never rewritten. IG caption = Tier 3 label (74–95 w).',
  'Lyrics: one or two lines at most, always with song, album and year.',
  '3–5 specific hashtags; searchable keywords in the caption\'s first line.'
];

CAL.metrics = [
  ['3-second hold', '> 60%', 'Hook too slow — put the most striking frame at 0:00.'],
  ['Completion / replays', 'rising week over week', 'Cut to under 20 s and make it loop.'],
  ['Sends per reach', 'highest of the four', 'Ending question not sendable — make it a challenge.'],
  ['Saves (carousels)', '> likes / 10', 'Add more reference/knowledge slides.'],
  ['Link-in-bio taps / site visits', 'any upward trend', 'CTA missing — add "full story on the site" to the end card.']
];
