# marylandsupreme.com

The website for **Maryland Supreme** (Mauricio Salatino) — a static site on
GitHub Pages, with artworks synced from the
[Etsy shop](https://www.etsy.com/shop/MSupShop).

No build tooling, no dependencies: Python 3 standard library and plain
HTML/CSS. Nothing to install.

The site is a portfolio, not a shop: no prices, no cart, no Etsy links and no
email address. Every inquiry goes to an Instagram DM
(`instagram_dm_url`, `https://ig.me/m/marylandsupreme`). Etsy is still where
the artworks' data comes from.

Pages: **Home** (hero with "DM me on Instagram" under the photo, "As seen in", one band per series),
one page per **series** in the menu, **About** (a portrait, the long bio and
the **Maryland Supreme early years** book). `/contact/` redirects to the
"Inquire on Instagram" band at the foot of About.
**`/signal/`** is the newsletter page, the one the Instagram bio should link
to. The other pages end with a coloured band above the footer: pink, linking to
`/signal/`, or coral, "Inquire on Instagram", on the pages about the work
(series, exhibitions, About). Its copy is in `band()` in `scripts/build.py`;
the signup page's is in `templates/partials/signup.html` (its after-signup
messages are in `signup_states.html`).
`/works/` is an unlisted archive of everything on Etsy: it is not in the menu
or the sitemap, and it is marked `noindex`.

### Home and About in `data/site.json`

| Key | Effect |
|---|---|
| `tagline` | The value line under your name. Keep it the same as on Instagram. |
| `theme` | The colours of the site: `dark` (the default), `light`, `pink`, `coral`, or a pastel: `pastel-pink`, `pastel-peach`, `pastel-yellow`, `pastel-mint`, `pastel-blue`, `pastel-lilac`. Each is a set of values for the colour tokens at the top of `static/style.css`. |
| `theme_preview` | `true` lets any page be seen in another theme by adding `?theme=light` (it stays on while the tab is open). For trying them out; leave it off on the live site. |
| `instagram_dm_url` | Where every inquiry button points. Falls back to `instagram_url`. |
| `newsletter_action` | Where the email signup posts: the Kit form `https://app.kit.com/forms/10400942/subscriptions` (`name="email_address"`, POST). In the Kit form's **Settings**, *General → Redirect to an external page* is `/signal/?thanks` and *Confirmation Email → After confirming redirect to* is `/signal/?confirmed`; `/signal/` shows a matching message for each and logs `newsletter_signup` / `newsletter_confirmed` in Analytics. Unset, the form sends nothing, thanks the visitor, points them to the Instagram DM and logs `newsletter_signup_intent`. |
| `home.name` / `home.proof` | Your name, and the text under the photo in the hero — a string, or a list of strings shown one per line. |
| `home.formula` / `about.formula` | The big heading of each page, one entry per line, in formula notation (see below). |
| `home.photo`, `about.photo` | `{"src", "alt", "width", "height"}`, with `src` relative to `static/`. |
| `press[]` | `{"name", "logo"}` for the "As seen in" row on the home page. |
| `about.book` | `{"id", "title", "intro", "pages", "cover_alt", "photos"}`: the book under the bio. `photos` (optional, `{"src", "alt", "width", "height"}` each) are pictures of the printed book, shown in place of its cover, side by side if there are two. `pages` is a folder under `static/` of page images (see below); `id` is the section's anchor (`/about/#early-years`). A collection takes the same `book` key, shown after the works (the Sabiduría Universal booklet). |

The photos live in `static/img/photos/`. To change one, add the file and update
`src`, `alt`, `width` and `height`.

### Headings as formulas

Big headings are drawn as formulas. They are written in `site.json` like this:

| Write | Get |
|---|---|
| `{word}` | the word in braces, in the sans |
| `(word)` | the word in parentheses, in the sans |
| `*word*` | the word in the sans, no brackets |
| `word^t`, `{word}^n` | a small symbol above: `t n x i ∞ ! ∑ + × = ≠ √ ∅` |
| `×` (or `∑ + = ≠ √ ∅ ∞`) with a space on each side | the symbol between words |

A collection takes `formula` for its title (`"Shapes^t × with no {shadows}"`).
It is optional: a title without one gets its last word in braces. Without the
notation it must still read exactly as the `title`; if it doesn't, the build
warns and uses the plain one.
Screen readers and search engines get the plain words.

### The look

Colours, spaces and type sizes are the variables at the top of
`static/style.css`, with the same names as in the Figma file. The symbols are in
`static/symbols.svg`. The turning pyramids on the home page are
`static/pyramids.js`, drawn from `data/hero-pyramids.json`: a settings file
saved by the pyramid simulator. Save another one over it to change them; the
build warns if it uses an effect the home page does not draw. The first
pyramid stands in the middle on its tip and the others go around it; how each
of those is turned is random on every visit. `CENTRE`, `SMALL`, `SPHERE` and `FILL`, at
the top of the script, set how large they are and how far apart.
Collections and Exhibitions have a single one behind the title, and About only
small ones that come out of the link in the `CORNER`. The colours of
all of them are `FILLS`, not the file's; only the home page adds black.
Fonts are served from `static/fonts/`: Tagesschrift (SIL
Open Font License, included) and General Sans (Fontshare's Free Font License).

### The book on the About page

The cover opens the book full screen, to read like a printed one: two pages
side by side, turning a page at a time (arrows, arrow keys, swipe, or a tap on
the left or right page), or one page at a time on a phone held upright. No
scrolling. Opening it is logged as a `book_open` event in Analytics.

The site never serves the PDF (50 MB+ is too much to make anyone download);
it shows each page as an image instead. To make them, or to update the book,
put the PDF in `static/pdfs/` (git-ignored, never published) and run, on a Mac:

```
rm -rf static/img/books/ms-catalog
swift tools/pdf-pages.swift static/pdfs/MS-Catalog-v9.pdf static/img/books/ms-catalog 1200 0.72
```

(The Sabiduría booklet: `UniversalUnderstandings-v1-12-oct2025.pdf` into
`static/img/books/sabiduria-universal`.) That writes `001.jpg`, `002.jpg`, … cut to the printed page (no crop marks),
1200 px tall. Commit the folder. Page 1 is the cover, and even pages sit on the
left, as in print.

---

## Adding a new piece

1. List it on Etsy as normal.
2. Go to **[Actions → Sync Etsy and publish](../../actions/workflows/sync-and-publish.yml)**
   → **Run workflow**. (Works from a phone.)
3. It appears on the site in a couple of minutes.

If you forget, the sync also runs by itself every morning.

**Write listing descriptions like this** and each label becomes a row in the
spec table on the artwork page:

```
Title: FIX
Description: The weekend is over and you need to start fixing your life.
Type: hand drawn original
Size: A3 (29.7 x 42.0 cm)
Framed: Recycled Frame
```

You can invent new labels — `Edition:`, `Paper:`, `Year:` — and they show up
automatically. A description with no labels at all still works; it's used as
plain text.

## Collections

A collection is a named set of pieces with its own page, its own banner and its
own link in the menu — a book, a series, anything that belongs together.

**To put a piece in one**, add a line to the Etsy listing:

```
Collection: Sabiduría Universal
```

That's the whole job from your side. Accents, capitals and extra spaces don't
matter: `collection: sabiduria universal` finds the same set.

**To create the collection itself**, use the helper — it copies the template
into `data/site.json` for you:

```
python3 scripts/collection.py new "Asian questions"   # add one, switched off
python3 scripts/collection.py list                    # what's there, on or off
python3 scripts/collection.py on asian-questions      # publish it
python3 scripts/collection.py off asian-questions     # take it down again
```

`new` starts from the **collection template**, modelled on *Shapes with no
shadows* and *Sabiduría Universal*:

- `data/collection-template.json` — the `site.json` entry, with every field
  and `TODO` prompts for the words.
- `content/collections/_template.txt` — the statement, following the brand's
  collection structure (hook and question, process, close).
- a placeholder banner (`static/img/collections/<slug>.svg`) and first work
  (`static/img/placeholders/<slug>-01.svg`).

Fill in the `TODO`s, swap in the real images, then switch it on. A collection
that is on but still has `TODO` text makes the build print a warning.

**On and off.** Every collection has `"enabled": true` or `false` in
`site.json` (left out means on), so you can also flip it by hand, even from the
GitHub web editor. Off means it is nowhere on the site: no page, no menu entry,
no home band, no sitemap entry. Etsy pieces tagged with it stay in the
`/works/` archive and their pages don't mention it. Everything else stays in
`site.json` and the files, ready for the next time you switch it on.

Or add an entry to `data/site.json` by hand:

```json
"collections": [
  {
    "slug": "sabiduria-universal",
    "title": "Sabiduría Universal",
    "enabled": true,
    "in_nav": true,
    "on_home": true,
    "intro": "A 2024 book of drawings.",
    "banner": "img/collections/sabiduria-universal.jpg",
    "banner_alt": "",
    "banner_width": 1600,
    "banner_height": 1067
  }
]
```

| Field | Effect |
|---|---|
| `slug` | The URL: `/collections/<slug>/`. Lowercase words joined by `-`. |
| `title` | The heading. **Also matched against the Etsy label**, so typing either the title or the slug on a listing works. |
| `enabled` | `true` or `false` (no quotes). Off hides the collection everywhere; see above. Defaults to `true`. |
| `in_nav` / `on_home` | List it on the **Collections** page (`/collections/`) / give it a band on the home page. The menu has a single **Collections** entry, shown when any collection is `in_nav`. |
| `intro` | One or two sentences under the title, on its page and on the home page. |
| `foreword_by` / `foreword_role` | Who wrote the statement, and the line after their name. Leave out for your own words — no byline is shown. Only used if the collection has a statement file — see below. |
| `banner` | The image, relative to `static/` — **no leading slash**. |
| `banner_alt` | Alt text. Leave empty if the banner is decorative. |
| `placeholder_works` | `[{"title", "subtitle", "image", "dimensions", "story", "quote"}]`: stand-in works shown while no Etsy listing belongs to the collection. Once a real member is listed, the stand-ins disappear, but their texts carry over to the listed piece with the same title. |
| `works` | `[{"title", "subtitle", "dimensions", "story", "quote"}]`: the modal texts for pieces listed on Etsy, matched to the listing by **title** (accents and capitals don't matter), so relisting a piece keeps its texts. A title that matches nothing makes the build warn. **A piece that isn't on Etsy** gets an `image` (`{"src", "alt", "width", "height"}`, under `static/`) and is shown anyway, after the listed pieces, until a listing with its title appears (the Sabiduría macro ring, in `static/img/collections/sabiduria-universal/`). |
| `sections` | Optional, not in the template: `[{"id", "title", "subtitle", "intro"}]` splits the works into headed groups, in this order; a `works` entry joins one with `"section": "<id>"`, and listed pieces with no `works` entry follow the last section without a heading. Sabiduría Universal uses it for its three rings. |
| `landscape_first` | Optional, `true` or `false` (default): within each group, landscape pieces come before portraits, so a row holds one shape. |

**Every work opens the same modal**, whatever the collection: a large image,
the title, `subtitle` (the translation), `dimensions` (written like
`A1 · 59.4 × 84.1 cm`), `story` (one string per paragraph) and, optionally,
`quote`, the lyric chosen for the piece:
`{"lines": [...], "artist", "song", "album", "year"}`. *Shapes with no shadows*
is the model. A work with no `story` or `dimensions` has no modal.

**To add a statement**, put the text in `content/collections/<slug>.txt`, one
blank line between paragraphs, same as `content/about.txt`. Both accept
`[words](url)` for a link. A collection with no such file shows nothing, so
this is opt-in.

Collections are laid out the way a gallery hangs a series (modelled on
[rudymeyer.com](https://rudymeyer.com)). The page is a large uppercase title
and the intro, then the banner full width, then the statement set open and
centred, then the works. Each work has a wall-label caption: title and its
`subtitle` (or, with no texts, the listing's `Type` and `Size`), plus "(sold)"
when it's gone. A tap opens the work's modal rather than its own page,
and each image is shown whole (never cropped) so phones see the full piece. The
only way onward is a single **Inquire on Instagram** button under the series.
On the home page, each `on_home` collection gets its own band: title, intro
and a **Browse the series** button beside up to four of its pieces (or its
placeholder works). A collection with fewer than two pieces shows its banner
there instead. The Collections page shows the same band for each `in_nav`
collection. Collections appear in the order they are listed in `site.json`.

The banner is the one image that doesn't come from Etsy: put the file in
`static/img/collections/` and commit it. Everything in the grid below it is the
usual Etsy photo. Members also stay in the `/works/` archive.

**To link an outside write-up**, add a `spotlight` block to the collection. It
renders after the works, followed by the collection's `book` if it has one,
just above the "Interested in a piece" line:

```json
"spotlight": {
  "url": "https://www.theholyart.com/journal/sebastian-andia-mauricio-salatino",
  "source": "The Holy Art",
  "logo": "img/press/the-holy-art.png",
  "kicker": "Artist spotlight",
  "title": "Sebastián Andía & Mauricio Salatino",
  "note": "A ten-question interview about the series.",
  "label": "Read the interview",
  "image": "img/press/sabiduria-universal-spotlight.jpg",
  "image_alt": "The two of them talking, drawings spread across the floor."
}
```

`url` is required and must be `http(s)`; everything else is optional, and
`image` / `logo` follow the same no-leading-slash rule as `banner`. `kicker`
is the small heading above the card (default "Artist spotlight"). The card is
shaped like a home-page teaser — framed image, words beneath — and is capped
at one teaser's width: it points somewhere else, so it shouldn't outweigh the
work. Crop `image` to 3:2 before committing it; the frame crops to that ratio
anyway, so a tall photo just ships pixels nobody sees.

The publication's name is set in **text** beside its logo, so the credit still
reads if the logo fails to load — which is why the logo itself is marked
decorative.

> The logo is somebody else's trademark. Using it to credit them while linking
> to their piece about you is ordinary practice, but it is their mark, not
> yours: don't restyle it, and drop it if they ask.

A listing whose `Collection:` doesn't match anything in `site.json` is left
exactly as it is, with `Collection` shown as an ordinary row in its spec table,
and the build prints a warning naming the piece. Nothing is lost to a typo.

## Exhibitions and events

A show has a date, a place and a poster — and, once it has happened, photos.
Each one gets a page at `/exhibitions/<slug>/`, a row on `/exhibitions/`, and
moves itself from **Next** to **Now** to **Past** on its own as the dates pass.

**To announce a show**, add an entry to `data/site.json`:

```json
"exhibitions": [
  {
    "slug": "sabiduria-universal-2026",
    "title": "Sabiduría Universal",
    "date": "2026-11-10",
    "time": "5:30 to 9:00pm",
    "place": "Argentinian Residency",
    "address": "49 Belgrave Square, London SW1X 8QZ",
    "in_nav": true,
    "on_home": true,
    "intro": "An evening of drawings by Maryland Supreme & Sebastián Andía.",
    "collection": "sabiduria-universal",
    "poster": "img/exhibitions/sabiduria-universal-2026.jpg",
    "poster_alt": "",
    "poster_width": 1280,
    "poster_height": 1600
  }
]
```

| Field | Effect |
|---|---|
| `slug` | The URL: `/exhibitions/<slug>/`, and the name of the photo folder. Lowercase words joined by `-`. |
| `date` | **Always `YYYY-MM-DD`.** Anything else stops the build rather than guessing: `10/11` is read two different ways either side of the Atlantic. |
| `end_date` | Optional, for a run rather than one evening. Renders as `10–14 November 2026`, and the show stays upcoming until the last day is over. |
| `time` / `place` / `address` | The three lines under the date. All optional. |
| `in_nav` | Adds **Exhibitions** to the menu. One entry however many shows there are — they share the index. |
| `on_home` | Puts the poster on the home page, **only while the show is still ahead**. It takes itself down the day after. |
| `collection` | Slug of a collection → a "See the collection" link. A show is often a collection hung on a wall. |
| `rsvp_url` | Ticket or booking link (Eventbrite, a form, anything) → an **RSVP** button with a line above it. Must be `http(s)`, and it **disappears by itself once the show is past**. |
| `rsvp_label` / `rsvp_note` | Override the button text and the line above it. Default: `RSVP` and "Reserve your spot here." |
| `poster` | The image, relative to `static/` — no leading slash, same rule as a collection banner. Portrait works best; it is never cropped. |
| `poster_alt` | Alt text. Leave empty if the poster is decorative. |
| `date_label` | Overrides the written-out date, for something the fields can't say ("Every Thursday in June"). |
| `teaser_photo` | File name of the photo shown beside the poster on `/exhibitions/`. Default: the first one. |
| `lead_photos` | File names of the three photos that open the show's page, in order. Default: the first three. Until there are photos, the poster opens it. |
| `photo_credit` / `photo_credit_url` | "Photos by …" above the show's photos, linked when a URL (`http(s)`) is given. |

The date is the only field that can stop a build, and deliberately so — a show
is a thing people travel to.

> **When you copy a ticket link out of your browser**, strip any `_gl=...`
> parameter before pasting it here. That is a Google Analytics cross-domain
> blob carrying *your own* client ID from the session you copied it in — it
> expires in minutes, and published it would hand every visitor your ID on the
> way to the ticket page. A genuine affiliate tag like `aff=oddtdtcreator` is
> fine and worth keeping.

**To add the photos afterwards**, put them in a folder named after the slug and
commit:

```
static/img/exhibitions/sabiduria-universal-2026/01-opening.jpg
static/img/exhibitions/sabiduria-universal-2026/02-wall.jpg
```

That's the whole job — no JSON to edit, so it works from a phone the same way
artwork photos do. Filename order is the running order, so number them.
Anything that isn't an image is ignored. Until the folder exists the page says
photos will follow, so there is nothing to set up in advance.

A smaller copy with the same name in a `thumbs/` subfolder is shown in the grid
instead, and the link still opens the full photo — worth it for a long set
(the London show has 173: 1024 px photos, 640 px thumbs, both downloaded from
the photographer's Pixieset gallery).

Alt text for them is optional, under `photo_alt` on the show:

```json
"photo_alt": { "01-opening.jpg": "The room filling up before the talk." }
```

A photo not listed there is treated as decorative — a made-up description is
worse than none.

**To add a note about the show**, put the text in
`content/exhibitions/<slug>.txt`, the same way as a collection statement. It
appears between the poster and the photos as a collapsible panel.

## Photos: the gallery

Etsy's RSS feed carries **only the first photo** of each listing. The other
image URLs cannot be guessed — each ends in a required per-image suffix
(`..._1rfk.jpg`) with no derivable pattern — and Etsy's listing pages are
behind DataDome, so no server can read them. Verified: plain HTTP, headless
Chrome (with and without anti-automation flags), the mobile site, the apex
domain and oEmbed all return 403 or 404. The shop RSS feed is the only open
surface.

Your own browser, however, is never blocked. So the photos are captured there,
once per artwork, and committed.

**Set up once:** open [`/tools/`](https://salaboy.github.io/msup/tools/) on the
site and drag the **MSup: grab photos** button to your bookmarks bar.

**For each new artwork:**

1. Open the listing on Etsy and click through the photos so they load.
2. Click **MSup: grab photos** — it downloads a file already named after the
   listing, e.g. `4565863595.json`.
3. Move that file into `data/images/`. On GitHub: open the `data/images` folder
   → **Add file → Upload files** → drag it in from Downloads → commit.
   No renaming needed.

(If a browser blocks the download it copies the same text to the clipboard
instead, and tells you the filename to use.)

That's it — committing the file rebuilds and publishes the gallery on its own.
A listing with no file falls back to the single RSS photo, so nothing breaks if
you skip this.

`data/images/` is yours — the sync reads it and never writes to it. The first
entry is the cover shown in the grid; reorder to change it. Full-resolution
URLs are fine: the build serves downsized variants in the grid and keeps the
original for "view full size".

<sub>If Etsy ever grants you an API key, set `ETSY_API_KEY` as a repo secret and
the sync will pull galleries automatically — captured files still win.</sub>

## Analytics

Google Analytics 4 is wired in but **off until you add your ID**. Put your
measurement ID in `data/site.json`:

```json
"google_analytics": "G-XXXXXXXXXX"
```

Find it in GA under **Admin → Data streams → your web stream → Measurement ID**.
Commit, and the tag goes onto every page including the 404. Leave it empty and
no tracking code is emitted at all.

> **Note:** this loads Google's tag immediately, which sets cookies before the
> visitor has agreed to anything. That's the common setup, but it isn't strictly
> compliant with UK/EU cookie rules. If you ever want to fix that, the options
> are a consent banner or a cookieless counter — ask and I'll switch it over.

## When something sells

**Nothing to do**, as long as the sync is running with `--use-api`. Etsy is the
source of truth: the API lists every active listing, so a piece that is gone
from Etsy is gone from the site — it leaves the `/works/` archive, the home
page and its collection on the next sync.

Its own page at `/works/<slug>/` stays live and reads **Sold**, so links you
have shared, Instagram posts and search results keep working instead of 404ing.
The record and the captured gallery are kept too, so if you relist the piece it
comes straight back.

**Without `--use-api` the sync will not mark anything sold.** The RSS feed
returns a rolling window of only ~10 listings, not the inventory, so a missing
listing means nothing: in November 2026 that put 31 of 41 works in the Sold
section while they were still for sale. The RSS path now only adds and updates,
and reports what it could not see. If you ever need to mark a sale by hand, set
`status_override` to `"sold"`.

### If a listing id changes

Etsy mints a **new listing id** when a piece is relisted, which otherwise looks
like one sale plus one brand-new work. The sync pairs the two by title and
follows the piece across: the captured gallery in `data/images/<id>.json` is
renamed to the new id, and the curation, the `first_seen` date and the grid
position all move with it. The old record is kept and marked `superseded_by`,
so its URL still resolves.

It only does this when the pairing is unambiguous — one departed listing and
exactly one live listing sharing a title. If **both** ids are still active on
Etsy they are two real listings, not a relist, and both stay.



## Editing a piece by hand

Everything under `curation` in `data/works.json` is yours — **the sync never
overwrites it**. Everything under `etsy` and `sync` is machine-owned and will
be replaced on the next run.

| Field | Effect |
|---|---|
| `featured` | Show on the home page. If nothing is featured, all available work shows. |
| `order` | Manual position. Lower first; unset sorts after those that are set. |
| `hidden` | Hide from the site entirely, without deleting the record. |
| `title_override` | Use a different title than Etsy's (Etsy titles are SEO-shaped). |
| `alt` | Hand-written alt text. Always better than the generated one. |
| `status_override` | Force `"sold"` or `"available"` — e.g. sold at a show before delisting. |
| `image_override` | Use one image from `static/` instead of the Etsy gallery. |
| `year`, `tags`, `notes` | Metadata. `notes` is not published. |

Edit it directly on GitHub and the site rebuilds on save.

---

## Working locally

```sh
python3 scripts/serve.py                 # build + preview at localhost:8000/msup/
python3 scripts/sync_etsy.py --dry-run   # show what a sync would change
python3 scripts/build.py                 # build into _site/
python3 -m unittest discover -s tests    # 157 tests, no network needed
```

`_site/` is generated and gitignored — never edit it. The only file the sync
robot ever commits is `data/works.json`, so its history reads as a log of what
was listed and what sold.

## How it fits together

```
Etsy API ─────────┐   (full active inventory — listings, prices, sold)
                  ├─▶ sync_etsy.py ──▶ data/works.json ──▶ build.py ──▶ _site/ ──▶ Pages
data/images/*.json┘      (upsert)     (source of truth)   (templates/)
 (photos, captured
  in your browser)
```

| File | Role |
|---|---|
| `scripts/msuplib.py` | Feed parsing, API images, merge rules, srcset. All the logic worth testing. |
| `scripts/sync_etsy.py` | Etsy → `works.json`. Never deletes a record; only marks sold from a complete inventory. |
| `scripts/build.py` | `works.json` + `templates/` → `_site/`. |
| `tools/grab-photos.js` | The bookmarklet source, compiled into `/tools/` at build time. |
| `data/images/` | Captured galleries, one file per listing. Yours to edit. Applied by both the sync and the build, so committing one is enough. |
| `data/site.json` | Titles, URLs, nav, collections, exhibitions, analytics ID. |
| `content/*.txt` | The About bio, as plain text. |
| `static/img/exhibitions/` | A poster per show, plus a folder of photos per show. Yours to edit; see the note in that folder. |

### Why the site is built this way

A few decisions that look odd until you know the reason:

- **RSS for listings, the browser for photos.** RSS needs no key and no
  scraping, so the daily sync keeps working unattended. Only the photos need a
  human, and only once per artwork.
- **No server-side scraping.** Even if a bypass worked today, the sync runs on
  GitHub Actions datacenter IPs — the most heavily scrutinised kind — so it
  would break silently and leave empty galleries.
- **The sync never infers a sale from absence unless the source is complete.**
  The shop RSS feed is a ~10-item window, so "not in the feed" means almost
  nothing, and marking those sold emptied the shop front once already. The v3
  API lists every active listing and *can* answer the question, so `--use-api`
  implies `--complete-inventory`. Even then the run is capped by `--max-sold`
  (default 3): a truncated response looks exactly like a sold-out shop, so a
  bigger drop is refused outright rather than written.
- **A short read is a hard failure, never a partial write.** The API paginates;
  the sync follows it to the end and checks the arrival count against the
  `count` Etsy declares. A half-read inventory is indistinguishable from a shop
  that sold out overnight, so it raises instead of proceeding.
- **Gallery files are renamed only after `works.json` is safely written.** The
  reverse order could rename a capture for a write that then failed, stranding
  it on an id nothing refers to.
- **The sync refuses to write when the source comes back empty** (exit code 3).
  Nothing would be marked sold on the RSS path now, but an empty response still
  means a bot challenge or a renamed shop, so it fails loudly instead of passing
  as a quiet no-op. Override with `--allow-empty` if the shop really is empty.


- **Images are hotlinked from Etsy**, not copied into the repo. Cheap and
  simple, with the caveat below.
- **The gallery uses no JavaScript.** Photo selection is a hidden radio per
  image plus `:has()` in CSS, which gives keyboard and screen-reader support
  from native radio semantics. Where `:has()` is unsupported the first photo
  stays visible.
- **Sync, build and deploy are one workflow.** Commits made by Actions don't
  trigger other workflows, so a "sync commits → push triggers deploy" split
  would silently never publish.
- **The gallery is never ordered by Etsy's `pubDate`**, which is the *renewal*
  date. Sorting by it would reshuffle the grid every time a listing renews.
- **A collection is declared on Etsy, designed in the repo.** Which pieces
  belong changes often and must be doable from a phone, so it lives in the
  listing; the banner, blurb and URL are design decisions, so they live in
  `site.json`. The slug derived from the Etsy label is only ever a lookup key —
  every path and link is built from the configured slug, so no text typed into
  a listing can reach the filesystem.
- **A show's photos are a folder, not a list.** Photos arrive in a batch the
  week after a show, usually off a phone, and "Add file → Upload files" on
  GitHub is then the whole job. Filename order is the running order, which is
  all the control a dozen photos need.
- **"Today" is passed into the build, not read inside it.** Whether a show is
  upcoming or past is the one thing on this site that changes with nobody
  editing a file. Making it an argument keeps the rendered site a pure function
  of its inputs, so the rollover is covered by a test instead of by waiting for
  November. A daily rebuild in `deploy.yml` is what publishes it.

### Known limitations

- **Photos need a manual capture per artwork.** See above — though `--use-api`
  now pulls the full gallery for each listing, so a capture is only needed when
  you want a different set or a different order.
- **Hotlinked images depend on Etsy.** Photos of sold or deactivated listings
  usually keep serving for years; photos of *deleted* listings eventually 404,
  and a broken image falls back to a placeholder. For a guaranteed archive, run
  the sync with `--archive-images`: it saves a copy of a piece's main photo at
  the moment it sells (a handful of files a year). Off by default.
- **A gallery is capped at 12 photos**, matching the CSS rules in `style.css`.
  Raise `MAX_GALLERY` in `build.py` and extend those rules together.

## Still to do

- [ ] Enable Pages: **Settings → Pages → Source: GitHub Actions**
- [ ] Install the bookmarklet and capture the photos for FIX
- [ ] Verify the live site at `https://salaboy.github.io/msup/`
- [ ] Point `marylandsupreme.com` at Pages, then cancel Big Cartel
- [ ] Optional: backfill older Big Cartel work as `source: "manual"` records
      (the schema already supports it and the sync leaves them alone)

> **Before cancelling Big Cartel**, mirror the old site — those images and
> descriptions don't exist anywhere else:
> `wget --mirror --page-requisites --convert-links https://www.marylandsupreme.com/`
