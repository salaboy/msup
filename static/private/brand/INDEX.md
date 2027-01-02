# Private pages

Working pages for Maryland Supreme. Unlisted and noindex, so anyone with a link
can read them, but search engines won't list them. Each brand page renders from a
markdown file in `brand/`. Edit the file, push to `main`, and the page updates.

## Brand

| Page | What it's for | Edit |
|---|---|---|
| [Bio](bio.html) | Long bio, website short bio, Instagram bio, brand prism | `brand/BIO.md`, `brand/BRAND-PRISM.md` |
| [Avatar](avatar.html) | Daniel: who every caption and work is for, plus extra references | `brand/AVATAR.md` |
| [Records](records.html) | Daniel's record shelf: every record, artist tracklists, lyric matches | `brand/RECORDS.md` |
| [Alignment](alignment.html) | Open conflicts between brand, collection and avatar, checks for new copy, pending website changes | `brand/ALIGNMENT.md`, `brand/WEBSITE.md` |
| [Progress](progress.html) | ABL course checklist: gaps for the website, the collection and Daniel, with what's done | `brand/PROGRESS.md` |
| [Merch](merch.html) | T-shirt, hoodie and sticker mock-ups with the `∑ ∞!` mark and the full logo, what other artists do, print notes | `brand/MERCH.md`, `scripts/build-merch-mockups.js` |
| [Merch editor](merch-editor.html) | Design your own tee, hoodie or sticker: move and resize the logo, change colours, download a mock-up or a print file | `brand/merch-editor.html`, `brand/web/merch-editor.js` |
| [Portfolio](../portfolio/) | Profile page for the MA Fine Art applications (Royal Academy Schools, City & Guilds, Central Saint Martins): statement, booklets, works, exhibitions and CV | `portfolio/index.html` |

## Collections

### shapes with no shadows

| Page | What it's for | Edit |
|---|---|---|
| [Collection](collection.html) | Collection idea, texts, and the works. Each work page has its live image, story, sources, structure and checklist | `brand/SHAPES-WITH-NO-SHADOWS.md`, `brand/works/` |
| [Making calendar](../symbols-calendar/) | One *shapes with no shadows* work a month, documented as it is made: daily ≤30-min Instagram, research and ABL items | `symbols-calendar/data.js` + `symbols-with-no-shadows/CALENDAR.md` |
| [Dictionary](../symbols-with-no-shadows/) | The live collection description, Reels recommendations, and 78 terms behind the old *symbols with no shadows* concept: dictionary, combine, provoke | `symbols-with-no-shadows/data/*.js` |

## Others

Experiments. Not part of the brand or any collection.

### Geometry

| Page | What it's for | Edit |
|---|---|---|
| [4D tesseract](../4d/tesseract.html) · [projections](../4d/projections.html) · [paint](../4d/paint.html) | 4D viewer and drawing tools | `4d/` |
| [Glitch pyramids](../pyramids/) | 3D pyramid editor: a colour per plane, move each plane on its own, geometry and pixel glitches, PNG export | `pyramids/index.html` |
| [Live visuals](../pyramids/visuals.html) | MIDI visuals for live sets: OP-XY clock, notes and CCs (plus a TP-7 as a controller) drive pyramid scenes, glitches and generated formulas. Needs Chrome or Edge; settings with ⚙ or H, D for a demo | `pyramids/visuals.html` |
| [Formulas](../formulas/) | Formula generator with the brand's mathematical symbols, always at their original size: random or typed, SVG and PNG export | `formulas/index.html` |
| [Frame configurator](../frames/) | Acrylic picture frame (MSUP frames): drawing size, A4/A5/A6 middle panel, screws, LED opening, hanging keyholes, saved configurations, laser-cut SVG export | `frames/index.html` (copy of `msup-frames` `web/index.html`) |
