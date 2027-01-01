"""Tests for the Etsy feed parser and the works.json merge rules.

The FIX fixture is the real feed as returned by Etsy on 2026-08-31.
"""

import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))

import msuplib as m  # noqa: E402

FIX_FEED = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
    <title>Etsy Shop for MSupShop</title>
    <link>https://www.etsy.com/shop/MSupShop?ref=rss</link>
    <item>
        <title>FIX by MSupShop</title>
        <description>&lt;p class="image"&gt;&lt;img src="https://i.etsystatic.com/59829812/r/il/a00f5d/8503570133/il_570xN.8503570133_1rfk.jpg" border="0" width="570" height="429" /&gt;&lt;/p&gt;&lt;p class="price"&gt;25.00 GBP&lt;/p&gt;&lt;p class="description"&gt;Title: FIX&lt;br /&gt;Description: The weekend is over and you need to start fixing your life.&lt;br /&gt;Type: hand drawn original&lt;br /&gt;Size: A3 (29.7 x 42.0 cm)&lt;br /&gt;Framed: Recycled Frame&lt;/p&gt;</description>
        <pubDate>Mon, 31 Aug 2026 04:35:46 -0400</pubDate>
        <link>https://www.etsy.com/uk/listing/4565863595/fix?ref=rss</link>
        <guid>https://www.etsy.com/uk/listing/4565863595/fix</guid>
    </item>
</channel></rss>
""".encode()

EMPTY_FEED = b"""<?xml version="1.0"?>
<rss version="2.0"><channel><title>Etsy Shop for MSupShop</title></channel></rss>
"""


def feed_with(description, title="THING by MSupShop", guid="https://www.etsy.com/uk/listing/999/thing"):
    import html as h
    return (
        '<?xml version="1.0"?><rss version="2.0"><channel>'
        "<title>Etsy Shop for MSupShop</title><item>"
        "<title>%s</title><description>%s</description><guid>%s</guid>"
        "</item></channel></rss>" % (title, h.escape(description), guid)
    ).encode()


def feed_with_items(count, start=9000000000):
    """A feed of `count` listings with predictable ids, for window tests.

    Ids ascend from `start`, so feed_with_items(2) is feed_with_items(3) minus
    its last listing — which is what a shrinking window looks like.
    """
    items = "".join(
        '<item><title>Piece %d by MSupShop</title>'
        '<description>&lt;p class="price"&gt;25.00 GBP&lt;/p&gt;</description>'
        "<guid>https://www.etsy.com/uk/listing/%d/piece-%d</guid></item>"
        % (i, start + i, i)
        for i in range(count)
    )
    return (
        '<?xml version="1.0"?><rss version="2.0"><channel>'
        "<title>Etsy Shop for MSupShop</title>%s</channel></rss>" % items
    ).encode()


class TestParse(unittest.TestCase):
    def test_fix_listing(self):
        items, warnings = m.parse_feed(FIX_FEED)
        self.assertEqual(warnings, [])
        self.assertEqual(len(items), 1)
        it = items[0]
        self.assertEqual(it["listing_id"], "4565863595")
        self.assertEqual(it["slug"], "fix")
        self.assertEqual(it["title"], "FIX")
        self.assertEqual(it["price"], {"amount": "25.00", "currency": "GBP", "raw": "25.00 GBP"})
        self.assertEqual(it["fields"]["type"], "hand drawn original")
        self.assertEqual(it["fields"]["size"], "A3 (29.7 x 42.0 cm)")
        self.assertEqual(it["fields"]["framed"], "Recycled Frame")
        self.assertEqual(len(it["images"]), 1, "RSS carries exactly one photo")
        self.assertEqual(it["images"][0]["width"], 570)
        self.assertEqual(it["image_source"], "rss")
        self.assertEqual(it["pub_date"], "2026-08-31")

    def test_canonical_url_drops_locale_and_ref(self):
        """/uk/ would push non-UK buyers into a GBP-first experience."""
        it = m.parse_feed(FIX_FEED)[0][0]
        self.assertEqual(it["url"], "https://www.etsy.com/listing/4565863595/fix")

    def test_shop_suffix_derived_not_hardcoded(self):
        self.assertEqual(m.shop_name("Etsy Shop for OtherShop"), "OtherShop")
        self.assertEqual(m.strip_shop_suffix("FIX by OtherShop", "OtherShop"), "FIX")
        # A title that merely contains "by" must survive intact.
        self.assertEqual(m.strip_shop_suffix("Stand by Me", "MSupShop"), "Stand by Me")

    def test_image_base_and_srcset(self):
        base = m.image_base(
            "https://i.etsystatic.com/59829812/r/il/a00f5d/8503570133/il_570xN.8503570133_1rfk.jpg"
        )
        self.assertIn("il_{size}", base)
        self.assertIn("il_1140xN", m.srcset(base))
        self.assertIn("1140w", m.srcset(base))

    def test_image_base_unrecognised_returns_none(self):
        """An unknown URL shape must degrade to a bare src, not a guessed srcset."""
        self.assertIsNone(m.image_base("https://example.com/photo.jpg"))
        self.assertIsNone(m.srcset(None))

    def test_unknown_labels_preserved(self):
        items, _ = m.parse_feed(feed_with(
            '<p class="description">Title: T<br />Edition: 2 of 5<br />Paper: Cotton rag</p>'
        ))
        self.assertEqual(items[0]["fields"]["title"], "T")
        self.assertEqual(items[0]["extra_fields"], {"Edition": "2 of 5", "Paper": "Cotton rag"})

    def test_no_labels_falls_back_to_body(self):
        items, _ = m.parse_feed(feed_with(
            '<p class="description">Just some free text with no labels at all.</p>'
        ))
        self.assertEqual(items[0]["fields"], {})
        self.assertEqual(items[0]["body"], "Just some free text with no labels at all.")

    def test_continuation_lines_append(self):
        items, _ = m.parse_feed(feed_with(
            '<p class="description">Description: First para.<br />Second para.</p>'
        ))
        self.assertEqual(items[0]["fields"]["description"], "First para.\nSecond para.")

    def test_missing_price_and_image_survive(self):
        items, _ = m.parse_feed(feed_with('<p class="description">Title: T</p>'))
        self.assertEqual(items[0]["price"]["amount"], None)
        self.assertEqual(items[0]["images"], [])

    def test_item_without_listing_id_is_skipped_not_fatal(self):
        items, warnings = m.parse_feed(feed_with("<p>x</p>", guid="https://example.com/nope"))
        self.assertEqual(items, [])
        self.assertEqual(len(warnings), 1)

    def test_escaped_entities_in_prose_are_not_treated_as_tags(self):
        """A literal "<" in the artist's text must not be stripped as a tag.

        At HTML level the prose reads "Ampersands &amp; &lt;brackets&gt;".
        feed_with() escapes once more for XML, ElementTree unescapes that
        layer, and the parser must strip tags BEFORE unescaping the rest —
        otherwise "&lt;brackets&gt;" would become a real tag and be deleted.
        """
        items, _ = m.parse_feed(feed_with(
            '<p class="description">Description: Ampersands &amp; &lt;brackets&gt; survive.</p>'
        ))
        self.assertEqual(items[0]["fields"]["description"], "Ampersands & <brackets> survive.")


class TestMerge(unittest.TestCase):
    def setUp(self):
        self.items, _ = m.parse_feed(FIX_FEED)

    def test_new_work_added(self):
        db, summary = m.merge(m.empty_db(), self.items, now="2026-08-31")
        self.assertEqual(summary["new"], ["4565863595"])
        self.assertTrue(db["works"][0]["sync"]["available"])
        self.assertEqual(db["works"][0]["curation"], m.CURATION_DEFAULTS)

    def test_resync_is_a_noop(self):
        db, _ = m.merge(m.empty_db(), self.items, now="2026-08-31")
        again, summary = m.merge(db, self.items, now="2026-09-05")
        self.assertEqual(summary["changed"], [])
        self.assertEqual(m.dumps(db), m.dumps(again))

    def test_delisted_work_marked_sold_not_deleted(self):
        db, _ = m.merge(m.empty_db(), self.items, now="2026-08-31")
        db, summary = m.merge(db, [], now="2026-09-10", complete=True)
        self.assertEqual(summary["sold"], ["4565863595"])
        self.assertEqual(len(db["works"]), 1, "the work must survive delisting")
        self.assertFalse(db["works"][0]["sync"]["available"])
        self.assertEqual(db["works"][0]["sync"]["delisted_at"], "2026-09-10")
        # Frozen last-known-good data is what keeps the page renderable.
        self.assertEqual(db["works"][0]["etsy"]["title"], "FIX")
        self.assertTrue(db["works"][0]["etsy"]["images"][0]["src"])

    def test_absence_alone_never_marks_sold(self):
        """The regression that marked 31 of 41 works sold out in Nov 2026.

        The shop RSS feed is a ~10-item window, so a work falling out of it is
        the normal case, not a sale. Without `complete` the sync must leave it
        exactly as it was and only report it.
        """
        db, _ = m.merge(m.empty_db(), self.items, now="2026-08-31")
        before = json.dumps(db["works"][0], sort_keys=True)
        db, summary = m.merge(db, [], now="2026-09-10")

        self.assertEqual(summary["sold"], [])
        self.assertEqual(summary["absent"], ["4565863595"])
        self.assertTrue(db["works"][0]["sync"]["available"])
        self.assertIsNone(db["works"][0]["sync"]["delisted_at"])
        self.assertEqual(json.dumps(db["works"][0], sort_keys=True), before)

    def test_repeated_windowed_syncs_do_not_erode_the_catalogue(self):
        """Ten syncs that each show a different single listing must not sell nine."""
        feed = [dict(self.items[0], listing_id=str(9000000000 + i)) for i in range(10)]
        db = m.empty_db()
        for day, item in enumerate(feed, start=1):   # each "window" holds one listing
            db, _ = m.merge(db, [item], now="2026-09-%02d" % day)
        self.assertEqual(len(db["works"]), 10)
        self.assertTrue(all(w["sync"]["available"] for w in db["works"]),
                        "a windowed feed must never erode availability")

    def test_already_sold_work_is_not_reported_absent(self):
        db, _ = m.merge(m.empty_db(), self.items, now="2026-08-31")
        db, _ = m.merge(db, [], now="2026-09-10", complete=True)
        db, summary = m.merge(db, [], now="2026-09-11")
        self.assertEqual(summary["absent"], [], "already sold, nothing to report")
        self.assertEqual(summary["sold"], [])

    def test_relist_clears_sold_state(self):
        db, _ = m.merge(m.empty_db(), self.items, now="2026-08-31")
        db, _ = m.merge(db, [], now="2026-09-10", complete=True)
        db, summary = m.merge(db, self.items, now="2026-09-20")
        self.assertEqual(summary["relisted"], ["4565863595"])
        self.assertTrue(db["works"][0]["sync"]["available"])
        self.assertIsNone(db["works"][0]["sync"]["delisted_at"])


    def test_curation_survives_every_transition(self):
        """The artist's manual edits must never be clobbered by a sync."""
        db, _ = m.merge(m.empty_db(), self.items, now="2026-08-31")
        db["works"][0]["curation"].update(
            {"featured": True, "order": 3, "title_override": "Fix (2026)",
             "alt": "hand written alt", "notes": "framed in oak"}
        )
        snapshot = json.dumps(db["works"][0]["curation"], sort_keys=True)

        db, _ = m.merge(db, self.items, now="2026-09-01")   # update
        db, _ = m.merge(db, [], now="2026-09-10")           # sold
        db, _ = m.merge(db, self.items, now="2026-09-20")   # relisted

        self.assertEqual(json.dumps(db["works"][0]["curation"], sort_keys=True), snapshot)
        self.assertEqual(db["works"][0]["sync"]["first_seen"], "2026-08-31")

    def test_manual_works_are_never_touched(self):
        db = m.empty_db()
        db["works"].append({
            "id": "manual-1", "source": "manual", "etsy": None,
            "sync": {"first_seen": "2020-01-01", "delisted_at": None,
                     "relisted_at": None, "available": False},
            "curation": dict(m.CURATION_DEFAULTS, title_override="Old Piece"),
        })
        before = json.dumps(db["works"][0], sort_keys=True)
        db, _ = m.merge(db, [], now="2026-09-10")
        after = [w for w in db["works"] if w["id"] == "manual-1"][0]
        self.assertEqual(json.dumps(after, sort_keys=True), before)

    def test_output_is_byte_stable_regardless_of_feed_order(self):
        """git diff --quiet is only a valid change detector if this holds."""
        two = self.items + [dict(self.items[0], listing_id="1111111111", slug="other")]
        a, _ = m.merge(m.empty_db(), two, now="2026-08-31")
        b, _ = m.merge(m.empty_db(), list(reversed(two)), now="2026-08-31")
        self.assertEqual(m.dumps(a), m.dumps(b))


class TestView(unittest.TestCase):
    def build_db(self):
        db, _ = m.merge(m.empty_db(), m.parse_feed(FIX_FEED)[0], now="2026-08-31")
        return db

    def test_view_flattens_curation_over_etsy(self):
        db = self.build_db()
        db["works"][0]["curation"]["title_override"] = "Fix (2026)"
        v = m.view(db["works"][0])
        self.assertEqual(v["title"], "Fix (2026)")
        self.assertEqual(v["slug"], "4565863595-fix")
        self.assertTrue(v["available"])

    def test_generated_alt_text_is_descriptive(self):
        v = m.view(self.build_db()["works"][0])
        self.assertEqual(v["alt"], "FIX — hand-drawn original, A3 (29.7 x 42.0 cm)")
        self.assertEqual(v["cover"]["alt"], v["alt"])

    def test_status_override_beats_feed(self):
        db = self.build_db()
        db["works"][0]["curation"]["status_override"] = "sold"
        self.assertFalse(m.view(db["works"][0])["available"])

    def test_hidden_works_excluded(self):
        db = self.build_db()
        db["works"][0]["curation"]["hidden"] = True
        self.assertEqual(m.visible_works(db), [])

    def test_ordering_ignores_pub_date(self):
        """Etsy pubDate is the renewal date; sorting by it would reshuffle the
        grid every time a listing is renewed."""
        db = self.build_db()
        second = json.loads(json.dumps(db["works"][0]))
        second["id"] = "1111111111"
        second["etsy"]["pub_date"] = "2099-01-01"   # far newer renewal
        second["sync"]["first_seen"] = "2026-09-09"  # but seen later
        db["works"].append(second)
        order = [w["id"] for w in m.visible_works(db)]
        self.assertEqual(order, ["4565863595", "1111111111"])

    def test_curation_order_wins(self):
        db = self.build_db()
        second = json.loads(json.dumps(db["works"][0]))
        second["id"] = "1111111111"
        second["sync"]["first_seen"] = "2026-12-01"
        second["curation"]["order"] = 1
        db["works"].append(second)
        self.assertEqual([w["id"] for w in m.visible_works(db)][0], "1111111111")


    def test_archived_image_wins_over_etsy_but_loses_to_override(self):
        """Precedence: curation.image_override > sync.archived_image > Etsy."""
        db = self.build_db()
        work = db["works"][0]
        self.assertFalse(m.view(work)["cover"]["is_local"])

        work["sync"]["archived_image"] = "works/4565863595.jpg"
        v = m.view(work)
        self.assertTrue(v["cover"]["is_local"])
        self.assertEqual(v["cover"]["src"], "works/4565863595.jpg")
        self.assertEqual(len(v["images"]), 1, "a local copy replaces the gallery")
        self.assertIsNone(v["cover"]["srcset"], "a local file has no Etsy size variants")

        work["curation"]["image_override"] = "works/better-shot.jpg"
        self.assertEqual(m.view(work)["cover"]["src"], "works/better-shot.jpg")


class TestEtsyApiImages(unittest.TestCase):
    """The API is what supplies the photos RSS cannot: the per-image URL
    suffix is required and unguessable, so galleries are impossible without it.
    """

    PAYLOAD = json.dumps({
        "count": 3,
        "results": [
            {"listing_image_id": 2, "rank": 2, "full_width": 2000, "full_height": 1500,
             "url_570xN": "https://i.etsystatic.com/1/r/il/aa/222/il_570xN.222_bbbb.jpg",
             "url_fullxfull": "https://i.etsystatic.com/1/r/il/aa/222/il_fullxfull.222_bbbb.jpg",
             "alt_text": "detail of the ink work"},
            {"listing_image_id": 1, "rank": 1, "full_width": 1000, "full_height": 800,
             "url_570xN": "https://i.etsystatic.com/1/r/il/aa/111/il_570xN.111_aaaa.jpg",
             "url_fullxfull": "https://i.etsystatic.com/1/r/il/aa/111/il_fullxfull.111_aaaa.jpg",
             "alt_text": None},
            {"listing_image_id": 3, "rank": 3, "full_width": 900, "full_height": 900,
             "url_fullxfull": "https://i.etsystatic.com/1/r/il/aa/333/il_fullxfull.333_cccc.jpg"},
        ],
    }).encode()

    def fake_fetch(self, captured):
        def _fetch(url, headers=None, **kw):
            captured["url"] = url
            captured["headers"] = headers or {}
            return self.PAYLOAD
        return _fetch

    def test_images_sorted_by_rank_and_key_sent(self):
        captured = {}
        images = m.api_listing_images("4565863595", "KEY123", fetcher=self.fake_fetch(captured))
        self.assertEqual(captured["headers"]["x-api-key"], "KEY123")
        self.assertIn("/listings/4565863595/images", captured["url"])
        # Etsy's own display order, not the order the payload happened to arrive in.
        self.assertEqual([i["width"] for i in images], [1000, 2000, 900])

    def test_srcset_base_derived_and_alt_carried(self):
        images = m.api_listing_images("1", "K", fetcher=self.fake_fetch({}))
        self.assertIn("il_{size}", images[0]["base"])
        self.assertEqual(images[1]["alt"], "detail of the ink work")
        self.assertIsNone(images[0]["alt"])

    def test_falls_back_to_fullxfull_when_no_570(self):
        images = m.api_listing_images("1", "K", fetcher=self.fake_fetch({}))
        self.assertTrue(images[2]["src"].endswith("il_fullxfull.333_cccc.jpg"))

    def test_view_renders_every_api_image(self):
        db, _ = m.merge(m.empty_db(), m.parse_feed(FIX_FEED)[0], now="2026-08-31")
        db["works"][0]["etsy"]["images"] = m.api_listing_images("1", "K", fetcher=self.fake_fetch({}))
        v = m.view(db["works"][0])
        self.assertEqual(len(v["images"]), 3)
        self.assertEqual(v["cover"], v["images"][0])
        # Only the first image carries the descriptive alt; the rest are numbered.
        self.assertIn("view 3", v["images"][2]["alt"])


class TestManualImages(unittest.TestCase):
    """Galleries captured in the browser (Etsy blocks servers from listing pages)."""

    URL = "https://i.etsystatic.com/59829812/r/il/a00f5d/8503570133/il_fullxfull.8503570133_1rfk.jpg"

    def write_gallery(self, directory, listing_id, payload):
        os.makedirs(directory, exist_ok=True)
        with open(os.path.join(directory, "%s.json" % listing_id), "w", encoding="utf-8") as fh:
            json.dump(payload, fh)

    def test_fullxfull_urls_yield_a_srcset(self):
        """Regression: an earlier size-token regex matched 570xN and 180x180 but
        not fullxfull — which is the only shape the bookmarklet emits."""
        base = m.image_base(self.URL)
        self.assertIsNotNone(base, "fullxfull must be recognised")
        self.assertIn("il_{size}", base)
        self.assertIn("il_1140xN", m.srcset(base))

    def test_all_etsy_size_tokens_recognised(self):
        for token in ("il_570xN", "il_180x180", "il_fullxfull", "il_75x75"):
            url = self.URL.replace("il_fullxfull", token)
            self.assertIsNotNone(m.image_base(url), token)

    def test_accepts_both_string_and_object_entries(self):
        with tempfile.TemporaryDirectory() as d:
            self.write_gallery(d, "4565863595", [
                self.URL,
                {"url": self.URL.replace("8503570133", "8503570200"), "w": 3000, "h": 2250},
            ])
            galleries = m.load_manual_images(d)
            images = galleries["4565863595"]
            self.assertEqual(len(images), 2)
            self.assertIsNone(images[0]["width"], "a bare URL carries no dimensions")
            self.assertEqual((images[1]["width"], images[1]["height"]), (3000, 2250))

    def test_captured_gallery_replaces_the_rss_photo(self):
        with tempfile.TemporaryDirectory() as d:
            self.write_gallery(d, "4565863595", [self.URL, self.URL.replace("8503570133", "999")])
            items, _ = m.parse_feed(FIX_FEED)
            self.assertEqual(len(items[0]["images"]), 1)
            applied = m.apply_manual_images(items, m.load_manual_images(d))
            self.assertEqual(applied, ["4565863595"])
            self.assertEqual(len(items[0]["images"]), 2)
            self.assertEqual(items[0]["image_source"], "file")

    def test_listing_without_a_file_keeps_its_rss_photo(self):
        with tempfile.TemporaryDirectory() as d:
            items, _ = m.parse_feed(FIX_FEED)
            self.assertEqual(m.apply_manual_images(items, m.load_manual_images(d)), [])
            self.assertEqual(items[0]["image_source"], "rss")
            self.assertEqual(len(items[0]["images"]), 1)

    def test_missing_directory_is_not_an_error(self):
        self.assertEqual(m.load_manual_images("/nonexistent/path/images"), {})

    def test_malformed_file_raises_rather_than_silently_dropping(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "123.json"), "w", encoding="utf-8") as fh:
                fh.write("{not json")
            with self.assertRaises(ValueError):
                m.load_manual_images(d)

    def test_non_list_file_raises(self):
        with tempfile.TemporaryDirectory() as d:
            self.write_gallery(d, "123", {"url": self.URL})
            with self.assertRaises(ValueError):
                m.load_manual_images(d)

    def test_readme_and_junk_files_ignored(self):
        with tempfile.TemporaryDirectory() as d:
            self.write_gallery(d, "4565863595", [self.URL])
            with open(os.path.join(d, "README.txt"), "w", encoding="utf-8") as fh:
                fh.write("not a gallery")
            self.assertEqual(list(m.load_manual_images(d)), ["4565863595"])

    def test_first_entry_becomes_the_cover(self):
        with tempfile.TemporaryDirectory() as d:
            second = self.URL.replace("8503570133", "8503570200")
            self.write_gallery(d, "4565863595", [second, self.URL])
            items, _ = m.parse_feed(FIX_FEED)
            m.apply_manual_images(items, m.load_manual_images(d))
            db, _ = m.merge(m.empty_db(), items, now="2026-08-31")
            v = m.view(db["works"][0])
            self.assertEqual(len(v["images"]), 2)
            self.assertEqual(v["cover"]["full"], second, "first entry is the cover")
            # Pasting full-resolution URLs must not put 400KB images in the grid:
            # the display src is downsized, and only "view full size" uses the original.
            self.assertIn("il_570xN", v["cover"]["src"])
            self.assertIn("il_1140xN", v["cover"]["srcset"])


    def test_gallery_applies_to_a_stored_db_without_a_sync(self):
        """Regression: adding data/images/<id>.json and pushing must publish the
        gallery on the next build. Previously only the sync applied these, so a
        plain deploy shipped a stale one-photo page and the file looked ignored.
        """
        with tempfile.TemporaryDirectory() as d:
            self.write_gallery(d, "4565863595", [self.URL, self.URL.replace("8503570133", "999")])
            items, _ = m.parse_feed(FIX_FEED)
            db, _ = m.merge(m.empty_db(), items, now="2026-08-31")
            self.assertEqual(len(db["works"][0]["etsy"]["images"]), 1)

            applied = m.apply_manual_images_to_db(db, m.load_manual_images(d))
            self.assertEqual(applied, ["4565863595"])
            self.assertEqual(len(m.view(db["works"][0])["images"]), 2)

    def test_applying_to_db_leaves_manual_works_alone(self):
        db = m.empty_db()
        db["works"].append({
            "id": "4565863595", "source": "manual", "etsy": None,
            "sync": {"available": True}, "curation": dict(m.CURATION_DEFAULTS),
        })
        self.assertEqual(m.apply_manual_images_to_db(db, {"4565863595": [{"src": self.URL}]}), [])


class TestAnalytics(unittest.TestCase):
    """The measurement ID is interpolated into JavaScript, so it is validated
    rather than escaped — a non-ID value is refused outright."""

    def setUp(self):
        sys.path.insert(0, os.path.join(ROOT, "scripts"))
        import build
        self.snippet = build.analytics_snippet

    def test_no_id_emits_nothing(self):
        self.assertEqual(self.snippet(""), "")
        self.assertEqual(self.snippet(None), "")

    def test_valid_id_emits_gtag_once(self):
        out = self.snippet("G-ABC1234XYZ")
        self.assertIn("googletagmanager.com/gtag/js?id=G-ABC1234XYZ", out)
        self.assertIn("gtag('config', 'G-ABC1234XYZ')", out)

    def test_injection_attempts_are_refused(self):
        for bad in ("'); alert(1); //", "<script>x</script>", "UA-12345-1",
                    "G-OK'+document.cookie+'"):
            with self.assertRaises(ValueError, msg=bad):
                self.snippet(bad)


class TestDuplicateListings(unittest.TestCase):
    """One artwork under two listing ids — reported, never auto-merged."""

    def db_with(self, *titles):
        db = m.empty_db()
        for i, title in enumerate(titles):
            db["works"].append({
                "id": str(9000000000 + i), "source": "etsy",
                "etsy": {"title": title, "price": {"raw": "25.00 GBP"}},
                "sync": {"available": True, "delisted_at": None,
                         "relisted_at": None, "first_seen": "2026-01-01"},
                "curation": dict(m.CURATION_DEFAULTS),
            })
        return db

    def test_relisted_piece_under_two_ids_is_detected(self):
        db = self.db_with("Not Equal (framed, original, drawing)",
                          "Not Equal (framed, original, drawing) by MSupShop")
        dupes = m.duplicate_listings(db)
        self.assertEqual(list(dupes), ["not-equal"])
        self.assertEqual(len(dupes["not-equal"]), 2)

    def test_accents_and_translation_half_do_not_split_a_pair(self):
        db = self.db_with("Sabiduría Universal - 2024 (book)",
                          "Sabiduria Universal - 2024 (book, art)")
        self.assertEqual(list(m.duplicate_listings(db)), ["sabiduria-universal-2024"])

    def test_distinct_titles_are_not_grouped(self):
        db = self.db_with("Microcosm!+ (framed)", "Exodus (framed)")
        self.assertEqual(m.duplicate_listings(db), {})

    def test_untitled_works_are_ignored_not_grouped_together(self):
        db = self.db_with("", "")
        self.assertEqual(m.duplicate_listings(db), {})

    def test_report_names_ids_states_and_prices(self):
        import sync_etsy
        db = self.db_with("Not Equal (drawing)", "Not Equal (drawing) by MSupShop")
        db["works"][1]["sync"]["available"] = False
        text = sync_etsy.describe_duplicates(m.duplicate_listings(db))
        self.assertIn("9000000000", text)
        self.assertIn("9000000001", text)
        self.assertIn("available", text)
        self.assertIn("sold", text)
        self.assertIn("curation.hidden", text)


class TestEtsyApiInventory(unittest.TestCase):
    """The API is the only source that can prove a listing is gone."""

    @staticmethod
    def listing(listing_id, title, amount=2500, description="Title: X\nSize: A3"):
        return {
            "listing_id": listing_id,
            "title": title,
            "description": description,
            "price": {"amount": amount, "divisor": 100, "currency_code": "GBP"},
            "images": [
                {"rank": 1, "full_width": 900, "full_height": 700,
                 "url_570xN": "https://i.etsystatic.com/1/r/il/aa/%d/il_570xN.%d_aa.jpg"
                              % (listing_id, listing_id)},
            ],
        }

    def fake_api(self, listings, page_size=100, shop="MSupShop", count=None):
        """Serves the shop lookup and the paginated active-listings endpoint."""
        calls = []

        def _fetch(url, headers=None, **kw):
            calls.append(url)
            if "/shops?shop_name=" in url:
                return json.dumps({"results": [{"shop_id": 777, "shop_name": shop}]}).encode()
            offset = int(re.search(r"offset=(\d+)", url).group(1))
            page = listings[offset:offset + page_size]
            total = count if count is not None else len(listings)
            return json.dumps({"count": total, "results": page}).encode()

        _fetch.calls = calls
        return _fetch

    def test_items_match_the_shape_parse_feed_produces(self):
        fetch = self.fake_api([self.listing(1, "FIX (framed, original)")])
        items, _ = m.api_inventory("MSupShop", "KEY", fetcher=fetch)
        rss, _ = m.parse_feed(FIX_FEED)
        self.assertEqual(set(items[0]), set(rss[0]),
                         "API items must be indistinguishable from feed items")
        self.assertEqual(items[0]["listing_id"], "1")
        self.assertEqual(items[0]["image_source"], "api")
        self.assertEqual(items[0]["url"], "https://www.etsy.com/listing/1/fix")

    def test_price_divisor_is_applied(self):
        fetch = self.fake_api([self.listing(1, "A", amount=25000)])
        items, _ = m.api_inventory("MSupShop", "KEY", fetcher=fetch)
        self.assertEqual(items[0]["price"]["amount"], "250.00")
        self.assertEqual(items[0]["price"]["currency"], "GBP")

    def test_pagination_is_followed_to_the_end(self):
        listings = [self.listing(i, "Piece %d" % i) for i in range(250)]
        fetch = self.fake_api(listings, page_size=100)
        items, _ = m.api_inventory("MSupShop", "KEY", fetcher=fetch)
        self.assertEqual(len(items), 250, "a short read looks like a sold-out shop")

    def test_short_read_against_declared_count_is_fatal(self):
        """Half an inventory is indistinguishable from a shop that sold out."""
        listings = [self.listing(i, "Piece %d" % i) for i in range(50)]
        fetch = self.fake_api(listings, page_size=100, count=120)
        with self.assertRaises(m.FetchError) as ctx:
            m.api_inventory("MSupShop", "KEY", fetcher=fetch)
        self.assertIn("incomplete inventory", str(ctx.exception))

    def test_wrong_shop_name_is_refused(self):
        fetch = self.fake_api([], shop="SomeoneElse")
        with self.assertRaises(m.FetchError):
            m.api_inventory("MSupShop", "KEY", fetcher=fetch)

    def test_api_key_is_sent_on_every_request(self):
        captured = []

        def _fetch(url, headers=None, **kw):
            captured.append((headers or {}).get("x-api-key"))
            if "/shops?shop_name=" in url:
                return json.dumps({"results": [{"shop_id": 7, "shop_name": "MSupShop"}]}).encode()
            return json.dumps({"count": 1, "results": [self.listing(1, "A")]}).encode()

        m.api_inventory("MSupShop", "SECRET", fetcher=_fetch)
        self.assertTrue(captured and all(k == "SECRET" for k in captured))


class TestRelistAlignment(unittest.TestCase):
    """A relisted piece gets a NEW listing id; its data must follow it."""

    def db_with(self, *specs):
        db = m.empty_db()
        for wid, title in specs:
            db["works"].append({
                "id": wid, "source": "etsy",
                "etsy": {"title": title, "slug": "x", "price": {"raw": "25.00 GBP"}},
                "sync": {"available": True, "delisted_at": None, "relisted_at": None,
                         "first_seen": "2026-01-01", "on_etsy": True},
                "curation": dict(m.CURATION_DEFAULTS),
            })
        return db

    def test_vanished_id_pairs_with_the_live_one(self):
        db = self.db_with(("111", "Not Equal (drawing)"), ("222", "Not Equal (drawing)"))
        self.assertEqual(m.plan_relists(db, {"222"}), [("111", "222")])

    def test_two_live_ids_are_never_paired(self):
        """Both still active means two real listings, not a relist."""
        db = self.db_with(("111", "Not Equal (drawing)"), ("222", "Not Equal (drawing)"))
        self.assertEqual(m.plan_relists(db, {"111", "222"}), [])

    def test_ambiguous_pairing_is_refused(self):
        db = self.db_with(("111", "Chaos"), ("222", "Chaos"), ("333", "Chaos"))
        self.assertEqual(m.plan_relists(db, {"333"}), [],
                         "two departed candidates is ambiguous; refuse to guess")

    def test_curation_first_seen_and_gallery_all_follow(self):
        import sync_etsy
        db = self.db_with(("111", "Not Equal (drawing)"), ("222", "Not Equal (drawing)"))
        old = db["works"][0]
        old["curation"].update({"featured": True, "alt": "hand written", "year": 2023})
        old["sync"]["first_seen"] = "2025-03-04"
        db["works"][1]["sync"]["first_seen"] = "2026-11-11"

        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "111.json"), "w", encoding="utf-8") as fh:
                json.dump(["https://i.etsystatic.com/1/r/il/a/9/il_fullxfull.9_z.jpg"], fh)

            plan = m.plan_relists(db, {"222"})
            moved = sync_etsy.apply_relists(db, plan)
            sync_etsy.move_galleries(moved, d)

            new = db["works"][1]
            self.assertTrue(new["curation"]["featured"])
            self.assertEqual(new["curation"]["alt"], "hand written")
            self.assertEqual(new["sync"]["first_seen"], "2025-03-04",
                             "ordering must not jump because Etsy reissued the id")
            self.assertEqual(db["works"][0]["sync"]["superseded_by"], "222")
            self.assertTrue(os.path.exists(os.path.join(d, "222.json")))
            self.assertFalse(os.path.exists(os.path.join(d, "111.json")))

    def test_hand_edited_new_record_is_not_overwritten(self):
        import sync_etsy
        db = self.db_with(("111", "Chaos"), ("222", "Chaos"))
        db["works"][0]["curation"]["alt"] = "old text"
        db["works"][1]["curation"]["alt"] = "deliberate new text"
        sync_etsy.apply_relists(db, m.plan_relists(db, {"222"}))
        self.assertEqual(db["works"][1]["curation"]["alt"], "deliberate new text")

    def test_superseded_work_is_not_paired_again(self):
        db = self.db_with(("111", "Chaos"), ("222", "Chaos"))
        db["works"][0]["sync"]["superseded_by"] = "222"
        self.assertEqual(m.plan_relists(db, {"222"}), [])

    def test_dry_run_moves_no_gallery_file(self):
        """apply_relists must not touch disk; only the write path may."""
        import sync_etsy
        db = self.db_with(("111", "Chaos"), ("222", "Chaos"))
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "111.json"), "w", encoding="utf-8") as fh:
                fh.write("[]")
            sync_etsy.apply_relists(db, m.plan_relists(db, {"222"}))
            self.assertTrue(os.path.exists(os.path.join(d, "111.json")))


class TestEtsyWins(unittest.TestCase):
    """A piece Etsy no longer lists leaves the grid but keeps its page."""

    def build(self):
        items, _ = m.parse_feed(FIX_FEED)
        db, _ = m.merge(m.empty_db(), items, now="2026-08-31")
        return db

    def test_gone_from_a_complete_inventory_clears_on_etsy(self):
        db = self.build()
        db, summary = m.merge(db, [], now="2026-09-10", complete=True)
        self.assertEqual(summary["sold"], ["4565863595"])
        self.assertFalse(db["works"][0]["sync"]["on_etsy"])

    def test_view_exposes_on_etsy_and_defaults_it_true(self):
        db = self.build()
        self.assertTrue(m.view(db["works"][0])["on_etsy"])
        db["works"][0]["sync"].pop("on_etsy")
        self.assertTrue(m.view(db["works"][0])["on_etsy"],
                        "records written before this flag existed must still show")

    def test_record_and_page_data_survive_removal(self):
        db = self.build()
        db, _ = m.merge(db, [], now="2026-09-10", complete=True)
        self.assertEqual(len(db["works"]), 1)
        view = m.view(db["works"][0])
        self.assertEqual(view["status"], "sold")
        self.assertTrue(view["images"], "the page must still render its photos")

    def test_relist_restores_it_to_the_grid(self):
        db = self.build()
        db, _ = m.merge(db, [], now="2026-09-10", complete=True)
        items, _ = m.parse_feed(FIX_FEED)
        db, _ = m.merge(db, items, now="2026-09-20", complete=True)
        self.assertTrue(db["works"][0]["sync"]["on_etsy"])
        self.assertTrue(m.view(db["works"][0])["available"])


class TestEtsyWinsInTheBuild(unittest.TestCase):
    """End-to-end: Etsy drops a piece -> it leaves the grid, its page survives."""

    def site_cfg(self):
        return {
            "title": "Maryland Supreme", "tagline": "Hand drawn originals",
            "description": "Test site.", "author": "Mauricio Salatino",
            "base_url": "https://example.com/", "base_path": "/",
            "etsy_shop_url": "https://www.etsy.com/shop/MSupShop",
            "instagram_url": "https://instagram.com/marylandsupreme",
            "google_analytics": "", "collections": [], "exhibitions": [],
            "nav": [{"label": "Work", "path": "works/"}],
        }

    def build_site(self, db, out):
        import build
        build.Site(self.site_cfg(), db, out).build()

    def two_work_db(self):
        items, _ = m.parse_feed(FIX_FEED)
        second = dict(items[0], listing_id="7777777777", slug="chaos", title="Chaos")
        db, _ = m.merge(m.empty_db(), items + [second], now="2026-08-31", complete=True)
        return db

    def test_removed_piece_leaves_the_grid_but_keeps_its_page(self):
        db = self.two_work_db()
        # Etsy now lists only the second piece.
        items, _ = m.parse_feed(FIX_FEED)
        second = dict(items[0], listing_id="7777777777", slug="chaos", title="Chaos")
        db, summary = m.merge(db, [second], now="2026-09-10", complete=True)
        self.assertEqual(summary["sold"], ["4565863595"])

        with tempfile.TemporaryDirectory() as out:
            self.build_site(db, out)

            with open(os.path.join(out, "works", "index.html"), encoding="utf-8") as fh:
                grid = fh.read()
            self.assertNotIn("4565863595", grid, "Etsy wins: it must leave the grid")
            self.assertIn("7777777777", grid)

            pages = [p for p in os.listdir(os.path.join(out, "works"))
                     if p.startswith("4565863595")]
            self.assertEqual(len(pages), 1, "its own page must still be built")
            with open(os.path.join(out, "works", pages[0], "index.html"), encoding="utf-8") as fh:
                page = fh.read()
            self.assertIn("Sold", page)
            self.assertNotIn('"offers"', page, "no price or offer on the site")

    def test_superseded_piece_is_also_kept_out_of_the_grid(self):
        db = self.two_work_db()
        db["works"][0]["sync"]["superseded_by"] = "7777777777"
        with tempfile.TemporaryDirectory() as out:
            self.build_site(db, out)
            with open(os.path.join(out, "works", "index.html"), encoding="utf-8") as fh:
                grid = fh.read()
            self.assertNotIn("4565863595", grid,
                             "a relisted piece must not appear twice in the grid")

    def test_an_ordinary_catalogue_is_unaffected(self):
        db = self.two_work_db()
        with tempfile.TemporaryDirectory() as out:
            self.build_site(db, out)
            with open(os.path.join(out, "works", "index.html"), encoding="utf-8") as fh:
                grid = fh.read()
            self.assertIn("4565863595", grid)
            self.assertIn("7777777777", grid)


class TestFormulas(unittest.TestCase):
    """Headings drawn as formulas: the notation in site.json, and what it reads as."""

    def setUp(self):
        import build
        self.build = build

    def test_the_plain_reading_drops_the_notation(self):
        for source, text in (
            ("Shapes^t × with no {shadows}", "Shapes with no shadows"),
            ("(Stories, theories and symbols)^n cast no shadows.",
             "Stories, theories and symbols cast no shadows."),
            ("Maryland × *Supreme!*", "Maryland Supreme!"),
            ("Winter", "Winter"),
        ):
            self.assertEqual(self.build.formula_text(source), text)

    def test_a_title_without_a_formula_gets_its_last_word_in_braces(self):
        self.assertEqual(self.build.auto_formula("Asian questions"), "Asian {questions}")
        self.assertEqual(self.build.auto_formula("Winter"), "{Winter}")
        self.assertEqual(self.build.auto_formula("Winter (2024)"), "Winter (2024)")

    def test_the_drawing_is_hidden_and_the_words_are_read(self):
        html_text = self.build.formula("Asian^n × {<b>}", "../", "hero")
        self.assertIn('<span class="sr-only">Asian &lt;b&gt;</span>', html_text)
        self.assertIn('aria-hidden="true"', html_text)
        self.assertNotIn("<b>", html_text)
        for name in ("n", "times", "brace-left", "brace-right"):
            self.assertIn('href="../symbols.svg#%s"' % name, html_text)

    def test_every_symbol_is_in_the_sprite(self):
        with open(os.path.join(self.build.STATIC, "symbols.svg"), encoding="utf-8") as fh:
            sprite = fh.read()
        for name in list(self.build.FORMULA_SYMBOLS.values()) + [
                "brace-left", "brace-right", "parenthesis-left", "parenthesis-right", "iso"]:
            self.assertRegex(sprite, '<(symbol|path) id="%s"' % name)

    def test_an_unknown_exponent_is_refused_by_name(self):
        with self.assertRaisesRegex(ValueError, "'q'"):
            self.build.formula_html("{Winter}^q", "")

    def test_a_formula_that_no_longer_matches_its_title_warns_and_is_not_used(self):
        cfg = TestEtsyWinsInTheBuild.site_cfg(None)
        with tempfile.TemporaryDirectory() as out:
            site = self.build.Site(cfg, m.empty_db(), out)
            self.assertEqual(site.title_formula("Winter light", "Winter × {light}", "x"), "Winter × {light}")
            self.assertEqual(site.warnings, [])
            self.assertIsNone(site.title_formula("Summer light", "Winter × {light}", "x"))
            self.assertIn("Winter light", site.warnings[0])


class TestNumberedWords(unittest.TestCase):
    """The home introduction, word by word, still reads as the same text."""

    def test_words_run_from_zero_to_one_and_stay_escaped(self):
        import build
        got = build.numbered_words("One  <two>\nthree\n")
        self.assertEqual(re.sub(r"</?span[^>]*>", "", got), "One &lt;two&gt; three")
        self.assertEqual(re.findall(r"--at:([\d.]+)", got), ["0", "0.5", "1"])

    def test_nothing_and_one_word(self):
        import build
        self.assertEqual(build.numbered_words(" "), "")
        self.assertIn("--at:0", build.numbered_words("One"))

    def test_link_wraps_its_words_and_keeps_punctuation_attached(self):
        import build
        got = build.numbered_words("See [the show](../x/?a&b). Now")
        self.assertEqual(re.sub(r"</?span[^>]*>", "", got),
                         'See <a href="../x/?a&amp;b">the show</a>. Now')
        self.assertEqual(len(re.findall(r"--at:", got)), 5)


class TestHeroSteps(unittest.TestCase):
    """The home title comes in piece by piece: words first, then symbols."""

    def test_words_come_in_reading_order_then_symbols_on_an_uneven_beat(self):
        import build
        plain = build.formula(["One × *Two*", "three {four}^t"], "", "display", "One two")
        got = build.in_steps(plain)
        words_in = re.findall(r'class="(?:f-word|f-sans)" style="--step:([\d.]+)">([^<]+)<', got)
        symbols_in = re.findall(r'<svg style="--step:([\d.]+)" class="(f-\w+)', got)
        self.assertEqual([w for _, w in words_in], ["One", "Two", "three", "four"])
        self.assertEqual([c for _, c in symbols_in], ["f-symbol", "f-bracket", "f-bracket", "f-exp"])
        steps = [float(at) for at, _ in words_in + symbols_in]
        gaps = [b - a for a, b in zip(steps, steps[1:])]
        self.assertEqual(steps[0], 0)
        self.assertGreater(min(gaps), 0)
        self.assertGreater(len({round(g, 1) for g in gaps}), 1)
        self.assertEqual(got, build.in_steps(plain))
        self.assertIn('<span class="sr-only">One two</span>', got)

        def words(markup):
            return re.sub(r"<[^>]+>", "", markup)
        self.assertEqual(words(got), words(plain))


class TestSignupPosts(unittest.TestCase):
    """With newsletter_action set, /signal/ posts to Kit and can answer its redirects."""

    def test_the_form_is_live_and_has_its_messages(self):
        import build
        cfg = TestEtsyWinsInTheBuild.site_cfg(None)
        cfg["newsletter_action"] = "https://app.kit.com/forms/1/subscriptions"
        with tempfile.TemporaryDirectory() as out:
            build.Site(cfg, m.empty_db(), out).build()
            with open(os.path.join(out, "signal", "index.html"), encoding="utf-8") as fh:
                page = fh.read()
        self.assertIn('action="https://app.kit.com/forms/1/subscriptions" method="post"', page)
        self.assertIn('name="email_address"', page)
        self.assertIn('data-signup-state="thanks"', page)
        self.assertIn('data-signup-state="confirmed"', page)


class TestTheme(unittest.TestCase):
    """site.json picks one of the colour themes in static/style.css."""

    def home_with(self, **extra):
        import build
        cfg = dict(TestEtsyWinsInTheBuild.site_cfg(None), **extra)
        with tempfile.TemporaryDirectory() as out:
            build.Site(cfg, m.empty_db(), out).build()
            with open(os.path.join(out, "index.html"), encoding="utf-8") as fh:
                return fh.read()

    def test_dark_is_the_default_and_there_is_no_preview(self):
        page = self.home_with()
        self.assertIn('<html lang="en">', page)
        self.assertNotIn("sessionStorage", page)

    def test_a_theme_is_named_on_the_page(self):
        self.assertIn('<html lang="en" data-theme="light">', self.home_with(theme="light"))
        self.assertIn("sessionStorage", self.home_with(theme_preview=True))

    def test_an_unknown_theme_stops_the_build(self):
        with self.assertRaisesRegex(ValueError, "purple"):
            self.home_with(theme="purple")


class TestHeroPyramids(unittest.TestCase):
    """data/hero-pyramids.json, saved by the simulator, reaches the home page."""

    def build_with(self, **settings):
        import build
        with open(build.HERO_PYRAMIDS, encoding="utf-8") as fh:
            data = json.load(fh)
        data["S"].update(settings)
        with tempfile.TemporaryDirectory() as out:
            path = os.path.join(out, "pyramids.json")
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(data, fh)
            site = build.Site(TestEtsyWinsInTheBuild.site_cfg(None), m.empty_db(), os.path.join(out, "site"))
            with mock.patch.object(build, "HERO_PYRAMIDS", path):
                site.build()
            with open(os.path.join(out, "site", "index.html"), encoding="utf-8") as fh:
                return fh.read(), [w for w in site.warnings if "hero-pyramids" in w]

    def test_settings_are_printed_into_the_page(self):
        page, warnings = self.build_with(spin=-26)
        printed = page.split('<script type="application/json">')[1].split("</script>")[0]
        self.assertEqual(json.loads(printed)["S"]["spin"], -26)
        self.assertEqual(warnings, [])

    def test_an_effect_the_page_cannot_draw_warns(self):
        _, warnings = self.build_with(noise=True, layout="stack")
        self.assertEqual(len(warnings), 1)
        self.assertIn("noise, layout", warnings[0])

    def test_every_way_a_page_asks_for_is_one_the_script_knows(self):
        import build
        with open(os.path.join(build.STATIC, "pyramids.js"), encoding="utf-8") as fh:
            script = fh.read()
        ways = set()
        for name in os.listdir(build.TEMPLATES):
            if name.endswith(".html"):
                ways.update(re.findall(r'data-pyramids="(\w+)"', build.read(os.path.join(build.TEMPLATES, name))))
        self.assertTrue(ways)
        for way in ways:
            self.assertIn("way === '%s'" % way, script)


class TestAboutBook(unittest.TestCase):
    """The About page book: read from a folder of page images; its PDF stays unpublished."""

    def test_book_pages_render_and_source_pdfs_are_not_published(self):
        import build
        cfg = TestEtsyWinsInTheBuild.site_cfg(None)
        cfg["about"] = {"book": {"title": "Early years", "pages": "img/books/early"}}
        # Just enough of a JPEG for its frame header: 700 wide, 1000 tall.
        jpeg = b"\xff\xd8\xff\xc0\x00\x11\x08" + (1000).to_bytes(2, "big") + (700).to_bytes(2, "big")
        with tempfile.TemporaryDirectory() as static, tempfile.TemporaryDirectory() as out:
            pages = os.path.join(static, "img", "books", "early")
            os.makedirs(pages)
            for name in ("002.jpg", "001.jpg", "003.jpg"):
                with open(os.path.join(pages, name), "wb") as fh:
                    fh.write(jpeg)
            os.makedirs(os.path.join(static, "pdfs"))
            with open(os.path.join(static, "pdfs", "early.pdf"), "wb") as fh:
                fh.write(b"%PDF-1.4")
            with mock.patch.object(build, "STATIC", static):
                build.Site(cfg, m.empty_db(), out).build()
            with open(os.path.join(out, "about", "index.html"), encoding="utf-8") as fh:
                about = fh.read()
            self.assertIn('<h2 class="title">Early years</h2>', about)
            self.assertIn('<dialog class="book-dialog" id="book-early"', about)
            self.assertIn('data-ratio="0.7000"', about)
            self.assertIn(json.dumps(["../img/books/early/%03d.jpg" % i for i in (1, 2, 3)])
                          .replace('"', "&quot;"), about)
            self.assertFalse(os.path.exists(os.path.join(out, "pdfs")))

    def test_missing_pages_leave_the_section_out_with_a_warning(self):
        import build
        cfg = TestEtsyWinsInTheBuild.site_cfg(None)
        cfg["about"] = {"book": {"title": "Early years", "pages": "img/books/nowhere"}}
        with tempfile.TemporaryDirectory() as out:
            site = build.Site(cfg, m.empty_db(), out)
            site.build()
            with open(os.path.join(out, "about", "index.html"), encoding="utf-8") as fh:
                self.assertNotIn("book-section", fh.read())
            self.assertTrue(any("Early years" in w for w in site.warnings))
    """A rejected API key must say WHY, once, in the error.

    The key in this repo was rejected on every run for months while the sync
    reported success, because the only thing surfaced was "HTTP 403".
    """

    class FakeHTTPError(urllib.error.HTTPError):
        def __init__(self, body, code=403):
            self._body = body.encode()
            self.code = code
            # HTTPError.__str__ reads .msg; set it rather than calling super(),
            # which would want a real file object.
            self.msg = "Forbidden"

        def read(self, n=None):
            return self._body[:n] if n else self._body

    def test_json_error_field_is_surfaced(self):
        exc = self.FakeHTTPError(json.dumps(
            {"error": "API key not found or not active, or incorrect shared secret for API key."}))
        self.assertIn("API key not found", m._http_detail(exc))

    def test_plain_body_is_surfaced_and_collapsed(self):
        self.assertIn("something  broke".replace("  ", " "),
                      m._http_detail(self.FakeHTTPError("something  broke\n")))

    def test_empty_or_unreadable_body_is_not_fatal(self):
        self.assertEqual(m._http_detail(self.FakeHTTPError("")), "")

        class Unreadable(Exception):
            pass

        class Boom:
            def read(self, n=None):
                raise Unreadable()

        self.assertEqual(m._http_detail(Boom()), "")

    def test_detail_reaches_the_raised_fetch_error(self):
        calls = []

        def boom(url, timeout=None, **kw):
            calls.append(url)
            raise self.FakeHTTPError(json.dumps({"error": "key rejected"}))

        original = urllib.request.urlopen
        urllib.request.urlopen = boom
        try:
            with self.assertRaises(m.FetchError) as ctx:
                m.fetch("https://openapi.etsy.com/v3/application/shops", retries=2,
                        sleep=lambda s: None)
        finally:
            urllib.request.urlopen = original
        self.assertIn("key rejected", str(ctx.exception))


class TestSyncScript(unittest.TestCase):
    """End-to-end via the CLI, using a local fixture instead of the network."""

    def run_sync(self, feed_bytes, out, *extra):
        with tempfile.NamedTemporaryFile("wb", suffix=".xml", delete=False) as fh:
            fh.write(feed_bytes)
            feed = fh.name
        try:
            return subprocess.run(
                [sys.executable, os.path.join(ROOT, "scripts", "sync_etsy.py"),
                 "--source", feed, "--out", out, "--no-heartbeat",
                 # isolate from the repo's real captured galleries
                 "--images-dir", os.path.join(os.path.dirname(out), "images"), *extra],
                capture_output=True, text=True,
            )
        finally:
            os.unlink(feed)

    def test_empty_feed_is_refused_with_exit_3(self):
        """A bot challenge or shop rename must not pass as a quiet no-op."""
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.assertEqual(self.run_sync(FIX_FEED, out).returncode, 0)
            result = self.run_sync(EMPTY_FEED, out)
            self.assertEqual(result.returncode, 3)
            self.assertIn("refused", result.stderr)
            # and the file is untouched
            with open(out, encoding="utf-8") as fh:
                self.assertTrue(json.load(fh)["works"][0]["sync"]["available"])

    def test_allow_empty_alone_still_does_not_mark_sold(self):
        """--allow-empty waives the empty-feed guard, not the absence rule."""
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.run_sync(FIX_FEED, out)
            self.assertEqual(self.run_sync(EMPTY_FEED, out, "--allow-empty").returncode, 0)
            with open(out, encoding="utf-8") as fh:
                self.assertTrue(json.load(fh)["works"][0]["sync"]["available"])

    def test_complete_inventory_marks_sold(self):
        """Absence is a sale only when the caller vouches for the source."""
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.run_sync(FIX_FEED, out)
            result = self.run_sync(EMPTY_FEED, out, "--allow-empty", "--complete-inventory")
            self.assertEqual(result.returncode, 0)
            with open(out, encoding="utf-8") as fh:
                self.assertFalse(json.load(fh)["works"][0]["sync"]["available"])

    def test_breaker_refuses_a_mass_sell_off_and_writes_nothing(self):
        """A truncated 'complete' response must fail loudly, not empty the shop."""
        feed = feed_with_items(6)
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.assertEqual(self.run_sync(feed, out).returncode, 0)
            with open(out, encoding="utf-8") as fh:
                before = fh.read()

            result = self.run_sync(EMPTY_FEED, out, "--allow-empty",
                                   "--complete-inventory", "--max-sold", "3")
            self.assertEqual(result.returncode, 4)
            self.assertIn("--max-sold", result.stderr)
            with open(out, encoding="utf-8") as fh:
                self.assertEqual(fh.read(), before,
                                 "a refused run must write nothing at all")

    def test_breaker_allows_a_sale_under_the_limit(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.run_sync(feed_with_items(3), out)
            result = self.run_sync(feed_with_items(2), out, "--complete-inventory",
                                   "--max-sold", "3")
            self.assertEqual(result.returncode, 0)
            with open(out, encoding="utf-8") as fh:
                works = {w["id"]: w for w in json.load(fh)["works"]}
            self.assertFalse(works["9000000002"]["sync"]["available"])
            self.assertTrue(works["9000000000"]["sync"]["available"])

    def test_windowed_feed_reports_absent_without_touching_anything(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.run_sync(feed_with_items(3), out)
            result = self.run_sync(feed_with_items(1), out)
            self.assertEqual(result.returncode, 0)
            self.assertIn("not in this feed window", result.stdout)
            with open(out, encoding="utf-8") as fh:
                works = json.load(fh)["works"]
            self.assertTrue(all(w["sync"]["available"] for w in works))

    @staticmethod
    def one_listing(listing_id, title):
        return (
            '<?xml version="1.0"?><rss version="2.0"><channel>'
            "<title>Etsy Shop for MSupShop</title><item>"
            "<title>%s by MSupShop</title>"
            '<description>&lt;p class="price"&gt;25.00 GBP&lt;/p&gt;</description>'
            "<guid>https://www.etsy.com/uk/listing/%s/x</guid>"
            "</item></channel></rss>" % (title, listing_id)
        ).encode()

    def test_relist_is_followed_not_counted_as_a_sale(self):
        """A new listing id for the same piece must not read as sold + new.

        This is the end-to-end version of the duplicate pairs that accumulated
        in the real catalogue: without pairing, one relist spends a slot of the
        --max-sold budget and strands the captured gallery on a dead id.
        """
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            images = os.path.join(d, "images")
            os.makedirs(images)
            with open(os.path.join(images, "111.json"), "w", encoding="utf-8") as fh:
                json.dump(["https://i.etsystatic.com/1/r/il/a/9/il_fullxfull.9_z.jpg"], fh)

            self.assertEqual(self.run_sync(self.one_listing("111", "Chaos"), out).returncode, 0)
            result = self.run_sync(self.one_listing("222", "Chaos"), out,
                                   "--complete-inventory", "--max-sold", "0")
            self.assertEqual(result.returncode, 0,
                             "a relist must not spend the --max-sold budget")
            self.assertIn("111 -> 222", result.stdout)

            with open(out, encoding="utf-8") as fh:
                works = {w["id"]: w for w in json.load(fh)["works"]}
            self.assertEqual(works["111"]["sync"]["superseded_by"], "222")
            self.assertTrue(works["222"]["sync"]["available"])
            self.assertEqual(works["222"]["sync"]["first_seen"],
                             works["111"]["sync"]["first_seen"],
                             "the piece has been in the catalogue since the first listing")
            # The hand-captured gallery follows the piece onto the live id.
            self.assertTrue(os.path.exists(os.path.join(images, "222.json")))
            self.assertFalse(os.path.exists(os.path.join(images, "111.json")))

    def test_refused_run_leaves_galleries_alone(self):
        """The breaker must not fire after the gallery files have been renamed."""
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            images = os.path.join(d, "images")
            os.makedirs(images)
            with open(os.path.join(images, "9000000000.json"), "w", encoding="utf-8") as fh:
                fh.write("[]")

            self.run_sync(feed_with_items(6), out)
            result = self.run_sync(EMPTY_FEED, out, "--allow-empty",
                                   "--complete-inventory", "--max-sold", "3")
            self.assertEqual(result.returncode, 4)
            self.assertTrue(os.path.exists(os.path.join(images, "9000000000.json")),
                            "a refused run must not have touched the galleries")

    def test_use_api_without_a_key_is_refused(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            env_free = dict(os.environ)
            env_free.pop("ETSY_API_KEY", None)
            result = subprocess.run(
                [sys.executable, os.path.join(ROOT, "scripts", "sync_etsy.py"),
                 "--out", out, "--no-heartbeat", "--use-api"],
                capture_output=True, text=True, env=env_free,
            )
            self.assertEqual(result.returncode, 1)
            self.assertIn("--etsy-api-key", result.stderr)
            self.assertFalse(os.path.exists(out))


    def test_non_rss_response_is_fatal(self):
        """A DataDome interstitial returns HTTP 200 with HTML."""
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            result = self.run_sync(b"<html><body>Please enable JS</body></html>", out)
            self.assertEqual(result.returncode, 1)
            self.assertFalse(os.path.exists(out), "must not write on a failed fetch")

    def test_malformed_existing_file_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            with open(out, "w", encoding="utf-8") as fh:
                fh.write("{ this is not json")
            result = self.run_sync(FIX_FEED, out)
            self.assertEqual(result.returncode, 2)
            with open(out, encoding="utf-8") as fh:
                self.assertEqual(fh.read(), "{ this is not json")

    def test_dry_run_writes_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            result = self.run_sync(FIX_FEED, out, "--dry-run")
            self.assertEqual(result.returncode, 0)
            self.assertIn("dry run", result.stdout)
            self.assertFalse(os.path.exists(out))

    def test_written_file_is_world_readable(self):
        """mkstemp defaults to 0600; the committed file must not be private."""
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "works.json")
            self.run_sync(FIX_FEED, out)
            self.assertTrue(os.stat(out).st_mode & 0o044)


class TestCollections(unittest.TestCase):
    """A collection is declared from the phone, by typing `Collection: <Name>`
    into the Etsy listing. These tests pin the data half of that contract."""

    def work_with(self, label):
        feed = feed_with(
            '<p class="description">Title: T<br />Size: A3<br />Collection: %s</p>' % label
        )
        db, _ = m.merge(m.empty_db(), m.parse_feed(feed)[0], now="2026-08-31")
        return db

    def test_label_reaches_extra_fields_with_no_parser_change(self):
        """The whole design rests on this: `Collection` is NOT a known label,
        so it lands in extra_fields untouched and works.json never churns."""
        self.assertNotIn("collection", m.KNOWN_LABELS)
        work = self.work_with("Sabiduría Universal")["works"][0]
        self.assertEqual(work["etsy"]["extra_fields"], {"Collection": "Sabiduría Universal"})

    def test_slugify_flattens_accents_case_and_punctuation(self):
        """One key per collection however it is typed on a phone keyboard."""
        for typed in ("Sabiduría Universal", "sabiduria universal",
                      "SABIDURÍA  UNIVERSAL", "  Sabiduría — Universal!  "):
            self.assertEqual(m.slugify(typed), "sabiduria-universal", typed)

    def test_slugify_returns_none_when_nothing_survives(self):
        """An empty slug would make a `collections//` path constructible."""
        self.assertIsNone(m.slugify(""))
        self.assertIsNone(m.slugify(None))
        self.assertIsNone(m.slugify("・・・"))

    def test_label_match_is_case_insensitive(self):
        """parse_description keeps the artist's capitalisation, so a lookup by
        the exact key "Collection" would miss a listing typed in lower case."""
        for key in ("Collection", "collection", "COLLECTION"):
            self.assertEqual(m.collection_label({key: "Winter Series"}), "Winter Series")
        self.assertIsNone(m.collection_label({"Edition": "2 of 5"}))
        self.assertIsNone(m.collection_label(None))

    def test_label_split_over_two_lines_is_joined(self):
        """A continuation line appends "\\n" + line, which must not produce a
        slug with an embedded dash where the line broke."""
        work = self.work_with("Sabiduría<br />Universal")["works"][0]
        self.assertEqual(m.view(work)["collection"], "sabiduria-universal")

    def test_view_exposes_the_slug_but_keeps_the_detail_row(self):
        """view() cannot tell a real collection from a typo — only build.py
        knows what is configured — so it never drops the artist's text."""
        v = m.view(self.work_with("Winter Series")["works"][0])
        self.assertEqual(v["collection"], "winter-series")
        self.assertEqual(v["collection_label"], "Winter Series")
        self.assertIn(("Collection", "Winter Series"), v["details"])

    def test_work_without_a_label_has_no_collection(self):
        v = m.view(m.merge(m.empty_db(), m.parse_feed(FIX_FEED)[0])[0]["works"][0])
        self.assertIsNone(v["collection"])
        self.assertIsNone(v["collection_label"])


class TestBuildCollections(unittest.TestCase):
    """The rendering half. Site is constructed directly rather than through
    the CLI so the output stays a pure function of the cfg dict."""

    BANNER = "img/collections/winter.jpg"

    def setUp(self):
        import build
        self.build = build

    def cfg(self, collections, base_path="/", base_url="https://example.com/"):
        return {
            "title": "Maryland Supreme", "tagline": "Hand drawn originals",
            "description": "Test site.", "author": "Mauricio Salatino",
            "base_url": base_url, "base_path": base_path,
            "etsy_shop_url": "https://www.etsy.com/shop/MSupShop",
            "instagram_url": "https://instagram.com/marylandsupreme",
            "google_analytics": "",
            "nav": [{"label": "Work", "path": "works/"},
                    {"label": "About", "path": "about/"}],
            "collections": collections,
        }

    def collection(self, **over):
        entry = {
            "slug": "winter", "title": "Winter Series", "in_nav": True,
            "on_home": True, "intro": "Drawings made over one winter.",
            "banner": self.BANNER, "banner_alt": "A snow-covered page.",
            "banner_width": 1600, "banner_height": 1067,
        }
        entry.update(over)
        return entry

    def db(self, label="Winter Series"):
        feed = feed_with(
            '<p class="description">Title: T<br />Size: A3<br />Collection: %s</p>' % label
        )
        db, _ = m.merge(m.empty_db(), m.parse_feed(feed)[0], now="2026-08-31")
        return db

    def render(self, collections, db=None, base_path="/", base_url="https://example.com/"):
        """Build a whole site into a temp dir and return {path: html}."""
        out = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, out, True)
        site = self.build.Site(self.cfg(collections, base_path, base_url), db or self.db(), out)
        site.build()
        pages = {}
        for root, _dirs, names in os.walk(out):
            for name in names:
                if name.endswith((".html", ".xml")):
                    full = os.path.join(root, name)
                    with open(full, encoding="utf-8") as fh:
                        pages[os.path.relpath(full, out)] = fh.read()
        return site, pages

    def test_collection_page_lists_its_members(self):
        _, pages = self.render([self.collection()])
        page = pages["collections/winter/index.html"]
        self.assertIn("Winter Series", page)
        self.assertIn("Drawings made over one winter.", page)
        self.assertIn('<span class="work-title">T</span>', page)
        # Wall labels, not links: the way onward is the inquiry button.
        self.assertNotIn('href="../../works/999-thing/"', page)
        self.assertIn('Inquire on Instagram', page)

    def test_placeholder_works_stand_in_until_the_series_is_listed(self):
        coll = self.collection(placeholder_works=[
            {"title": "Sine Umbra", "subtitle": "Without Shadow",
             "image": {"src": "img/placeholders/s.svg", "alt": "Placeholder.", "width": 6, "height": 7}},
        ])
        _, pages = self.render([coll], db=self.db("Something Else"))
        page = pages["collections/winter/index.html"]
        self.assertIn('<span class="work-title">Sine Umbra</span>', page)
        self.assertIn('<span class="work-spec">Without Shadow</span>', page)
        self.assertIn('src="../../img/placeholders/s.svg"', page)
        self.assertNotIn("empty-note", page)
        self.assertIn('src="img/placeholders/s.svg"', pages["index.html"])
        # Real members win over placeholders.
        _, listed = self.render([coll])
        self.assertNotIn("Sine Umbra", listed["collections/winter/index.html"])

    def test_listed_work_opens_the_same_dialog_as_a_placeholder(self):
        """Every collection's works open one modal: title, subtitle, size, story."""
        coll = self.collection(works=[
            {"title": "t", "subtitle": "The thing", "dimensions": "A3 · 29.7 × 42.0 cm",
             "story": ["Matter <was> formed."]},
        ])
        site, pages = self.render([coll])
        page = pages["collections/winter/index.html"]
        self.assertIn('data-dialog="work-999"', page)
        self.assertIn('<span class="work-spec">The thing</span>', page)
        self.assertNotIn('<span class="work-spec">A3</span>', page)
        self.assertIn('<p class="work-dialog-dimensions">A3 · 29.7 × 42.0 cm</p>', page)
        self.assertIn("<p>Matter &lt;was&gt; formed.</p>", page)
        self.assertFalse(any("works text" in w for w in site.warnings), site.warnings)

    def test_placeholder_texts_follow_the_piece_once_it_is_listed(self):
        coll = self.collection(placeholder_works=[
            {"title": "T", "subtitle": "Without Shadow", "story": ["Watch the wall."],
             "image": {"src": "img/placeholders/s.svg", "alt": "Placeholder."}},
        ])
        _, pages = self.render([coll])
        page = pages["collections/winter/index.html"]
        self.assertIn('data-dialog="work-999"', page)
        self.assertIn("Watch the wall.", page)
        self.assertNotIn("img/placeholders/s.svg", page)

    def test_works_text_matching_no_listed_piece_is_reported(self):
        site, _ = self.render([self.collection(works=[{"title": "Typo", "story": ["x"]}])])
        self.assertTrue(any("'Typo' matches no listed piece" in w for w in site.warnings))

    def render_on(self, day, collections, db=None):
        out = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, out, True)
        site = self.build.Site(self.cfg(collections), db or self.db("Something Else"), out,
                               today=datetime.date.fromisoformat(day))
        site.build()
        with open(os.path.join(out, "collections/winter/index.html"), encoding="utf-8") as fh:
            page = fh.read()
        with open(os.path.join(out, "index.html"), encoding="utf-8") as fh:
            home = fh.read()
        return site, page, home

    def in_progress_collection(self):
        return self.collection(in_progress={"note": "Being made now."}, placeholder_works=[
            {"title": "Sine Umbra", "story": ["Watch the wall."],
             "image": {"src": "img/placeholders/s.svg", "alt": "Placeholder."},
             "making": {"start": "2027-01-04", "photos": [
                 {"src": "img/process/a.jpg", "alt": "First test.", "caption": "Test #1"},
                 {"src": "img/process/b.jpg", "alt": "Second test."}]}},
            {"title": "Later", "image": {"src": "img/placeholders/t.svg", "alt": "Placeholder."},
             "making": {"start": "2027-02-01", "stages": ["story", "tests", "making", "more", "reveal"]}},
            {"title": "Undated", "image": {"src": "img/placeholders/u.svg", "alt": "Placeholder."}},
        ])

    def test_in_progress_collection_follows_the_making_calendar(self):
        coll = self.in_progress_collection()
        _, page, home = self.render_on("2027-01-13", [coll])
        self.assertIn('<p class="progress-note">Being made now.</p>', page)
        self.assertIn("0 of 3 finished · Now: Sine Umbra (test drawings)", page)
        self.assertIn('work-stage-tests label">Test drawings</span>', page)
        self.assertIn('class="progress-flag label">In progress</p>', home)
        # Only the work being made is shown; the ones to come are marks in the banner.
        self.assertNotIn('<span class="work-title">Later</span>', page)
        self.assertNotIn('<span class="work-title">Undated</span>', page)
        self.assertEqual(page.count('class="progress-mark '), 3)
        # The "more" week pushes the reveal of the late work back a week; a
        # finished work stays.
        _, page, _ = self.render_on("2027-03-01", [coll])
        self.assertIn("1 of 3 finished · Now: Later (the reveal)", page)
        self.assertIn('<span class="work-title">Sine Umbra</span>', page)
        self.assertIn('<span class="work-title">Later</span>', page)
        self.assertNotIn('<span class="work-title">Undated</span>', page)
        # Before anything starts, the next one to start stands alone.
        _, page, home = self.render_on("2026-12-20", [coll])
        self.assertIn("0 of 3 finished · Next: Sine Umbra, from January 2027", page)
        self.assertIn('work-stage-planned label">From January 2027</span>', page)
        self.assertNotIn('<span class="work-title">Later</span>', page)
        self.assertNotIn("img/placeholders/t.svg", home)
        # Once Etsy lists a finished work, the one being made follows it.
        _, page, _ = self.render_on("2027-02-10", [self.in_progress_collection()], db=self.db("Winter Series"))
        self.assertIn('<span class="work-title">T</span>', page)
        self.assertIn('<span class="work-title">Later</span>', page)
        # Without the flag, placeholders carry no stage and there is no banner.
        coll.pop("in_progress")
        _, page, home = self.render_on("2027-01-13", [coll])
        self.assertNotIn("progress-", page + home)
        self.assertNotIn("work-stage", page)

    def test_process_photos_replace_the_placeholder(self):
        site, page, home = self.render_on("2027-01-13", [self.in_progress_collection()])
        self.assertNotIn("img/placeholders/s.svg", page + home)
        # The newest photo is the tile and the dialog image; all are in the dialog, newest first.
        self.assertIn('<img src="../../img/process/b.jpg" alt="Second test."', page)
        self.assertLess(page.index('src="../../img/process/b.jpg" alt="Second test." loading="lazy" '
                                   'decoding="async"></figure>'),
                        page.index("<figcaption>Test #1</figcaption>"))
        self.assertIn('src="img/process/b.jpg"', home)
        self.assertTrue(any("process photo for 'Sine Umbra' missing" in w for w in site.warnings))

    def test_banner_and_works_heading_can_be_left_off_the_collection_page(self):
        coll = self.collection(show_banner=False, works_heading=False, placeholder_works=[
            {"title": "Sine Umbra", "image": {"src": "img/placeholders/s.svg", "alt": "Placeholder."}}])
        _, pages = self.render([coll], db=self.db("Something Else"))
        page = pages["collections/winter/index.html"]
        self.assertNotIn('class="series-hero"', page)
        self.assertNotIn("word-curtain", page)
        self.assertIn('<section class="works" aria-label="Works">', page)
        self.assertIn('<span class="work-title">Sine Umbra</span>', page)
        # The banner still leads the home-page row and the link preview.
        self.assertIn(self.BANNER, pages["index.html"])
        self.assertIn('content="https://example.com/%s"' % self.BANNER, page)

    def test_show_making_false_leaves_the_works_being_made_off(self):
        coll = self.collection(show_making=False, in_progress={"note": "Being made."},
                               work_in_progress={"photos": [{"src": "img/wip/a.jpg", "alt": "First."}]},
                               placeholder_works=[{"title": "Sine Umbra", "making": {"start": "2020-01-01"},
                                                   "image": {"src": "img/placeholders/s.svg", "alt": "Placeholder."}}])
        _, pages = self.render([coll], db=self.db("Something Else"))
        page = pages["collections/winter/index.html"]
        self.assertNotIn('class="work-title">Sine Umbra', page)
        self.assertNotIn('<section class="works', page)
        self.assertNotIn("img/placeholders/s.svg", pages["index.html"])
        self.assertIn('<section class="wip word-stage"', page)
        with self.assertRaises(ValueError):
            self.render([self.collection(show_making="no")])

    def test_work_in_progress_photos_are_a_gallery(self):
        coll = self.collection(work_in_progress={"intro": "On the table.", "photos": [
            {"src": "img/wip/a.jpg", "alt": "First.", "width": 1440, "height": 1440},
            {"src": "img/wip/b.jpg", "alt": "Second."}]})
        site, pages = self.render([coll])
        page = pages["collections/winter/index.html"]
        self.assertIn('<div class="word-curtain"><h2 id="wip-heading"><span>Progress</span></h2>'
                      '<p class="wip-intro">On the table.</p></div>', page)
        self.assertIn('<ul class="photo-grid" role="list">', page)
        self.assertIn('<div class="frame">\n        <img src="../../img/wip/a.jpg" alt="First."', page)
        self.assertEqual(page.count('<li class="photo-card">'), 2)
        # Shapes on test, not named works: no captions, links or viewer.
        gallery = page[page.index('<section class="wip word-stage"'):]
        gallery = gallery[:gallery.index("</section>")]
        for absent in ("<figcaption", "<a ", "data-photos"):
            self.assertNotIn(absent, gallery)
        self.assertNotIn("photo-viewer", page)
        self.assertTrue(any("work in progress photo missing" in w for w in site.warnings))
        for bad in ({"photos": []}, {"photos": [{"alt": "x"}]}):
            with self.assertRaises(ValueError):
                self.render([self.collection(work_in_progress=bad)])

    def test_making_calendar_entries_are_validated(self):
        for making in ({"start": "January"}, {"stages": ["story", "party"]}, {"photos": [{"alt": "x"}]}):
            with self.assertRaises(ValueError):
                self.render([self.collection(placeholder_works=[{"title": "T", "making": making}])])

    def test_works_text_with_its_own_image_is_shown_until_listed(self):
        """A piece that was never on Etsy still hangs in the series, after the
        listed ones, with the same modal; listing it hands over to Etsy."""
        piece = {"title": "Macro", "subtitle": "Big", "dimensions": "90 × 150 cm",
                 "story": ["The outer ring."],
                 "image": {"src": "img/collections/winter/macro.jpg", "alt": "Macro."}}
        site, pages = self.render([self.collection(works=[piece])])
        page = pages["collections/winter/index.html"]
        self.assertLess(page.index('work-title">T<'), page.index('work-title">Macro<'))
        self.assertIn('data-dialog="piece-01"', page)
        self.assertIn('src="../../img/collections/winter/macro.jpg"', page)
        self.assertFalse(any("matches no listed piece" in w for w in site.warnings))
        self.assertTrue(any("image for 'Macro' missing" in w for w in site.warnings))
        _, listed = self.render([self.collection(works=[dict(piece, title="T")])])
        self.assertNotIn("piece-01", listed["collections/winter/index.html"])

    def test_sections_group_works_landscapes_first(self):
        """Sabiduría's rings: each section gets its heading and grid in the
        order listed; landscapes lead each one; works in no section follow."""
        def piece(title, section, w, h):
            p = {"title": title, "image": {"src": "img/%s.jpg" % title, "alt": title,
                                           "width": w, "height": h}}
            if section:
                p["section"] = section
            return p
        coll = self.collection(
            sections=[{"id": "macro", "title": "Anillo Macro", "subtitle": "Macro ring"},
                      {"id": "micro", "title": "Anillo Micro", "intro": "The inner ring."},
                      {"id": "empty", "title": "Nothing here"}],
            landscape_first=True,
            works=[piece("Tall", "micro", 6, 9), piece("Wide", "micro", 9, 6),
                   piece("Big", "macro", 6, 9), piece("Loose", None, 9, 6)])
        _, pages = self.render([coll], db=self.db("Something Else"))
        page = pages["collections/winter/index.html"]
        order = [page.index(s) for s in ('id="section-macro">Anillo Macro<', 'work-title">Big<',
                                         'id="section-micro">Anillo Micro<', "The inner ring.",
                                         'work-title">Wide<', 'work-title">Tall<',
                                         'work-title">Loose<')]
        self.assertEqual(order, sorted(order))
        self.assertIn('<p class="works-section-subtitle">Macro ring</p>', page)
        self.assertNotIn("Nothing here", page)
        self.assertEqual(page.count('<ul class="work-grid series-grid">'), 3)

    def test_sections_are_validated(self):
        bad = [
            {"sections": [{"id": "Bad Id", "title": "x"}]},
            {"sections": [{"id": "a", "title": "x"}, {"id": "a", "title": "y"}]},
            {"sections": [{"id": "a", "title": "x"}], "works": [{"title": "W", "section": "b"}]},
            {"landscape_first": "yes"},
        ]
        for over in bad:
            with self.assertRaises(ValueError, msg=over):
                self.build.collections(self.cfg([self.collection(**over)]))

    def test_placeholder_work_opens_a_detail_dialog(self):
        coll = self.collection(placeholder_works=[
            {"title": "Sine Umbra", "subtitle": "Without Shadow", "dimensions": "60 × 75 cm",
             "story": ["No body, <no> shadow.", "Watch the wall."],
             "quote": {"lines": ["Line one", "Line two"], "artist": "Band", "song": "Song",
                       "album": "Album", "year": 2007},
             "image": {"src": "img/placeholders/s.svg", "alt": "Placeholder.", "width": 6, "height": 7}},
            {"title": "Bare", "image": {"src": "img/placeholders/b.svg", "alt": "B."}},
        ])
        _, pages = self.render([coll], db=self.db("Something Else"))
        page = pages["collections/winter/index.html"]
        self.assertIn('<a href="#work-01" data-dialog="work-01"', page)
        self.assertIn('<dialog class="work-dialog" id="work-01"', page)
        self.assertIn('id="work-01-title">Sine Umbra</h2>', page)
        self.assertIn("60 × 75 cm", page)
        self.assertIn("<p>No body, &lt;no&gt; shadow.</p>", page)
        self.assertIn("<p>Watch the wall.</p>", page)
        self.assertIn("<p>Line one<br>Line two</p>", page)
        self.assertIn("Band, &ldquo;Song&rdquo;, from <cite>Album</cite> (2007)", page)
        self.assertLess(page.index("Watch the wall."), page.index("Line one"))
        # The dialog lives inside its <li>; a tile with nothing to tell stays a plain label.
        self.assertRegex(page, r"</dialog>\s*</li>")
        self.assertNotIn('data-dialog="work-02"', page)

    def test_placeholder_story_must_be_text(self):
        with self.assertRaises(ValueError):
            self.build.placeholder_works({"placeholder_works": [{"title": "X", "story": 3}]}, "w")
        with self.assertRaises(ValueError):
            self.build.placeholder_works({"placeholder_works": [
                {"title": "X", "quote": {"lines": ["a"], "artist": "B"}}]}, "w")

    def test_no_prices_or_shop_links_anywhere(self):
        """Originals are sold by conversation: every inquiry is an Instagram DM."""
        cfg_coll = [self.collection()]
        out = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, out, True)
        cfg = self.cfg(cfg_coll)
        cfg["instagram_dm_url"] = "https://ig.me/m/marylandsupreme"
        self.build.Site(cfg, self.db(), out).build()
        for root, _dirs, names in os.walk(out):
            for name in names:
                if name.endswith(".html"):
                    with open(os.path.join(root, name), encoding="utf-8") as fh:
                        page = fh.read()
                    self.assertNotIn("etsy.com", page, name)
                    self.assertNotIn("mailto:", page, name)
                    self.assertNotIn('"offers"', page, name)
        with open(os.path.join(out, "about", "index.html"), encoding="utf-8") as fh:
            self.assertIn('href="https://ig.me/m/marylandsupreme"', fh.read())

    def test_archive_is_unlisted(self):
        _, pages = self.render([self.collection()])
        self.assertIn('content="noindex', pages["works/index.html"])
        self.assertNotIn("https://example.com/works/</loc>", pages["sitemap.xml"])
        self.assertIn("https://example.com/about/", pages["sitemap.xml"])
        self.assertNotIn("https://example.com/contact/", pages["sitemap.xml"])

    def test_banner_src_is_depth_relative_on_every_page(self):
        """The one bug this feature invites: the home teaser renders at '' and
        the collection page two levels down, so a shared pre-rendered banner
        would ship a broken image on one of them."""
        _, pages = self.render([self.collection()])
        self.assertIn('src="%s"' % self.BANNER, pages["index.html"])
        self.assertIn('src="../../%s"' % self.BANNER, pages["collections/winter/index.html"])

    def test_no_internal_link_is_host_absolute(self):
        """A relative-linked site is correct at both / and /msup/ with no
        rebuild, which is what makes the domain cutover safe."""
        for base_path, base_url in (("/", "https://example.com/"),
                                    ("/msup/", "https://example.com/msup/")):
            _, pages = self.render([self.collection()], base_path=base_path, base_url=base_url)
            for path, html_text in pages.items():
                if path in ("404.html", "sitemap.xml", "robots.txt"):
                    continue  # 404 is base_path-absolute by design
                self.assertNotIn('href="/', html_text, path)
                self.assertNotIn('src="/', html_text, path)

    def test_every_animation_in_the_stylesheet_has_its_keyframes(self):
        """A name without @keyframes fails silently: nothing moves."""
        with open(os.path.join(self.build.STATIC, "style.css"), encoding="utf-8") as f:
            css = re.sub(r"/\*.*?\*/", "", f.read(), flags=re.S)
        defined = set(re.findall(r"@keyframes ([\w-]+)", css))
        used = set()
        for value in re.findall(r"[{;\s]animation:([^;}]+)", css):
            value = value.replace("var(--enter, appear)", "appear")
            for one in re.split(r",(?![^(]*\))", value):
                used.add(one.split()[0])
        self.assertEqual(used - defined - {"none"}, set())

    def test_no_template_placeholder_survives(self):
        """safe_substitute leaves an unknown $name in place silently, so a
        typo'd slot would ship to production unnoticed."""
        _, pages = self.render([self.collection()])
        for path, html_text in pages.items():
            self.assertNotRegex(html_text, r"\$[a-z_]+", path)

    def test_one_collection_swaps_the_menu_for_the_way_back(self):
        _, pages = self.render([self.collection()])
        header = pages["collections/winter/index.html"].split("</header>")[0]
        self.assertIn('<a href="../../collections/">Back to Collections</a>', header)
        self.assertNotIn(">About<", header)
        self.assertNotIn("site-menu", header)
        self.assertIn(">About<", pages["collections/index.html"].split("</header>")[0])

    def test_one_collections_entry_before_about_lit_on_its_page(self):
        _, pages = self.render([self.collection(), self.collection(slug="spring", title="Spring")])
        nav = pages["collections/index.html"].split("</nav>")[0]
        self.assertIn('href="../collections/" aria-current="page">Collections<', nav)
        self.assertNotIn(">Winter Series<", nav)
        self.assertLess(nav.index(">Collections<"), nav.index(">About<"))
        self.assertNotIn("aria-current", pages["works/index.html"].split("</nav>")[0]
                         .replace('href="../works/" aria-current="page"', ""))

    def test_collections_page_shows_the_in_nav_series_like_the_home_page(self):
        _, pages = self.render([self.collection(),
                                self.collection(slug="spring", title="Spring", in_nav=False)])
        index = pages["collections/index.html"]
        self.assertIn('href="../collections/winter/"', index)
        self.assertIn('class="series-row series-teaser"', index)
        self.assertNotIn("Spring", index)

    def test_series_title_and_every_tile_link_to_the_collection(self):
        _, pages = self.render([self.collection()])
        for page, href in ((pages["index.html"], "collections/winter/"),
                           (pages["collections/index.html"], "../collections/winter/")):
            teaser = page.split('class="series-row series-teaser"', 1)[1].split("</section>", 1)[0]
            self.assertIn('class="title"><a href="%s">Winter Series</a>' % href, teaser)
            tiles = re.findall(r'<li class="series-tile[^"]*">(.*?)</li>', teaser, re.S)
            self.assertTrue(tiles)
            for tile in tiles:
                self.assertTrue(tile.startswith('<a href="%s" tabindex="-1">' % href), tile)

    def test_no_collections_page_or_entry_when_none_is_in_nav(self):
        _, pages = self.render([self.collection(in_nav=False)])
        self.assertNotIn("collections/index.html", pages)
        self.assertNotIn(">Collections<", pages["index.html"])

    def test_member_work_page_links_back_and_drops_the_spec_row(self):
        """A resolved collection reads better as a link than as a table row —
        and the link uses the configured title, not the Etsy text."""
        _, pages = self.render([self.collection()])
        page = pages["works/999-thing/index.html"]
        self.assertIn('Part of <a href="../../collections/winter/">Winter Series</a>', page)
        self.assertNotIn("<dt>Collection</dt>", page)

    def test_unmatched_label_degrades_to_a_plain_detail_row(self):
        """A typo must cost the artist nothing: no page, nothing hidden, and a
        warning loud enough to notice."""
        site, pages = self.render([], db=self.db("Wintr Seriez"))
        self.assertNotIn("collections/wintr-seriez/index.html", pages)
        self.assertIn("<dt>Collection</dt>", pages["works/999-thing/index.html"])
        self.assertTrue(any("matches no entry" in w for w in site.warnings))

    def test_etsy_text_cannot_break_out_of_an_attribute(self):
        """The label is third-party-authored, so it reaches the page only
        through the one escaping entry point."""
        site, pages = self.render([], db=self.db('Winter" onload=alert(1)'))
        page = pages["works/999-thing/index.html"]
        self.assertNotIn('Winter" onload', page, "the quote must not survive raw")
        self.assertIn("Winter&quot; onload=alert(1)", page)
        self.assertFalse(any(p.startswith("collections/") for p in pages))

    def test_label_matches_the_title_not_just_the_url_slug(self):
        """On Etsy the artist types the title; the slug is a URL choice the
        listing gives no hint of. Both must resolve to the same collection."""
        _, by_title = self.render([self.collection(slug="winter")])
        self.assertIn("Part of", by_title["works/999-thing/index.html"])
        _, by_slug = self.render([self.collection(slug="winter", title="Winter")],
                                 db=self.db("Winter"))
        self.assertIn("Part of", by_slug["works/999-thing/index.html"])

    def test_membership_inherits_the_canonical_order(self):
        """A piece must sit in the same position on its collection page as it
        does on /works/, so membership filters rather than re-sorts."""
        db = self.db("Winter Series")
        second = json.loads(json.dumps(db["works"][0]))
        second["id"] = "1111111111"
        second["sync"]["first_seen"] = "2026-12-01"
        second["curation"]["order"] = 1       # pushed to the front by curation
        third = json.loads(json.dumps(db["works"][0]))
        third["id"] = "2222222222"
        third["etsy"]["extra_fields"] = {}    # not a member
        db["works"] += [second, third]

        colls = self.build.collections(self.cfg([self.collection()]))
        members = self.build.collection_members(
            m.visible_works(db), self.build.collection_keys(colls)
        )
        self.assertEqual([w["id"] for w in members["winter"]], ["1111111111", "999"])

    def test_collection_cards_carry_wall_label_spec_lines(self):
        """Type and Size print under the title on the collection page, like a
        gallery label; the plain archive grid stays title-only."""
        feed = feed_with(
            '<p class="description">Title: T<br />Type: hand drawn original<br />'
            'Size: A3<br />Collection: Winter Series</p>'
        )
        db, _ = m.merge(m.empty_db(), m.parse_feed(feed)[0], now="2026-08-31")
        _, pages = self.render([self.collection()], db=db)
        page = pages["collections/winter/index.html"]
        self.assertIn('<span class="work-spec">Hand drawn original</span>', page)
        self.assertIn('<span class="work-spec">A3</span>', page)
        self.assertNotIn("work-spec", pages["works/index.html"])

    def test_home_teaser_shows_up_to_two_tiles_led_by_the_banner_when_short(self):
        site = self.build.Site(self.cfg([self.collection()]), self.db(), tempfile.mkdtemp())
        coll = self.build.collections(self.cfg([self.collection()]))[0]
        work = {"slug": "w", "alt": "a", "cover": {"src": "https://x/y.jpg"}}
        for count, tiles in ((0, 1), (1, 2), (2, 2), (5, 2)):
            html_text = site.series_teaser(coll, [work] * count, "")
            self.assertEqual(html_text.count('class="series-tile'), tiles, count)

    def test_statement_is_credited_only_when_someone_else_wrote_it(self):
        content = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, content, True)
        os.makedirs(os.path.join(content, "collections"))
        with open(os.path.join(content, "collections", "winter.txt"), "w") as fh:
            fh.write("First paragraph.\n\nSecond <b>paragraph</b>.\n")
        site = self.build.Site(self.cfg([]), self.db(), content)
        with mock.patch.object(self.build, "CONTENT", content):
            own = site.collection_statement(self.collection())
            theirs = site.collection_statement(self.collection(foreword_by="Ana"))
            none = site.collection_statement(self.collection(slug="spring"))
        self.assertIn('series-statement"', own)
        # Word by word, for the scroll to light up; each paragraph on its own.
        self.assertIn("Second &lt;b&gt;paragraph&lt;/b&gt;.", re.sub(r"</?span[^>]*>", "", own))
        self.assertEqual(re.findall(r"--at:([\d.]+)", own), ["0", "1", "0", "1"])
        self.assertNotIn("series-byline", own)
        self.assertIn("series-byline", theirs)
        self.assertIn("Ana", theirs)
        self.assertEqual(none, "")

    def test_collection_page_is_in_the_sitemap_once(self):
        _, pages = self.render([self.collection()])
        self.assertEqual(pages["sitemap.xml"].count("https://example.com/collections/winter/"), 1)

    def test_empty_collection_still_renders_its_banner(self):
        _, pages = self.render([self.collection()], db=self.db("Something Else"))
        page = pages["collections/winter/index.html"]
        self.assertIn("empty-note", page)
        self.assertIn(self.BANNER, page)

    def test_missing_banner_file_is_reported(self):
        """The static copy loop validates nothing, and the onerror placeholder
        is styled for a work card, not a banner."""
        site, _ = self.render([self.collection()])
        self.assertTrue(any("banner missing" in w for w in site.warnings))

    def test_switched_off_collection_is_nowhere_on_the_site(self):
        """Off means no page, menu entry, home band or sitemap row, and a piece
        tagged with it doesn't name it or warn about it."""
        site, pages = self.render([self.collection(enabled=False, placeholder_works="draft")])
        self.assertNotIn("collections/winter/index.html", pages)
        self.assertNotIn("collections/winter/", pages["index.html"])
        self.assertNotIn("collections/winter/", pages["sitemap.xml"])
        work = next(v for k, v in pages.items() if k.startswith("works/") and k != "works/index.html")
        self.assertNotIn("Winter Series", work)
        self.assertFalse(any("Winter" in w for w in site.warnings), site.warnings)

    def test_enabled_must_be_a_real_boolean(self):
        """The string "false" is truthy and would publish the collection."""
        with self.assertRaises(ValueError):
            self.build.collections(self.cfg([self.collection(enabled="false")]))

    def test_live_collection_with_template_text_is_reported(self):
        site, _ = self.render([self.collection(intro="TODO: one line")])
        self.assertTrue(any("TODO" in w for w in site.warnings))

    def test_malformed_slug_and_banner_are_refused_not_escaped(self):
        """These land in filesystem paths, where escaping is the wrong tool."""
        for bad in ({"slug": "Winter Series"}, {"slug": "../../tools"}, {"slug": ""}):
            with self.assertRaises(ValueError):
                self.build.collections(self.cfg([self.collection(**bad)]))
        with self.assertRaises(ValueError):
            self.build.collections(self.cfg([self.collection(banner="/img/w.jpg")]))
        with self.assertRaises(ValueError):
            self.build.collections(self.cfg([self.collection(), self.collection()]))

    SPOTLIGHT = {
        "url": "https://example.org/journal/two-artists",
        "source": "The Holy Art",
        "logo": "img/press/holy.png",
        "kicker": "Artist spotlight",
        "title": "Two artists",
        "note": "A ten-question interview.",
        "label": "Read the interview",
        "image": "img/press/two-artists.jpg",
        "image_alt": "The two of them talking.",
    }

    def test_spotlight_sits_after_the_works_before_the_inquiry(self):
        """The works come first; the write-up follows, above the DM line."""
        _, pages = self.render([self.collection(spotlight=self.SPOTLIGHT)])
        page = pages["collections/winter/index.html"]
        self.assertLess(page.index("work-grid"), page.index("spotlight"))
        self.assertLess(page.index("spotlight"), page.index("cta-banner-inquire"))
        self.assertIn("Read the interview", page)
        self.assertIn("The Holy Art", page)
        self.assertIn('href="https://example.org/journal/two-artists"', page)

    def test_spotlight_logo_is_decorative_beside_the_source_in_text(self):
        """The credit has to survive the logo failing to load, and a screen
        reader should not read the same name twice."""
        _, pages = self.render([self.collection(spotlight=self.SPOTLIGHT)])
        page = pages["collections/winter/index.html"]
        self.assertIn('class="spotlight-logo" src="../../img/press/holy.png" alt=""', page)
        self.assertIn("<span>The Holy Art</span>", page)

    def test_spotlight_assets_are_depth_relative(self):
        _, pages = self.render([self.collection(spotlight=self.SPOTLIGHT)])
        page = pages["collections/winter/index.html"]
        self.assertIn('src="../../img/press/two-artists.jpg"', page)

    def test_a_collection_without_a_spotlight_renders_none(self):
        _, pages = self.render([self.collection()])
        self.assertNotIn("spotlight", pages["collections/winter/index.html"])

    def test_a_broken_spotlight_is_refused_not_escaped(self):
        for bad in ({"url": "javascript:alert(1)"}, {"url": ""}, {"url": "/relative"}):
            spot = dict(self.SPOTLIGHT, **bad)
            with self.assertRaises(ValueError):
                self.build.collections(self.cfg([self.collection(spotlight=spot)]))
        for bad in ({"image": "/img/x.jpg"}, {"logo": "/img/l.png"}):
            spot = dict(self.SPOTLIGHT, **bad)
            with self.assertRaises(ValueError):
                self.build.collections(self.cfg([self.collection(spotlight=spot)]))
        with self.assertRaises(ValueError):
            self.build.collections(self.cfg([self.collection(spotlight="a link")]))

    def test_missing_spotlight_files_are_reported(self):
        site, _ = self.render([self.collection(spotlight=self.SPOTLIGHT)])
        self.assertTrue(any("spotlight image missing" in w for w in site.warnings))
        self.assertTrue(any("spotlight logo missing" in w for w in site.warnings))

    def test_site_without_collections_is_unchanged(self):
        """An older site.json with no `collections` key must still build."""
        cfg = self.cfg([])
        del cfg["collections"]
        self.assertEqual(self.build.collections(cfg), [])
        self.assertEqual([e["path"] for e in self.build.nav_entries(cfg, [], [])],
                         ["works/", "about/"])


class TestBuildExhibitions(unittest.TestCase):
    """Exhibitions: validation, the upcoming/past split, and photo discovery.

    `today` is injected rather than read off the clock, so an assertion about
    what is upcoming is still true in 2030. STATIC is redirected to a throwaway
    tree, so a test can put show photos on disk without leaving them in the
    repo.
    """

    SLUG = "winter-show-2026"
    POSTER = "img/exhibitions/winter-show-2026.jpg"

    def setUp(self):
        import build
        self.build = build

    def cfg(self, exhibs, collections=None):
        return {
            "title": "Maryland Supreme", "tagline": "Hand drawn originals",
            "description": "Test site.", "author": "Mauricio Salatino",
            "base_url": "https://example.com/", "base_path": "/",
            "etsy_shop_url": "https://www.etsy.com/shop/MSupShop",
            "instagram_url": "https://instagram.com/marylandsupreme",
            "google_analytics": "",
            "nav": [{"label": "Work", "path": "works/"},
                    {"label": "About", "path": "about/"}],
            "collections": collections or [],
            "exhibitions": exhibs,
        }

    def exhibition(self, **over):
        entry = {
            "slug": self.SLUG, "title": "Winter Show",
            "date": "2026-11-10", "time": "5:30 to 9:00pm",
            "place": "The Residency", "address": "49 Belgrave Square, London",
            "in_nav": True, "on_home": True,
            "intro": "One evening of drawings.",
            "poster": self.POSTER, "poster_alt": "A poster.",
            "poster_width": 1280, "poster_height": 1600,
        }
        entry.update(over)
        return entry

    def static(self, photos=(), poster=True):
        """Point build.STATIC at a temp tree holding the poster and, if asked,
        a folder of show photos."""
        root = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, root, True)
        os.makedirs(os.path.join(root, "img", "exhibitions"))
        if poster:
            open(os.path.join(root, self.POSTER), "wb").close()
        if photos:
            folder = os.path.join(root, "img", "exhibitions", self.SLUG)
            os.makedirs(folder)
            for name in photos:
                open(os.path.join(folder, name), "wb").close()
        real = self.build.STATIC
        self.build.STATIC = root
        self.addCleanup(setattr, self.build, "STATIC", real)
        return root

    def render(self, exhibs, today="2026-01-01", collections=None):
        """Build a whole site into a temp dir and return {path: html}."""
        out = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, out, True)
        site = self.build.Site(
            self.cfg(exhibs, collections), m.empty_db(), out,
            today=datetime.date.fromisoformat(today),
        )
        site.build()
        pages = {}
        for root, _dirs, names in os.walk(out):
            for name in names:
                if name.endswith((".html", ".xml")):
                    full = os.path.join(root, name)
                    with open(full, encoding="utf-8") as fh:
                        pages[os.path.relpath(full, out)] = fh.read()
        return site, pages

    # -- the page itself -------------------------------------------------

    def test_detail_page_carries_the_title_date_time_and_place(self):
        self.static()
        _, pages = self.render([self.exhibition()])
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn("Winter Show", page)
        self.assertIn("10 November 2026", page)
        self.assertIn("5:30 to 9:00pm", page)
        self.assertIn("The Residency", page)
        self.assertIn('datetime="2026-11-10"', page)

    def test_date_is_written_out_not_numeric(self):
        """'10/11' is read two different ways either side of the Atlantic, so
        the one line a visitor acts on is never rendered that way."""
        self.static()
        _, pages = self.render([self.exhibition()])
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn("10 November 2026", page)
        self.assertNotIn("10/11", page)

    def test_date_ranges_read_naturally(self):
        d = datetime.date
        fmt = self.build.format_date_range
        self.assertEqual(fmt(d(2026, 11, 10)), "10 November 2026")
        self.assertEqual(fmt(d(2026, 11, 10), d(2026, 11, 10)), "10 November 2026")
        self.assertEqual(fmt(d(2026, 11, 10), d(2026, 11, 14)), "10–14 November 2026")
        self.assertEqual(fmt(d(2026, 11, 28), d(2026, 12, 3)),
                         "28 November – 3 December 2026")
        self.assertEqual(fmt(d(2026, 12, 30), d(2027, 1, 2)),
                         "30 December 2026 – 2 January 2027")

    def test_no_template_placeholder_survives(self):
        self.static(photos=["01.jpg"])
        _, pages = self.render([self.exhibition()])
        for path, html in pages.items():
            self.assertNotRegex(html, r"\$[a-z_]+", "placeholder left in %s" % path)

    def test_no_internal_link_is_host_absolute(self):
        """Every internal href is depth-relative so the site is correct at both
        /msup/ and / — see the build.py module docstring."""
        self.static()
        _, pages = self.render([self.exhibition()])
        for path in ("index.html", "exhibitions/index.html",
                     "exhibitions/%s/index.html" % self.SLUG):
            for href in re.findall(r'(?:href|src)="(/[^/][^"]*)"', pages[path]):
                self.fail("host-absolute link %r in %s" % (href, path))

    # -- upcoming vs past ------------------------------------------------

    def test_the_index_shows_the_poster_beside_the_chosen_photo(self):
        self.static(photos=("01.jpg", "02.jpg"))
        folder = "../img/exhibitions/%s/" % self.SLUG
        for over, photo in (({}, "01.jpg"), ({"teaser_photo": "02.jpg"}, "02.jpg"),
                            ({"teaser_photo": "gone.jpg"}, "01.jpg")):
            site, pages = self.render([self.exhibition(**over)])
            index = pages["exhibitions/index.html"]
            self.assertEqual(index.count('class="series-tile"'), 2)
            self.assertLess(index.index(self.POSTER), index.index(folder + photo))
            self.assertEqual(any("teaser_photo" in w for w in site.warnings),
                             over.get("teaser_photo") == "gone.jpg")

    def test_a_show_opens_with_three_photos_and_leaves_them_out_of_the_grid(self):
        names = ["%02d.jpg" % i for i in range(1, 6)]
        self.static(photos=names)
        _, pages = self.render([self.exhibition(lead_photos=["04.jpg", "02.jpg", "05.jpg"])])
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        opening, grid = page.split('class="photo-grid"')
        self.assertEqual(re.findall(r'<img src="[^"]*/(\d\d\.jpg)"', opening), ["04.jpg", "02.jpg", "05.jpg"])
        self.assertEqual(re.findall(r'<img src="[^"]*/(\d\d\.jpg)"', grid), ["01.jpg", "03.jpg"])
        self.assertNotIn(self.POSTER + '" alt', page)

    def test_the_photo_viewer_comes_only_with_photos(self):
        for photos, there in ((("01.jpg",), True), ((), False)):
            self.static(photos=photos)
            _, pages = self.render([self.exhibition()])
            page = pages["exhibitions/%s/index.html" % self.SLUG]
            self.assertEqual('id="photo-viewer"' in page, there)
            self.assertEqual('src="../../photos.js"' in page, there)

    def test_a_show_is_next_until_the_day_it_opens(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-11-09")
        index = pages["exhibitions/index.html"]
        self.assertIn(">Next<", index)
        self.assertNotIn(">Now<", index)
        self.assertNotIn(">Past<", index)

    def test_a_show_is_on_now_throughout_the_day_it_happens(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-11-10")
        self.assertIn(">Now<", pages["exhibitions/index.html"])
        self.assertNotIn(">Past<", pages["exhibitions/index.html"])

    def test_a_show_becomes_past_the_day_after(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-11-11")
        index = pages["exhibitions/index.html"]
        self.assertIn(">Past<", index)
        self.assertNotIn(">Now<", index)

    def test_an_end_date_keeps_a_run_on_until_it_closes(self):
        self.static()
        ex = self.exhibition(end_date="2026-11-20")
        _, pages = self.render([ex], today="2026-11-15")
        self.assertIn(">Now<", pages["exhibitions/index.html"])
        _, pages = self.render([ex], today="2026-11-21")
        self.assertIn(">Past<", pages["exhibitions/index.html"])

    def test_an_empty_half_renders_no_heading(self):
        """A site with no past shows should not advertise the fact."""
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-01-01")
        self.assertNotIn("past-heading", pages["exhibitions/index.html"])

    def test_home_banner_appears_only_for_an_upcoming_show_that_asked(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-01-01")
        self.assertIn("exhibition-banner", pages["index.html"])

        _, pages = self.render([self.exhibition()], today="2026-11-11")
        self.assertNotIn("exhibition-banner", pages["index.html"])

        _, pages = self.render([self.exhibition(on_home=False)], today="2026-01-01")
        self.assertNotIn("exhibition-banner", pages["index.html"])

    def test_the_show_row_leads_and_collections_follow_as_series_bands(self):
        """The show has a date on it, so it comes first; collections get their
        own full-width bands below rather than sharing its row."""
        self.static()
        coll = {"slug": "winter", "title": "Winter Series", "on_home": True,
                "banner": "img/w.jpg", "intro": "Drawings from one winter."}
        _, pages = self.render([self.exhibition()], collections=[coll])
        home = pages["index.html"]
        row = home[home.index('class="home-banners"'):home.index('class="home-series"')]
        self.assertIn("exhibition-banner", row)
        self.assertNotIn("series-teaser", row)
        self.assertIn('series-teaser"', home[home.index('class="home-series"'):])

    def test_a_lone_teaser_still_gets_the_row_wrapper(self):
        """The :only-child rule in style.css is what widens a single teaser
        back out, so the wrapper has to be there even for one."""
        self.static()
        _, pages = self.render([self.exhibition()])
        self.assertIn('class="home-banners"', pages["index.html"])

    def test_no_teasers_emits_no_row_at_all(self):
        self.static()
        _, pages = self.render([self.exhibition(on_home=False)])
        self.assertNotIn("home-banners", pages["index.html"])

    # -- rsvp ------------------------------------------------------------

    RSVP = "https://www.eventbrite.com/e/example-tickets-123?aff=oddtdtcreator"

    def test_rsvp_button_and_note_render_for_an_upcoming_show(self):
        self.static()
        _, pages = self.render([self.exhibition(rsvp_url=self.RSVP)], today="2026-01-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn('href="%s" rel="noopener">RSVP</a>' % self.RSVP, page)
        self.assertIn("Reserve your spot here.", page)

    def test_rsvp_disappears_once_the_show_is_past(self):
        """A live ticket button on a past event invites people to book a seat
        at something that has already happened."""
        self.static()
        _, pages = self.render([self.exhibition(rsvp_url=self.RSVP)], today="2026-11-11")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertNotIn("eventbrite", page)
        self.assertNotIn("Reserve your spot", page)

    def test_rsvp_label_and_note_can_be_overridden(self):
        self.static()
        ex = self.exhibition(rsvp_url=self.RSVP, rsvp_label="Get tickets",
                             rsvp_note="Free, but book ahead.")
        _, pages = self.render([ex], today="2026-01-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn(">Get tickets</a>", page)
        self.assertIn("Free, but book ahead.", page)
        self.assertNotIn("Reserve your spot here.", page)

    def test_a_non_http_rsvp_url_is_refused_not_escaped(self):
        """esc() leaves `javascript:alert(1)` completely intact — it contains
        nothing HTML-escaping touches — and it would still run when clicked."""
        for bad in ("javascript:alert(1)", "data:text/html,<script>", "/relative"):
            with self.assertRaises(ValueError):
                self.build.exhibitions(self.cfg([self.exhibition(rsvp_url=bad)]))

    def test_a_show_with_no_rsvp_url_renders_no_button(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-01-01")
        self.assertNotIn("exhibition-rsvp", pages["exhibitions/%s/index.html" % self.SLUG])

    def test_the_home_teaser_carries_the_rsvp_too(self):
        """The home page is where most people land, so booking has to be
        reachable without a hop through the show's own page first."""
        self.static()
        _, pages = self.render([self.exhibition(rsvp_url=self.RSVP)], today="2026-01-01")
        home = pages["index.html"]
        self.assertIn('href="%s" rel="noopener">RSVP</a>' % self.RSVP, home)
        self.assertIn("Reserve your spot here.", home)

    def test_details_goes_quiet_only_when_an_rsvp_sits_beside_it(self):
        """One filled button per teaser, or neither leads."""
        self.static()
        _, pages = self.render([self.exhibition(rsvp_url=self.RSVP)], today="2026-01-01")
        self.assertIn('class="button button-quiet" href="exhibitions/%s/">Details' % self.SLUG,
                      pages["index.html"])

        _, pages = self.render([self.exhibition()], today="2026-01-01")
        self.assertIn('class="button" href="exhibitions/%s/">Details' % self.SLUG,
                      pages["index.html"])

    # -- photos ----------------------------------------------------------

    def test_photos_are_discovered_from_the_folder_in_filename_order(self):
        self.static(photos=["02-wall.jpg", "01-opening.jpg", "03-crowd.JPG"])
        _, pages = self.render([self.exhibition()], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        found = re.findall(r'src="\.\./\.\./img/exhibitions/%s/([\w.-]+)"' % self.SLUG, page)
        self.assertEqual(found, ["01-opening.jpg", "02-wall.jpg", "03-crowd.JPG"])

    def test_non_images_in_the_photo_folder_are_ignored(self):
        self.static(photos=["01.jpg", ".DS_Store", "notes.txt"])
        _, pages = self.render([self.exhibition()], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn("01.jpg", page)
        self.assertNotIn("DS_Store", page)
        self.assertNotIn("notes.txt", page)

    def test_each_photo_links_to_its_full_size_file(self):
        self.static(photos=["01.jpg"])
        _, pages = self.render([self.exhibition()], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn('<a href="../../img/exhibitions/%s/01.jpg">' % self.SLUG, page)

    def test_a_thumb_of_the_same_name_is_shown_and_the_link_keeps_the_full_photo(self):
        root = self.static(photos=["01.jpg", "02.jpg", "03.jpg"])
        thumbs = os.path.join(root, "img", "exhibitions", self.SLUG, "thumbs")
        os.makedirs(thumbs)
        open(os.path.join(thumbs, "01.jpg"), "wb").close()
        _, pages = self.render([self.exhibition(lead_photos=["03.jpg"])], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        base = "../../img/exhibitions/%s/" % self.SLUG
        self.assertIn('<a href="%s01.jpg">' % base, page)
        self.assertIn('src="%sthumbs/01.jpg"' % base, page)
        self.assertIn('src="%s02.jpg"' % base, page)

    def test_photo_credit_sits_above_the_photos_and_links_when_given_a_url(self):
        self.static(photos=["01.jpg", "02.jpg", "03.jpg", "04.jpg"])
        ex = self.exhibition(photo_credit="Ana <B>", photo_credit_url="https://example.com/g/")
        _, pages = self.render([ex], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn('<p class="photo-credit">Photos by '
                      '<a href="https://example.com/g/" rel="noopener">Ana &lt;B&gt;</a></p>', page)
        self.assertLess(page.index("photo-credit"), page.index("photo-grid"))

    def test_photo_alt_is_applied_and_an_unlisted_photo_is_decorative(self):
        """An invented description is worse than none, so a photo with no alt
        configured is marked decorative rather than guessed at."""
        self.static(photos=["01.jpg", "02.jpg"])
        ex = self.exhibition(photo_alt={"01.jpg": "The room at opening night."})
        _, pages = self.render([ex], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn('alt="The room at opening night."', page)
        self.assertIn('/02.jpg" alt=""', page)

    def test_a_photo_alt_that_is_not_a_map_is_refused_at_construct_time(self):
        """Read only once the photo folder exists, so a bad value would lie
        dormant until the first upload and then take the previous build with
        it. Refused up front instead."""
        for bad in (["01.jpg"], "01.jpg", 7):
            with self.assertRaises(ValueError):
                self.build.exhibitions(self.cfg([self.exhibition(photo_alt=bad)]))

    def test_photo_filenames_are_percent_encoded(self):
        """esc() is the wrong layer for a URL: an unencoded '#' would be read
        as a fragment and 404 the photo."""
        self.static(photos=["01 shot #1.jpg"])
        _, pages = self.render([self.exhibition()], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn("01%20shot%20%231.jpg", page)
        self.assertNotIn("01 shot #1.jpg", page)

    def test_no_photos_yet_renders_a_note_and_no_empty_list(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-01-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn("Photos will appear here after the show.", page)
        self.assertNotIn("photo-grid", page)

    def test_a_past_show_with_no_photos_says_they_are_still_coming(self):
        self.static()
        _, pages = self.render([self.exhibition()], today="2026-12-01")
        page = pages["exhibitions/%s/index.html" % self.SLUG]
        self.assertIn("still being added", page)

    # -- wiring ----------------------------------------------------------

    def test_nav_entry_sits_before_about_and_marks_the_current_page(self):
        self.static()
        site, pages = self.render([self.exhibition()])
        self.assertEqual([e["path"] for e in site.nav_items],
                         ["works/", "exhibitions/", "about/"])
        self.assertIn('href="../exhibitions/" aria-current="page"',
                      pages["exhibitions/index.html"])
        self.assertIn('<a href="../../exhibitions/">Back to Exhibitions</a>',
                      pages["exhibitions/%s/index.html" % self.SLUG])

    def test_many_shows_still_contribute_one_nav_entry(self):
        """Shows accumulate over the years; a nav that grew with them would be
        unusable, so they share the index."""
        self.static()
        site, _ = self.render([self.exhibition(),
                               self.exhibition(slug="spring-2027", date="2027-04-01")])
        self.assertEqual([e["path"] for e in site.nav_items],
                         ["works/", "exhibitions/", "about/"])

    def test_poster_src_is_depth_relative_on_every_page(self):
        self.static()
        _, pages = self.render([self.exhibition()])
        self.assertIn('src="%s"' % self.POSTER, pages["index.html"])
        self.assertIn('src="../%s"' % self.POSTER, pages["exhibitions/index.html"])
        self.assertIn('src="../../%s"' % self.POSTER,
                      pages["exhibitions/%s/index.html" % self.SLUG])

    def test_pages_are_in_the_sitemap_once(self):
        self.static()
        _, pages = self.render([self.exhibition()])
        sitemap = pages["sitemap.xml"]
        self.assertEqual(sitemap.count("<loc>https://example.com/exhibitions/</loc>"), 1)
        self.assertEqual(
            sitemap.count("<loc>https://example.com/exhibitions/%s/</loc>" % self.SLUG), 1)

    def test_a_resolved_collection_is_linked_and_an_unknown_one_warns(self):
        self.static()
        coll = {"slug": "winter", "title": "Winter Series", "banner": "img/w.jpg"}
        site, pages = self.render([self.exhibition(collection="winter")], collections=[coll])
        self.assertIn('href="../../collections/winter/"',
                      pages["exhibitions/%s/index.html" % self.SLUG])

        site, _ = self.render([self.exhibition(collection="nope")], collections=[coll])
        self.assertTrue(any("matches no entry" in w for w in site.warnings))

    def test_missing_poster_file_is_reported(self):
        self.static(poster=False)
        site, _ = self.render([self.exhibition()])
        self.assertTrue(any("poster missing" in w for w in site.warnings))

    def test_malformed_slug_poster_and_date_are_refused_not_escaped(self):
        """Slug and poster land in filesystem paths, and the date is compared
        rather than printed — escaping is the wrong tool for all three."""
        for bad in ({"slug": "Winter Show"}, {"slug": "../../tools"}, {"slug": ""}):
            with self.assertRaises(ValueError):
                self.build.exhibitions(self.cfg([self.exhibition(**bad)]))
        with self.assertRaises(ValueError):
            self.build.exhibitions(self.cfg([self.exhibition(poster="/img/p.jpg")]))
        for bad in ("10/11/2026", "not a date", "", None):
            with self.assertRaises(ValueError):
                self.build.exhibitions(self.cfg([self.exhibition(date=bad)]))
        with self.assertRaises(ValueError):
            self.build.exhibitions(self.cfg([self.exhibition(), self.exhibition()]))

    def test_an_end_date_before_the_start_is_refused(self):
        with self.assertRaises(ValueError):
            self.build.exhibitions(self.cfg([self.exhibition(end_date="2026-11-01")]))

    def test_site_without_exhibitions_is_unchanged(self):
        """An older site.json with no `exhibitions` key must still build, and
        must not grow an empty section or a dead nav link."""
        cfg = self.cfg([])
        del cfg["exhibitions"]
        self.assertEqual(self.build.exhibitions(cfg), [])
        self.assertEqual([e["path"] for e in self.build.nav_entries(cfg, [], [])],
                         ["works/", "about/"])

        out = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, out, True)
        site = self.build.Site(cfg, m.empty_db(), out)
        site.build()
        self.assertFalse(os.path.exists(os.path.join(out, "exhibitions")))


if __name__ == "__main__":
    unittest.main()
