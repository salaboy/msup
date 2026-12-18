/* Group: cipher — scripts nobody can read, and scripts with nothing to read. */

window.SWNS.terms.push(

{ id: 'voynich', label: 'Voynich manuscript', group: 'cipher', kind: 'object',
  tier: 'deep', priority: 5, status: 'todo',
  lines: ['l3', 'l6'],
  use: ['caption', 'about', 'email'],
  gloss: 'Beinecke MS 408: 240 pages of fluent writing in a script with no known language.',
  notes:
    'Held at Yale as Beinecke MS 408, named for Wilfrid Voynich who bought it in 1912. The ' +
    'vellum is radiocarbon dated to roughly 1404–1438, so the support at least is genuinely ' +
    'early fifteenth century. Sections are conventionally called herbal, astronomical, ' +
    'balneological, pharmaceutical and recipes, illustrated with plants that match nothing ' +
    'living, nude figures in green liquid, and circular diagrams of unclear purpose.\n\n' +
    'The part that matters for this collection is statistical. "Voynichese" behaves like ' +
    'language: word-frequency distributions are Zipf-like, there is word structure, there are ' +
    'prefixes and suffixes and line-position effects. It does not behave like a simple ' +
    'substitution cipher and has defeated professional cryptanalysts including the Friedmans. ' +
    'Claims of solution appear every couple of years and none has held.\n\n' +
    'So it is the purest existing instance of the brief: a surface that passes every test for ' +
    'carrying meaning, and yields none. Note also how confidently it is written — no ' +
    'corrections, a fast hand. Whoever made it was not hesitating. Study the hand.',
  phrases: [
    { text: 'it passes every test for being a language and yields nothing', source: 'own' },
    { text: 'written fast, with no corrections', source: 'own, from the facsimile' }
  ],
  refs: [
    { label: 'Voynich manuscript', url: 'https://en.wikipedia.org/wiki/Voynich_manuscript' },
    { label: 'Yale Beinecke digital facsimile (search MS 408)', url: 'https://beinecke.library.yale.edu/' }
  ],
  related: ['asemic-writing', 'codex-seraphinianus', 'enochian', 'shannon-entropy', 'digital-rain'] },

{ id: 'asemic-writing', label: 'Asemic writing', group: 'cipher', kind: 'technique',
  tier: 'deep', priority: 5, status: 'todo',
  lines: ['l3', 'l6'],
  use: ['caption', 'about', 'title'],
  gloss: 'Writing with no semantic content: the gesture of script, kept, the language removed.',
  notes:
    'A — without, seme — sign. Asemic writing has the rhythm, the baseline, the ascenders and ' +
    'the pressure variation of handwriting and no words in it. The reader recognises writing ' +
    'instantly and then cannot enter. Henri Michaux, Mirtha Dermisache, Cy Twombly\'s ' +
    'blackboard paintings and Xu Bing\'s Book from the Sky — the last being a room of ' +
    'beautifully printed volumes in four thousand invented characters, which took years to ' +
    'cut and says nothing.\n\n' +
    'This is the technique that most directly executes the title, and it is also the honest ' +
    'label for what the work is doing — more honest than implying a cipher exists. "These are ' +
    'asemic" is a real position with a real lineage. "These are encrypted" invites someone to ' +
    'ask for the key.\n\n' +
    'Practical: the difficulty is making marks that read as a system rather than as scribble. ' +
    'That needs a consistent invented stroke grammar — a fixed number of elements, fixed join ' +
    'rules, fixed baseline behaviour. Build the alphabet first, then write with it.',
  phrases: [
    { text: 'the gesture of writing with the language taken out', source: 'own' },
    { text: 'you recognise it as writing before you discover you cannot read it', source: 'own' }
  ],
  refs: [
    { label: 'Xu Bing — A Book from the Sky (1987–91), invented characters', url: 'https://en.wikipedia.org/wiki/A_Book_from_the_Sky' },
    { label: 'Mirtha Dermisache — asemic writing', url: 'https://en.wikipedia.org/wiki/Mirtha_Dermisache' },
    { label: 'Asemic writing', url: 'https://en.wikipedia.org/wiki/Asemic_writing' },
    { label: 'Xu Bing, Book from the Sky', url: 'https://en.wikipedia.org/wiki/Book_from_the_Sky' }
  ],
  related: ['voynich', 'codex-seraphinianus', 'sigil', 'empty-vessels', 'simulacrum'] },

{ id: 'codex-seraphinianus', label: 'Codex Seraphinianus', group: 'cipher', kind: 'object',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l3', 'l2'],
  use: ['email', 'about'],
  gloss: 'Serafini, 1981. An encyclopaedia of an impossible world, in an unreadable script.',
  notes:
    'Luigi Serafini made a complete illustrated encyclopaedia of a world that does not exist, ' +
    'written throughout in an invented script, published in 1981. Serafini has said the ' +
    'writing is asemic — that it has no meaning, and that he wanted the reader to feel what a ' +
    'child feels looking at a book before literacy: that there is clearly sense here, held by ' +
    'someone else.\n\n' +
    'The numbering system was partly decoded and turns out to be a genuine working base-21 ' +
    'scheme, which is the perfect detail: one real system embedded in a body of deliberate ' +
    'nonsense, so the reader who finds it is both right and wrong.\n\n' +
    'Model for presentation as much as content. It works because it is complete, consistent ' +
    'and produced with total commitment to a format — encyclopaedia, plate numbers, captions. ' +
    'If a work in this collection pretends to be a document, it should pretend all the way.',
  phrases: [
    { text: 'what a book looks like to a child before they can read', source: 'Serafini, paraphrase — verify' },
    { text: 'one real system hidden inside deliberate nonsense', source: 'own' }
  ],
  refs: [{ label: 'Codex Seraphinianus', url: 'https://en.wikipedia.org/wiki/Codex_Seraphinianus' }],
  related: ['voynich', 'asemic-writing', 'steganography', 'simulacrum'] },

{ id: 'enochian', label: 'Enochian', group: 'cipher', kind: 'concept',
  tier: 'deep', priority: 5, status: 'todo',
  lines: ['l3', 'l2'],
  use: ['dm', 'email'],
  gloss: 'Dee and Kelley, 1580s: an angelic language received letter by letter, in reverse.',
  notes:
    'John Dee — mathematician, navigator, the queen\'s astrologer, the most learned man in ' +
    'England — worked with the scryer Edward Kelley, who looked into a showstone and reported ' +
    'letters. The system has its own alphabet, a set of 49 by 49 letter tables, and the ' +
    'Enochian Keys. Some material was dictated backwards, letter by letter, because it was ' +
    'held to be dangerous to transmit forwards.\n\n' +
    'Two things make this worth more than its occult reputation. First, the method: dictation ' +
    'in reverse, which lands exactly on the Twin Peaks backwards speech, independently. ' +
    'Second, Dee himself — a serious scientist, the man who wrote the preface to the first ' +
    'English Euclid, doing this with a full apparatus of tables and procedure. The ' +
    'engineer-turned-mystic is a four-hundred-year-old figure.\n\n' +
    'Later analysis suggests Enochian has some English-like syntax, which points at Kelley. ' +
    'Interesting either way.',
  phrases: [
    { text: 'dictated backwards because forwards was held to be dangerous', source: 'Dee and Kelley — verify' }
  ],
  refs: [
    { label: 'Hilma af Klint — paintings directed by the \'High Masters\'', url: 'https://en.wikipedia.org/wiki/Hilma_af_Klint' },{ label: 'Enochian', url: 'https://en.wikipedia.org/wiki/Enochian' }],
  related: ['backwards-speech', 'sigil', 'voynich', 'as-above-so-below', 'bedlam-ouija'] },

{ id: 'sigil', label: 'Sigil', group: 'cipher', kind: 'technique',
  tier: 'deep', priority: 5, status: 'todo',
  lines: ['l3'],
  use: ['caption', 'about', 'title'],
  gloss: 'A sentence crushed into a glyph, then deliberately forgotten.',
  notes:
    'Austin Osman Spare\'s method, out of The Book of Pleasure (1913) and the root of later ' +
    'chaos magic: write a statement of intent, strike out every repeated letter, combine what ' +
    'remains into a single abstract mark, charge it, then forget what it said. The forgetting ' +
    'is not incidental — on Spare\'s account the sigil works because the conscious mind no ' +
    'longer holds the sentence.\n\n' +
    'That is the single most useful procedure in this dictionary, whatever you think of the ' +
    'magic. It is a repeatable generative method that produces marks which are genuinely ' +
    'derived from language, genuinely unreadable, and genuinely not arbitrary — so they have ' +
    'the density that free invention lacks. And a forgotten source is a symbol whose ' +
    'original is gone: the shadow with nothing left to cast it.\n\n' +
    'Older sense to know as well: sigils as the seals of spirits in grimoires such as the ' +
    'Lesser Key of Solomon, where the glyph is a signature rather than a compressed sentence.',
  phrases: [
    { text: 'a sentence crushed into a mark, then forgotten', source: 'own, after Spare' },
    { text: 'the method requires that the meaning be lost', source: 'own' }
  ],
  refs: [
    { label: 'Sigil (magic)', url: 'https://en.wikipedia.org/wiki/Sigil' },
    { label: 'Austin Osman Spare', url: 'https://en.wikipedia.org/wiki/Austin_Osman_Spare' }
  ],
  related: ['asemic-writing', 'enochian', 'blivet', 'alchemy', 'ouroboros'] },

{ id: 'steganography', label: 'Steganography', group: 'cipher', kind: 'technique',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l3', 'l6'],
  use: ['dm', 'email'],
  gloss: 'Not scrambling the message — hiding that there is one.',
  notes:
    'Cryptography makes a message unreadable; steganography makes it unnoticeable. The cover ' +
    'looks ordinary, so nobody starts work. Classical examples run from Herodotus — a message ' +
    'tattooed on a shaved head, grown over — to microdots, to least-significant-bit encoding ' +
    'in images, where altering the last bit of each pixel changes nothing visible and carries ' +
    'a payload.\n\n' +
    'The LSB technique is directly usable, and it is a real option for this collection rather ' +
    'than a reference: a work can genuinely contain a message nobody can see, and whether it ' +
    'does is unfalsifiable from outside. That is a better position than implying a cipher ' +
    'that does not exist — decide per work, and keep a private record of which is which.\n\n' +
    'Kerckhoffs\'s principle is the related note: a system should stay secure even if ' +
    'everything about it except the key is public. Security through obscurity does not hold.',
  phrases: [
    { text: 'cryptography hides the message; this hides that there is one', source: 'standard gloss' }
  ],
  refs: [{ label: 'Steganography', url: 'https://en.wikipedia.org/wiki/Steganography' }],
  related: ['sigil', 'maxwells-demon', 'codex-seraphinianus', 'owls-not-what-they-seem'] },

{ id: 'frances-the-mute', label: 'Frances the Mute', group: 'cipher', kind: 'work',
  tier: 'deep', priority: 4, status: 'todo',
  lines: ['l3', 'l1'],
  use: ['caption', 'dm', 'email'],
  gloss: 'The Mars Volta, 2005. An album built out of a diary found in a repossessed car.',
  notes:
    'Jeremy Michael Ward, the band\'s sound manipulator, worked repossessing cars and found a ' +
    'diary in one. The writer was searching for their biological parents. The album takes ' +
    'that document as its source. Ward died in 2003, before it was released, so the record is ' +
    'a found text filtered through someone who is also gone — two removes from any author you ' +
    'could ask.\n\n' +
    'The detail worth keeping: the song "Frances the Mute" is not on the album Frances the ' +
    'Mute. It was released as a B-side. The title names an absence inside its own record. ' +
    'Verify, then use — it is almost too good.\n\n' +
    'TO DO: pull exact lines, tag by category. Note that long stretches are in Spanish, which ' +
    'for an English-speaking audience is a real cipher rather than a figurative one — and for ' +
    'you it is not. That asymmetry is worth thinking about for bilingual titles.',
  phrases: [
    { text: 'the title track is not on the album', source: 'The Mars Volta — verify' }
  ],
  refs: [
    { label: 'Storm Thorgerson — cover art for Frances the Mute', url: 'https://en.wikipedia.org/wiki/Storm_Thorgerson' },{ label: 'Frances the Mute', url: 'https://en.wikipedia.org/wiki/Frances_the_Mute' }],
  related: ['bedlam-ouija', 'wax-simulacra', 'voynich', 'simulacrum'] },

{ id: 'bedlam-ouija', label: 'The Soothsayer', group: 'cipher', kind: 'work',
  tier: 'deep', priority: 4, status: 'todo',
  lines: ['l3', 'l1'],
  use: ['dm', 'email'],
  gloss: 'The Mars Volta, 2008: a record written through a ouija board that the band blamed for wrecking it.',
  notes:
    'Omar Rodríguez-López bought a ouija board in Jerusalem and gave it to Cedric Bixler-' +
    'Zavala. The band used it, read a narrative out of it, and then attributed a run of ' +
    'studio disasters — flooding, equipment failure, an engineer walking out, Cedric losing ' +
    'his voice — to it. They say they buried it. The Bedlam in Goliath is the record that ' +
    'came out of the sessions.\n\n' +
    'Whatever happened, the structure is exact and is the reason it belongs here: a device ' +
    'that produces language from unattributable motion, an audience who treat the output as ' +
    'sent, and an artwork made from it. The ideomotor effect is the mundane explanation and ' +
    'does not weaken the material at all — it strengthens it. The board is a machine for ' +
    'making a message with no sender, which is the definition this collection runs on.',
  phrases: [
    { text: 'a machine for producing messages with no sender', source: 'own, on the ouija board' }
  ],
  refs: [
    { label: 'The Bedlam in Goliath', url: 'https://en.wikipedia.org/wiki/The_Bedlam_in_Goliath' },
    { label: 'Ideomotor phenomenon', url: 'https://en.wikipedia.org/wiki/Ideomotor_phenomenon' }
  ],
  related: ['frances-the-mute', 'wax-simulacra', 'enochian', 'apophenia', 'i-ching'] },

{ id: 'owls-not-what-they-seem', label: 'The owls are not what they seem', group: 'cipher', kind: 'work',
  tier: 'deep', priority: 3, status: 'todo',
  lines: ['l3', 'l1'],
  use: ['caption', 'dm', 'title'],
  gloss: 'Twin Peaks: a clue delivered in the grammar of a clue, that never resolves.',
  notes:
    'Delivered by the Giant to Cooper. It has the full form of a hint — specific noun, ' +
    'ominous negation, implied system — and the series never converts it into information. ' +
    'It is a signal shaped exactly like a solution.\n\n' +
    'Worth studying as construction rather than as quotation. Why does it work? Definite ' +
    'article, concrete plural noun, no explanation, and a negative that implies the speaker ' +
    'knows the positive. That is a repeatable sentence pattern you can use for titles — and ' +
    'the warning is that it is seductive enough to become a tic.\n\n' +
    'Pairs with the X-Files taglines in the easy-answer group, where the same move is made ' +
    'weekly and openly.',
  phrases: [
    { text: 'the owls are not what they seem', source: 'Twin Peaks' },
    { text: 'a signal shaped exactly like a solution', source: 'own' }
  ],
  refs: [{ label: 'Twin Peaks', url: 'https://en.wikipedia.org/wiki/Twin_Peaks' }],
  related: ['black-lodge', 'backwards-speech', 'truth-is-out-there', 'steganography'] },

{ id: 'aphex-twin', label: 'Aphex Twin', group: 'cipher', kind: 'figure',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l3', 'l6', 'l1'],
  use: ['about', 'dm', 'email'],
  mechanism: 'm1',
  gloss: 'Richard D. James hid his own face inside a track, readable only as a spectrogram.',
  notes:
    'The second track on the Windowlicker single (Warp, 1999), usually called "Equation" after its formula-title, sounds like harsh noise. Run it through a spectrogram (frequency on one axis, time on the other) and a face appears, generally read as James\'s own, grinning. The end of "Windowlicker" itself hides a spiral the same way. It is steganography in the strict sense: the message is carried in a channel nobody thinks to look at.\n\n' +
    'The face recurs as a mask. In Chris Cunningham\'s videos for "Come to Daddy" (1997) and "Windowlicker" (1999), children and dancers all wear James\'s grinning face: a double with no original, copied onto bodies that are not his.\n\n' +
    'For Daniel: this is the cleanest verifiable proof that an image can live in a dimension the ear does not have. He can check it himself with free software, which turns the reference into an experiment.',
  tie: 'Hidden code you can actually decode: the image was always in the sound and needed a change of axis to appear. That is Quod Non Videmus in one file.',
  phrases: [
    { text: 'the face is in the spectrogram', source: 'own' },
    { text: 'a message in the channel nobody looks at', source: 'own' }
  ],
  refs: [
    { label: 'Windowlicker (single), hidden spectrogram images', url: 'https://en.wikipedia.org/wiki/Windowlicker' },
    { label: 'Come to Daddy (link only, music video)', url: 'https://en.wikipedia.org/wiki/Come_to_Daddy_(EP)' }
  ],
  related: ['steganography', 'simulacrum', 'doppelganger', 'signal-to-noise', 'glitch'] },

{ id: 'boards-of-canada', label: 'Boards of Canada', group: 'cipher', kind: 'figure',
  tier: 'deep', priority: 0, status: 'todo',
  lines: ['l3', 'l6'],
  use: ['about', 'dm'],
  mechanism: 'm1',
  gloss: 'Albums built to be decoded: buried voices, numerology, and a release campaign that was itself a cipher.',
  notes:
    'Scottish duo Michael Sandison and Marcus Eoin, on Warp. Music Has the Right to Children (1998) and Geogaddi (2002) are dense with half-heard voices, reversed speech and number patterns. Geogaddi\'s running time is usually quoted as 66:06 (verify). Fans have spent two decades transcribing and decoding them, and much of the decoding is certainly projection.\n\n' +
    'For Tomorrow\'s Harvest (2013), the announcement was a puzzle. Six fragments of a code appeared on a record-store 12", on radio and online, and together they unlocked the release (verify the details before print).\n\n' +
    'The interesting part is the split. Some of the hidden content is real and some is supplied by the listener. Nobody can say where the line falls, which is exactly the apophenia problem.',
  tie: 'A real cipher and an imagined one in the same object. Clavis Absens: the key exists for some messages and the brain makes up the rest.',
  phrases: [
    { text: 'half of it is hidden and half of it is you', source: 'own' },
    { text: 'a release that had to be decoded', source: 'own' }
  ],
  refs: [
    { label: 'Boards of Canada', url: 'https://en.wikipedia.org/wiki/Boards_of_Canada' },
    { label: 'Tomorrow\'s Harvest, promotion', url: 'https://en.wikipedia.org/wiki/Tomorrow%27s_Harvest' }
  ],
  related: ['steganography', 'apophenia', 'backwards-speech', 'static-snow', 'aphex-twin'] }

);
