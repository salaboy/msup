# Website changes — www.marylandsupreme.com

Pending changes to align the site with the brand docs.

- [ ] About page: replace bio with the [website short version](BIO.md#website-short-version) (link to long bio)
- [ ] Add tagline "Signal hidden in the noise." and the `∑ ∞!` mark to header/hero
- [ ] Use pink shirt + `∑ ∞!` as recognition signals in imagery
- [ ] Collection pages follow [COLLECTIONS.md](COLLECTIONS.md) structure
- [x] Add "shapes with no shadows" collection copy (replaces the old *symbols with no shadows*): menu "Shapes", `/collections/shapes-with-no-shadows/`, draft Tier 2 statement and nine placeholder works. Each tile opens a modal (large image, title, translation, dimensions, short story, then the chosen lyric with artist, song, album and year from an optional `quote`) from `placeholder_works` in `data/site.json`; every work is A1 (59.4 × 84.1 cm). Swap in the approved statement and real images when ready
- [x] "Work in progress" gallery on the shapes collection page: the studio photos from `symbols-with-no-shadows/work-in-progress/` in the same photo grid as an exhibition's photos, clean 1440 × 1440 squares (no mark, no captions, no full-screen viewer: they are shapes on test, not named works), listed under `work_in_progress` in `data/site.json` (images in `static/img/collections/shapes-with-no-shadows/work-in-progress/`). The same photos with the `∑∞!` mark, 1080 × 1080, are the Instagram carousel in `instagram/shapes-with-no-shadows/carousel/`. Both sets come from `scripts/build-wip-images.js`; add new photos there as the making goes on
- [ ] Footer: shipping worldwide, DM/contact for inquiries, Instagram link
- [ ] Review all copy against the [brand prism](BRAND-PRISM.md): no decoration language
