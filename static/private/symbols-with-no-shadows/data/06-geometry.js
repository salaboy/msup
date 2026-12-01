/* Group: geometry — ratio, solid and diagram offered as the structure under appearance. */

window.SWNS.terms.push(

{ id: 'sacred-geometry', label: 'Sacred geometry', group: 'geometry', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['about', 'dm'],
  gloss: 'The claim that a small set of figures is the construction drawing of everything.',
  notes:
    'An umbrella for the idea that particular ratios and constructions are not decorative but ' +
    'structural — that the cosmos is built to a plan and the plan is drawable. It covers ' +
    'genuine historical practice (Gothic masons\' geometry, Islamic girih tiling, the ' +
    'Vitruvian tradition) and a modern syncretic version assembled mostly in the twentieth ' +
    'century.\n\n' +
    'Position to hold, because it decides the tone of the whole collection: the figures are ' +
    'worth drawing, the cosmology is not worth asserting. Use the forms, be exact about where ' +
    'each one actually comes from, and let the viewer do the believing. Overclaiming here is ' +
    'what makes this material look cheap, and being precise about provenance is what makes ' +
    'the same forms look serious.\n\n' +
    'See the Mandelbrot note for the strongest counter-argument to have ready: short rules ' +
    'produce designed-looking structure with nobody designing.',
  phrases: [
    { text: 'the figures are worth drawing; the cosmology is not worth asserting', source: 'own' }
  ],
  refs: [{ label: 'Sacred geometry', url: 'https://en.wikipedia.org/wiki/Sacred_geometry' }],
  related: ['flower-of-life', 'platonic-solids', 'metatrons-cube', 'golden-ratio', 'mandelbrot-set'] },

{ id: 'flower-of-life', label: 'Flower of Life', group: 'geometry', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['caption', 'title'],
  gloss: 'Overlapping circles on a hexagonal lattice, carrying more history than it is given.',
  notes:
    'Equal circles, each centred on the rim of its neighbours, extended into a hexagonal ' +
    'field. The construction is elementary — compass only, no measurement — and it generates ' +
    'the vesica piscis, the hexagon and the whole six-fold family as a by-product. That is ' +
    'why it recurs: it is what you get when you have a compass and keep going.\n\n' +
    'Be careful with the provenance everyone repeats. Examples at the Osireion at Abydos are ' +
    'real but are red ochre markings most likely from the Greek or Roman period, not from the ' +
    'pharaonic construction, so "thousands of years older than" claims need checking. The ' +
    'name "Flower of Life" and the surrounding system are largely Drunvalo Melchizedek\'s, ' +
    'from the 1990s — the same source as the 46 & 2 chromosome idea in the Tool song.\n\n' +
    'So this node is where the dictionary folds back on itself, and the honest caption is ' +
    'about the compass, not about Egypt.',
  phrases: [
    { text: 'what you get when you have a compass and keep going', source: 'own' }
  ],
  refs: [{ label: 'Overlapping circles grid', url: 'https://en.wikipedia.org/wiki/Overlapping_circles_grid' }],
  related: ['sacred-geometry', 'metatrons-cube', 'forty-six-and-two', 'platonic-solids'] },

{ id: 'platonic-solids', label: 'Platonic solids', group: 'geometry', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['caption', 'about', 'title'],
  gloss: 'Five, and provably only five. Assigned to the elements in the Timaeus.',
  notes:
    'Tetrahedron, cube, octahedron, dodecahedron, icosahedron. The proof that there are ' +
    'exactly five is short and completely convincing, which is why this is the one piece of ' +
    'sacred geometry that needs no defending: it is a closed, finite, demonstrated fact about ' +
    'space.\n\n' +
    'In the Timaeus Plato assigns fire to the tetrahedron, earth to the cube, air to the ' +
    'octahedron and water to the icosahedron, with the dodecahedron used for the cosmos as a ' +
    'whole. Kepler then spent the Mysterium Cosmographicum (1596) nesting the five solids ' +
    'between planetary spheres to explain the orbits — a beautiful, rigorous, entirely wrong ' +
    'model, which he kept defending after finding the laws that actually worked.\n\n' +
    'That is the story to tell. The best illustration in the dictionary of a mind fitting ' +
    'real data to a figure it loved, from the inventor of the better answer.',
  phrases: [
    { text: 'five, and provably only five', source: 'own' },
    { text: 'beautiful, rigorous and completely wrong', source: 'own, on Kepler 1596' }
  ],
  refs: [
    { label: 'Platonic solid', url: 'https://en.wikipedia.org/wiki/Platonic_solid' },
    { label: 'Mysterium Cosmographicum', url: 'https://en.wikipedia.org/wiki/Mysterium_Cosmographicum' }
  ],
  related: ['sacred-geometry', 'metatrons-cube', 'platos-cave', 'escher', 'apophenia'] },

{ id: 'metatrons-cube', label: "Metatron's Cube", group: 'geometry', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l3'],
  use: ['caption', 'title'],
  gloss: 'Thirteen circles, every centre joined, containing the shadows of all five solids.',
  notes:
    'Take thirteen circle centres from the Flower of Life and connect every centre to every ' +
    'other. The resulting figure contains two-dimensional projections of all five Platonic ' +
    'solids — which is the real and genuinely elegant content of it, and is also, precisely, ' +
    'a set of shadows: each solid appears only as its flattened trace.\n\n' +
    'Metatron is the scribe angel of Jewish mysticism, said to have been the man Enoch before ' +
    'transformation — so the figure\'s name links it to the Enochian material in the cipher ' +
    'group. The pairing of the angel with this diagram is modern, not medieval; say so.\n\n' +
    'The strongest candidate in the geometry group for an actual work, because it is the ' +
    'title in diagram form: five solids present only as projections, no solid in the room.',
  phrases: [
    { text: 'all five solids present, none of them actually there', source: 'own' }
  ],
  refs: [{ label: 'Metatron', url: 'https://en.wikipedia.org/wiki/Metatron' }],
  related: ['flower-of-life', 'platonic-solids', 'projection', 'enochian', 'tree-of-life'] },

{ id: 'fibonacci', label: 'Fibonacci sequence', group: 'geometry', kind: 'concept',
  tier: 'deep', priority: 4, status: 'todo',
  lines: ['l5', 'l6'],
  use: ['caption', 'about'],
  gloss: '1, 1, 2, 3, 5, 8 — real in pinecones, overstated almost everywhere else.',
  notes:
    'Each term the sum of the two before. It genuinely governs phyllotaxis — the spiral ' +
    'counts in sunflower heads, pinecones and pineapples are overwhelmingly Fibonacci numbers ' +
    '— because packing seeds at the golden angle is the optimal non-repeating arrangement. ' +
    'That part is solid, measurable botany.\n\n' +
    'The part that is not solid: nautilus shells (logarithmic but not golden), the Parthenon, ' +
    'human proportion, most claimed appearances in painting. The spiral drawn from quarter ' +
    'circles in Fibonacci squares is an approximation, not the golden spiral.\n\n' +
    'Knowing exactly where the line falls is worth more than the sequence itself. It lets you ' +
    'use the form without being the person who thinks the Parthenon is golden, and it is a ' +
    'ready answer in a DM when somebody tells you it is.',
  phrases: [
    { text: 'real in the sunflower, invented in the Parthenon', source: 'own' }
  ],
  refs: [{ label: 'Fibonacci sequence', url: 'https://en.wikipedia.org/wiki/Fibonacci_sequence' }],
  related: ['golden-ratio', 'lateralus', 'sacred-geometry', 'fractal'] },

{ id: 'golden-ratio', label: 'Golden ratio', group: 'geometry', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5'],
  use: ['about', 'email'],
  gloss: 'φ ≈ 1.618. The most irrational number there is, which is why plants use it.',
  notes:
    'φ = (1+√5)/2. Its continued fraction is all ones, which makes it the hardest number to ' +
    'approximate with a fraction — the "most irrational" number in a precise, technical ' +
    'sense. That is exactly why phyllotaxis uses the golden angle: an irrational turn per ' +
    'seed means no two seeds ever line up, so packing stays even forever.\n\n' +
    'So the mystical reputation has a real mechanism underneath it, and the mechanism is ' +
    'better than the mysticism — φ appears in nature not because it is beautiful but because ' +
    'it is the number least able to repeat. For a collection about patterns that never ' +
    'resolve, that is almost a mission statement.\n\n' +
    'Mario Livio\'s The Golden Ratio is the standard debunking of the art-historical claims; ' +
    'read it before citing any painting.',
  phrases: [
    { text: 'the number least able to repeat itself', source: 'own, on φ' }
  ],
  refs: [{ label: 'Golden ratio', url: 'https://en.wikipedia.org/wiki/Golden_ratio' }],
  related: ['fibonacci', 'sacred-geometry', 'fractal', 'lateralus'] },

{ id: 'lateralus', label: 'Lateralus', group: 'geometry', kind: 'song',
  tier: 'deep', priority: 4, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['caption', 'dm'],
  gloss: 'Tool, 2001. The verse syllables climb the Fibonacci sequence; the song is about the spiral.',
  notes:
    'The verse syllable counts step through 1, 1, 2, 3, 5, 8, 5, 3 and the lyric is explicitly ' +
    'about spiralling outward rather than arriving. The time signatures in the main section ' +
    'are commonly counted 9/8, 8/8, 7/8 — hence the nickname "987", which is itself a ' +
    'Fibonacci number. Check the counts against the score yourself before stating them; the ' +
    'internet repeats several slightly different versions.\n\n' +
    'The title plays on lateral thinking and on the vastus lateralis. The structural lesson ' +
    'for the studio is that the constraint is inaudible as arithmetic and audible as ' +
    'inevitability — nobody counts syllables while listening, and everybody feels the ' +
    'expansion. A rule the viewer cannot see but can feel is worth far more than a rule ' +
    'announced in a caption.\n\n' +
    'TO DO: exact lines, tagged by category.',
  phrases: [
    { text: 'spiral out, keep going', source: 'Tool, Lateralus — short fragment, verify' }
  ],
  refs: [{ label: 'Lateralus (song)', url: 'https://en.wikipedia.org/wiki/Lateralus_(song)' }],
  related: ['fibonacci', 'golden-ratio', 'forty-six-and-two', 'schism', 'aenema'] },

{ id: 'alex-grey', label: 'Alex Grey', group: 'geometry', kind: 'figure',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l5', 'l2'],
  use: ['email'],
  gloss: 'Sacred Mirrors: the body as nested anatomical and energetic systems, lit from inside.',
  notes:
    'Best known for the Sacred Mirrors series and for Tool\'s Lateralus and 10,000 Days ' +
    'artwork, which is the direct link to the rest of this dictionary. The method is worth ' +
    'more than the iconography: he trained in anatomy, worked in a morgue, and the ' +
    'transpersonal imagery is built on top of correct dissection-level drawing. The figures ' +
    'are accurate before they are visionary.\n\n' +
    'Also relevant to the title: in that work everything is self-luminous — bodies glow, ' +
    'grids glow, there is no single light source and therefore nothing casts a shadow. That ' +
    'is a deliberate and consistent choice across a whole career, and it is one of the few ' +
    'places you can study what a sustained shadowless visual world actually looks like.\n\n' +
    'Caution on tone: this is the aesthetic the collection is closest to and most needs ' +
    'distance from. Take the discipline and the luminosity, leave the cosmology.',
  phrases: [
    { text: 'everything self-luminous, so nothing casts', source: 'own, on Sacred Mirrors' }
  ],
  refs: [{ label: 'Alex Grey', url: 'https://en.wikipedia.org/wiki/Alex_Grey' }],
  related: ['lateralus', 'sacred-geometry', 'third-eye', 'shadowless-render'] },

{ id: 'tree-of-life', label: 'Tree of Life / Sephirot', group: 'geometry', kind: 'object',
  tier: 'deep', priority: 2, status: 'todo',
  lines: ['l5', 'l3', 'l2'],
  use: ['caption', 'about', 'title'],
  gloss: 'Ten nodes, twenty-two paths: a diagram of descent from the unknowable to the made.',
  notes:
    'The Kabbalistic Tree arranges ten sephirot — Keter, Chokhmah, Binah, Chesed, Gevurah, ' +
    'Tiferet, Netzach, Hod, Yesod, Malkuth — in three columns, connected by twenty-two paths ' +
    'that later systems map onto the Hebrew letters and the tarot trumps. It reads downward as ' +
    'emanation from the hidden source to the physical world, and upward as a route back.\n\n' +
    'Two things make it load-bearing here. It is a graph — nodes and labelled edges, which is ' +
    'literally the structure of this dictionary, and that parallel is worth making explicit ' +
    'in the About page. And it has a shadow side, the Qliphoth, the husks: the same tree ' +
    'inverted, the emptied shells of the sephirot. A diagram with an official shadow.\n\n' +
    'Source carefully; most popular versions are Hermetic Order of the Golden Dawn ' +
    'reconstructions rather than Jewish Kabbalah, and the two should not be presented as one ' +
    'thing.',
  phrases: [
    { text: 'ten nodes, twenty-two edges — the whole cosmos as a graph', source: 'own' },
    { text: 'the husks: the same tree with nothing inside it', source: 'own, on the Qliphoth' }
  ],
  refs: [{ label: 'Sefirot', url: 'https://en.wikipedia.org/wiki/Sefirot' }],
  related: ['evangelion', 'metatrons-cube', 'as-above-so-below', 'tarot', 'jung-shadow'] },

{ id: 'evangelion', label: 'Neon Genesis Evangelion', group: 'geometry', kind: 'work',
  tier: 'deep', priority: 2, status: 'todo',
  lines: ['l5', 'l3', 'l1'],
  use: ['caption', 'dm'],
  gloss: '1995. Kabbalah, angels and AT Fields, deployed for atmosphere and then taken seriously.',
  notes:
    'The Tree of Life appears in the opening titles and on the ceiling of Gendo\'s office; ' +
    'the angels carry names from Judeo-Christian angelology (Sachiel, Shamshel, Ramiel, ' +
    'Sahaquiel, Arael, Armisael); Lilith is crucified on a red cross in Terminal Dogma; the ' +
    'Lance of Longinus is a weapon.\n\n' +
    'The honest and far more interesting fact: the production has said the Christian and ' +
    'Kabbalistic imagery was chosen in large part because it looked exotic and distinctive to ' +
    'a Japanese audience, not because the show is encoding a theology. And it works anyway, ' +
    'because a symbol deployed with total visual conviction generates meaning in the viewer ' +
    'whether or not the author put any in. Find the actual interview before citing this.\n\n' +
    'That is the whole collection\'s permission slip, and should probably be in the About ' +
    'page. Also take the AT Field — Absolute Terror Field, the barrier that makes a self a ' +
    'separate thing, which must dissolve for Instrumentality. A named, visible, hexagonally ' +
    'patterned boundary around a self. That is a work.',
  phrases: [
    { text: 'a symbol used with total conviction makes meaning whether or not any was put in', source: 'own' },
    { text: 'Absolute Terror Field — the barrier that keeps a self separate', source: 'Evangelion' }
  ],
  refs: [{ label: 'Neon Genesis Evangelion', url: 'https://en.wikipedia.org/wiki/Neon_Genesis_Evangelion' }],
  related: ['tree-of-life', 'seele', 'sacred-geometry', 'simulacrum', 'jung-shadow'] }

);
