/* Group: noise — entropy, static, self-similarity, how much of a mark is message. */

window.SWNS.terms.push(

{ id: 'shannon-entropy', label: 'Information entropy', group: 'noise', kind: 'concept',
  tier: 'deep', priority: 7, status: 'todo',
  lines: ['l6', 'l3', 'l7'],
  use: ['about', 'email'],
  gloss: 'Shannon, 1948: information is surprise, and a predictable message carries none.',
  notes:
    'A Mathematical Theory of Communication. Shannon\'s move was to strip meaning out of the ' +
    'problem entirely — the engineering question is reproducing at one point a message ' +
    'selected at another, and whether it means anything is explicitly declared irrelevant. ' +
    'Entropy H = −Σ p log p measures how uncertain you were before the symbol arrived. A ' +
    'message you could have predicted tells you nothing.\n\n' +
    'Plain-language version for a caption: the more surprising a mark is, the more it ' +
    'carries, and a perfectly regular pattern carries almost nothing. A perfectly random one ' +
    'has maximum entropy and is also unreadable. Meaning lives in the band between, and every ' +
    'work in this collection is an attempt to sit in that band without landing on either side.\n\n' +
    'The detail to verify and then use: Shannon took the name "entropy" on von Neumann\'s ' +
    'advice, partly because nobody really understands entropy so he would always win ' +
    'arguments. Widely told, probably embellished.',
  phrases: [
    { text: 'the semantic aspects of communication are irrelevant to the engineering problem', source: 'Shannon, 1948 — verify' },
    { text: 'information is surprise', source: 'standard gloss' },
    { text: 'perfectly regular carries nothing; perfectly random carries nothing you can read', source: 'own' }
  ],
  refs: [{ label: 'A Mathematical Theory of Communication', url: 'https://en.wikipedia.org/wiki/A_Mathematical_Theory_of_Communication' }],
  related: ['signal-to-noise', 'thermodynamic-entropy', 'asemic-writing', 'voynich', 'static-snow'] },

{ id: 'signal-to-noise', label: 'Signal to noise', group: 'noise', kind: 'concept',
  tier: 'reel', priority: 7, status: 'todo',
  lines: ['l6'],
  use: ['caption', 'about', 'dm'],
  gloss: 'The ratio that decides whether a message survives the channel.',
  notes:
    'Signal is what was sent, noise is everything the channel adds, and SNR is the ratio ' +
    'between them — usually in decibels, a log scale, so each 10 dB is ten times the power. ' +
    'Below the noise floor the signal is still physically present and is no longer ' +
    'recoverable, which is the interesting state and the one worth painting.\n\n' +
    'Shannon\'s capacity theorem makes it sharper: a channel has a hard limit on error-free ' +
    'rate, set by its bandwidth and its SNR, and you can trade one against the other. Below ' +
    'that limit, perfect transmission is possible; above it, nothing helps.\n\n' +
    'For the studio: this is a compositional instruction, not a metaphor. Decide the SNR of ' +
    'each work. How much of the surface is message and how much is the surface asserting ' +
    'itself? A deliberately chosen ratio reads as intent; an accidental one reads as mess.',
  phrases: [
    { text: 'below the noise floor', source: 'engineering — good title' },
    { text: 'still being transmitted, no longer recoverable', source: 'own' }
  ],
  refs: [
    { label: 'Ryoji Ikeda — data, signal and noise as material', url: 'https://en.wikipedia.org/wiki/Ryoji_Ikeda' },{ label: 'Signal-to-noise ratio', url: 'https://en.wikipedia.org/wiki/Signal-to-noise_ratio' }],
  related: ['shannon-entropy', 'static-snow', 'empty-vessels', 'backwards-speech', 'apophenia'] },

{ id: 'static-snow', label: 'Static', group: 'noise', kind: 'object',
  tier: 'reel', priority: 0, status: 'todo',
  lines: ['l6', 'l2'],
  use: ['caption', 'title', 'dm'],
  gloss: 'Analogue snow — and a small part of it is the oldest light there is.',
  notes:
    'An untuned analogue television shows noise from several sources: thermal noise in the ' +
    'receiver, terrestrial interference, and a small fraction of cosmic microwave background ' +
    '— relic radiation from about 380,000 years after the Big Bang. The figure usually quoted ' +
    'is around one per cent. Check it and quote it carefully, because it is the single best ' +
    'line available on this subject: part of the static is the beginning of the universe ' +
    'arriving late.\n\n' +
    'Also note that the CMB is how we detected something invisible by finding noise we could ' +
    'not get rid of — Penzias and Wilson cleaned the pigeons out of the antenna first. The ' +
    'noise WAS the signal. That inversion is a work in itself.',
  phrases: [
    { text: 'part of the static is the oldest light there is', source: 'own, on the CMB — verify the percentage' },
    { text: 'they cleaned the antenna before they believed it', source: 'Penzias & Wilson, 1964' }
  ],
  refs: [{ label: 'Cosmic microwave background', url: 'https://en.wikipedia.org/wiki/Cosmic_microwave_background' }],
  related: ['signal-to-noise', 'shannon-entropy', 'glitch', 'digital-rain'] },

{ id: 'thermodynamic-entropy', label: 'Entropy', group: 'noise', kind: 'concept',
  tier: 'deep', priority: 7, status: 'todo',
  lines: ['l6'],
  use: ['about', 'email'],
  gloss: 'S = k log W. The number of ways the inside can be arranged without the outside changing.',
  notes:
    'Boltzmann\'s formula is carved on his gravestone in Vienna: S = k log W, where W counts ' +
    'the microscopic arrangements consistent with the state you can actually observe. High ' +
    'entropy means many indistinguishable insides. That is a far more useful definition than ' +
    '"disorder", and it is the one to use in an email, because it is also a definition of a ' +
    'symbol with no fixed referent: many possible contents, one appearance.\n\n' +
    'The second law says entropy in an isolated system does not decrease, which gives time a ' +
    'direction and gives the universe a projected heat death — a state with no gradients, no ' +
    'structure and no information. Everything in the collection that is about meaning draining ' +
    'out of a mark has this as its physical model.\n\n' +
    'Keep it separate from Shannon entropy when writing. The two are formally parallel and ' +
    'conflating them casually is the quickest way to lose a technically literate reader.',
  phrases: [
    { text: 'many possible insides, one appearance', source: 'own, on S = k log W' },
    { text: 'no gradients left to do anything with', source: 'own, on heat death' }
  ],
  refs: [{ label: 'Entropy', url: 'https://en.wikipedia.org/wiki/Entropy' }],
  related: ['shannon-entropy', 'maxwells-demon', 'nigredo', 'signal-to-noise'] },

{ id: 'maxwells-demon', label: "Maxwell's demon", group: 'noise', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l6', 'l3'],
  use: ['email'],
  gloss: 'A sorter at a trapdoor who seems to beat the second law — until you charge him for forgetting.',
  notes:
    'Maxwell, 1867. A being small enough to see individual molecules operates a frictionless ' +
    'door between two chambers, letting fast ones one way and slow ones the other, creating a ' +
    'temperature difference out of nothing and apparently violating the second law.\n\n' +
    'The resolution took a century: Szilard, then Landauer in 1961, then Bennett. The demon ' +
    'must record what he observes, and his memory is finite, so eventually he must erase. ' +
    'Landauer\'s principle says erasing one bit dissipates at least kT ln 2 of heat. ' +
    'Forgetting costs energy; the books balance.\n\n' +
    'The usable statement: information is physical, and deletion is the expensive operation, ' +
    'not observation. For a collection about marks that may or may not carry meaning, the ' +
    'idea that erasure is where the cost lands is worth a work on its own.',
  phrases: [
    { text: 'forgetting is the part that costs', source: 'own, after Landauer' },
    { text: 'information is physical', source: 'Landauer' }
  ],
  refs: [{ label: "Maxwell's demon", url: 'https://en.wikipedia.org/wiki/Maxwell%27s_demon' }],
  related: ['thermodynamic-entropy', 'shannon-entropy', 'steganography'] },

{ id: 'fractal', label: 'Self-similarity', group: 'noise', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l6', 'l5'],
  use: ['caption', 'about'],
  gloss: 'Structure that repeats at every scale, so the scale stops being knowable.',
  notes:
    'Mandelbrot\'s 1967 paper "How Long Is the Coast of Britain?" is the way in: the measured ' +
    'length of a coastline increases without limit as the ruler gets shorter, so the question ' +
    'has no single answer and the right description is a dimension between 1 and 2. The ' +
    'Fractal Geometry of Nature (1982) extends it to clouds, mountains, bark, blood vessels.\n\n' +
    'For this collection the useful consequence is not the pretty pictures, it is the loss of ' +
    'scale cues. A self-similar image cannot tell you how big it is or how far away, and ' +
    'without scale there is no way to infer a light source or a cast shadow. Fractal imagery ' +
    'is shadowless by construction.\n\n' +
    'Caution: self-similarity is also the house style of a lot of low-effort mystical ' +
    'imagery. The way out is to use it structurally — recursion in the composition — rather ' +
    'than as a surface.',
  phrases: [
    { text: 'a picture with no scale cannot tell you where the light is', source: 'own' }
  ],
  refs: [{ label: 'How Long Is the Coast of Britain?', url: 'https://en.wikipedia.org/wiki/How_Long_Is_the_Coast_of_Britain%3F' }],
  related: ['mandelbrot-set', 'print-gallery', 'sacred-geometry', 'fibonacci'] },

{ id: 'mandelbrot-set', label: 'Mandelbrot set', group: 'noise', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l6', 'l5', 'l7'],
  use: ['caption', 'about', 'email'],
  gloss: 'One line of arithmetic, an infinitely complicated edge.',
  notes:
    'Iterate z → z² + c from zero and keep the points c that never run away. The rule fits on ' +
    'a line; the boundary is infinitely detailed, has Hausdorff dimension 2, and contains ' +
    'distorted copies of the whole set arbitrarily deep inside itself. It was not drawn, it ' +
    'was discovered — the complexity is in the arithmetic, not the author.\n\n' +
    'This is the engineer\'s best argument on the About page, and it is an argument against ' +
    'mysticism rather than for it: you do not need a hidden designer to get structure that ' +
    'looks designed. A short rule and enough iterations will do it. The feeling of encountering ' +
    'intention is produced by the eye, which is the same claim as apophenia from the other ' +
    'direction.',
  phrases: [
    { text: 'the rule fits on one line; the edge never ends', source: 'own' },
    { text: 'it was not drawn, it was found', source: 'own' }
  ],
  refs: [{ label: 'Mandelbrot set', url: 'https://en.wikipedia.org/wiki/Mandelbrot_set' }],
  related: ['fractal', 'apophenia', 'sacred-geometry', 'print-gallery'] },

{ id: 'empty-vessels', label: 'Empty vessels', group: 'noise', kind: 'concept',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l6', 'l3'],
  use: ['caption', 'title'],
  gloss: 'The emptiest container makes the most noise.',
  notes:
    'An old English proverb — "the empty vessel makes the greatest sound" appears in Henry V, ' +
    'Act IV, spoken by the Boy, and the sense is collected in sixteenth-century proverb ' +
    'books. Verify the act and scene before printing it.\n\n' +
    'It is a moral saying about loudmouths, and it is also literally acoustics: resonance ' +
    'depends on the cavity, so the less there is inside, the more it rings. Which makes it an ' +
    'exact description of the works — a form with nothing in it, resonating hard. The proverb ' +
    'intends an insult and the collection takes it as a method.\n\n' +
    'Good candidate for a series title, and it pairs with the noise floor and with asemic ' +
    'writing: emptiness that is audible rather than absent.',
  phrases: [
    { text: 'the empty vessel makes the greatest sound', source: 'Shakespeare, Henry V IV — verify scene' },
    { text: 'the proverb means it as an insult; take it as a method', source: 'own' }
  ],
  refs: [{ label: 'Henry V', url: 'https://en.wikipedia.org/wiki/Henry_V_(play)' }],
  related: ['signal-to-noise', 'asemic-writing', 'simulacrum', 'shannon-entropy'] },

{ id: 'autechre', label: 'Autechre', group: 'noise', kind: 'figure',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l6', 'l5', 'l7'],
  use: ['about', 'dm', 'email'],
  mechanism: 'm2',
  gloss: 'Generative systems that sound like noise until the structure shows, often performed in total darkness.',
  notes:
    'Rob Brown and Sean Booth, from Rochdale, on Warp since 1993. From around Confield (2001) much of the music is produced by self-built generative systems (Max/MSP and later their own tools). The rules are composed and the surface is left to the machine, so the listener hears the output of a process whose rules are not shown.\n\n' +
    'Their live shows are typically played in complete darkness, with no lights on stage and no visuals: sound with nothing to see and nothing to cast a shadow.\n\n' +
    'Alex Rutterford\'s video for "Gantz Graf" (2002) is a single impossible machine-object that morphs in sync with every sound, structure made visible for six minutes (link only).',
  tie: 'Signal inside apparent noise, and a stage with no light at all. It links Signum in Strepitu to Sine Umbra.',
  phrases: [
    { text: 'compose the rules, not the notes', source: 'own' },
    { text: 'played in the dark', source: 'fact, widely reported' }
  ],
  refs: [
    { label: 'Autechre', url: 'https://en.wikipedia.org/wiki/Autechre' },
    { label: 'Gantz Graf (link only)', url: 'https://en.wikipedia.org/wiki/Gantz_Graf' }
  ],
  related: ['glitch', 'shannon-entropy', 'signal-to-noise', 'aphex-twin'] },

{ id: 'math-rock', label: 'Math rock', group: 'noise', kind: 'concept',
  tier: 'reel', priority: 0, status: 'todo',
  lines: ['l6', 'l7'],
  use: ['caption', 'about', 'dm'],
  gloss: 'Rock built on odd and shifting time signatures, where the listener has to find the pulse.',
  notes:
    'Irregular meters (7/8, 5/4, changing bar by bar), interlocking guitar loops and tapping, and drums that state the structure rather than the beat. Don Caballero (Pittsburgh, 1991; drummer Damon Che) set the template. Battles (New York, 2002), co-founded by ex-Don Caballero guitarist Ian Williams, turned it into loops on top of loops ("Atlas", Mirrored, 2007). toe (Tokyo, 2000) and Covet (San Jose, Yvette Young) are the melodic, tapping-led line.\n\n' +
    'Listening is active. The ear counts, guesses the bar line, is wrong, and corrects. Tool sit at the edge of this: "Schism" famously shifts meter all the way through, and "Lateralus" builds on Fibonacci syllables.\n\n' +
    'For Daniel: this is engineering as pleasure. The structure is the point, and you enjoy it by decoding it in real time.',
  tie: 'Signal in the noise as a listening habit. The pattern is there, but only for someone who counts.',
  phrases: [
    { text: 'you find the pulse or you lose it', source: 'own' },
    { text: 'the structure is the hook', source: 'own' }
  ],
  refs: [
    { label: 'Math rock', url: 'https://en.wikipedia.org/wiki/Math_rock' },
    { label: 'Battles', url: 'https://en.wikipedia.org/wiki/Battles_(band)' },
    { label: 'Don Caballero', url: 'https://en.wikipedia.org/wiki/Don_Caballero' }
  ],
  related: ['schism', 'lateralus', 'fibonacci', 'signal-to-noise', 'apophenia'] }

);
