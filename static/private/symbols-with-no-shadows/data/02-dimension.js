/* Group: dimension — projection, higher dimensions, the world as render. */

window.SWNS.terms.push(

{ id: 'flatland', label: 'Flatland', group: 'dimension', kind: 'text',
  tier: 'reel', priority: 1, status: 'todo',
  lines: ['l2', 'l5'],
  use: ['caption', 'about', 'email'],
  gloss: 'Abbott, 1884. A square meets a sphere and cannot make anyone believe him.',
  notes:
    'Flatland: A Romance of Many Dimensions, by "A Square" — Edwin A. Abbott, 1884. A two-' +
    'dimensional world of polygons, where rank is literally the number of your sides. The ' +
    'Square is visited by a Sphere, which he can only perceive as a circle that appears from ' +
    'nothing, grows, shrinks and vanishes: a moving cross-section. Only when he is lifted out ' +
    'of the plane does he see his own world from above, all interiors exposed at once.\n\n' +
    'Then the good part. The Square proposes to the Sphere that there must be a fourth ' +
    'dimension by the same argument, and the Sphere is outraged. Everyone is a flatlander ' +
    'about the dimension above their own. He goes home, tries to explain, and is imprisoned.\n\n' +
    'For the title: a flatlander has no shadow in the sense we mean — light in a plane cannot ' +
    'fall across a surface, there is no surface. Shadow is a privilege of having one more ' +
    'dimension than the thing you fall on. Public domain, so quote freely.',
  phrases: [
    { text: 'a moving cross-section — a circle that grows out of nothing and shrinks back', source: 'Flatland, the Sphere\'s visit' },
    { text: 'Upward, not Northward', source: 'Flatland — verify exact capitalisation' }
  ],
  refs: [
    { label: 'Flatland, full text (Gutenberg)', url: 'https://www.gutenberg.org/ebooks/201' },
    { label: 'Flatland — overview', url: 'https://en.wikipedia.org/wiki/Flatland' }
  ],
  related: ['platos-cave', 'projection', 'tesseract', 'charles-hinton', 'extra-dimensions'] },

{ id: 'projection', label: 'Projection', group: 'dimension', kind: 'concept',
  tier: 'reel', priority: 2, status: 'todo',
  lines: ['l1', 'l2', 'l5'],
  use: ['caption', 'about', 'title'],
  gloss: 'The operation that drops a dimension. A shadow is the cheapest kind.',
  notes:
    'The load-bearing idea of the whole collection. Projection takes something in n ' +
    'dimensions and records it in n−1: the sphere becomes a disc, the cube becomes a hexagon ' +
    'or a square depending on how you turn it, the 4D hypercube becomes a cube inside a cube. ' +
    'Information is lost and it is lost in a specific, reconstructable way — which is why the ' +
    'eye can usually run the operation backwards, and why it can be tricked into running it ' +
    'backwards onto something that was never there.\n\n' +
    'Both senses of the word are in play, and the pun is doing real work: optical projection ' +
    '(the shadow) and psychological projection (Jung — putting your shadow onto someone else). ' +
    'Both are a thing of yours appearing on a surface that is not you.\n\n' +
    'Worth a sketchbook page: the same object, five orientations, five silhouettes. A ' +
    'cylinder\'s shadow is a rectangle or a circle. Neither is a lie and neither is the ' +
    'cylinder.',
  phrases: [
    { text: 'a shadow is a dimension being deleted, neatly', source: 'own' },
    { text: 'the silhouette is true and it is not the object', source: 'own' }
  ],
  refs: [
    { label: 'Tauba Auerbach — Fold paintings: the canvas as a shadow of its folded 3D life', url: 'https://en.wikipedia.org/wiki/Tauba_Auerbach' },
    { label: 'Shigeo Fukuda — shadow sculptures', url: 'https://en.wikipedia.org/wiki/Shigeo_Fukuda' },
    { label: 'Tim Noble & Sue Webster — shadow sculptures from refuse', url: 'https://en.wikipedia.org/wiki/Tim_Noble_and_Sue_Webster' },{ label: 'Projection (mathematics)', url: 'https://en.wikipedia.org/wiki/Projection_(mathematics)' }],
  related: ['flatland', 'platos-cave', 'tesseract', 'umbra-penumbra', 'corinthian-maid'] },

{ id: 'tesseract', label: 'Tesseract', group: 'dimension', kind: 'object',
  tier: 'reel', priority: 2, status: 'todo',
  lines: ['l2', 'l5'],
  use: ['caption', 'title', 'dm'],
  gloss: 'The 4D cube. What we can draw of it is its shadow.',
  notes:
    'Eight cubical cells, sixteen vertices. You cannot see one; you can only see a projection, ' +
    'and the familiar cube-within-a-cube picture is exactly that — a Schlegel diagram, the ' +
    'shadow a tesseract throws into three dimensions, with the far cell appearing small ' +
    'because it is further out in a direction we do not have.\n\n' +
    'So the canonical image of the fourth dimension is a shadow, and the object casting it is ' +
    'unavailable. That is the title, stated in one figure. Also note the unfolding: a cube ' +
    'unfolds into six squares in a cross, a tesseract unfolds into eight cubes in a cross — ' +
    'which is the Dalí.\n\n' +
    'The word is Charles Hinton\'s, 1888.',
  phrases: [
    { text: 'the picture of the tesseract is its shadow, not the thing', source: 'own, after Schlegel' }
  ],
  refs: [
    { label: 'Marcel Duchamp — the fourth dimension, the Large Glass, painted shadows in Tu m\' (1918)', url: 'https://en.wikipedia.org/wiki/Marcel_Duchamp' },{ label: 'Tesseract', url: 'https://en.wikipedia.org/wiki/Tesseract' }],
  related: ['charles-hinton', 'corpus-hypercubus', 'flatland', 'projection', 'extra-dimensions'] },

{ id: 'charles-hinton', label: 'Hinton cubes', group: 'dimension', kind: 'figure',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l2', 'l7'],
  use: ['about', 'email'],
  gloss: 'The Victorian who tried to train people to see four dimensions, with coloured blocks.',
  notes:
    'Charles Howard Hinton coined "tesseract" and spent his life on a practical method for ' +
    'four-dimensional intuition: a set of 81 small cubes, each a distinct colour and named, ' +
    'to be memorised from every orientation until the mind could hold the whole 4D arrangement ' +
    'at once. People did try it. Some reported it worked; at least one later blamed it for ' +
    'coming apart mentally.\n\n' +
    'Relevant because it is training, not revelation — an engineering answer to a mystical ' +
    'question, which is the About-page register for this collection. Linda Dalrymple ' +
    'Henderson\'s The Fourth Dimension and Non-Euclidean Geometry in Modern Art is the book ' +
    'that traces how this reached Duchamp, the Cubists and Malevich. Read it before claiming ' +
    'any lineage.',
  phrases: [],
  refs: [
    { label: 'Paul Laffoley — esoteric diagrams of the fourth dimension', url: 'https://en.wikipedia.org/wiki/Paul_Laffoley' },
    { label: 'Charles Howard Hinton', url: 'https://en.wikipedia.org/wiki/Charles_Howard_Hinton' },
    { label: 'Henderson, The Fourth Dimension and Non-Euclidean Geometry in Modern Art — book' }
  ],
  related: ['tesseract', 'flatland', 'corpus-hypercubus', 'extra-dimensions'] },

{ id: 'corpus-hypercubus', label: 'Corpus Hypercubus', group: 'dimension', kind: 'work',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l2', 'l7'],
  use: ['about', 'email'],
  gloss: 'Dalí, 1954: the cross as an unfolded tesseract, the body not touching it.',
  notes:
    'Crucifixion (Corpus Hypercubus), Metropolitan Museum of Art. The cross is a net of eight ' +
    'cubes — a tesseract unfolded into three dimensions, the way a cube unfolds into a paper ' +
    'cross. The figure floats slightly off it, unnailed, and the ground is a flat ' +
    'chessboard plane with hard, deliberate shadows under the cubes.\n\n' +
    'Precedent for exactly the move this collection makes: take a higher-dimensional object, ' +
    'show only its unfolding, and let the religious reading arrive by itself. Go and look at ' +
    'how Dalí handles the shadows of the cubes; he is explicit about light direction in a way ' +
    'that makes the floating body more impossible, not less.',
  phrases: [],
  refs: [{ label: 'Crucifixion (Corpus Hypercubus), The Met', url: 'https://www.metmuseum.org/art/collection/search/488880' }],
  related: ['tesseract', 'charles-hinton', 'sacred-geometry', 'projection'] },

{ id: 'extra-dimensions', label: 'Curled-up dimensions', group: 'dimension', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l2', 'l5'],
  use: ['caption', 'email'],
  gloss: 'Physics keeps the extra dimensions by making them too small to walk down.',
  notes:
    'Kaluza–Klein, 1920s: add a fifth dimension to general relativity and electromagnetism ' +
    'drops out of the geometry. The dimension is not observed because it is compactified — ' +
    'rolled up so small that nothing we can do moves along it. String theory inherits the ' +
    'move and asks for ten or eleven, with the extra ones folded into Calabi–Yau shapes at ' +
    'every point of space.\n\n' +
    'Useful as a sober version of "parallel universe": the respectable physics does not say ' +
    'there is another world, it says there are directions you are too large to notice. Keep ' +
    'the caption modest — this is a framework, not an established fact, and saying so is ' +
    'more interesting than overclaiming.',
  phrases: [
    { text: 'a direction too small to walk down', source: 'own, on compactification' }
  ],
  refs: [{ label: 'Kaluza–Klein theory', url: 'https://en.wikipedia.org/wiki/Kaluza%E2%80%93Klein_theory' }],
  related: ['tesseract', 'flatland', 'parallel-universe', 'sacred-geometry'] },

{ id: 'parallel-universe', label: 'Parallel universe', group: 'dimension', kind: 'concept',
  tier: 'reel', priority: 0, status: 'todo',
  lines: ['l2', 'l4'],
  use: ['caption', 'dm'],
  gloss: 'The other version of this, running alongside, occasionally leaking.',
  notes:
    'Everett\'s relative-state formulation (1957) — later "many worlds" — says the wave ' +
    'function never collapses and every outcome is realised in a branch. No travel between ' +
    'branches, no messages, which is precisely what fiction ignores. Distinguish it from ' +
    'cosmological multiverse arguments (inflation producing other regions) and from the ' +
    'simulation framing; they get collapsed together constantly and keeping them apart is ' +
    'cheap credibility.\n\n' +
    'A reel-safe word. One of the five simple terms that can carry the short text without ' +
    'anyone needing a footnote. Everything occult stays out of the reel and goes in the ' +
    'replies.',
  phrases: [],
  refs: [{ label: 'Many-worlds interpretation', url: 'https://en.wikipedia.org/wiki/Many-worlds_interpretation' }],
  related: ['doppelganger', 'extra-dimensions', 'simulation-theory', 'black-lodge'] },

{ id: 'simulation-theory', label: 'Simulation argument', group: 'dimension', kind: 'concept',
  tier: 'reel', priority: 0, status: 'todo',
  lines: ['l4', 'l2'],
  use: ['caption', 'dm', 'email'],
  gloss: 'Bostrom 2003: one of three things is true, and one of them is that this is a render.',
  notes:
    'Nick Bostrom, "Are You Living in a Computer Simulation?" (2003). The argument is a ' +
    'trilemma, not a claim: either civilisations almost always die before reaching the ' +
    'ability to run ancestor simulations, or almost none that can get there want to, or we ' +
    'are almost certainly in one. Stating it as a trilemma rather than "we live in a ' +
    'simulation" is what separates someone who read it from someone who saw a post about it.\n\n' +
    'Connects backwards to Plato with nothing missing: both are about a world whose contents ' +
    'are generated, and about what counts as evidence from inside. The modern version adds ' +
    'the engineer\'s question — what would a seam look like? See glitch, and shadows off.',
  phrases: [
    { text: 'at least one of these three propositions is true', source: 'Bostrom, 2003' }
  ],
  refs: [{ label: 'simulation-argument.com (the paper)', url: 'https://www.simulation-argument.com/' }],
  related: ['platos-cave', 'the-matrix', 'glitch', 'dark-city', 'shadowless-render'] },

{ id: 'the-matrix', label: 'The Matrix', group: 'dimension', kind: 'work',
  tier: 'reel', priority: 0, status: 'todo',
  lines: ['l4', 'l1'],
  use: ['caption', 'dm'],
  gloss: '1999. The cave with a plug in the back of the neck.',
  notes:
    'The useful fact for research: Baudrillard\'s Simulacra and Simulation appears on screen ' +
    'as a hollowed-out book in the first act, and "the desert of the real" is lifted from it ' +
    '— while Baudrillard himself said the film misunderstood his argument. That disagreement ' +
    'is a better caption than the film is.\n\n' +
    'The grammar everyone already knows: red pill, digital rain, déjà vu as a glitch. Because ' +
    'it is shared it is cheap — fine as a doorway in a reel, too worn to be the content of a ' +
    'work. Use it to get someone to the Plato and the Baudrillard.',
  phrases: [
    { text: 'the desert of the real', source: 'Baudrillard, via The Matrix' }
  ],
  refs: [{ label: 'The Matrix', url: 'https://en.wikipedia.org/wiki/The_Matrix' }],
  related: ['baudrillard', 'digital-rain', 'glitch', 'platos-cave', 'simulation-theory'] },

{ id: 'digital-rain', label: 'Digital rain', group: 'dimension', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l3', 'l4', 'l6'],
  use: ['caption', 'title'],
  gloss: 'Falling green glyphs: the world shown as its own source code.',
  notes:
    'The code columns were built by Simon Whiteley from characters he scanned out of his ' +
    'wife\'s Japanese cookbooks — mirrored katakana mixed with digits and Latin letters. So ' +
    'the most famous image of machine language in cinema is a kitchen reference book, ' +
    'reversed. Confirm the detail from an interview before repeating it in print.\n\n' +
    'That is the collection\'s thesis in a production anecdote: a script that reads as ' +
    'meaningful to everyone, that is meaningless as deployed, and whose real content is ' +
    'mundane. Sits next to asemic writing and the Voynich manuscript, not next to the film.',
  phrases: [
    { text: 'everyone can read that it is a language; nobody is reading it', source: 'own' }
  ],
  refs: [{ label: 'Matrix digital rain', url: 'https://en.wikipedia.org/wiki/Matrix_digital_rain' }],
  related: ['the-matrix', 'asemic-writing', 'voynich', 'signal-to-noise'] },

{ id: 'glitch', label: 'Glitch', group: 'dimension', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l4', 'l6', 'l5'],
  use: ['caption', 'title', 'dm'],
  gloss: 'The moment the render fails and you can see it is a render.',
  notes:
    'In the film, déjà vu is a change in the Matrix. In practice a glitch is the only ' +
    'evidence of a substrate you ever get: z-fighting, texture pop, a shadow that lags the ' +
    'object, geometry that fails to close. Each of those is a specific, nameable engineering ' +
    'failure and each is a readymade image.\n\n' +
    'Glitch art as a genre (datamoshing, corrupted headers, databending) is well trodden and ' +
    'mostly exhausted as surface. What is not exhausted: using a correct, plausible scene ' +
    'and introducing exactly one wrong cue — a missing shadow, a shadow pointing the wrong ' +
    'way, two light directions. One error, held.',
  phrases: [
    { text: 'one wrong cue, held long enough to be noticed', source: 'own' }
  ],
  refs: [
    { label: 'Rosa Menkman — glitch art and theory', url: 'https://en.wikipedia.org/wiki/Rosa_Menkman' },{ label: 'Glitch art', url: 'https://en.wikipedia.org/wiki/Glitch_art' }],
  related: ['shadowless-render', 'the-matrix', 'simulation-theory', 'necker-cube', 'static-snow'] },

{ id: 'dark-city', label: 'Dark City', group: 'dimension', kind: 'work',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l4', 'l1'],
  use: ['dm', 'email'],
  gloss: '1998. The city is rebuilt every night and nobody has seen the sun.',
  notes:
    'Released a year before The Matrix and worth knowing for that reason alone. The Strangers ' +
    '— pale, shadow-dwelling, collectively minded — stop time at midnight and "tune" the city ' +
    'into a new configuration, rewriting buildings and memories together. Nobody in the city ' +
    'can remember daylight, and the plot turns on trying to reach Shell Beach, a place ' +
    'everyone remembers and nobody can find a route to.\n\n' +
    'The shadow angle is literal: it is a world with no sun, so every shadow in it is cast by ' +
    'artificial light and points wherever the architecture was last written. A deep cut for ' +
    'collector emails rather than a caption.',
  phrases: [],
  refs: [{ label: 'Dark City (1998)', url: 'https://en.wikipedia.org/wiki/Dark_City_(1998_film)' }],
  related: ['the-matrix', 'simulation-theory', 'platos-cave', 'shadowless-render'] },

{ id: 'double-slit', label: 'Double-slit experiment', group: 'dimension', kind: 'concept',
  tier: 'reel', priority: 0, status: 'todo',
  lines: ['l1', 'l2', 'l4'],
  use: ['caption', 'about', 'email'],
  mechanism: 'm2',
  gloss: 'Light through two slits makes a pattern no single path explains, and the pattern vanishes once you watch which slit.',
  notes:
    'Thomas Young (about 1801–1803) showed light interfering like waves. The modern version sends particles one at a time: electrons (Tonomura et al., Hitachi, 1989) or single photons land as individual dots, and the dots build an interference pattern over time. If you measure which slit each one went through, the pattern collapses into two plain bands.\n\n' +
    'The screen is literally a shadow-play. It shows the bright and dark of what was not observed, and observation changes it.\n\n' +
    'Careful phrasing: "observation" means any physical which-path record, not a conscious watcher. Popular accounts overstate this, so keep it to the physics.',
  tie: 'Light that is the whole subject (m2): the pattern only exists while the path stays unseen.',
  phrases: [
    { text: 'the pattern is made of what you did not look at', source: 'own' },
    { text: 'one particle at a time, the waves still appear', source: 'standard account' }
  ],
  refs: [
    { label: 'Double-slit experiment', url: 'https://en.wikipedia.org/wiki/Double-slit_experiment' }
  ],
  related: ['umbra-penumbra', 'projection', 'parallel-universe', 'hidden-variables'] },

{ id: 'hidden-variables', label: 'Hidden variables & Bell\'s theorem', group: 'dimension', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l2', 'l3', 'l4'],
  use: ['about', 'email'],
  mechanism: 'm1',
  gloss: 'Is there a hidden layer that fixes the outcomes? Experiment says: not a local one.',
  notes:
    'Einstein, Podolsky and Rosen (1935) argued quantum mechanics must be incomplete, with hidden variables underneath. John Bell (1964) turned that into a testable inequality: any local hidden-variable theory must obey it. Experiments by Clauser (1972), Aspect (1982) and Zeilinger\'s group violate it, with the major loopholes closed in 2015. The three shared the 2022 Nobel Prize in Physics.\n\n' +
    'The result is subtle and should be stated carefully. It does not say nothing is hidden. It says nothing hidden can be local, pre-set and consistent with the measured correlations, so the unseen layer cannot be a simple hidden copy of the visible one.\n\n' +
    'For Daniel: the strongest real-world version of "what we do not see". It is a rigorous result, not mysticism, which is what makes it land with an engineer.',
  tie: 'Quod Non Videmus at the level of physics: the unseen is real, but it is not a missing picture you could simply uncover.',
  phrases: [
    { text: 'not a hidden picture, a hidden structure', source: 'own' },
    { text: 'Nobel Prize in Physics 2022', source: 'fact' }
  ],
  refs: [
    { label: 'Bell\'s theorem', url: 'https://en.wikipedia.org/wiki/Bell%27s_theorem' },
    { label: 'Nobel Prize in Physics 2022', url: 'https://www.nobelprize.org/prizes/physics/2022/summary/' }
  ],
  related: ['extra-dimensions', 'double-slit', 'parallel-universe', 'simulation-theory'] },

{ id: 'kriegspiel', label: 'Kriegspiel & blindfold chess', group: 'dimension', kind: 'technique',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l2', 'l3', 'l7'],
  use: ['about', 'dm', 'email'],
  mechanism: 'm1',
  gloss: 'Chess where you cannot see the opponent\'s pieces, or cannot see the board at all.',
  notes:
    'Kriegspiel, devised by Henry Michael Temple in 1899, gives each player a board showing only their own pieces. A referee says whether a move is legal and announces captures and checks. You play against a position you have to infer from the illegal moves you try.\n\n' +
    'Blindfold chess removes the board entirely, so the position lives only in memory. Philidor\'s blindfold games in 18th-century London were a public sensation (verify dates and the number of boards).\n\n' +
    'Bergman\'s The Seventh Seal (1957), a knight playing chess with Death, is the bridge to Memento Mori (link only).\n\n' +
    'For Daniel: a chess player already thinks in unseen positions, since calculation is seeing moves that are not on the board yet.',
  tie: 'The game as a model of the collection: the board you see is the shadow, and the real position is the one you infer.',
  phrases: [
    { text: 'play the position you cannot see', source: 'own' },
    { text: 'the board is in your head', source: 'blindfold chess' }
  ],
  refs: [
    { label: 'Kriegspiel (chess)', url: 'https://en.wikipedia.org/wiki/Kriegspiel_(chess)' },
    { label: 'Blindfold chess', url: 'https://en.wikipedia.org/wiki/Blindfold_chess' },
    { label: 'The Seventh Seal (link only)', url: 'https://en.wikipedia.org/wiki/The_Seventh_Seal' }
  ],
  related: ['steganography', 'hidden-variables', 'apophenia', 'trust-no-one'] }

);
