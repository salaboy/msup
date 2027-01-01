// Making calendar for *shapes with no shadows*: one work a month, made in public.
// Mirrors symbols-with-no-shadows/CALENDAR.md — update both together.
// Works, stories and sources live in brand/works/<slug>.md; titles, reel lines
// and ideas here must match those pages.
// All times are UK. app.js shifts .ics times to BST from 28 Mar 2027.
//
// Every task carries `min` (minutes). The daily total stays at 30 or less;
// studio time (making the works) is not counted.

window.CAL = {};

CAL.meta = {
  title: 'shapes with no shadows — making calendar',
  start: '2027-01-04',
  tz: 'UK',
  maxMin: 30,
  collection: '../brand/collection.html',
  workPage: '../brand/work.html?w='
};

CAL.works = {
  1: {
    title: 'Pecunia Circularis', en: 'Circular money', slug: 'pecunia-circularis',
    tag: 'AI finance', who: 'Nvidia, OpenAI, Oracle, AMD, CoreWeave',
    hook: 'The money goes round once and comes back as revenue.',
    // Stage → heading anchor on the work page with ready scripts for that week.
    posts: { story: 'week-1-the-story', tests: 'week-2-the-tests' },
    ideas: {
      A: 'The ring of arrows draws itself, one deal per arrow, and loops back to the start without a seam.',
      B: '"Nvidia invests in OpenAI. OpenAI buys from Oracle. Oracle buys from Nvidia."',
      C: 'Process: plotting the real deals as nodes, then deleting the labels until only the circle is left.',
      D: 'Work → ring detail → the deal map with names → the IMF line on "circular financing arrangements" → lyric.',
      E: 'Which point on the circle is real?',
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
      E: 'Who turns up first in 2027 — the data centre or the collector?',
      F: 'Why the work is dated MMXXVII.'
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
      E: 'Would you pay?',
      F: 'The work page sources, including the UK government\'s £1.5bn loan guarantee for JLR.'
    }
  },
  4: { title: 'Sitis Machinae', en: 'The machine\'s thirst', slug: 'sitis-machinae', tag: 'energy & water', hook: 'The cloud drinks from your tap.' },
  5: { title: 'Facies Ficta', en: 'The made-up face', slug: 'facies-ficta', tag: 'deepfakes', hook: 'The face is real. It was never filmed.' },
  6: { title: 'Aurum Chartaceum', en: 'Paper gold', slug: 'aurum-chartaceum', tag: 'gold', hook: 'The gold never moves. Only its name does.' },
  7: { title: 'Esto Paratus', en: 'Be ready', slug: 'esto-paratus', tag: 'Be Ready campaign', hook: 'Three days. For what, they didn\'t say.' },
  8: { title: 'Nummus Fragilis', en: 'The fragile coin', slug: 'nummus-fragilis', tag: 'bitcoin & quantum', hook: 'A coin made of a secret. Someone may have learned it.' },
  9: { title: 'Terra Suspensa', en: 'The suspended earth', slug: 'terra-suspensa', tag: 'rare earths', hook: 'The ground under your phone is on pause until January.' }
};

CAL.ideaLabels = {
  A: 'Reveal reel', B: 'Story hook', C: 'Process / B-roll',
  D: 'Finished carousel', E: 'Open question (stories)', F: 'Website'
};

// One arc per work. Each stage is one week, Monday to Sunday.
// If a work is late, add another 'making' stage to its arc; the following
// arcs and the ABL weeks move one week later on their own.
CAL.arcs = [
  { work: 1, start: '2027-01-04', stages: ['story', 'tests', 'making', 'reveal'],
    notes: { story: 'Also the collection\'s opening: nine works, one a month, made in public.' } },
  { work: 2, stages: ['story', 'tests', 'making', 'reveal'] },
  { work: 3, stages: ['story', 'tests', 'making', 'reveal'] }
];

// Works after the first 90 days, one arc a month in this order.
CAL.later = [4, 5, 6, 7, 8, 9];

CAL.stages = {
  story:  { name: 'The story',  goal: 'Why this work exists. Reels for reach, a carousel for saves. First mini test if there is time.' },
  tests:  { name: 'The tests',  goal: 'Mini artworks to find the balance. Followers vote; the waiting list opens.' },
  making: { name: 'The making', goal: 'The real piece, from first marks to the ugly middle. Finish it by Saturday.' },
  more:   { name: 'Still making', goal: 'The piece needs another week. Keep the series going with details and the tests so far.' },
  reveal: { name: 'The reveal', goal: 'The finished work, the sales call to action and a teaser for the next one.' }
};

// Day = 0 Mon … 6 Sun. `abl: true` takes the next item from CAL.abl.
// `{title}`, `{hook}`, `{next}` and `{A}`…`{F}` are filled in from the work.
// `part: true` numbers the post in the series ("Off the Clock · {title} · part n").
CAL.rhythm = {
  story: [
    { day: 0, ch: 'abl', abl: true, min: 30 },
    { day: 1, time: '19:00', ch: 'reel', big: true, part: true, min: 30, idea: 'B',
      what: 'The news in one line. Reel line on screen at 0:00: "{hook}" Say the news plainly, end on "I\'m painting this. Follow to see it made." Script: option 2 (raw and bold).' },
    { day: 2, ch: 'research', min: 30,
      what: 'Dig: recheck the news since December. What changed, new numbers, one new dated source. Notes in the work page\'s Making log.' },
    { day: 3, time: '18:30', ch: 'carousel', big: true, part: true, min: 30,
      what: 'The story, sourced: story text → 3 headlines with dated sources → the open question "{E}" Built for saves.' },
    { day: 4, ch: 'abl', abl: true, min: 20 },
    { day: 4, ch: 'review', min: 10, what: 'Review: 3-s hold, sends, saves, follows per reel. Fill in the ABL scoreboard.' },
    { day: 5, ch: 'studio', min: 0, what: 'Studio (not counted): start mini test #1 if you can. Tripod on, same framing every time.' },
    { day: 6, time: '18:30', ch: 'stories', min: 20, what: 'Plan the week (15 min) + question sticker: "{E}"' }
  ],
  tests: [
    { day: 0, ch: 'abl', abl: true, min: 30 },
    { day: 1, time: '19:00', ch: 'reel', big: true, part: true, min: 30,
      what: 'Test #1: what I tried and what didn\'t work (15–20 s). Script: option 5 (journaling). No test yet? Post the sketch or the reference board.' },
    { day: 2, ch: 'research', min: 30,
      what: 'Dig: the human side. Who is affected? Find one real person, place or quote that makes the story concrete.' },
    { day: 3, time: '18:30', ch: 'reel', big: true, part: true, min: 30,
      what: 'Test #2 or the tests side by side: "A or B?" in the caption. Close with "DM me \'first\' to see the finished work before anyone" (waiting list).' },
    { day: 4, ch: 'abl', abl: true, min: 20 },
    { day: 4, ch: 'review', min: 10, what: 'Review + scoreboard. Add everyone who DMed "first" to the waiting list.' },
    { day: 5, ch: 'studio', min: 0, what: 'Studio (not counted): last mini test or start the final piece. Film the first marks.' },
    { day: 6, time: '18:30', ch: 'stories', min: 20, what: 'Plan the week (15 min) + poll: two tests, same framing, "A or B?"' }
  ],
  making: [
    { day: 0, ch: 'abl', abl: true, min: 30 },
    { day: 1, time: '19:00', ch: 'reel', big: true, part: true, min: 30, idea: 'C',
      what: 'The real piece, first marks. Script: option 1 (talking to a friend) as the voice-over.' },
    { day: 2, ch: 'research', min: 30,
      what: 'Dig: your angle (Argentina, the night you first saw the story, why this shape). Write the reveal caption from it (Tier 3 label, 74–95 words).' },
    { day: 3, time: '18:30', ch: 'reel', big: true, part: true, min: 30,
      what: 'The ugly middle + details, with the lyric on screen (song, album, year).' },
    { day: 4, ch: 'abl', abl: true, min: 20 },
    { day: 4, ch: 'review', min: 10, what: 'Review + scoreboard. Is the piece on track for Saturday? If not, add a making week (see rules).' },
    { day: 5, ch: 'studio', min: 0, what: 'Studio (not counted): finish. Daylight photo in the test framing + 3 detail crops.' },
    { day: 6, time: '18:30', ch: 'stories', min: 20, what: 'Plan the week (15 min) + countdown sticker "Finished — Tuesday" + "DM me \'first\'".' }
  ],
  more: [
    { day: 0, ch: 'abl', abl: true, min: 30 },
    { day: 1, time: '19:00', ch: 'reel', big: true, part: true, min: 30, idea: 'C',
      what: 'Details and close-ups of the piece in progress. Say plainly what is taking longer, and why.' },
    { day: 2, ch: 'research', min: 30,
      what: 'Dig: one more source or angle for the reveal caption. Recheck every number still holds.' },
    { day: 3, time: '18:30', ch: 'carousel', big: true, part: true, min: 30,
      what: 'The tests so far, side by side, in the same framing. Ask which one the final piece is closest to.' },
    { day: 4, ch: 'abl', abl: true, min: 20 },
    { day: 4, ch: 'review', min: 10, what: 'Review + scoreboard. Finished by Saturday? If not, one more week.' },
    { day: 5, ch: 'studio', min: 0, what: 'Studio (not counted): finish. Daylight photo in the test framing + 3 detail crops.' },
    { day: 6, time: '18:30', ch: 'stories', min: 20, what: 'Plan the week (15 min) + countdown sticker "Finished — Tuesday" + "DM me \'first\'".' }
  ],
  reveal: [
    { day: 0, ch: 'website', min: 30, what: 'Work page: swap the placeholder for the finished photo; size in cm and inches. Keep it unlisted until Tuesday.' },
    { day: 1, time: '19:00', ch: 'reel', big: true, part: true, min: 30, idea: 'A',
      what: 'REVEAL, in the same format for every work. Reel line at 0:00; script: option 4 (poetic). Work page live. DM the waiting list first.' },
    { day: 2, ch: 'research', min: 30,
      what: 'Next work, first read: {next}\'s page. Note 3 questions to dig into next month.' },
    { day: 3, time: '18:30', ch: 'carousel', big: true, part: true, min: 30, idea: 'D',
      what: 'Finished: work → details → the tests → story → the news → lyric → "DM me if you love it".' },
    { day: 4, ch: 'abl', abl: true, min: 20 },
    { day: 4, ch: 'review', min: 10, what: 'Review + scoreboard. Which part of the series held best? Reuse its format next month.' },
    { day: 5, ch: 'stories', min: 5, what: '"Available — DM me" story. Save the series to the work\'s Highlight.' },
    { day: 6, time: '18:30', ch: 'stories', min: 20, what: 'Plan the week (15 min) + teaser for {next}: the Latin title alone + "What do you think it means?"' }
  ]
};

// Stage tasks that only run for a given work / week of the calendar.
CAL.extra = [
  { date: '2027-01-09', ch: 'setup', min: 15, what: 'Set up once: reel cover template "Off the Clock · {title} · part n" (night, one light above, no shadows) and a Highlight per work.' }
];

// The ABL course, restarted on 4 Jan 2027 and cut down to Mon (30 min) and
// Fri (20 min). Read as a queue: each ABL slot takes the next item, so a late
// work pushes the course back instead of dropping items. Grouped by the week
// they land in when nothing slips; reveal weeks have no Monday item (the
// website update runs then).
CAL.abl = [
  { mon: 'GPS 1 + 2: location, destination, timing, way (read the sheets, fill them in).',
    fri: 'GPS 3: fuel, limits, ignition. Write the 90-day goal. Ask an accountability partner.' },
  { mon: 'Brand prism through the ABL AI advisor; note changes in BRAND-PRISM.md.',
    fri: 'IG bio: social proof on line 1; upload profile-final-pink.jpg.' },
  { mon: 'AVATAR.md: "Why he buys" (ranked) + segments (primary, aspirational, casual).',
    fri: 'Message 5 Daniels for a 15-min chat; show them the Pecunia tests.' },
  { fri: 'Write up the first Daniel chats in AVATAR.md (Evidence).' },
  { mon: 'Price the A1 originals with the AI advisor (gallery + direct). Decide if the mini tests sell as studies.',
    fri: 'Payment plan (3 instalments) + inventory/shapes-with-no-shadows/ from the template.' },
  { mon: 'Choose the email tool; one list with tags: collector, waiting list, warm.',
    fri: 'Brief the capture page (one reason to sign up); Copilot builds it.' },
  { mon: 'Find the gold: search DMs, WhatsApp and email for "price", "available", "love this".',
    fri: 'Point the IG link at the capture page; move the DM waiting list into it.' },
  { fri: 'Tracker sheet (not in git): collectors, hot ghosts, warm, waiting list.' },
  { mon: '5 follow-ups with the DM scripts, rewritten in the MSUP voice.',
    fri: 'List 10 similar artists (10K–100K followers) to prospect from.' },
  { mon: '10 prospects: 1 follow + 2 likes + 1 comment; DM only after follow-back.',
    fri: 'Money Hour, short: 10 follow-up messages.' },
  { mon: 'Hooks: read the Alex Masterclass checklist; compare the 3-s hold of all reels so far.',
    fri: 'List 5 London venues whose audience is Daniel.' },
  { fri: 'Resultivity: new GPS and the plan for the next 90 days. Bring the wins to the live Q&A.' }
];

CAL.habits = [
  ['Every day, 1 min', 'Morning "today I\'ll do X", evening "done" to the accountability partner (from week 1).'],
  ['Every studio session', 'Tripod on, same spot, same framing. Nothing needs editing on the day.'],
  ['Every Friday', 'Review + scoreboard (ABL/README.md).']
];

// When a mini test is done (about 2 days of work, any time of the month).
CAL.mini = [
  ['Day 1, start', 'Tripod on. 2-min story: "Testing something for {title}."', '2'],
  ['Day 2, done', 'Daylight photo in the same framing as every other test. 3 lines in the Making log: what changed, what it taught, keep or drop.', '10'],
  ['Same day', 'Story poll with the previous test: "A or B?"', '5'],
  ['Next reel slot', 'It becomes the next Tue/Thu reel: "Test #n: what I learned". Two tests in one week: the second goes into a "tests so far" carousel.', '—'],
  ['Reveal week', 'All tests become the "how I got here" slides in the finished carousel.', '—']
];

CAL.rules = [
  'Every post is part of a numbered series: "Off the Clock · {title} · part n" on the cover and in the caption\'s first line. Pin part 1 while the arc runs.',
  'Off the Clock: posted after work, about nothing from work. No employer, job or engineering in any post. Last line of every caption and story: "Off the clock · shapes with no shadows. Made after work, not about it."',
  'Reels for reach, carousels for saves, stories for conversations, DMs for sales.',
  'Slip rule: if the piece isn\'t finished by Saturday of the making week, add another making week (Tue: details reel; Thu: "tests so far" carousel). Everything after it moves one week.',
  'Story text is cut from the work page, never rewritten. New facts go in the Making log with a dated source first.',
  'Lyrics: one or two lines at most, always with song, album and year.',
  'No trending audio, no lip-sync. Studio sound or your own soundtrack.',
  '3–5 specific hashtags; searchable keywords in the caption\'s first line.'
];

CAL.website = [
  ['Story week', 'Nothing. The work page already has the story, news and lyric.'],
  ['During the arc', 'Making log on the work page: dates, tests, what each taught (private repo).'],
  ['Reveal Monday', 'Finished photo replaces the placeholder; sizes in cm and inches.'],
  ['Reveal Tuesday 19:00', 'Work page live; link in bio → the work page for a week.'],
  ['ABL weeks 6–7', 'Capture page for the waiting list, then the IG link points there.']
];

CAL.research = [
  ['Reels rank on watch time, completion, sends (DM shares) and saves; sends count most for non-followers.', 'Each reel ends on a question you would send to a friend.', 'Hootsuite 2026; Mosseri via Social Media Today, Jan 2025'],
  ['Hook in the first 1–3 s; shorter wins on reach.', 'Reels 15–30 s; the reel line or the test result on screen at 0:00.', 'Hootsuite, Reels + Algorithm guides, 2026'],
  ['Process beats the finished photo; carousels of the finished piece earn saves.', 'Three of four weeks are process; the finished carousel closes the arc.', 'SOVE7GN, Dec 2026; CAI 2026'],
  ['Series keep viewers coming back.', 'Numbered parts, same cover, pinned part 1.', 'ABL Storytelling + Instagram 101'],
  ['Trial Reels test a hook on non-followers without touching the grid.', 'Optional: the other reel script options as Trial Reels (ABL hooks week).', 'SOVE7GN / Instagram'],
  ['UK best windows: Mon–Thu 5–9 pm, Sun 6–7 pm; Thursday most active; weekends weakest.', 'Reels Tue 19:00 and Thu 18:30, stories Sun 18:30.', 'Sprout Social UK, Mar 2026'],
  ['Trend-chasing works against a gallery career.', 'No trending audio or lip-sync.', 'CAI 2026']
];

CAL.metrics = [
  ['3-second hold', '> 60%', 'Hook too slow — put the most striking frame at 0:00.'],
  ['Follows per reel', 'rising through the series', 'The "follow to see it made" line is missing or late.'],
  ['Sends per reach', 'highest of the four', 'Ending question not sendable — make it a challenge.'],
  ['Saves (carousels)', '> likes / 10', 'Add more reference/knowledge slides.'],
  ['Waiting list ("first" DMs)', '≥ 3 per arc', 'Say it on screen, not only in the caption.']
];
