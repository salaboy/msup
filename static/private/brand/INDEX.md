# Private pages

Working pages for Maryland Supreme. Unlisted and noindex, so anyone with a link
can read them, but search engines won't list them. Each brand page renders from a
markdown file in `brand/`. Edit the file, push to `main`, and the page updates.

## Pages

| Page | What it's for | Edit |
|---|---|---|
| [Bio](bio.html) | Long bio, website short bio, Instagram bio, brand prism | `brand/BIO.md`, `brand/BRAND-PRISM.md` |
| [Daniel — the avatar](avatar.html) | Who every caption and work is for, plus extra references | `brand/AVATAR.md` |
| [Collection — symbols with no shadows](collection.html) | Collection texts, the ten works, ideas, how to write a collection | `brand/SYMBOLS-WITH-NO-SHADOWS.md`, `brand/COLLECTIONS.md` |
| [Launch calendar](../symbols-calendar/) | Weekly website + Instagram plan, ideas per work | `symbols-calendar/data.js` + `symbols-with-no-shadows/CALENDAR.md` |
| [Dictionary](../symbols-with-no-shadows/) | 78 terms behind the collection: dictionary, combine, provoke | `symbols-with-no-shadows/data/*.js` |
| [4D tesseract](../4d/tesseract.html) · [projections](../4d/projections.html) · [paint](../4d/paint.html) | 4D viewer and drawing tools | `4d/` |

## Alignment check

Use this list to keep the brand, the collection and the avatar saying the same
thing. Tick an item, or delete it, once it's settled.

### Open conflicts

- [ ] **The collection's title.** The brand docs say *Symbols without shadows*
  (`COLLECTIONS.md`). The dictionary, calendar and stories say *symbols with no
  shadows*. Pick one and use it everywhere.
- [ ] **Is there a hidden message or not?** The bio says *"Every piece hides a
  cryptic message"*. The collection thesis says *"The claim is not that meaning
  is hidden in them; it is that the apparatus which finds meaning cannot be
  switched off."* They can't both be true of the same work.
- [ ] **Daniel's 90s references.** The brand prism lists X-Files, Twin Peaks,
  Evangelion, NIN, Radiohead and The Mars Volta under Reflection. `AVATAR.md`
  moves them to *extra references*, and `symbols-with-no-shadows/DANIEL.md` says
  they are *not part of his avatar*. Decide whether the prism should follow the
  avatar.
- [ ] **Daniel's job.** `AVATAR.md` says *software company or an AI lab*, the
  prism says *AI lab*, and `DANIEL.md` says *software company*.
- [ ] **Avatar duplicated.** The definition lives in both `brand/AVATAR.md` and
  `symbols-with-no-shadows/DANIEL.md`. Keep one copy of the definition and link
  to it from the other.
- [ ] **Music with no work behind it.** NIN and Radiohead are named in the prism
  but have no dictionary terms. Battles, Don Caballero, toe and Covet are covered
  only by `math-rock`.
- [ ] **Sine Umbra premieres on 22 Dec, but its glyph isn't picked yet**
  (GLYPHS.md: Arago spot / dark fringes / light cone, recommendation S1).

### Checks for anything new

Run every new bio line, caption, work or page through these:

1. **Prism:** does it sound scientific and cryptic, with no decoration-speak?
   Does it carry the pink shirt / `∑ ∞!` signal where it's visual?
2. **Avatar:** would Daniel stop scrolling? Does it give him one idea he can
   explain to a guest, one reference from his own world, and one thing left
   unresolved?
3. **Collection:** does it fit one of the three mechanisms (no body / the light
   itself / already a shadow)? Do reels stay inside the five words: shadow,
   dimension, hidden code, simulation, parallel universe?
4. **Bio:** does it close by speaking to the seeker ("If you keep digging…")?
