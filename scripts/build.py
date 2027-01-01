#!/usr/bin/env python3
"""Render the static site from data/works.json and templates/ into _site/.

Two rules shape most of the code here:

1. Internal links and assets are DEPTH-RELATIVE, computed per page from its
   output path. A relative-linked site is correct at both /msup/ and / with no
   rebuild, so the custom-domain cutover cannot leave every page 404ing.
   `base_url` is used only where an absolute URL is required — canonical, og:,
   sitemap, JSON-LD. 404.html is the sole exception (see below).

2. Every value entering a template is escaped in one place. All artwork text is
   third-party-authored via Etsy, so nothing reaches the output unescaped
   unless its placeholder is named *_html and was produced by this file.
"""

import argparse
import datetime
import functools
import html
import json
import os
import random
import re
import shutil
import sys
import urllib.parse
from string import Template
from xml.sax.saxutils import escape as xml_escape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import msuplib as m  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATES = os.path.join(ROOT, "templates")
CONTENT = os.path.join(ROOT, "content")
HERO_PYRAMIDS = os.path.join(ROOT, "data", "hero-pyramids.json")
STATIC = os.path.join(ROOT, "static")
DEFAULT_OUT = os.path.join(ROOT, "_site")
IMAGES_DIR = os.path.join(ROOT, "data", "images")

# Gallery selection is CSS-only (radio + :has()), and style.css carries one
# rule per index. Keep these in step.
MAX_GALLERY = 12

# Notes left in static/ for whoever is adding files — instructions to a human,
# not site content, so they are not copied into the build and never get a URL.
# .DS_Store is here for the same reason it is in .gitignore. pdfs/ holds the
# source PDFs for the books (see tools/pdf-pages.swift): too heavy to publish,
# the site shows their pages as images instead.
STATIC_SKIP = ("README.txt", ".DS_Store", "pdfs")


def esc(value):
    """The only escaping entry point. quote=True is explicit, not incidental —
    these values land in attributes as often as in text."""
    return html.escape("" if value is None else str(value), quote=True)


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def template(name):
    return Template(read(os.path.join(TEMPLATES, name)))


def paragraphs(text):
    """content/*.txt -> escaped <p> blocks. No Markdown, no HTML in content."""
    blocks = [b.strip() for b in text.split("\n\n") if b.strip()]
    return "\n".join("<p>%s</p>" % esc(b.replace("\n", " ")) for b in blocks)


def rel_prefix(out_path):
    """'works/4565-fix/index.html' -> '../../' ; 'index.html' -> ''."""
    return "../" * out_path.count("/")


def symbol(name, rel, cls):
    """One symbol from the sprite. It takes the colour of the text around it."""
    box = "0 0 17 53" if name.startswith(("brace", "parenthesis")) else "0 0 15 15"
    return ('<svg class="%s" viewBox="%s" focusable="false"><use href="%ssymbols.svg#%s"></use></svg>'
            % (cls, box, esc(rel), name))


def formula_html(source, rel):
    """Draw formula notation as HTML:

        {word}   braces, sans          word^t   exponent (t n x i ∞ ! …)
        (word)   parentheses, sans     ×        a symbol, when it stands alone
        *word*   sans, no brackets     anything else is serif

    An exponent that is not one of FORMULA_SYMBOLS is refused by name.
    """
    def exponent(char):
        if not char:
            return ""
        if char not in FORMULA_SYMBOLS:
            raise ValueError("formula %r: no symbol for exponent %r — use one of %s"
                             % (source, char, " ".join(FORMULA_SYMBOLS)))
        return symbol(FORMULA_SYMBOLS[char], rel, "f-exp")

    out, at = [], 0
    for match in FORMULA_RE.finditer(source):
        out.append(esc(source[at:match.start()]))
        at = match.end()
        got = match.groupdict()
        if got["sans"]:
            out.append('<span class="f-sans">%s</span>' % esc(got["sans"]))
        elif got["symbol"]:
            out.append(symbol(FORMULA_SYMBOLS[got["symbol"]], rel, "f-symbol"))
        elif got["word"]:
            out.append('<span class="f-group">%s%s</span>'
                       % (esc(got["word"]), exponent(got["word_exp"])))
        else:
            kind, name = ("brace", "brace") if got["brace"] else ("paren", "parenthesis")
            out.append('<span class="f-group">%s<span class="f-sans">%s</span>%s%s</span>' % (
                symbol(name + "-left", rel, "f-bracket"), esc(got[kind]),
                symbol(name + "-right", rel, "f-bracket"), exponent(got[kind + "_exp"])))
    out.append(esc(source[at:]))
    return "".join(out)


def formula(lines, rel, size, text=None):
    """A formula with its plain reading beside it. The drawing is hidden from
    assistive tech and the words are read instead, so a heading never comes
    out as "Shapes t times with no shadows"."""
    if isinstance(lines, str):
        lines = [lines]
    text = text or " ".join(formula_text(line) for line in lines)
    return ('<span class="sr-only">%s</span><span class="formula formula-%s" aria-hidden="true">%s</span>'
            % (esc(text), size, "".join(
                '<span class="f-line">%s</span>' % formula_html(line, rel) for line in lines)))


def numbered_words(text):
    """Plain text as HTML with each word in a span that knows how far along
    it is, 0 to 1, so the stylesheet can bring them in one after another.
    `[words](url)` becomes a link around those words."""
    parts = re.split(r"\[([^\]]+)\]\(([^)\s]+)\)", text)
    words = []  # [word, href or None, glued to the previous word]
    for i in range(0, len(parts), 3):
        for j, w in enumerate(parts[i].split()):
            words.append([w, None, j == 0 and i > 0 and not parts[i][:1].isspace()])
        if i + 2 < len(parts):
            words += [[w, parts[i + 2], False] for w in parts[i + 1].split()]
    last = max(1, len(words) - 1)
    out = ""
    for i, (word, href, glued) in enumerate(words):
        span = '<span class="word" style="--at:%.3g">%s</span>' % (i / last, esc(word))
        if href and (i == 0 or words[i - 1][1] != href):
            span = '<a href="%s">%s' % (esc(href), span)
        if href and (i == len(words) - 1 or words[i + 1][1] != href):
            span += "</a>"
        out += span if glued or not out else " " + span
    return out


def numbered_paragraphs(text):
    """paragraphs(), with the words of each numbered on their own."""
    return "\n".join("<p>%s</p>" % numbered_words(p)
                     for p in re.split(r"\n\s*\n", text) if p.strip())


def in_steps(formula_markup):
    """A drawn formula with every piece told when it comes in: the words as
    they are read, then the symbols around them. The beat between two pieces is
    uneven, a quarter to nearly three steps, but seeded, so a build is always the same."""
    def wrap(match):
        return "".join('<span class="f-word">%s</span>' % part if part.strip() else part
                       for part in re.split(r"(\s+)", match.group()))

    # Only the drawing: the plain reading before it stays one piece of text.
    head, drawing = formula_markup.split('aria-hidden="true">', 1)
    # Loose text is serif words; those in the sans already have their span.
    drawing = re.sub(r'<span class="f-sans">[^<]*</span>|(?<=>)[^<]+',
                     lambda m: m.group() if m.group().startswith("<") else wrap(m), drawing)
    beat = random.Random(drawing)
    at = 0.0

    def timed(match):
        nonlocal at
        tag, now = match.group(), at
        at += 0.25 + 2.5 * beat.random() ** 2  # mostly short, now and then a pause
        return '%s style="--step:%.2f"%s' % (tag.rstrip(), now, " " if tag.endswith(" ") else "")

    for piece in (r'<span class="f-(?:word|sans)"', r"<svg "):
        drawing = re.sub(piece, timed, drawing)
    return head + 'aria-hidden="true">' + drawing


def json_ld(obj):
    """Serialise JSON-LD for embedding in a <script> block.

    HTML-escaping inside <script> is wrong and would corrupt the JSON, so the
    three characters that could break out of the element are \\u-escaped
    instead. This is a classic source of subtly broken structured data.
    """
    blob = json.dumps(obj, ensure_ascii=False)
    return blob.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def bookmarklet(path):
    """Turn tools/grab-photos.js into a javascript: URL.

    No minifier: comments are stripped and the rest is percent-encoded with
    newlines intact, which keeps `//` comments harmless and avoids the risk of
    a hand-rolled minifier mangling a regex. Only block comments that start a
    line are removed, so `/*` inside a string or regex is never touched.
    """
    out, skipping = [], False
    for line in read(path).splitlines():
        stripped = line.strip()
        if skipping:
            if "*/" in stripped:
                skipping = False
            continue
        if stripped.startswith("/*"):
            if "*/" not in stripped:
                skipping = True
            continue
        if stripped.startswith("//") or not stripped:
            continue
        out.append(stripped)
    return "javascript:" + urllib.parse.quote("\n".join(out), safe="")


GA_ID_RE = re.compile(r"^G-[A-Z0-9]{4,20}$", re.I)

# A collection slug becomes a directory name and a URL path, so it is validated
# rather than escaped — see collections() for why that distinction matters.
COLLECTION_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

# The spec rows a collection-page caption shows, in order — medium, then size,
# the way a gallery wall label reads. Keys are Etsy labels, lowercased.
SPEC_LINES = ("type", "size")

# How many works a home-page series teaser shows beside its words.
TEASER_TILES = 2

# Headings are drawn as formulas: the words in the serif, one or two of them
# in brackets in the sans, and small symbols between and above them. The
# symbols live in static/symbols.svg, exported from the Figma components.
# This maps what is typed in site.json to a symbol's id there.
FORMULA_SYMBOLS = {
    "∑": "sum", "+": "plus", "×": "times", "=": "equal", "≠": "not-equal",
    "√": "root", "∅": "empty-set", "!": "factorial", "∞": "infinity",
    "x": "x", "i": "i", "t": "t", "n": "n",
}
FORMULA_RE = re.compile(
    r"\*(?P<sans>[^*]+)\*"
    r"|\{(?P<brace>[^{}]+)\}(?:\^(?P<brace_exp>\S))?"
    r"|\((?P<paren>[^()]+)\)(?:\^(?P<paren_exp>\S))?"
    r"|(?P<word>[^\s*{}()^]+)\^(?P<word_exp>\S)"
    r"|(?<!\S)(?P<symbol>[∑+×=≠√∅∞])(?!\S)"
)


def formula_text(source):
    """What a formula says once its notation is taken away: the text a screen
    reader gets, and what has to match the title it stands for."""
    def words(match):
        return next((match.group(k) for k in ("sans", "brace", "paren", "word")
                     if match.group(k)), "")
    return " ".join(FORMULA_RE.sub(words, source).split())


def auto_formula(title):
    """The formula of a title nobody wrote one for: its last word in braces."""
    head, _, last = title.strip().rpartition(" ")
    # A title that already uses the notation's characters is left as it is.
    if not last or re.search(r"[*{}()^]", title):
        return title
    return ("%s {%s}" % (head, last)).strip()


def capitalise(text):
    """First letter up, the rest untouched: 'hand drawn original' reads as a
    label, while 'A3 (29.7 x 42.0 cm)' must not become 'A3 (29.7 X 42.0 Cm)'."""
    text = text.strip()
    return text[:1].upper() + text[1:]


def external_url(value, what):
    """An absolute http(s) link, or refuse it by name.

    Validated rather than escaped, for the same reason as a slug: esc() leaves
    `javascript:alert(1)` completely intact — it contains nothing
    HTML-escaping touches — and it would still run when clicked.
    """
    url = (value or "").strip()
    if url and not url.lower().startswith(("http://", "https://")):
        raise ValueError("%s must be an http(s) link, got %r" % (what, url))
    return url


def asset_path(value, what):
    """A path under static/, with no leading slash.

    A leading slash breaks both consumers: rel + "/img/…" yields a doubled
    slash, and urljoin() would resolve it against the host root, escaping
    base_path on the project-pages URL.
    """
    path = (value or "").strip()
    if path.startswith("/"):
        raise ValueError("%s must be site-root-relative with no leading '/', got %r" % (what, path))
    return path


def spotlight(entry, slug):
    """Validate a collection's `spotlight` — an outside write-up worth linking.

    Optional, and absent on almost every collection, so an entry that is there
    at all is checked strictly: a press link with a broken URL or a missing
    logo is worse than no press link.
    """
    data = entry.get("spotlight")
    if not data:
        return None
    if not isinstance(data, dict):
        raise ValueError("collection %r: spotlight must be an object, got %r" % (slug, data))
    spot = dict(data)
    spot["url"] = external_url(spot.get("url"), "collection %r: spotlight url" % slug)
    if not spot["url"]:
        raise ValueError("collection %r: spotlight needs a url" % slug)
    spot["image"] = asset_path(spot.get("image"), "collection %r: spotlight image" % slug)
    spot["logo"] = asset_path(spot.get("logo"), "collection %r: spotlight logo" % slug)
    return spot


def photo(data, what):
    """Validate an image entry — {"src", "alt", "width", "height"} — or None.

    Used for the artist's own photos (home, about) and for
    placeholder works, which all live under static/ like a banner does.
    """
    if not data:
        return None
    if not isinstance(data, dict):
        raise ValueError("%s must be an object, got %r" % (what, data))
    out = dict(data)
    out["src"] = asset_path(out.get("src"), "%s src" % what)
    if not out["src"]:
        raise ValueError("%s needs a src" % what)
    out["alt"] = out.get("alt") or ""
    return out


def book(data, what="about book"):
    """Validate the About page's book — {"title", "intro", "pages", "cover_alt", "photos"} — or None.

    `pages` is a folder under static/ of numbered JPEGs, one per page, made
    from the PDF by tools/pdf-pages.swift. The PDF itself is not published.
    `photos`, optional, are pictures of the printed book, shown side by side
    in place of its cover.
    """
    if not data:
        return None
    if not isinstance(data, dict) or not data.get("title"):
        raise ValueError("%s needs a title" % what)
    out = dict(data)
    out["pages"] = asset_path(data.get("pages"), "%s pages" % what).rstrip("/")
    if not out["pages"]:
        raise ValueError("%s needs pages (a folder under static/)" % what)
    out["intro"] = data.get("intro") or ""
    out["cover_alt"] = data.get("cover_alt") or ""
    out["photos"] = [photo(p, "%s photo" % what) for p in data.get("photos") or []]
    return out


def jpeg_size(path):
    """(width, height) of a JPEG, read from its frame header — no imaging library."""
    with open(path, "rb") as fh:
        if fh.read(2) != b"\xff\xd8":
            return None
        while True:
            marker = fh.read(2)
            if len(marker) < 2 or marker[0] != 0xFF:
                return None
            length = int.from_bytes(fh.read(2), "big")
            if 0xC0 <= marker[1] <= 0xCF and marker[1] not in (0xC4, 0xC8, 0xCC):
                fh.read(1)
                h, w = int.from_bytes(fh.read(2), "big"), int.from_bytes(fh.read(2), "big")
                return w, h
            fh.seek(length - 2, 1)


def work_texts(entry, slug, key):
    """Validate a list of per-work texts: the words a work's modal shows.

    Shared by `placeholder_works` (stand-ins, with their own image) and
    `works` (texts for pieces listed on Etsy), so every collection's modal
    carries the same fields: title, subtitle, dimensions, story, quote.
    """
    items = entry.get(key) or []
    if not isinstance(items, list):
        raise ValueError("collection %r: %s must be a list" % (slug, key))
    out = []
    for i, item in enumerate(items):
        where = "collection %r: %s[%d]" % (slug, key, i)
        if not isinstance(item, dict) or not item.get("title"):
            raise ValueError("%s needs a title" % where)
        p = dict(item)
        story = item.get("story") or []
        if isinstance(story, str):
            story = [story]
        if not isinstance(story, list) or not all(isinstance(s, str) for s in story):
            raise ValueError("%s story must be text or a list of paragraphs" % where)
        p["story"] = [s.strip() for s in story if s.strip()]
        for field in ("subtitle", "dimensions"):
            if not isinstance(item.get(field) or "", str):
                raise ValueError("%s %s must be text" % (where, field))
        quote = item.get("quote")
        if quote is not None:
            fields = ("lines", "artist", "song", "album")
            if (not isinstance(quote, dict) or not all(quote.get(f) for f in fields)
                    or not isinstance(quote["lines"], list)
                    or not all(isinstance(l, str) for l in quote["lines"])):
                raise ValueError("%s quote needs lines, artist, song and album" % where)
        out.append(p)
    return out


def placeholder_works(entry, slug):
    """A collection's stand-in works: titles known, pieces not yet released.

    They render as captioned tiles with a stand-in image, so the page can be
    seen at its finished shape before the real works are listed. Once Etsy
    lists a member they are no longer shown, but their texts still reach the
    real piece's modal when the titles match (see work_details()).
    """
    out = []
    for i, p in enumerate(work_texts(entry, slug, "placeholder_works")):
        where = "collection %r: placeholder_works[%d]" % (slug, i)
        p["image"] = photo(p.get("image"), "%s image" % where)
        p["making"] = making(p.get("making"), where)
        p["id"] = "work-%02d" % (i + 1)
        out.append(p)
    return out


# The weekly stages of the making calendar (static/private/symbols-calendar),
# named for a visitor. A work's arc is one stage a week from its start date.
MAKING_STAGES = {
    "story": "The story",
    "tests": "Test drawings",
    "making": "The making",
    "more": "Still making",
    "reveal": "The reveal",
}
MAKING_ARC = ["story", "tests", "making", "reveal"]


def making(data, where):
    """A placeholder work's place in the making calendar — or None.

    {"start": "YYYY-MM-DD", "stages": [...], "photos": [...]}: `start` is the
    Monday its arc begins; `stages`, one per week, defaults to MAKING_ARC (add
    a "more" to it when a work runs late, as the calendar does). `photos` are
    test drawings and process shots, oldest first, each a photo() entry with
    an optional `caption`; the newest stands in for the placeholder image.
    """
    if not data:
        return None
    if not isinstance(data, dict):
        raise ValueError("%s making must be an object, got %r" % (where, data))
    out = dict(data)
    start = data.get("start")
    if start is not None:
        try:
            out["start"] = datetime.date.fromisoformat(start)
        except (TypeError, ValueError):
            raise ValueError("%s making start must be a date (YYYY-MM-DD), got %r" % (where, start))
    stages = data.get("stages", MAKING_ARC)
    if not isinstance(stages, list) or not stages or any(s not in MAKING_STAGES for s in stages):
        raise ValueError("%s making stages must be a list of %s"
                         % (where, ", ".join(MAKING_STAGES)))
    out["stages"] = stages
    photos = data.get("photos") or []
    if not isinstance(photos, list):
        raise ValueError("%s making photos must be a list" % where)
    out["photos"] = []
    for j, ph in enumerate(photos):
        ph = photo(ph, "%s making photos[%d]" % (where, j))
        if ph is None or not isinstance(ph.get("caption") or "", str):
            raise ValueError("%s making photos[%d] needs a src, and its caption must be text"
                             % (where, j))
        out["photos"].append(ph)
    return out


def in_progress(entry, slug):
    """`in_progress`: true, or {"label", "note"} — the collection is still
    being made, and says so on its page and its home-page row."""
    data = entry.get("in_progress")
    if not data:
        return None
    if data is True:
        data = {}
    if not isinstance(data, dict):
        raise ValueError("collection %r: in_progress must be true or an object" % slug)
    for field in ("label", "note"):
        if not isinstance(data.get(field) or "", str):
            raise ValueError("collection %r: in_progress %s must be text" % (slug, field))
    return {"label": data.get("label") or "In progress", "note": data.get("note") or ""}


def work_in_progress(entry, slug):
    """`work_in_progress`: {"intro", "photos": [...]} — photos of the
    works as they are being made, shown as a gallery on the collection page —
    or None. Each photo is an image entry (src, alt, width, height)."""
    data = entry.get("work_in_progress")
    if not data:
        return None
    where = "collection %r: work_in_progress" % slug
    if not isinstance(data, dict) or not isinstance(data.get("photos"), list) or not data["photos"]:
        raise ValueError("%s needs a list of photos" % where)
    if not isinstance(data.get("intro") or "", str):
        raise ValueError("%s intro must be text" % where)
    photos = []
    for i, ph in enumerate(data["photos"]):
        ph = photo(ph, "%s photos[%d]" % (where, i))
        if not ph:
            raise ValueError("%s photos[%d] needs a src" % (where, i))
        photos.append(ph)
    return {"intro": data.get("intro") or "", "photos": photos}


def work_sections(entry, slug, works):
    """Optional rings/chapters a collection's works are hung in, each with a
    heading: `sections` is [{"id", "title", "subtitle", "intro"}] and a
    `works` entry joins one with `"section": "<id>"`. Works in no section
    follow the last one, with no heading.

    `landscape_first` sorts each group landscape pieces, then portraits, so
    a row of the uncropped grid holds one shape. Both are opt-in, for a
    series that needs them (Sabiduría Universal's three rings).
    """
    items = entry.get("sections") or []
    if not isinstance(items, list):
        raise ValueError("collection %r: sections must be a list" % slug)
    out, ids = [], set()
    for i, item in enumerate(items):
        sid = item.get("id") if isinstance(item, dict) else None
        if not isinstance(sid, str) or not COLLECTION_SLUG_RE.match(sid) or not item.get("title"):
            raise ValueError("collection %r: sections[%d] needs an id (lowercase words joined "
                             "by '-') and a title" % (slug, i))
        if sid in ids:
            raise ValueError("collection %r: duplicate section id %r" % (slug, sid))
        ids.add(sid)
        out.append(dict(item))
    for p in works:
        if p.get("section") is not None and p["section"] not in ids:
            raise ValueError("collection %r: work %r is in section %r, which isn't in sections"
                             % (slug, p["title"], p["section"]))
    if not isinstance(entry.get("landscape_first", False), bool):
        raise ValueError("collection %r: landscape_first must be true or false" % slug)
    return out


def work_details(placeholders, works):
    """Modal texts for Etsy-listed members, keyed by slugified title.

    Matched on the title rather than the listing id: a relisted piece gets a
    new id but keeps its name. `works` entries win over placeholder texts of
    the same title, so a series can move from stand-ins to real pieces
    without retyping anything.
    """
    details = {}
    for p in placeholders + works:
        key = m.slugify(p["title"])
        if key:
            details[key] = p
    return details


def photo_html(image, rel, cls="photo", lazy=True):
    """A <figure> for one of the artist's photos, or '' if none is set."""
    if not image:
        return ""
    dims = ""
    if image.get("width") and image.get("height"):
        dims = ' width="%d" height="%d"' % (int(image["width"]), int(image["height"]))
    return '<figure class="%s"><img src="%s" alt="%s"%s%s decoding="async"></figure>' % (
        cls, esc(rel + image["src"]), esc(image["alt"]), dims,
        ' loading="lazy"' if lazy else "",
    )


def more_section(*items):
    """The interview and the book that close a page, under a big "More", or ''
    if there are none. Empty items are left out."""
    items = [item for item in items if item]
    if not items:
        return ""
    return ('<section class="more word-stage" aria-labelledby="more-heading">\n'
            '  <div class="word-curtain"><h2 id="more-heading"><span>More</span></h2></div>\n'
            '<div class="more-items">\n%s\n</div>\n</section>' % "\n\n".join(items))


def collections(cfg):
    """Validate and normalise cfg['collections'].

    The slug typed into an Etsy listing is only ever a *lookup key* into this
    mapping; every path, href and canonical URL is built from the slug
    configured here. That makes `Collection: ../../../tools` structurally
    incapable of escaping the output tree, rather than relying on slugify()
    happening to neutralise it.

    A malformed slug or banner path is refused outright, following
    analytics_snippet: these values are interpolated into paths, where
    escaping is not the right tool.

    `"enabled": false` switches a collection off without deleting it: no page,
    no menu entry, no home band, nothing in the sitemap. Only its slug is
    checked, so a half-written draft can sit in site.json without breaking
    the build; the rest is validated the day it is switched on.
    """
    out, seen = [], set()
    for entry in cfg.get("collections") or []:
        coll = dict(entry)
        slug = (coll.get("slug") or "").strip()
        if not COLLECTION_SLUG_RE.match(slug):
            raise ValueError(
                "collection slug must be lowercase words joined by '-', got %r" % slug
            )
        if slug in seen:
            raise ValueError("duplicate collection slug %r — one would overwrite the other" % slug)
        seen.add(slug)
        if not collection_enabled(coll, slug):
            continue

        banner = (coll.get("banner") or "").strip()
        if banner.startswith("/"):
            # A leading slash breaks both consumers: rel + "/img/…" yields a
            # doubled slash, and urljoin() would resolve it against the host
            # root, escaping base_path on the project-pages URL.
            raise ValueError(
                "collection banner must be site-root-relative with no leading '/', got %r" % banner
            )

        coll["slug"] = slug
        coll["banner"] = banner
        coll["title"] = coll.get("title") or slug
        coll["path"] = "collections/%s/" % slug
        coll["spotlight"] = spotlight(coll, slug)
        coll["placeholder_works"] = placeholder_works(coll, slug)
        coll["in_progress"] = in_progress(coll, slug)
        coll["work_in_progress"] = work_in_progress(coll, slug)
        coll["works"] = work_texts(coll, slug, "works")
        for i, p in enumerate(coll["works"]):
            # A piece that isn't on Etsy brings its own image and is shown
            # anyway (the Sabiduría macro ring, which has never been listed).
            p["image"] = photo(p.get("image"), "collection %r: works[%d] image" % (slug, i))
            p["id"] = "piece-%02d" % (i + 1)
        coll["work_details"] = work_details(coll["placeholder_works"], coll["works"])
        coll["sections"] = work_sections(coll, slug, coll["works"])
        coll["landscape_first"] = coll.get("landscape_first", False)
        # Switches for the collection page only: the banner still leads the
        # home-page row and the link previews. show_making: false hides the
        # cards of the works being made (here and in the home-page row); the
        # banner marks and the making calendar keep them.
        for key in ("show_banner", "works_heading", "show_making"):
            coll[key] = coll.get(key, True)
            if not isinstance(coll[key], bool):
                raise ValueError("collection %r: %s must be true or false" % (slug, key))
        coll["book"] = book(coll.get("book"), "collection %r: book" % slug)
        out.append(coll)
    return out


def collection_enabled(coll, slug):
    """`enabled` defaults to on. Anything but a real true/false is refused:
    the string "false" is truthy and would publish the collection."""
    enabled = coll.get("enabled", True)
    if not isinstance(enabled, bool):
        raise ValueError("collection %r: enabled must be true or false, got %r" % (slug, enabled))
    return enabled


def hidden_collection_keys(cfg, colls):
    """Etsy-label keys (slug and title) of the switched-off collections.

    A listing tagged with one is neither an error nor a link: its work page
    drops the Collection row quietly, so a series that isn't public yet isn't
    named on the site either. Keys an enabled collection answers to win.
    """
    live = collection_keys(colls)
    hidden = set()
    for entry in cfg.get("collections") or []:
        if entry.get("enabled", True) is False:
            for key in (entry.get("slug"), m.slugify(entry.get("title") or "")):
                if key and key not in live:
                    hidden.add(key)
    return hidden


def collection_keys(colls):
    """Map the slug of an Etsy `Collection:` label to its collection.

    Both the configured slug and the configured *title* are accepted as keys.
    On Etsy the artist types the title — "Collection: Winter Series" — while
    the slug is a URL choice that may be shorter, and nothing on the listing
    hints at it. Matching the title too means the two cannot silently drift
    apart.

    Explicit slugs are registered first so a title alias can never shadow
    another collection's real slug.
    """
    keys = {c["slug"]: c for c in colls}
    for coll in colls:
        alias = m.slugify(coll["title"])
        if alias:
            keys.setdefault(alias, coll)
    return keys


def collection_members(views, keys):
    """Group works by resolved collection, keyed by configured slug.

    A filter over visible_works()' canonical order, never a re-sort: a piece
    sits in the same position on its collection page as it does on /works/,
    which is what curation.order is for. Resolution goes through `keys` so the
    grid and the work page's back-link can never disagree about membership.
    """
    members = {}
    for work in views:
        coll = keys.get(work["collection"]) if work["collection"] else None
        if coll:
            members.setdefault(coll["slug"], []).append(work)
    return members


EXHIBITIONS_PATH = "exhibitions/"
COLLECTIONS_PATH = "collections/"

# Spelled out rather than taken from strftime("%B"), which is locale-dependent:
# the same build must read "10 November 2026" on a laptop and on CI.
MONTHS = ("January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December")

# What counts as a show photo when the folder is listed. Anything else sitting
# in there — a stray .DS_Store, a notes file — is ignored rather than rendered
# as a broken image.
PHOTO_EXTS = (".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif")


def one_date(value, field, slug):
    """Parse an ISO date, or refuse it by name.

    Dates are compared (upcoming vs past) and formatted, not just printed, so a
    typo must stop the build rather than silently sort a show into the wrong
    half of the page.
    """
    try:
        return datetime.date.fromisoformat(str(value))
    except (TypeError, ValueError):
        raise ValueError(
            "exhibition %r: %s must be an ISO date like '2026-11-10', got %r"
            % (slug, field, value)
        )


def format_date_range(start, end=None):
    """A human date line: '10 November 2026', '10–14 November 2026',
    '28 November – 3 December 2026', '30 December 2026 – 2 January 2027'.

    Written out in full because this is the one line a visitor acts on, and
    '10/11' is read two different ways either side of the Atlantic.
    """
    if end is None or end == start:
        return "%d %s %d" % (start.day, MONTHS[start.month - 1], start.year)
    if (start.year, start.month) == (end.year, end.month):
        return "%d–%d %s %d" % (start.day, end.day, MONTHS[start.month - 1], start.year)
    if start.year == end.year:
        return "%d %s – %d %s %d" % (
            start.day, MONTHS[start.month - 1], end.day, MONTHS[end.month - 1], end.year
        )
    return "%d %s %d – %d %s %d" % (
        start.day, MONTHS[start.month - 1], start.year,
        end.day, MONTHS[end.month - 1], end.year,
    )


def exhibitions(cfg):
    """Validate and normalise cfg['exhibitions'].

    The same bargain as collections(): the slug becomes a directory name, a URL
    path and the name of the folder show photos are read from, so it is
    validated rather than escaped. Dates are parsed here too, so that every
    later consumer is handed a real date object and the Upcoming/Past split
    cannot be fooled by a string comparison.
    """
    out, seen = [], set()
    for entry in cfg.get("exhibitions") or []:
        ex = dict(entry)
        slug = (ex.get("slug") or "").strip()
        if not COLLECTION_SLUG_RE.match(slug):
            raise ValueError(
                "exhibition slug must be lowercase words joined by '-', got %r" % slug
            )
        if slug in seen:
            raise ValueError("duplicate exhibition slug %r — one would overwrite the other" % slug)
        seen.add(slug)

        poster = (ex.get("poster") or "").strip()
        if poster.startswith("/"):
            # Same reasoning as a collection banner: a leading slash both
            # doubles the separator and escapes base_path under urljoin().
            raise ValueError(
                "exhibition poster must be site-root-relative with no leading '/', got %r" % poster
            )

        start = one_date(ex.get("date"), "date", slug)
        end = one_date(ex["end_date"], "end_date", slug) if ex.get("end_date") else None
        if end and end < start:
            raise ValueError(
                "exhibition %r: end_date %s falls before date %s" % (slug, end, start)
            )

        # Checked here rather than where it is read, because that happens only
        # once the photo folder exists — i.e. the first time the artist uploads
        # photos, long after this file was edited. Refusing it at construct
        # time also keeps the previous build intact (see main()).
        alts = ex.get("photo_alt")
        if alts is not None and not isinstance(alts, dict):
            raise ValueError(
                "exhibition %r: photo_alt must map filenames to alt text, "
                'like {"01-opening.jpg": "..."}, got %r' % (slug, alts)
            )

        # Validated, not escaped — see external_url().
        ex["rsvp_url"] = external_url(
            ex.get("rsvp_url"), "exhibition %r: rsvp_url" % slug
        )
        ex["photo_credit_url"] = external_url(
            ex.get("photo_credit_url"), "exhibition %r: photo_credit_url" % slug
        )

        ex["slug"] = slug
        ex["poster"] = poster
        ex["title"] = ex.get("title") or slug
        ex["path"] = "%s%s/" % (EXHIBITIONS_PATH, slug)
        ex["start"] = start
        ex["end"] = end
        ex["date_label"] = ex.get("date_label") or format_date_range(start, end)
        ex["photos_dir"] = "img/exhibitions/%s" % slug
        out.append(ex)
    return out


# With "theme_preview" on, ?theme=light on any page shows that theme and keeps it
# while the tab is open, to compare them. ?theme=dark goes back to the default.
THEME_PREVIEW = """<script>
(function () {
  var theme = new URLSearchParams(location.search).get('theme');
  try {
    if (theme) sessionStorage.setItem('theme', theme);
    theme = sessionStorage.getItem('theme');
  } catch (e) {}
  if (theme) document.documentElement.setAttribute('data-theme', theme);
})();
</script>"""


def theme_name(name):
    """The colour theme in site.json: "dark", or one style.css defines as
    [data-theme="..."]."""
    themes = ["dark"] + sorted(set(re.findall(r'\[data-theme="([\w-]+)"\]',
                                              read(os.path.join(STATIC, "style.css")))))
    if name not in themes:
        raise ValueError("theme %r is not in static/style.css — use one of %s" % (name, ", ".join(themes)))
    return name


def nav_entries(cfg, colls, exhibs):
    """Primary nav: site.json's own entries with a single Collections link if
    any collection is `in_nav`, and a single Exhibitions link if any show asks
    for it, spliced in just before About, which reads better last.

    Both point at an index rather than growing an entry per collection or
    show: they accumulate over the years and a nav that grew with them would
    be unusable.
    """
    items = [dict(e) for e in cfg["nav"]]
    extra = []
    if any(c.get("in_nav") for c in colls):
        extra.append({"label": cfg.get("collections_nav_label") or "Collections",
                      "path": COLLECTIONS_PATH})
    if any(e.get("in_nav") for e in exhibs):
        extra.append({"label": cfg.get("exhibitions_nav_label") or "Exhibitions",
                      "path": EXHIBITIONS_PATH})
    if not extra:
        return items
    cut = next((i for i, e in enumerate(items) if e["path"] == "about/"), len(items))
    return items[:cut] + extra + items[cut:]


def analytics_snippet(measurement_id):
    """GA4 gtag.js, or "" when no ID is configured.

    The ID is interpolated into JavaScript, so it is validated against GA4's
    format rather than escaped — anything that isn't a plain measurement ID is
    refused outright, which removes the injection path entirely.
    """
    if not measurement_id:
        return ""
    if not GA_ID_RE.match(measurement_id):
        raise ValueError(
            "google_analytics must look like 'G-XXXXXXXXXX', got %r" % measurement_id
        )
    return (
        '<script async src="https://www.googletagmanager.com/gtag/js?id=%s"></script>\n'
        "<script>\n"
        "window.dataLayer = window.dataLayer || [];\n"
        "function gtag(){dataLayer.push(arguments);}\n"
        "gtag('js', new Date());\n"
        "gtag('config', '%s');\n"
        "</script>" % (measurement_id, measurement_id)
    )


class Site:
    def __init__(self, cfg, db, out, today=None):
        self.cfg = cfg
        self.db = db
        self.out = out
        self.base_url = cfg["base_url"]
        self.base_path = cfg["base_path"]
        self.analytics_html = analytics_snippet(cfg.get("google_analytics", ""))
        self.pages = []  # (absolute url, changefreq) for the sitemap
        # Collections are resolved here rather than in main() so that the
        # rendered site stays a pure function of the cfg dict — constructible
        # in a test, and immune to main() being called twice in one process
        # (serve.py imports and calls it).
        self.collections = collections(cfg)
        self.by_collection = collection_keys(self.collections)
        self.hidden_collections = hidden_collection_keys(cfg, self.collections)
        self.exhibitions = exhibitions(cfg)
        # Injected for the same reason: whether a show is upcoming or past is
        # the one thing on this site that changes without anyone editing a
        # file, so "today" is an argument and not a call to the clock buried
        # three frames down. main() leaves it unset; tests pin it.
        self.today = today or datetime.date.today()
        theme = theme_name(cfg["theme"]) if cfg.get("theme") else "dark"
        self.theme_attr = "" if theme == "dark" else ' data-theme="%s"' % esc(theme)
        self.theme_preview = THEME_PREVIEW if cfg.get("theme_preview") else ""
        self.nav_items = nav_entries(cfg, self.collections, self.exhibitions)
        # Every inquiry goes to an Instagram DM — the site carries no email
        # address and no shop. ig.me/m/<handle> opens the conversation
        # directly, one tap fewer than the profile.
        self.dm_url = external_url(cfg.get("instagram_dm_url"), "instagram_dm_url") \
            or cfg["instagram_url"]
        # Where the email signup posts: a Kit form's
        # https://app.kit.com/forms/<id>/subscriptions. Kit then redirects to
        # /signal/?thanks, and its confirmation email links to
        # /signal/?confirmed (both set in the Kit form's settings). Unset, the
        # form has no name on its input (nothing to send) and the page script
        # answers the submit itself with a pointer to the DM.
        self.newsletter_action = external_url(cfg.get("newsletter_action"), "newsletter_action")
        # The artist's own photos and a press row. All optional, so a cfg
        # without them still builds — the page just leaves the slot out.
        home = cfg.get("home") or {}
        self.hero_photo = photo(home.get("photo"), "home photo")
        # The link preview card for the home page, and for any page without an
        # image of its own. 1200×630, the size the share previews crop to.
        share = asset_path(cfg.get("share_image"), "share_image")
        self.share_image = urllib.parse.urljoin(self.base_url, share) if share else None
        about = cfg.get("about") or {}
        self.about_photo = photo(about.get("photo"), "about photo")
        self.about_book = book(about.get("book"))
        self.press = []
        for i, item in enumerate(cfg.get("press") or []):
            if not isinstance(item, dict) or not item.get("name"):
                raise ValueError("press[%d] needs a name" % i)
            entry = dict(item)
            entry["logo"] = asset_path(item.get("logo"), "press[%d] logo" % i)
            self.press.append(entry)
        self.warnings = []
        if share and not os.path.isfile(os.path.join(STATIC, share)):
            self.warnings.append("share_image missing — expected static/%s" % share)

    # -- exhibition dates ------------------------------------------------

    def is_past(self, ex):
        """A show is past once its last day is behind us — so it stays listed
        as upcoming, and on the home page, throughout the day it happens."""
        return (ex["end"] or ex["start"]) < self.today

    def upcoming(self):
        """Soonest first: the next thing to go to is the thing to lead with."""
        return sorted((e for e in self.exhibitions if not self.is_past(e)),
                      key=lambda e: e["start"])

    def past(self):
        """Most recent first, so the archive reads backwards from now."""
        return sorted((e for e in self.exhibitions if self.is_past(e)),
                      key=lambda e: e["start"], reverse=True)


    # -- shared chrome ---------------------------------------------------

    def nav(self, rel, active, out_path=""):
        # One collection or one show: only the way back to its index.
        for entry in self.nav_items:
            if (entry["path"] in (COLLECTIONS_PATH, EXHIBITIONS_PATH)
                    and out_path.startswith(entry["path"])
                    and out_path != entry["path"] + "index.html"):
                return template("partials/nav_back.html").safe_substitute(
                    rel=rel, href=esc(rel + entry["path"]), label=esc(entry["label"]))
        items = []
        for entry in self.nav_items:
            # An index entry stays lit on the pages it leads to.
            here = active is not None and (entry["path"] == active or (
                entry["path"] in (COLLECTIONS_PATH, EXHIBITIONS_PATH)
                and active.startswith(entry["path"])))
            current = ' aria-current="page"' if here else ""
            items.append(
                '      <li%s><a href="%s"%s>%s</a></li>'
                % ('' if entry["path"] else ' class="nav-home"',
                   esc(rel + entry["path"]) or "./", current, esc(entry["label"]))
            )
        return template("partials/nav.html").safe_substitute(
            rel=rel, nav_items_html="\n".join(items),
            dm_html=self.dm_cta("DM me on (Instagram)^n", rel),
            newsletter_html=self.cta("(Join)^n the newsletter", rel + "signal/", rel),
        )

    def footer(self, rel):
        return template("partials/footer.html").safe_substitute(
            rel=rel,
            dm_url=esc(self.dm_url),
        )

    def cta(self, source, href, rel):
        """A call to action: a line of formula that is a link — or, with no
        href, the button that sends a form. Its classes say which symbols stand
        at its ends, for the underline to leave out."""
        end = re.search(r"([})])?(\^.)?$", source)
        classes = ["cta"] + [name for name, there in (
            ("cta-opens", source[:1] in ("{", "(")),
            ("cta-closes", end.group(1)), ("cta-raised", end.group(2))) if there]
        if href is None:
            return '<button class="%s" type="submit">%s</button>' % (
                " ".join(classes), formula(source, rel, "title"))
        return '<a class="%s" href="%s"%s>%s</a>' % (
            " ".join(classes), esc(href), ' rel="noopener"' if "://" in href else "", formula(source, rel, "title"))

    def dm_cta(self, source, rel):
        return self.cta(source, self.dm_url, rel)

    def band(self, kind, rel):
        """The coloured band above the footer: the newsletter, or — on the
        pages about the work itself — an invitation to ask about a piece."""
        if not kind:
            return ""
        if kind == "inquire":
            anchor, label = "connect", "Inquire about a piece"
            text = ("Interested in a piece, or want to know what's available?\n"
                    "Send me a DM. I reply personally.")
            cta_html = self.dm_cta("Inquire on (Instagram)^t", rel)
        else:
            anchor, label = "newsletter", "Newsletter"
            text = ("Get the decoded signal first.\nNew artworks, events and "
                    "random giveaways, once a month.")
            cta_html = self.cta("(Join)^n the newsletter", rel + "signal/", rel)
        return template("partials/cta_banner.html").safe_substitute(
            kind=kind, anchor=anchor, label=esc(label), text_html=esc(text).replace("\n", "<br>\n"), cta_html=cta_html)

    def title_formula(self, title, source, what):
        """The formula written for a title, as long as it still says the same
        thing. A title edited without its formula falls back to the automatic
        one, with a warning, rather than leaving the old name on the page."""
        if source and formula_text(source) == title:
            return source
        if source:
            self.warnings.append("%s: formula reads %r but the text is %r — using the plain version"
                                 % (what, formula_text(source), title))
        return None

    @functools.cached_property
    def hero_pyramids(self):
        """The settings of the pyramids behind the heroes, for static/pyramids.js.

        data/hero-pyramids.json is a file saved by the pyramid simulator,
        untouched. The home page draws the parts of it that picture uses; one
        that relies on anything else would look different here, so say so.
        """
        with open(HERO_PYRAMIDS, encoding="utf-8") as fh:
            data = json.load(fh)
        s = data["S"]
        unsupported = [k for k in ("mirror", "hueDrift", "shade", "wire", "animate", "explode",
                                   "jitter", "drift", "swap", "echo", "rgb", "blocks",
                                   "crush", "noise", "scan") if s.get(k)]
        if s.get("layout") not in ("ring", "row"):
            unsupported.append("layout")
        if s.get("sort") and s.get("sortDir") != "rows":
            unsupported.append("sortDir")
        if s.get("strokeMode") != "dark":
            unsupported.append("strokeMode")
        if unsupported:
            self.warnings.append("data/hero-pyramids.json uses settings the home page does not draw: %s"
                                 % ", ".join(unsupported))
        return json_ld({k: data[k] for k in ("S", "faces", "shapes")})

    def signup(self, rel):
        """The email signup: the body of /signal/, which the Instagram bio and
        the newsletter band link to."""
        live = bool(self.newsletter_action)
        return template("partials/signup.html").safe_substitute(
            heading_html=formula("(Join)^n the newsletter", rel, "hero"),
            join_html=self.cta("*Join*", None, rel),
            form_action=esc(self.newsletter_action if live else rel + "signal/"),
            form_method="post" if live else "get",
            name_attr=' name="email_address"' if live else "",
            pending_attr="" if live else " data-pending",
            dm_url=esc(self.dm_url),
            # What /signal/ says when Kit sends people back to it.
            states_html=template("partials/signup_states.html").safe_substitute(
                thanks_html=formula("(Thanks)^∞", rel, "hero"),
                confirmed_html=formula("(Welcome)^∑", rel, "hero"),
            ) if live else "",
        )

    def book_html(self, bk, rel):
        """A book's cover, which opens it full screen to read spread by spread
        (static/book.js), or '' if there is no book or its pages are missing."""
        if not bk:
            return ""
        folder = os.path.join(STATIC, bk["pages"])
        files = sorted(f for f in os.listdir(folder) if f.lower().endswith((".jpg", ".jpeg"))) \
            if os.path.isdir(folder) else []
        if not files:
            self.warnings.append("book %r has no page images in static/%s — run tools/pdf-pages.swift"
                                 % (bk["title"], bk["pages"]))
            return ""
        size = jpeg_size(os.path.join(folder, files[0])) or (700, 1000)
        pages = ["%s%s/%s" % (rel, bk["pages"], f) for f in files]
        if bk["photos"]:
            look, images = "book-photos", [(rel + p["src"], p["alt"], p.get("width"), p.get("height"))
                                           for p in bk["photos"]]
        else:
            look, images = "book-cover", [(pages[0], bk["cover_alt"] or "Cover of %s" % bk["title"], *size)]
        return template("partials/book.html").safe_substitute(
            look=look,
            images_html="\n    ".join(
                '<img src="%s" alt="%s"%s loading="lazy" decoding="async">'
                % (esc(src), esc(alt), ' width="%d" height="%d"' % (w, h) if w and h else "")
                for src, alt, w, h in images),
            title=esc(bk["title"]),
            intro_html='<p>%s</p>' % esc(bk["intro"]) if bk["intro"] else "",
            cover_src=esc(pages[0]),
            ratio="%.4f" % (size[0] / size[1]),
            page_count=len(pages),
            pages_json=esc(json.dumps(pages)),
            dialog_id=esc("book-%s" % os.path.basename(bk["pages"])),
            section_id=esc(bk.get("id") or "book"),
            rel=rel,
        )

    def inquire_button(self, label="Inquire on Instagram", cls="button"):
        return '<a class="%s" href="%s" rel="noopener">%s</a>' % (cls, esc(self.dm_url), esc(label))

    def render_page(self, out_path, main_html, title, description,
                    og_type="website", og_image=None, head_extra_html="",
                    active=None, changefreq="monthly", in_sitemap=True,
                    band="newsletter"):
        rel = rel_prefix(out_path)
        url_path = out_path[: -len("index.html")] if out_path.endswith("index.html") else out_path
        canonical = urllib.parse.urljoin(self.base_url, url_path)

        og_image = og_image or self.share_image
        og_image_html = ""
        if og_image:
            og_image_html = ('<meta property="og:image" content="%s">\n'
                             '<meta name="twitter:image" content="%s">' % (esc(og_image), esc(og_image)))

        page = template("base.html").safe_substitute(
            rel=rel,
            page_title=esc(title),
            page_description=esc(description),
            site_title=esc(self.cfg["title"]),
            canonical=esc(canonical),
            og_type=esc(og_type),
            og_image_html=og_image_html,
            head_extra_html=head_extra_html,
            analytics_html=self.analytics_html,
            theme_attr=self.theme_attr,
            theme_preview_html=self.theme_preview,
            nav_html=self.nav(rel, active, out_path),
            footer_html=self.footer(rel),
            band_html=self.band(band, rel),
            main_html=main_html,
        )
        self.write(out_path, page)
        if in_sitemap:
            self.pages.append((canonical, changefreq))

    def write(self, out_path, text):
        full = os.path.join(self.out, out_path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as fh:
            fh.write(text)

    # -- images ----------------------------------------------------------

    def img_url(self, image, rel, key="src"):
        """Local files (archived copies, overrides) need the page's depth
        prefix; Etsy URLs are absolute and must be left alone."""
        value = image.get(key) or ""
        return rel + value if value and image.get("is_local") else value

    def abs_img(self, work):
        """Absolute image URL for og: and JSON-LD, which cannot take a relative path."""
        cover = work.get("cover")
        if not cover:
            return None
        value = cover.get("full") or cover.get("src")
        if not value:
            return None
        return urllib.parse.urljoin(self.base_url, value) if cover.get("is_local") else value

    def img_tag(self, image, rel, sizes, cls="", extra="", index=0):
        """One <img>. srcset is omitted when the size token was unrecognised,
        rather than inventing variants that may not exist."""
        bits = ['<img src="%s"' % esc(self.img_url(image, rel))]
        if image.get("srcset"):
            bits.append('srcset="%s"' % esc(image["srcset"]))
            bits.append('sizes="%s"' % esc(sizes))
        if image.get("width") and image.get("height"):
            bits.append('width="%d" height="%d"' % (image["width"], image["height"]))
        bits.append('alt="%s"' % esc(image.get("alt") or ""))
        if cls:
            bits.append('class="%s"' % esc(cls))
        bits.append('data-i="%d"' % index)
        if extra:
            bits.append(extra)
        bits.append('decoding="async" referrerpolicy="no-referrer">')
        return " ".join(bits)

    def gallery(self, work, rel):
        """Big Cartel-style gallery: one large image, thumbnails beneath.

        Selection is CSS-only — a hidden radio per photo, matched by :has() in
        style.css. That keeps the site JavaScript-free and gives keyboard and
        screen-reader support for free from native radio semantics. If :has()
        is unsupported the first photo simply stays visible.
        """
        images = work["images"][:MAX_GALLERY]
        if not images:
            return "", ""

        slides = "\n".join(
            "        " + self.img_tag(
                img, rel, "(max-width: 900px) 92vw, 58vw",
                cls="gallery-slide", index=i,
                extra="" if i == 0 else 'loading="lazy"',
            )
            for i, img in enumerate(images)
        )

        if len(images) < 2:
            return slides, ""

        name = "gallery-%s" % work["id"]
        thumbs = []
        for i, img in enumerate(images):
            base_src = self.img_url(img, rel)
            # Etsy serves square crops at these tokens; a local file has no
            # variants so it is reused at its own size.
            if img.get("srcset") and img.get("full"):
                small = img["full"].replace("il_fullxfull", "il_180x180")
                retina = img["full"].replace("il_fullxfull", "il_300x300")
                src_attr = 'src="%s" srcset="%s 1x, %s 2x"' % (esc(small), esc(small), esc(retina))
            else:
                src_attr = 'src="%s"' % esc(base_src)
            thumbs.append(
                '      <label class="gallery-thumb" data-i="%d">\n'
                '        <input type="radio" name="%s" value="%d"%s '
                'aria-label="Show photo %d of %d">\n'
                '        <img %s alt="" width="180" height="180" loading="lazy" '
                'decoding="async" referrerpolicy="no-referrer">\n'
                '      </label>'
                % (i, esc(name), i, " checked" if i == 0 else "", i + 1, len(images), src_attr)
            )

        thumbs_html = (
            '    <fieldset class="gallery-thumbs">\n'
            '      <legend class="sr-only">Photos of %s</legend>\n%s\n    </fieldset>'
            % (esc(work["title"]), "\n".join(thumbs))
        )
        return slides, thumbs_html

    # -- work pages ------------------------------------------------------

    def card(self, work, rel, with_spec=False, linked=True, detail=None):
        """A grid tile. `with_spec` adds the medium and size under the title —
        the caption a collection page uses, where a visitor is comparing
        pieces of one series. `linked=False` drops the link to the work's own
        page: on a series page the wall label is the whole story, and the
        only way onward is the inquiry button under the series.

        No price, anywhere: originals are sold by conversation, not by cart."""
        cover = work["cover"] or {}
        srcset = ' srcset="%s"' % esc(cover["srcset"]) if cover.get("srcset") else ""
        dims = ""
        if cover.get("width") and cover.get("height"):
            dims = ' width="%d" height="%d"' % (cover["width"], cover["height"])

        spec_html = ""
        if detail and detail.get("subtitle"):
            # The same caption a placeholder tile has: title, then its subtitle.
            spec_html = '        <span class="work-spec">%s</span>\n' % esc(detail["subtitle"])
        elif with_spec:
            spec = dict((k.strip().lower(), v) for k, v in work["details"])
            spec_html = "".join(
                '        <span class="work-spec">%s</span>\n' % esc(capitalise(spec[key]))
                for key in SPEC_LINES if spec.get(key, "").strip()
            )

        img_attrs = '"%s"%s alt="%s"%s' % (
            esc(self.img_url(cover, rel)), srcset, esc(cover.get("alt") or work["alt"]), dims)
        sold_html = "" if work["available"] else ' <span class="work-sold">(sold)</span>'
        has_dialog = bool(detail and (detail.get("story") or detail.get("dimensions")))
        wid = "work-%s" % work["id"]
        if has_dialog:
            link_open = '<a href="#%s" data-dialog="%s" aria-haspopup="dialog">' % (esc(wid), esc(wid))
        elif linked:
            link_open = '<a href="%sworks/%s/">' % (rel, esc(work["slug"]))
        else:
            link_open = ""
        card = template("partials/work_card.html").safe_substitute(
            link_open=link_open,
            link_close="</a>" if link_open else "",
            spec_html=spec_html,
            img_html='<img src=%s sizes="(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 32vw"'
                     '\n             loading="lazy" decoding="async" referrerpolicy="no-referrer">' % img_attrs,
            title=esc(work["title"]),
            sold_html=sold_html,
            card_modifier="" if work["available"] else " work-card-sold",
        )
        if not has_dialog:
            return card
        img_html = ('    <div class="work-dialog-image"><img src=%s sizes="(max-width: 900px) 92vw, 50vw" '
                    'loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>\n' % img_attrs)
        head, tail = card.rsplit("</li>", 1)
        return head + self.work_dialog(wid, work["title"], img_html, detail, sold_html) + "\n</li>" + tail

    def grid(self, works, rel, with_spec=False, linked=True, details=None):
        details = details or {}
        return "\n".join(
            self.card(w, rel, with_spec, linked, details.get(m.slugify(w["title"]) or ""))
            for w in works
        )

    def making_state(self, item):
        """Where a placeholder work is on the making calendar today:
        (key, label), key being a MAKING_STAGES key, "planned" or "finished"."""
        mk = item.get("making") or {}
        start = mk.get("start")
        if not start:
            return "planned", "To come"
        if self.today < start:
            return "planned", "From %s %d" % (MONTHS[start.month - 1], start.year)
        week = (self.today - start).days // 7
        if week < len(mk["stages"]):
            key = mk["stages"][week]
            return key, MAKING_STAGES[key]
        return "finished", "Finished"

    def placeholder_card(self, item, rel, in_progress=False):
        """A stand-in for a work that has a title but is not released yet.

        In a collection that is in progress it carries its stage, and its
        newest process photo stands in for the placeholder image."""
        photos = (item.get("making") or {}).get("photos") or []
        image = photos[-1] if photos else item.get("image")
        img_html = ""
        if image:
            dims = ""
            if image.get("width") and image.get("height"):
                dims = ' width="%d" height="%d"' % (int(image["width"]), int(image["height"]))
            img_html = '<img src="%s" alt="%s"%s loading="lazy" decoding="async">' % (
                esc(rel + image["src"]), esc(image["alt"]), dims)
        spec_html = "".join(
            '        <span class="work-spec">%s</span>\n' % esc(item[key])
            for key in ("subtitle", "note") if item.get(key)
        )
        if in_progress:
            key, label = self.making_state(item)
            spec_html += '        <span class="work-stage work-stage-%s label">%s</span>\n' % (key, esc(label))
        has_detail = bool(item.get("story") or item.get("dimensions") or photos)
        card = template("partials/work_card.html").safe_substitute(
            link_open='<a href="#%s" data-dialog="%s" aria-haspopup="dialog">'
                      % (esc(item["id"]), esc(item["id"])) if has_detail else "",
            link_close="</a>" if has_detail else "",
            spec_html=spec_html,
            img_html=img_html,
            title=esc(item["title"]),
            sold_html="",
            card_modifier=" work-card-placeholder",
        )
        if not has_detail:
            return card
        head, tail = card.rsplit("</li>", 1)
        return head + self.placeholder_dialog(item, rel, image, in_progress) + "\n</li>" + tail

    def placeholder_dialog(self, item, rel, image, in_progress=False):
        """The detail view behind a placeholder tile."""
        img_html = ""
        if image:
            dims = ""
            if image.get("width") and image.get("height"):
                dims = ' width="%d" height="%d"' % (int(image["width"]), int(image["height"]))
            img_html = ('    <div class="work-dialog-image"><img src="%s" alt="%s"%s loading="lazy" '
                        'decoding="async"></div>\n' % (esc(rel + image["src"]), esc(image["alt"]), dims))
        stage_html, extra = "", []
        if in_progress:
            key, label = self.making_state(item)
            prefix = "" if key in ("planned", "finished") else "In progress · "
            stage_html = ('        <p class="work-dialog-stage work-stage-%s label">%s%s</p>'
                          % (key, prefix, esc(label)))
        photos = (item.get("making") or {}).get("photos") or []
        if photos:
            extra.append('      <section class="work-dialog-process" aria-label="From the studio">')
            extra.append('        <p class="label">From the studio</p>')
            extra.append('        <ol role="list">')
            for ph in reversed(photos):
                dims = ""
                if ph.get("width") and ph.get("height"):
                    dims = ' width="%d" height="%d"' % (int(ph["width"]), int(ph["height"]))
                cap = '<figcaption>%s</figcaption>' % esc(ph["caption"]) if ph.get("caption") else ""
                extra.append('          <li><figure><img src="%s" alt="%s"%s loading="lazy" '
                             'decoding="async">%s</figure></li>'
                             % (esc(rel + ph["src"]), esc(ph["alt"]), dims, cap))
            extra += ['        </ol>', '      </section>']
        return self.work_dialog(item["id"], item["title"], img_html, item,
                                stage_html=stage_html, extra_html="\n".join(extra))

    def work_dialog(self, wid, title, img_html, item, sold_html="", stage_html="", extra_html=""):
        """The detail view behind a tile, the same for every collection: a
        large image, the title, subtitle, size, the story behind the piece
        and, if it has one, the lyric chosen for it."""
        wid = esc(wid)
        lines = ['<dialog class="work-dialog" id="%s" aria-labelledby="%s-title" autofocus tabindex="-1">' % (wid, wid),
                 '  <div class="work-dialog-body">', img_html.rstrip("\n"),
                 '    <div class="work-dialog-text">', '      <div class="work-dialog-heading">', stage_html]
        if item.get("dimensions"):
            lines.append('        <p class="work-dialog-dimensions">%s</p>' % esc(item["dimensions"]))
        lines.append('        <h2 class="work-dialog-title" id="%s-title">%s%s</h2>' % (wid, esc(title), sold_html))
        if item.get("subtitle"):
            lines.append('        <p class="work-dialog-subtitle">%s</p>' % esc(item["subtitle"]))
        lines.append('      </div>')
        lines += ['      <p>%s</p>' % esc(s) for s in item.get("story", [])]
        quote = item.get("quote")
        if quote:
            year = " (%s)" % esc(str(quote["year"])) if quote.get("year") else ""
            lines += ['      <blockquote class="work-dialog-quote">',
                      '        <p>%s</p>' % "<br>".join(esc(l) for l in quote["lines"]),
                      '        <footer>%s, &ldquo;%s&rdquo;, from <cite>%s</cite>%s</footer>'
                      % (esc(quote["artist"]), esc(quote["song"]), esc(quote["album"]), year),
                      '      </blockquote>']
        lines.append(extra_html)
        lines += ['    </div>', '  </div>',
                  '  <div class="work-dialog-steps">'
                  '<button type="button" class="label" data-work-step="-1" aria-label="Previous work">Prev</button>'
                  '<button type="button" class="label" data-work-step="1" aria-label="Next work">Next</button></div>',
                  '  <form method="dialog"><button class="work-dialog-close label">Close'
                  '</button></form>',
                  '</dialog>']
        return "\n".join(l for l in lines if l)

    # -- collections -----------------------------------------------------

    def banner_img(self, coll, rel, extra_attrs=""):
        """The banner <img>, rendered per page.

        `rel` is an argument rather than something baked in once: the home
        teaser renders at '' and the collection page at '../../', so a shared
        pre-rendered string would ship a broken image on one of the two.
        """
        dims = ""
        if coll.get("banner_width") and coll.get("banner_height"):
            dims = ' width="%d" height="%d"' % (
                int(coll["banner_width"]), int(coll["banner_height"])
            )
        # No fallback to the title: that would read the heading twice to a
        # screen reader. An unset alt means the banner is decorative.
        return '<img src="%s" alt="%s"%s%s decoding="async">' % (
            esc(rel + coll["banner"]), esc(coll.get("banner_alt") or ""), dims, extra_attrs
        )

    def collection_hero(self, coll, rel):
        """The full-width image under a collection's title. A collection with
        no banner simply goes from its title to its statement."""
        if not coll["banner"]:
            return ""
        return '<figure class="series-hero">\n  %s\n</figure>' % self.banner_img(coll, rel)

    def collection_statement(self, coll):
        """The collection's statement, or '' if it has none.

        The text lives in `content/collections/<slug>.txt` rather than in
        site.json: it runs to several paragraphs, and site.json's other
        collection fields are one-liners. A collection with no such file
        renders nothing, so this is opt-in per collection.

        It is set open, centred under the hero, the way a gallery prints the
        words for a series on the wall beside it. Without `foreword_by` it is
        the artist's own statement and carries no byline; with one it is
        credited to whoever wrote it.

        The slug is safe to join onto a path — collections() has already
        refused anything that is not lowercase words joined by '-'.
        """
        path = os.path.join(CONTENT, "collections", "%s.txt" % coll["slug"])
        if not os.path.exists(path):
            return ""
        body = numbered_paragraphs(read(path))
        if not body:
            return ""
        byline_html = ""
        if coll.get("foreword_by"):
            role = coll.get("foreword_role")
            byline_html = '<p class="series-byline">Words by ' \
                          '%s%s</p>' % (
                              esc(coll["foreword_by"]), esc(", %s" % role) if role else "")
        return template("partials/collection_statement.html").safe_substitute(
            body_html=body,
            byline_html=byline_html,
        )

    def series_teaser(self, coll, members, rel):
        """A collection on the home page: its title, a line about it and a
        way in, beside a few pieces from it — so the series is shown, not
        just named.

        Tiles are works from the collection in canonical order; with none
        listed, the pieces it shows from its own images, then its placeholders. A single piece is led by
        the banner; with none the banner stands alone. Tiles share the row
        between however many there are.

        The title and every tile link to the collection too. The tile links
        are left out of the tab order, so the keyboard way in stays the title
        and "Browse the series" rather than a run of identical links; the
        images keep their alt text for screen readers.
        """
        tiles = []
        if members:
            for work in members[:TEASER_TILES]:
                cover = work["cover"] or {}
                srcset = ' srcset="%s" sizes="(max-width: 900px) 46vw, 36vw"' % esc(cover["srcset"]) \
                    if cover.get("srcset") else ""
                tiles.append(
                    '<img src="%s"%s alt="%s" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
                    % (esc(self.img_url(cover, rel)), srcset, esc(cover.get("alt") or work["alt"]))
                )
        else:
            # Nothing on Etsy: the pieces that bring their own image, then the
            # stand-ins for work that is not out yet.
            # A work in progress shows its newest process photo, and those
            # lead: they are the real thing, the stand-ins are not.
            # In progress, only the stand-ins the collection page shows.
            stand_ins = self.shown_placeholders(coll, []) if coll["in_progress"] \
                else coll["placeholder_works"]
            process = [((p.get("making") or {}).get("photos") or [None])[-1] for p in stand_ins]
            shown = [ph for ph in process if ph] + \
                [i["image"] for i in coll["works"] if i.get("image")] + \
                [p["image"] for p, ph in zip(stand_ins, process) if not ph and p.get("image")]
            for image in shown[:TEASER_TILES]:
                tiles.append('<img src="%s" alt="%s" loading="lazy" decoding="async">'
                             % (esc(rel + image["src"]), esc(image["alt"])))
        if len(tiles) < 2 and coll["banner"]:
            tiles.insert(0, self.banner_img(coll, rel, ' loading="lazy"'))
            banner = True
        else:
            banner = False
        href = esc(rel + coll["path"])
        tiles = ['    <li class="series-tile%s"><a href="%s" tabindex="-1">%s</a></li>'
                 % (" series-tile-banner" if banner and i == 0 else "", href, t)
                 for i, t in enumerate(tiles)]
        return template("partials/series_teaser.html").safe_substitute(
            rel=rel,
            slug=esc(coll["slug"]),
            path=esc(coll["path"]),
            title=esc(coll["title"]),
            flag_html='    <p class="progress-flag label">%s</p>\n' % esc(coll["in_progress"]["label"])
            if coll.get("in_progress") else "",
            intro_html='    <p>%s</p>' % esc(coll["intro"]) if coll.get("intro") else "",
            tiles_html="\n".join(tiles),
        )

    def collection_spotlight(self, coll, rel):
        """An outside write-up about the collection, linked after the works,
        for someone who has seen the pieces and wants somebody else's words on them.

        The source's logo is decorative: its name is set in text beside it, so
        the credit survives the image failing to load, and a screen reader is
        not made to read the same name twice.
        """
        spot = coll.get("spotlight")
        if not spot:
            return ""

        logo_html = ""
        if spot["logo"]:
            # Intrinsic size, not display size: the browser uses the two to
            # reserve the right aspect ratio before the file arrives, and CSS
            # sets how big it actually draws.
            logo_html = '<img class="spotlight-logo" src="%s%s" alt="" width="%d" ' \
                        'height="%d" decoding="async">' % (
                            rel, esc(spot["logo"]),
                            int(spot.get("logo_width") or 200),
                            int(spot.get("logo_height") or 166),
                        )

        media_html = ""
        if spot["image"]:
            media_html = (
                '  <div class="spotlight-image">\n'
                '    <img src="%s%s" alt="%s" width="1200" height="800" '
                'loading="lazy" decoding="async">\n'
                '  </div>\n' % (rel, esc(spot["image"]), esc(spot.get("image_alt") or ""))
            )

        return template("partials/collection_spotlight.html").safe_substitute(
            media_html=media_html,
            logo_html=logo_html,
            source=esc(spot.get("source") or "Elsewhere"),
            kicker=esc(spot.get("kicker") or "Artist spotlight"),
            title=esc(spot.get("title") or ""),
            note_html='    <p>%s</p>' % esc(spot["note"])
            if spot.get("note") else "",
            url=esc(spot["url"]),
            label=esc(spot.get("label") or "Read the interview"),
        )

    def check_spotlight(self, coll):
        """Warn about a spotlight image or logo that will 404, for the same
        reason as check_banner: the static copy loop validates nothing."""
        spot = coll.get("spotlight")
        if not spot:
            return
        for key in ("image", "logo"):
            path = spot[key]
            if path and not os.path.exists(os.path.join(STATIC, path)):
                self.warnings.append(
                    "collection %r: spotlight %s missing — expected static/%s"
                    % (coll["slug"], key, path)
                )

    def build_collection_page(self, coll, works):
        # A typo, or a title changed on Etsy, would otherwise just lose the modal.
        listed = {m.slugify(w["title"]) for w in works}
        # Pieces not on Etsy follow the listed ones; once one is listed, the
        # Etsy listing takes its place.
        unlisted = [t for t in coll["works"] if t["image"] and m.slugify(t["title"]) not in listed]
        for text in coll["works"]:
            if not text["image"] and m.slugify(text["title"]) not in listed:
                self.warnings.append(
                    "collection %r: works text %r matches no listed piece — check the title"
                    % (coll["slug"], text["title"])
                )
        out_path = "collections/%s/index.html" % coll["slug"]
        rel = rel_prefix(out_path)

        making_now = self.shown_placeholders(coll, works) if coll["in_progress"] else []
        if works or unlisted or making_now:
            works_html = self.collection_works(coll, works, unlisted, rel, making_now)
        elif coll["placeholder_works"] and not coll["in_progress"]:
            works_html = self.works_grid("\n".join(
                self.placeholder_card(p, rel, bool(coll["in_progress"])) for p in coll["placeholder_works"]))
        else:
            works_html = ""

        what = "collection %r" % coll["slug"]
        heading = self.title_formula(coll["title"], coll.get("formula"), what) \
            or auto_formula(coll["title"])
        intro_html = ""
        if coll.get("intro"):
            intro_html = '  <p class="lead">%s</p>' % esc(coll["intro"])

        empty_html = "" if works or unlisted or making_now or coll["placeholder_works"] else \
            '<p class="empty-note">Nothing from this collection is listed right now.</p>'
        works_section = ""
        if works_html or empty_html:
            # No section at all when an in-progress page shows no works yet.
            works_section = (
                '<section class="works%s"%s>\n%s\n%s\n%s\n</section>' % (
                    " word-stage" if coll["works_heading"] else "",
                    ' aria-labelledby="collection-heading"' if coll["works_heading"] else ' aria-label="Works"',
                    '  <div class="word-curtain"><h2 id="collection-heading"><span>Works</span></h2></div>'
                    if coll["works_heading"] else "",
                    works_html, empty_html))

        main_html = template("collection.html").safe_substitute(
            rel=rel,
            heading_html=in_steps(formula(heading, rel, "hero", coll["title"])),
            intro_html=intro_html,
            progress_html=self.progress_banner(coll, works),
            hero_html=self.collection_hero(coll, rel) if coll["show_banner"] else "",
            statement_html=self.collection_statement(coll),
            works_section=works_section,
            more_html=more_section(self.collection_spotlight(coll, rel), self.book_html(coll["book"], rel)),
            wip_html=self.wip_gallery(coll, rel),
        )

        ld = {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": coll["title"],
            "url": urllib.parse.urljoin(self.base_url, coll["path"]),
            "mainEntity": {
                "@type": "ItemList",
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "url": urllib.parse.urljoin(self.base_url, "works/%s/" % w["slug"]),
                        "name": w["title"],
                    }
                    for i, w in enumerate(works)
                ],
            },
        }
        if coll.get("intro"):
            ld["description"] = coll["intro"]

        summary = coll.get("intro") or "%s — a collection by %s." % (coll["title"], self.cfg["title"])
        self.render_page(
            out_path, main_html,
            title="%s — %s" % (coll["title"], self.cfg["title"]),
            description=summary[:300],
            og_image=urllib.parse.urljoin(self.base_url, coll["banner"]) if coll["banner"] else None,
            head_extra_html='<script type="application/ld+json">%s</script>' % json_ld(ld),
            active=coll["path"], changefreq="weekly", band="inquire",
        )

    def wip_gallery(self, coll, rel):
        """The photos of the making, under the big word "Progress" with the
        intro written over it, in the grid of an exhibition's photos:
        squares of one size, but with no captions, links or viewer, as they
        are shapes on test, not named works. '' if none."""
        wip = coll["work_in_progress"]
        if not wip:
            return ""
        cells = "\n".join(
            '    <li class="photo-card">\n'
            '      <div class="frame">\n'
            '        <img src="%s%s" alt="%s" loading="lazy" decoding="async">\n'
            '      </div>\n'
            '    </li>' % (rel, esc(ph["src"]), esc(ph["alt"]))
            for ph in wip["photos"])
        intro = '<p class="wip-intro">%s</p>' % esc(wip["intro"]) if wip["intro"] else ""
        return (
            '<section class="wip word-stage" aria-labelledby="wip-heading">\n'
            '  <div class="word-curtain"><h2 id="wip-heading"><span>Progress</span></h2>%s</div>\n'
            '  <ul class="photo-grid" role="list">\n%s\n  </ul>\n'
            '</section>\n' % (intro, cells)
        )

    def progress_banner(self, coll, works):
        """The notice at the top of a collection that is still being made:
        a line about it, one mark per work — finished, being made, to come —
        and where to follow the making.

        A placeholder counts as finished once its arc is over or Etsy lists
        a piece of the same title."""
        prog = coll["in_progress"]
        if not prog:
            return ""
        listed = {m.slugify(w["title"]) for w in works}
        marks, now, done, upcoming = [], [], 0, None
        for p in coll["placeholder_works"]:
            key, label = self.making_state(p)
            if m.slugify(p["title"]) in listed:
                key, label = "finished", "Finished"
            if key == "finished":
                done += 1
                state = "done"
            elif key == "planned":
                state = "todo"
                start = (p.get("making") or {}).get("start")
                if start and start > self.today and (not upcoming or start < upcoming[1]):
                    upcoming = (p["title"], start, label)
            else:
                state = "now"
                now.append("%s (%s)" % (p["title"], label.lower()))
            marks.append('    <li class="progress-mark progress-mark-%s" title="%s: %s"></li>'
                         % (state, esc(p["title"]), esc(label)))
        summary = []
        if marks:
            summary.append("%d of %d finished" % (done, len(marks)))
        if now:
            summary.append("Now: %s" % ", ".join(now))
        elif upcoming:
            summary.append("Next: %s, %s" % (upcoming[0], upcoming[2].replace("From", "from")))
        lines = ['<aside class="progress-banner" aria-labelledby="progress-flag">',
                 '  <p class="progress-flag label" id="progress-flag">%s</p>' % esc(prog["label"])]
        if prog["note"]:
            lines.append('  <p class="progress-note">%s</p>' % esc(prog["note"]))
        if marks:
            lines += ['  <ol class="progress-track" role="list" aria-hidden="true">'] + marks + ['  </ol>']
        if summary:
            lines.append('  <p class="progress-summary">%s</p>' % esc(" · ".join(summary)))
        follow = self.cfg.get("instagram_url")
        if follow:
            lines.append('  <p><a class="link" href="%s" rel="me noopener">Follow the making on Instagram</a></p>'
                         % esc(follow))
        lines.append('</aside>')
        return "\n".join(lines)

    @staticmethod
    def works_grid(cards_html):
        return '  <ul class="work-grid series-grid">\n%s\n  </ul>' % cards_html

    def shown_placeholders(self, coll, works):
        """The stand-ins an in-progress collection shows: the works finished
        or being made, and not yet on Etsy; with none being made, the next
        one to start. Works still to come are only marks in the banner.
        None with show_making off."""
        if not coll["show_making"]:
            return []
        listed = {m.slugify(w["title"]) for w in works}
        waiting = [p for p in coll["placeholder_works"] if m.slugify(p["title"]) not in listed]
        states = [self.making_state(p)[0] for p in waiting]
        shown = [p for p, key in zip(waiting, states) if key != "planned"]
        if "planned" in states and all(k in ("planned", "finished") for k in states):
            todo = [p for p, key in zip(waiting, states) if key == "planned"]
            dated = [p for p in todo if (p.get("making") or {}).get("start")]
            nxt = min(dated, key=lambda p: p["making"]["start"]) if dated else todo[0]
            shown = [p for p in waiting if p is nxt or p in shown]
        return shown

    def collection_works(self, coll, works, unlisted, rel, making_now=()):
        """The grid of a collection page: Etsy pieces in canonical order, then
        pieces that aren't on Etsy, split into the collection's sections (if
        it has any) and, with landscape_first, landscapes before portraits.
        An in-progress collection ends with the stand-ins in `making_now`."""
        details = coll["work_details"]
        items = []  # (section id, is landscape, card html)
        for w in works:
            detail = details.get(m.slugify(w["title"]) or "")
            cover = w["cover"] or {}
            items.append(((detail or {}).get("section"),
                          (cover.get("width") or 0) > (cover.get("height") or 0),
                          self.card(w, rel, with_spec=True, linked=False, detail=detail)))
        for p in unlisted:
            image = p["image"] or {}
            items.append((p.get("section"),
                          (image.get("width") or 0) > (image.get("height") or 0),
                          self.placeholder_card(p, rel)))
        for p in making_now:
            items.append((None, False, self.placeholder_card(p, rel, True)))

        def cards(group):
            if coll["landscape_first"]:
                group = sorted(group, key=lambda it: not it[1])  # stable
            return "\n".join(it[2] for it in group)

        if not coll["sections"]:
            return self.works_grid(cards(items))
        blocks = []
        for sec in coll["sections"]:
            group = [it for it in items if it[0] == sec["id"]]
            if not group:
                continue
            hid = "section-%s" % sec["id"]
            head = ['  <header class="works-section-header">',
                    '    <h3 class="title" id="%s">%s</h3>' % (esc(hid), esc(sec["title"]))]
            if sec.get("subtitle"):
                head.append('    <p class="works-section-subtitle">%s</p>' % esc(sec["subtitle"]))
            if sec.get("intro"):
                head.append('    <p class="lead works-section-intro">%s</p>' % esc(sec["intro"]))
            head.append('  </header>')
            blocks.append('<section class="works-section" aria-labelledby="%s">\n%s\n%s\n</section>'
                          % (esc(hid), "\n".join(head), self.works_grid(cards(group))))
        rest = [it for it in items if it[0] is None]
        if rest:
            blocks.append('<section class="works-section">\n%s\n</section>' % self.works_grid(cards(rest)))
        return "\n".join(blocks)

    def check_unfinished(self, coll):
        """Warn when a switched-on collection still has template text in it.

        scripts/collection.py fills a new collection with TODO prompts; they
        are fine while it is off, and should never reach the live site.
        """
        texts = [coll.get("intro") or "", coll.get("banner_alt") or ""]
        texts += [p.get("title", "") for p in coll["placeholder_works"]]
        path = os.path.join(CONTENT, "collections", "%s.txt" % coll["slug"])
        if os.path.exists(path):
            texts.append(read(path))
        if any("TODO" in t for t in texts):
            self.warnings.append(
                "collection %r is switched on but still has TODO text from the template"
                % coll["slug"]
            )

    def check_banner(self, coll):
        """Warn about a banner that will 404.

        The static copy loop validates nothing, and base.html's onerror
        placeholder is styled for `figure.img-missing .frame` — outside one it
        degrades badly, so a missing banner should be loud at build time.
        """
        for p in coll["works"]:
            if p["image"] and not os.path.exists(os.path.join(STATIC, p["image"]["src"])):
                self.warnings.append("collection %r: image for %r missing — expected static/%s"
                                     % (coll["slug"], p["title"], p["image"]["src"]))
        for p in coll["placeholder_works"]:
            for ph in (p.get("making") or {}).get("photos") or []:
                if not os.path.exists(os.path.join(STATIC, ph["src"])):
                    self.warnings.append("collection %r: process photo for %r missing — expected static/%s"
                                         % (coll["slug"], p["title"], ph["src"]))
        for ph in (coll["work_in_progress"] or {}).get("photos") or []:
            if not os.path.exists(os.path.join(STATIC, ph["src"])):
                self.warnings.append("collection %r: work in progress photo missing — expected static/%s"
                                     % (coll["slug"], ph["src"]))
        if not coll["banner"]:
            self.warnings.append("collection %r has no banner image" % coll["slug"])
        elif not os.path.exists(os.path.join(STATIC, coll["banner"])):
            self.warnings.append(
                "collection %r: banner missing — expected static/%s" % (coll["slug"], coll["banner"])
            )

    # -- exhibitions -----------------------------------------------------

    def exhibition_photos(self, ex):
        """Show photos, read from static/img/exhibitions/<slug>/.

        A folder rather than a list in site.json: photos arrive in a batch the
        week after a show, usually off a phone, and GitHub's "Add file →
        Upload files" is then the whole job. Filename order is the running
        order, so `01-`, `02-` prefixes are all the control needed.

        The slug has already been validated by exhibitions(), so joining it
        onto a path here is safe by construction rather than by sanitising.
        """
        folder = os.path.join(STATIC, "img", "exhibitions", ex["slug"])
        if not os.path.isdir(folder):
            return []
        alts = ex.get("photo_alt") or {}
        thumbs = os.path.join(folder, "thumbs")
        photos = []
        for name in sorted(os.listdir(folder)):
            if name.startswith(".") or not name.lower().endswith(PHOTO_EXTS):
                continue
            # The filename is percent-encoded, not just HTML-escaped: these are
            # named by hand, and a '#' or '?' in one would otherwise be read as
            # a fragment or query and 404 the photo. esc() does not help here —
            # it is the wrong layer.
            quoted = urllib.parse.quote(name, safe="")
            src = "%s/%s" % (ex["photos_dir"], quoted)
            # A smaller copy under thumbs/ (same name) keeps a long grid light;
            # the link still opens the full photo.
            thumb = ("%s/thumbs/%s" % (ex["photos_dir"], quoted)
                     if os.path.isfile(os.path.join(thumbs, name)) else src)
            photos.append({"name": name, "src": src, "thumb": thumb, "alt": alts.get(name, "")})
        return photos

    def exhibition_meta(self, ex):
        """Date, time and place. The written-out date carries a machine-readable
        datetime beside it, which is what a calendar or a crawler reads."""
        bits = ['<time class="exhibition-date" datetime="%s">%s</time>'
                % (esc(ex["start"].isoformat()), esc(ex["date_label"]))]
        for key, cls in (("time", "exhibition-time"),
                         ("place", "exhibition-place"),
                         ("address", "exhibition-address")):
            if ex.get(key):
                bits.append('<span class="%s">%s</span>' % (cls, esc(ex[key])))
        return '<p class="exhibition-meta">%s</p>' % "".join(bits)

    @staticmethod
    def hero_proof(proof):
        """The line under the home photo: text, or a list of lines kept apart."""
        if not proof:
            return ""
        lines = [proof] if isinstance(proof, str) else proof
        # The newline after each <br> is a space when phones hide the breaks.
        return '<p class="hero-proof">%s</p>' % "<br>\n".join(esc(l) for l in lines)

    def exhibition_banner(self, ex, rel, heading_html, cta_html=""):
        """One poster beside its details. `rel` is an argument for the same
        reason as banner_img()'s: the home teaser renders at '' and the
        show's own page at '../../'."""
        dims = ""
        if ex.get("poster_width") and ex.get("poster_height"):
            dims = ' width="%d" height="%d"' % (
                int(ex["poster_width"]), int(ex["poster_height"])
            )
        return template("partials/exhibition_banner.html").safe_substitute(
            poster_src=esc(rel + ex["poster"]),
            # As with a collection banner, an unset alt means decorative —
            # better than reading the heading out twice.
            poster_alt=esc(ex.get("poster_alt") or ""),
            dim_attrs=dims,
            heading_html=heading_html,
            meta_html=self.exhibition_meta(ex),
            intro_html='<p class="lead">%s</p>' % esc(ex["intro"]) if ex.get("intro") else "",
            cta_html=cta_html,
        )

    def exhibition_opening(self, ex, rel, photos, cta_html=""):
        """How a show with photos opens: three of them side by side, then its
        details set like the head of a section of a collection."""
        when = '<time datetime="%s">%s</time>' % (esc(ex["start"].isoformat()), esc(ex["date_label"]))
        if ex.get("time"):
            when += " · " + esc(ex["time"])
        return template("partials/exhibition_opening.html").safe_substitute(
            photos_html="\n".join(
                '  <li><a href="%s"><img src="%s" alt="%s" decoding="async"></a></li>'
                % (esc(rel + p["src"]), esc(rel + p["src"]), esc(p["alt"]))
                for p in photos),
            title=esc(ex["title"]),
            meta_html="<br>".join([when] + [esc(ex[k]) for k in ("place", "address") if ex.get(k)]),
            intro_html='<p class="lead works-section-intro">%s</p>' % esc(ex["intro"]) if ex.get("intro") else "",
            cta_html=cta_html,
        )

    def lead_photos(self, ex, photos):
        """The three that open the page: "lead_photos", or the first ones."""
        named = {p["name"]: p for p in photos}
        picks = ex.get("lead_photos") or []
        if photos:
            for name in picks:
                if name not in named:
                    self.warnings.append("exhibition %r: lead photo %r is not among its photos"
                                         % (ex["slug"], name))
        return ([named[n] for n in picks if n in named] or photos)[:3]

    def exhibition_row(self, ex, rel):
        """A show on the index, laid out like a collection on theirs: words in
        one column, and beside them the poster and a photo of the evening —
        "teaser_photo", or the first. The poster stands alone until there are
        photos."""
        photos = self.exhibition_photos(ex)
        pick = ex.get("teaser_photo")
        photo = next((p for p in photos if p["name"] == pick), None)
        if pick and photos and not photo:
            self.warnings.append("exhibition %r: teaser_photo %r is not among its photos"
                                 % (ex["slug"], pick))
        photo = photo or (photos[0] if photos else None)
        images = []
        if ex["poster"] or not photo:
            images.append((ex["poster"] or "img/placeholder.svg", ex.get("poster_alt") or ""))
        if photo:
            images.append((photo["src"], photo["alt"]))
        return template("partials/exhibition_row.html").safe_substitute(
            rel=rel,
            slug=esc(ex["slug"]),
            path=esc(ex["path"]),
            title=esc(ex["title"]),
            meta_html="<br>".join(esc(b) for b in (ex["date_label"], ex.get("place")) if b),
            intro_html='    <p>%s</p>' % esc(ex["intro"]) if ex.get("intro") else "",
            tiles_html="\n".join(
                '    <li class="series-tile"><img src="%s" alt="%s" loading="lazy" decoding="async"></li>'
                % (esc(rel + src), esc(alt)) for src, alt in images),
        )

    def exhibition_section(self, heading, slug, items, rel):
        """One part of the index, under its big word like those of a
        collection. An empty part renders nothing at all rather
        than a heading over a void — a site with no past shows yet should not
        advertise the fact."""
        if not items:
            return ""
        return (
            '<section class="works word-stage shows-%s" aria-labelledby="%s-heading">\n'
            '  <div class="word-curtain"><h2 id="%s-heading"><span>%s</span></h2></div>\n'
            '<div class="home-series">\n%s\n</div>\n</section>'
            % (slug, slug, slug, esc(heading),
               "\n".join(self.exhibition_row(e, rel) for e in items))
        )

    def check_poster(self, ex):
        """Warn about a poster that will 404 — same reasoning as check_banner:
        the static copy loop validates nothing, so a missing file should be
        loud at build time rather than a placeholder on the live site."""
        if not ex["poster"]:
            self.warnings.append("exhibition %r has no poster image" % ex["slug"])
        elif not os.path.exists(os.path.join(STATIC, ex["poster"])):
            self.warnings.append(
                "exhibition %r: poster missing — expected static/%s" % (ex["slug"], ex["poster"])
            )

    def rsvp_live(self, ex):
        """Whether the booking link should be shown at all: there is one, and
        the show has not happened yet.

        One predicate rather than the same condition written at each call
        site — the show's own page and the home teaser must never disagree
        about whether tickets are still a thing.
        """
        return bool(ex["rsvp_url"]) and not self.is_past(ex)

    def exhibition_cta(self, ex, buttons):
        """The RSVP line and the row of buttons under a show's details.

        `buttons` are already-rendered links belonging to the calling page;
        the RSVP goes in front of them, because booking a place is the one
        thing a visitor to an upcoming show is there to do. Empty strings are
        dropped, so a caller can pass a conditional link without guarding it.
        """
        row = [b for b in ([self.rsvp_button(ex)] + list(buttons)) if b]
        out = ""
        if self.rsvp_live(ex):
            out += '<p class="exhibition-rsvp">%s</p>\n' % esc(
                ex.get("rsvp_note") or "Reserve your spot here."
            )
        if row:
            out += '<p class="exhibition-actions">%s</p>' % "".join(
                "\n      %s" % b for b in row
            )
        return out

    def rsvp_button(self, ex):
        if not self.rsvp_live(ex):
            return ""
        return '<a class="button" href="%s" rel="noopener">%s</a>' % (
            esc(ex["rsvp_url"]), esc(ex.get("rsvp_label") or "RSVP")
        )

    def build_exhibition_page(self, ex):
        out_path = "%s%s/index.html" % (EXHIBITIONS_PATH, ex["slug"])
        rel = rel_prefix(out_path)
        photos = self.exhibition_photos(ex)

        # A show often *is* a collection hung on a wall, so link the two when
        # the slug resolves. An unmatched slug warns rather than failing: the
        # show itself is still worth publishing.
        coll = next((c for c in self.collections if c["slug"] == ex.get("collection")), None)
        if ex.get("collection") and not coll and ex["collection"] not in self.hidden_collections:
            self.warnings.append(
                "exhibition %r: collection %r matches no entry in site.json — link omitted"
                % (ex["slug"], ex["collection"])
            )
        see = ('<a class="cta" href="%s%s"><span class="f-line">See the collection</span></a>' if photos
               else '<a class="button button-quiet" href="%s%s">See the collection</a>')
        cta_html = self.exhibition_cta(ex, [see % (rel, esc(coll["path"])) if coll else ""])
        leads = self.lead_photos(ex, photos)

        credit_html = ""
        if photos and ex.get("photo_credit"):
            credit = esc(ex["photo_credit"])
            if ex.get("photo_credit_url"):
                credit = '<a href="%s" rel="noopener">%s</a>' % (
                    esc(ex["photo_credit_url"]), credit)
            credit_html = '<p class="photo-credit">Photos by %s</p>' % credit

        # The photos that do not open the page. With none left over there is no
        # section, and the credit goes with the details instead.
        rest = [p for p in photos if p not in leads]
        shown = ""
        if rest:
            shown = '  <ul class="photo-grid" data-photos>\n%s\n  </ul>' % "\n".join(
                '    <li class="photo-card">\n'
                '      <a href="%s%s">\n'
                '        <div class="frame">\n'
                '          <img src="%s%s" alt="%s" loading="lazy" decoding="async">\n'
                '        </div>\n'
                '      </a>\n'
                '    </li>' % (rel, esc(p["src"]), rel, esc(p["thumb"]), esc(p["alt"]))
                for p in rest
            )
        elif photos:
            cta_html += credit_html
        elif self.is_past(ex):
            shown = '<p class="empty-note">Photos from this show are still being added.</p>'
        else:
            shown = '<p class="empty-note">Photos will appear here after the show.</p>'
        photos_html = shown and (
            '<section class="works word-stage show-gallery" aria-labelledby="photos-heading">\n'
            '  <div class="word-curtain"><h2 id="photos-heading"><span>Photos</span></h2>%s</div>\n'
            '%s\n</section>' % (credit_html if rest else "", shown))

        main_html = template("exhibition.html").safe_substitute(
            rel=rel,
            banner_html=self.exhibition_opening(ex, rel, leads, cta_html) if photos else
            self.exhibition_banner(ex, rel, "<h1>%s</h1>" % esc(ex["title"]), cta_html),
            statement_html=self.exhibition_statement(ex),
            photos_html=photos_html,
            viewer_html=template("partials/photo_viewer.html").safe_substitute(
                rel=rel, viewer_label="Photos from the show") if photos else "",
        )

        ld = {
            "@context": "https://schema.org",
            "@type": "ExhibitionEvent",
            "name": ex["title"],
            "startDate": ex["start"].isoformat(),
            "endDate": (ex["end"] or ex["start"]).isoformat(),
            "eventStatus": "https://schema.org/EventScheduled",
            "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
            "url": urllib.parse.urljoin(self.base_url, ex["path"]),
            "performer": {"@type": "Person", "name": self.cfg["title"]},
        }
        if ex.get("place") or ex.get("address"):
            place = {"@type": "Place", "name": ex.get("place") or ex.get("address")}
            if ex.get("address"):
                place["address"] = ex["address"]
            ld["location"] = place
        if ex.get("intro"):
            ld["description"] = ex["intro"]
        if ex["poster"]:
            ld["image"] = urllib.parse.urljoin(self.base_url, ex["poster"])

        summary = ex.get("intro") or "%s — %s%s." % (
            ex["title"], ex["date_label"], ", %s" % ex["place"] if ex.get("place") else ""
        )
        self.render_page(
            out_path, main_html,
            title="%s — %s" % (ex["title"], self.cfg["title"]),
            description=summary[:300],
            og_type="article",
            og_image=urllib.parse.urljoin(self.base_url, ex["poster"]) if ex["poster"] else None,
            head_extra_html='<script type="application/ld+json">%s</script>' % json_ld(ld),
            active=EXHIBITIONS_PATH, changefreq="monthly", band="inquire",
        )

    def exhibition_statement(self, ex):
        """An optional note about the show, from content/exhibitions/<slug>.txt.

        Same shape and same opt-in rule as a collection's foreword, and it
        reuses that partial: two tinted panels that behaved differently would
        be a worse site than one that behaves the same way twice.
        """
        path = os.path.join(CONTENT, "exhibitions", "%s.txt" % ex["slug"])
        if not os.path.exists(path):
            return ""
        body = paragraphs(read(path))
        if not body:
            return ""
        role = ex.get("statement_role") or ex["date_label"]
        return template("partials/collection_foreword.html").safe_substitute(
            foreword_body_html=body,
            foreword_by=esc(ex.get("statement_by") or self.cfg["title"]),
            foreword_role_html=
            '<span class="foreword-date">%s</span>' % esc(" · %s" % role) if role else "",
        )

    def build_collections_index(self, members):
        """Every `in_nav` collection, each in the same band the home page
        gives it. With none, no page — and no menu entry pointing at it."""
        listed = [c for c in self.collections if c.get("in_nav")]
        if not listed:
            return
        out_path = "%sindex.html" % COLLECTIONS_PATH
        rel = rel_prefix(out_path)
        series_html = "\n\n".join(
            self.series_teaser(coll, members.get(coll["slug"], []), rel) for coll in listed)
        main_html = template("collections_index.html").safe_substitute(
            rel=rel,
            heading_html=in_steps(formula(
                ["(Collections)^!", "Each collection decodes", "a different {signal}^t"], rel, "hero",
                "Collections. Each collection decodes a different signal.")),
            pyramids_json=self.hero_pyramids,
            series_html=series_html,
        )
        ld = {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "Collections",
            "url": urllib.parse.urljoin(self.base_url, COLLECTIONS_PATH),
            "mainEntity": {
                "@type": "ItemList",
                "itemListElement": [
                    {"@type": "ListItem", "position": i + 1,
                     "url": urllib.parse.urljoin(self.base_url, c["path"]), "name": c["title"]}
                    for i, c in enumerate(listed)
                ],
            },
        }
        self.render_page(
            out_path, main_html,
            title="Collections — %s" % self.cfg["title"],
            description="Collections of work by %s." % self.cfg["title"],
            head_extra_html='<script type="application/ld+json">%s</script>' % json_ld(ld),
            active=COLLECTIONS_PATH, changefreq="weekly",
        )

    def build_exhibitions_index(self):
        out_path = "%sindex.html" % EXHIBITIONS_PATH
        rel = rel_prefix(out_path)
        upcoming, past = self.upcoming(), self.past()
        now = [e for e in upcoming if e["start"] <= self.today]
        coming = [e for e in upcoming if e["start"] > self.today]

        main_html = template("exhibitions_index.html").safe_substitute(
            rel=rel,
            heading_html=in_steps(formula(
                ["(Exhibitions)^∑", "Where the {noise}^t", "meets the wall."], rel, "hero",
                "Exhibitions. Where the noise meets the wall.")),
            pyramids_json=self.hero_pyramids,
            now_html=self.exhibition_section("Now", "now", now, rel),
            next_html=self.exhibition_section("Next", "next", coming, rel),
            past_html=self.exhibition_section("Past", "past", past, rel),
            empty_html="" if self.exhibitions else
            '<p class="empty-note">Nothing in the diary right now.</p>',
        )

        ld = {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "Exhibitions",
            "url": urllib.parse.urljoin(self.base_url, EXHIBITIONS_PATH),
            "mainEntity": {
                "@type": "ItemList",
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "url": urllib.parse.urljoin(self.base_url, e["path"]),
                        "name": e["title"],
                    }
                    for i, e in enumerate(upcoming + past)
                ],
            },
        }
        self.render_page(
            out_path, main_html,
            title="Exhibitions — %s" % self.cfg["title"],
            description="Exhibitions and events featuring work by %s." % self.cfg["title"],
            head_extra_html='<script type="application/ld+json">%s</script>' % json_ld(ld),
            active=EXHIBITIONS_PATH, changefreq="weekly",
        )

    def build_work_page(self, work):
        out_path = "works/%s/index.html" % work["slug"]
        rel = rel_prefix(out_path)
        main_image_html, thumbs_html = self.gallery(work, rel)

        description_html = "\n    ".join(
            '<p class="work-description">%s</p>' % esc(p.strip())
            for p in (work["description"] or "").split("\n") if p.strip()
        )

        # A resolved collection is rendered as a link using the *configured*
        # title, so no Etsy-authored text reaches the page at all, and its
        # spec row is dropped — here rather than in view(), so that an
        # unrecognised label degrades to the current behaviour instead of
        # losing the artist's text.
        coll = self.by_collection.get(work["collection"])
        details = work["details"]
        collection_html = ""
        if coll:
            details = [(k, v) for k, v in details if k.strip().lower() != m.COLLECTION_LABEL]
            collection_html = '<p class="work-collection">Part of <a href="%s%s">%s</a></p>' % (
                rel, esc(coll["path"]), esc(coll["title"])
            )
        elif work["collection"] in self.hidden_collections:
            details = [(k, v) for k, v in details if k.strip().lower() != m.COLLECTION_LABEL]
        elif work["collection"]:
            self.warnings.append(
                "%s: Collection %r matches no entry in site.json — shown as a plain detail row"
                % (work["id"], work["collection_label"])
            )

        details_html = ""
        if details:
            rows = "\n".join(
                "        <div><dt>%s</dt><dd>%s</dd></div>" % (esc(k), esc(v))
                for k, v in details
            )
            details_html = '<dl class="work-details">\n%s\n      </dl>' % rows

        # No price and no shop link: originals are sold by conversation.
        main_html = template("work.html").safe_substitute(
            rel=rel,
            back_html='<a href="%s%s">&larr; %s</a>' % (rel, esc(coll["path"]), esc(coll["title"]))
            if coll else '<a href="%sworks/">&larr; Archive</a>' % rel,
            title=esc(work["title"]),
            status=esc(work["status"]),
            status_label=esc("Available" if work["available"] else "Sold"),
            collection_html=collection_html,
            description_html=description_html,
            details_html=details_html,
            inquire_html=self.inquire_button(),
            main_image_html=main_image_html,
            thumbs_html=thumbs_html,
        )

        ld = {
            "@context": "https://schema.org",
            "@type": "VisualArtwork",
            "name": work["title"],
            "creator": {"@type": "Person", "name": self.cfg["title"]},
            "url": urllib.parse.urljoin(self.base_url, "works/%s/" % work["slug"]),
        }
        if work["description"]:
            ld["description"] = work["description"]
        if self.abs_img(work):
            ld["image"] = [i["full"] or i["src"] for i in work["images"] if not i.get("is_local")] \
                          or self.abs_img(work)
        for key, value in details:
            if key.lower() == "type":
                ld["artform"] = value
            elif key.lower() == "size":
                ld["size"] = value

        summary = work["description"] or "%s by %s." % (work["title"], self.cfg["title"])
        self.render_page(
            out_path, main_html,
            title="%s — %s" % (work["title"], self.cfg["title"]),
            description=summary[:300],
            og_type="article",
            og_image=self.abs_img(work),
            head_extra_html='<script type="application/ld+json">%s</script>' % json_ld(ld),
            active=coll["path"] if coll else None,
        )

    # -- pages -----------------------------------------------------------

    def build(self):
        works = m.visible_works(self.db)
        # Etsy wins: a piece it no longer lists leaves every grid, collection
        # and feed. Its page is still built below, so inbound links, shared
        # posts and search results keep resolving instead of 404ing.
        listed = [w for w in works if w["on_etsy"] and not w["superseded_by"]]
        available = [w for w in listed if w["available"]]
        sold = [w for w in listed if not w["available"]]
        featured = [w for w in available if w["featured"]] or available
        members = collection_members(listed, self.by_collection)

        for coll in self.collections:
            self.check_banner(coll)
            self.check_spotlight(coll)
            self.check_unfinished(coll)
        for ex in self.exhibitions:
            self.check_poster(ex)

        # Each collection gets its own band on the home page — title, a line
        # about it, a way in, and a few pieces from it — one after another,
        # the way a gallery site walks you through its series.
        home_series_html = "\n\n".join(
            self.series_teaser(coll, members.get(coll["slug"], []), "")
            for coll in self.collections if coll.get("on_home")
        )
        if home_series_html:
            home_series_html = '<div class="home-series">\n%s\n</div>' % home_series_html

        # Only shows still ahead of us, and only those that asked. A past show
        # taking up the top of the home page would be the site telling people
        # to turn up to something that already happened.
        #
        # Details turns quiet when there is an RSVP beside it: the home page is
        # where most people land, so booking should be the one filled button.
        home_exhibitions = "\n".join(
            self.exhibition_banner(
                ex, "",
                "<h2>%s</h2>" % esc(ex["title"]),
                self.exhibition_cta(ex, [
                    '<a class="button%s" href="%s">Details</a>'
                    % (" button-quiet" if self.rsvp_live(ex) else "", esc(ex["path"]))
                ]),
            )
            for ex in self.upcoming() if ex.get("on_home")
        )

        # Upcoming shows sit side by side in one row, above the series — they
        # are the ones with a date on them. Built here rather than in the
        # template so that a home page with none emits no empty row, and one
        # with a single show still gets the wrapper, which is what the
        # :only-child rule in style.css widens back out.
        home_banners_html = ""
        if home_exhibitions:
            home_banners_html = '<div class="home-banners">\n%s\n</div>' % home_exhibitions

        home_cfg = self.cfg.get("home") or {}
        home_name = home_cfg.get("name") or self.cfg["title"]
        press_html = ""
        if self.press:
            logos = "\n".join(
                '    <li>%s</li>' % (
                    '<img src="%s" alt="%s" loading="lazy" decoding="async">' % (esc(p["logo"]), esc(p["name"]))
                    if p.get("logo") else esc(p["name"]))
                for p in self.press
            )
            press_html = ('<section class="press" aria-label="As seen in">\n'
                          '  <h2 class="press-heading">As seen in</h2>\n'
                          '  <ul class="press-list">\n%s\n  </ul>\n</section>' % logos)
        home = template("home.html").safe_substitute(
            rel="",
            heading_html=in_steps(formula(
                home_cfg.get("formula") or [auto_formula(home_name), self.cfg["tagline"]],
                "", "display", "%s. %s" % (home_name.rstrip("."), self.cfg["tagline"]))),
            proof_html=self.hero_proof(home_cfg.get("proof")),
            hero_photo_html=photo_html(self.hero_photo, "", "hero-photo", lazy=False),
            press_html=press_html,
            pyramids_json=self.hero_pyramids,
            home_banners_html=home_banners_html,
            home_series_html=home_series_html,
            dm_url=esc(self.dm_url),
        )
        self.render_page(
            "index.html", home,
            title="%s — %s" % (self.cfg["title"], self.cfg["tagline"]),
            description=self.cfg["description"],
            og_image=self.share_image or (self.abs_img(featured[0]) if featured else None),
            changefreq="weekly", active="",
        )

        # Everything Etsy lists, kept as an unlisted archive: not in the nav,
        # not in the sitemap, not indexed. Older and off-series pieces stay
        # reachable from links already out there without diluting the series.
        sold_section = ""
        if sold:
            sold_section = (
                '<section class="works" aria-labelledby="sold-heading">\n'
                '  <h2 id="sold-heading" class="section-heading">Sold</h2>\n'
                '  <ul class="work-grid">\n%s\n  </ul>\n</section>' % self.grid(sold, "../")
            )
        works_index = template("works_index.html").safe_substitute(
            rel="../",
            intro=esc("Earlier work and pieces outside the current series."),
            available_html=self.grid(available, "../"),
            available_empty_html="" if available else
            '<p class="empty-note">Nothing here at the moment.</p>',
            sold_section_html=sold_section,
        )
        self.render_page(
            "works/index.html", works_index,
            title="Archive — %s" % self.cfg["title"],
            description="Earlier work by %s." % self.cfg["title"],
            head_extra_html='<meta name="robots" content="noindex, follow">',
            in_sitemap=False,
        )

        for work in works:
            self.build_work_page(work)

        for coll in self.collections:
            self.build_collection_page(coll, members.get(coll["slug"], []))
        self.build_collections_index(members)

        # The index exists whenever any show is configured; a site with none
        # keeps the section — and its nav entry — off entirely.
        if self.exhibitions:
            self.build_exhibitions_index()
            for ex in self.exhibitions:
                self.build_exhibition_page(ex)

        # Setup page for the photo bookmarklet. Not in the nav or the sitemap —
        # it exists so the artist can reach it from any device.
        tools = template("tools.html").safe_substitute(
            rel="../",
            bookmarklet_href=esc(bookmarklet(os.path.join(ROOT, "tools", "grab-photos.js"))),
        )
        self.render_page(
            "tools/index.html", tools,
            title="Add photos — %s" % self.cfg["title"],
            description="Internal helper for adding artwork photos.",
            head_extra_html='<meta name="robots" content="noindex, nofollow">',
            in_sitemap=False,
        )

        about = template("about.html").safe_substitute(
            rel="../",
            about_html=numbered_paragraphs(read(os.path.join(CONTENT, "about.txt"))),
            about_photo_html=photo_html(self.about_photo, "../", "about-photo", lazy=False),
            more_html=more_section(self.book_html(self.about_book, "../")),
            heading_html=in_steps(formula(
                (self.cfg.get("about") or {}).get("formula") or auto_formula(self.cfg["title"]),
                "../", "hero", "About %s" % self.cfg["title"])),
            inquire_html=self.dm_cta("DM me on (Instagram)^n", "../"),
            pyramids_json=self.hero_pyramids,
        )
        self.render_page(
            "about/index.html", about,
            title="About — %s" % self.cfg["title"],
            description="About %s (%s), artist and software engineer based in London."
                        % (self.cfg["title"], self.cfg["author"]),
            active="about/", changefreq="yearly",
        )

        # The newsletter landing page: the link in the Instagram bio. It is the
        # signup itself, so it skips the band above the footer.
        signal = template("signal.html").safe_substitute(signup_html=self.signup("../"))
        self.render_page(
            "signal/index.html", signal,
            title="Newsletter — %s" % self.cfg["title"],
            description="New artworks, events and random giveaways from %s, "
                        "once a month by email." % self.cfg["title"],
            band=None,
        )

        # Contact was merged into About; keep the old URL working for links
        # already out there.
        self.write("contact/index.html", (
            '<!doctype html>\n<meta charset="utf-8">\n<title>About — %s</title>\n'
            '<meta name="robots" content="noindex">\n'
            '<link rel="canonical" href="%s">\n'
            '<meta http-equiv="refresh" content="0; url=../about/">\n'
            '<a href="../about/">Let\'s connect</a>\n'
        ) % (esc(self.cfg["title"]), esc(urllib.parse.urljoin(self.base_url, "about/"))))

        # 404 — base_path-absolute, never relative (see module docstring)
        self.write("404.html", template("404.html").safe_substitute(
            analytics_html=self.analytics_html,
            theme_attr=self.theme_attr,
            theme_preview_html=self.theme_preview,
            base_path=esc(self.base_path),
            site_title=esc(self.cfg["title"]),
            dm_url=esc(self.dm_url),
        ))

        urls = "\n".join(
            "  <url><loc>%s</loc><changefreq>%s</changefreq></url>" % (xml_escape(url), freq)
            for url, freq in self.pages
        )
        self.write("sitemap.xml", template("sitemap.xml").safe_substitute(urls_xml=urls))
        self.write("robots.txt", template("robots.txt").safe_substitute(base_url=self.base_url))

        for entry in os.listdir(STATIC):
            if entry in STATIC_SKIP:
                continue
            src = os.path.join(STATIC, entry)
            dst = os.path.join(self.out, entry)
            if os.path.isdir(src):
                shutil.copytree(src, dst, dirs_exist_ok=True,
                                ignore=shutil.ignore_patterns(*STATIC_SKIP))
            else:
                shutil.copy2(src, dst)
        self.write(".nojekyll", "")

        return len(self.pages)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=DEFAULT_OUT)
    ap.add_argument("--base-url", help="override site.json (for rehearsing the domain cutover)")
    ap.add_argument("--base-path", help="override site.json")
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args(argv)

    with open(os.path.join(ROOT, "data", "site.json"), encoding="utf-8") as fh:
        cfg = json.load(fh)
    if args.base_url:
        cfg["base_url"] = args.base_url
    if args.base_path:
        cfg["base_path"] = args.base_path
    cfg["base_url"] = cfg["base_url"].rstrip("/") + "/"
    cfg["base_path"] = cfg["base_path"].rstrip("/") + "/"

    works_path = os.path.join(ROOT, "data", "works.json")
    if os.path.exists(works_path):
        with open(works_path, encoding="utf-8") as fh:
            db = json.load(fh)
    else:
        sys.stderr.write("warning: %s missing — building an empty site.\n"
                         "Run scripts/sync_etsy.py first.\n" % works_path)
        db = m.empty_db()

    # Captured galleries are applied here as well as in the sync, so that
    # committing data/images/<id>.json and pushing is enough to publish the
    # gallery — no sync run required.
    try:
        applied = m.apply_manual_images_to_db(db, m.load_manual_images(IMAGES_DIR))
    except ValueError as exc:
        sys.stderr.write("error: %s\n" % exc)
        return 2
    if applied and args.verbose:
        sys.stderr.write("applied captured galleries for: %s\n" % ", ".join(applied))

    # Construct before wiping the output: a refused GA id or collection slug
    # should not cost you the previous build.
    try:
        site = Site(cfg, db, args.out)
    except ValueError as exc:
        # A bad value is refused, not escaped — say so plainly instead of
        # ending the run in a traceback.
        sys.stderr.write("error: %s\n" % exc)
        return 2

    if os.path.exists(args.out):
        shutil.rmtree(args.out)
    os.makedirs(args.out)

    count = site.build()
    print("built %d pages into %s" % (count, os.path.relpath(args.out, ROOT)))
    # Warnings go on stdout too: nobody reads the stderr of a green CI run.
    for warning in site.warnings:
        print("warning: %s" % warning)
    return 0


if __name__ == "__main__":
    sys.exit(main())
