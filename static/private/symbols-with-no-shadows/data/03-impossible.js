/* Group: impossible — figures the eye assembles into solids that cannot exist. */

window.SWNS.terms.push(

{ id: 'penrose-triangle', label: 'Penrose triangle', group: 'impossible', kind: 'object',
  tier: 'reel', priority: 6, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['caption', 'title'],
  gloss: 'Three beams at right angles that close. Locally fine, globally impossible.',
  notes:
    'Drawn first by Oscar Reutersvärd in 1934 as a set of nine cubes, then independently by ' +
    'Lionel and Roger Penrose, who published it in the British Journal of Psychology in 1958 ' +
    'as "Impossible Objects: A Special Type of Visual Illusion". Their phrase for it — ' +
    'impossibility in its purest form — is worth getting verbatim from the paper.\n\n' +
    'The mechanism is the thing to understand, not the picture. Every corner is a correct ' +
    'drawing of a real right-angled join. The figure only fails when you integrate all three, ' +
    'and the failure is global: the drawing is a consistent projection of an object that ' +
    'cannot be assembled in 3D, though it CAN be built as a real sculpture that works from ' +
    'exactly one viewpoint — see the one in East Perth.\n\n' +
    'Which is the collection\'s best structural joke: the impossible object does exist, it ' +
    'just has a shadow that gives it away from every angle but one.',
  phrases: [
    { text: 'impossibility in its purest form', source: 'Penrose & Penrose, 1958 — verify' },
    { text: 'every corner is correct; only the sum is a lie', source: 'own' }
  ],
  refs: [{ label: 'Penrose triangle', url: 'https://en.wikipedia.org/wiki/Penrose_triangle' }],
  related: ['penrose-stairs', 'escher', 'blivet', 'necker-cube', 'projection'] },

{ id: 'penrose-stairs', label: 'Penrose stairs', group: 'impossible', kind: 'object',
  tier: 'deep', priority: 6, status: 'todo',
  lines: ['l5'],
  use: ['caption', 'title'],
  gloss: 'Four flights, all ascending, returning to the start.',
  notes:
    'The same 1958 paper. A closed loop of staircases each of which climbs, so a walker rises ' +
    'forever and arrives where they began. Escher turned it into Ascending and Descending ' +
    '(1960), with two files of monks going opposite ways round the roof of a building that is ' +
    'otherwise soberly drawn — and the soberness is what sells it.\n\n' +
    'Note the trick is the same as the triangle: consistent local depth cues, an inconsistent ' +
    'global reading, and a drawing that only holds from one viewpoint. Also note how much ' +
    'work Escher\'s cast shadows do in that print. Shadows are how he makes the rest of the ' +
    'building credible enough that the staircase passes.',
  phrases: [
    { text: 'always ascending, always back where you started', source: 'own' }
  ],
  refs: [{ label: 'Penrose stairs', url: 'https://en.wikipedia.org/wiki/Penrose_stairs' }],
  related: ['penrose-triangle', 'escher', 'red-room', 'ouroboros'] },

{ id: 'escher', label: 'M. C. Escher', group: 'impossible', kind: 'figure',
  tier: 'reel', priority: 6, status: 'todo',
  lines: ['l5', 'l2', 'l6'],
  use: ['caption', 'about', 'email'],
  gloss: 'The printmaker who built the vocabulary this collection borrows from.',
  notes:
    'The direct line: Roger Penrose saw Escher\'s Relativity at the 1954 International ' +
    'Congress of Mathematicians in Amsterdam, went away and devised the triangle and the ' +
    'stairs with his father, sent them to Escher, and Escher built Waterfall (1961) and ' +
    'Ascending and Descending (1960) from them. The influence runs both ways. Confirm the ' +
    'exchange of letters before writing it as fact.\n\n' +
    'Three things to steal, none of which is "draw an impossible object": the tessellation ' +
    'work where figure and ground swap and neither is background; the regular division of the ' +
    'plane as a system rather than a motif; and the fact that his impossible prints are drawn ' +
    'in a deadpan technical register, like architectural documentation, which is what makes ' +
    'them land.\n\n' +
    'He insisted he was not a mathematician and worked it out by hand. Good About-page ' +
    'company for an engineer who paints.',
  phrases: [],
  refs: [
    { label: 'M. C. Escher', url: 'https://en.wikipedia.org/wiki/M._C._Escher' },
    { label: 'Official Escher site', url: 'https://mcescher.com/' }
  ],
  related: ['penrose-triangle', 'penrose-stairs', 'print-gallery', 'relativity-escher', 'platonic-solids'] },

{ id: 'relativity-escher', label: 'Relativity', group: 'impossible', kind: 'work',
  tier: 'deep', priority: 6, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['caption', 'title'],
  gloss: 'Escher, 1953. One building, three gravities, and no argument between them.',
  notes:
    'Three sources of gravity at right angles share a single architecture. Each population of ' +
    'figures walks on what is, for them, the floor; the staircase one group climbs is the ' +
    'underside of the one another group descends. Nothing in the drawing is locally ' +
    'impossible — unlike the triangle, every part of Relativity could be built. What cannot ' +
    'coexist is the three frames.\n\n' +
    'This is the print that started the Penrose work, and it is the better model for the ' +
    'collection: not a broken object, but several consistent worlds sharing one surface, each ' +
    'with its own down, each with its own direction for shadows to fall.',
  phrases: [
    { text: 'three gravities, one staircase, no argument', source: 'own, on Relativity' }
  ],
  refs: [{ label: 'Relativity (Escher)', url: 'https://en.wikipedia.org/wiki/Relativity_(M._C._Escher)' }],
  related: ['escher', 'penrose-stairs', 'parallel-universe', 'projection'] },

{ id: 'print-gallery', label: 'Print Gallery', group: 'impossible', kind: 'work',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['email', 'title'],
  gloss: 'Escher, 1956. A man in a gallery looking at a print that contains the gallery.',
  notes:
    'A young man stands in a gallery looking at a print of a harbour town; the town contains ' +
    'the gallery; the gallery contains the man. The picture expands as it loops, so the ' +
    'structure cannot close, and Escher left a white patch at the centre with his signature ' +
    'in it because he could not resolve it by hand.\n\n' +
    'In 2003 Hendrik Lenstra and a team at Leiden worked out the conformal mapping Escher had ' +
    'been feeling for — the drawing is a complex exponential grid — and filled the hole, ' +
    'revealing another copy of the whole picture, rotated and shrunk, forever. The Droste ' +
    'effect, made rigorous. The project pages are worth finding for the diagrams alone.\n\n' +
    'A strong argument for why the engineer half is an asset: the gap in the artwork was a ' +
    'maths problem, and the maths finished it without spoiling it.',
  phrases: [
    { text: 'the hole in the middle was a maths problem', source: 'own, on Lenstra' }
  ],
  refs: [{ label: 'Print Gallery (Escher) — incl. the Lenstra work', url: 'https://en.wikipedia.org/wiki/Print_Gallery_(M._C._Escher)' }],
  related: ['escher', 'fractal', 'ouroboros', 'mandelbrot-set'] },

{ id: 'necker-cube', label: 'Necker cube', group: 'impossible', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l1'],
  use: ['caption', 'about'],
  gloss: 'Twelve lines, two solids, and no way to see both at once.',
  notes:
    'Louis Albert Necker, 1832. A wireframe cube with no occlusion cues: the drawing is ' +
    'equally consistent with two different orientations, and perception flips between them ' +
    'involuntarily, never settling, never showing both. The figure does not change. You do.\n\n' +
    'The cleanest demonstration that seeing is construction rather than reception, and the ' +
    'cheapest possible version of the line about the brain assembling an impossible 3D world ' +
    '— the ambiguity is produced entirely by the absence of depth information, which is to ' +
    'say by the absence of shading and shadow. Add one shadow and the flip stops. That is the ' +
    'experiment to run and photograph.',
  phrases: [
    { text: 'the figure does not change; you do', source: 'own, on the Necker cube' },
    { text: 'add one shadow and the ambiguity dies', source: 'own' }
  ],
  refs: [{ label: 'Necker cube', url: 'https://en.wikipedia.org/wiki/Necker_cube' }],
  related: ['penrose-triangle', 'blivet', 'glitch', 'shadowless-render', 'pareidolia'] },

{ id: 'blivet', label: 'Devil\'s fork', group: 'impossible', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5'],
  use: ['caption', 'title'],
  gloss: 'Three prongs at one end, two at the other, and a middle you cannot look at.',
  notes:
    'Also "blivet", "impossible trident", "poiuyt". It circulated as a draughtsman\'s joke and ' +
    'reached print in 1964. The mechanism differs from the Penrose figures: here the ' +
    'contradiction is in the transition, where cylindrical prongs become the gaps between ' +
    'rectangular ones. Cover either end and the rest is a normal drawing.\n\n' +
    'Useful because it is the most portable impossible object — it is a silhouette, it works ' +
    'at any scale, it survives being reduced to a stencil or an engraved line, and it reads ' +
    'as a sigil before it reads as a trick.',
  phrases: [],
  refs: [{ label: 'Impossible trident', url: 'https://en.wikipedia.org/wiki/Impossible_trident' }],
  related: ['penrose-triangle', 'necker-cube', 'sigil', 'asemic-writing'] },

{ id: 'simulacrum', label: 'Simulacrum', group: 'impossible', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l4', 'l1'],
  use: ['about', 'email', 'title'],
  gloss: 'A copy whose original was never there.',
  notes:
    'The ordinary sense is a likeness or effigy; the sense that matters here is the one ' +
    'Baudrillard sharpens — an image that does not distort a reality but replaces a reality ' +
    'that was never present. A map with no territory. A ritual object for a rite nobody ' +
    'performed.\n\n' +
    'This is the precise word for what the works are. Not abstractions of something, not ' +
    'depictions of something: artefacts that carry every sign of referring and refer to ' +
    'nothing. The whole dictionary is a set of ways to describe that condition without ever ' +
    'saying "meaningless", because it is not meaningless — it is unreferenced, which is ' +
    'different and better.',
  phrases: [
    { text: 'a copy whose original was never there', source: 'own, after Baudrillard' },
    { text: 'not meaningless — unreferenced', source: 'own' }
  ],
  refs: [
    { label: 'René Magritte — The Treachery of Images (1929)', url: 'https://en.wikipedia.org/wiki/The_Treachery_of_Images' },{ label: 'Simulacrum', url: 'https://en.wikipedia.org/wiki/Simulacrum' }],
  related: ['baudrillard', 'wax-simulacra', 'asemic-writing', 'voynich', 'the-matrix'] },

{ id: 'baudrillard', label: 'Simulacra and Simulation', group: 'impossible', kind: 'text',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l4'],
  use: ['about', 'email'],
  gloss: 'Baudrillard, 1981. The image detaching from anything it was ever an image of.',
  notes:
    'The useful part is the sequence of stages: the image reflects a reality; then it masks ' +
    'and distorts one; then it masks the ABSENCE of one; then it bears no relation to any ' +
    'reality and is its own pure simulacrum. The fourth stage is where this collection sits, ' +
    'and the third is where most mystical imagery sits, which is a distinction worth being ' +
    'able to draw in an email.\n\n' +
    'Also: the famous precession claim, that the map now precedes the territory. Read the ' +
    'opening chapter rather than quoting the aphorism second-hand — it is short, and the ' +
    'argument is more specific than its reputation.',
  phrases: [
    { text: 'the image masking the absence of a reality', source: 'Baudrillard, third stage — verify translation' }
  ],
  refs: [{ label: 'Simulacra and Simulation', url: 'https://en.wikipedia.org/wiki/Simulacra_and_Simulation' }],
  related: ['simulacrum', 'the-matrix', 'simulation-theory', 'wax-simulacra'] },

{ id: 'wax-simulacra', label: 'Wax Simulacra', group: 'impossible', kind: 'song',
  tier: 'deep', priority: 4, status: 'todo',
  lines: ['l4', 'l3'],
  use: ['caption', 'dm'],
  gloss: 'The Mars Volta, The Bedlam in Goliath (2008). Two and a half minutes, no room to breathe.',
  notes:
    'The shortest thing on the record and the one that won the Grammy for Best Hard Rock ' +
    'Performance in 2009. It belongs in this group for the title before anything else: a wax ' +
    'effigy, a figure that stands in for a body, softening.\n\n' +
    'Sits on an album built around the ouija board — so the song is a simulacrum sitting ' +
    'inside a story about a channel with nothing verifiable at the other end. That is the ' +
    'cleanest overlap in the dictionary between the cipher group and this one.\n\n' +
    'TO DO: pull the exact lines, tag each by category, and keep to short fragments.',
  phrases: [],
  refs: [{ label: 'The Bedlam in Goliath', url: 'https://en.wikipedia.org/wiki/The_Bedlam_in_Goliath' }],
  related: ['simulacrum', 'bedlam-ouija', 'frances-the-mute', 'baudrillard'] }

);
