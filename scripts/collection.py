#!/usr/bin/env python3
"""Add a collection, or switch one on and off, without hand-editing site.json.

    python3 scripts/collection.py list
    python3 scripts/collection.py new "Asian questions" [--slug asian-questions] [--nav-label Asian]
    python3 scripts/collection.py on asian-questions
    python3 scripts/collection.py off asian-questions

`new` copies data/collection-template.json into site.json's `collections`
(switched off), content/collections/_template.txt to the statement file, and
draws a placeholder banner and first work. Fill in the TODOs, swap in real
images, then run `on`. The build warns about TODOs left in a live collection.
"""

import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import msuplib as m  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_JSON = os.path.join(ROOT, "data", "site.json")
TEMPLATE_JSON = os.path.join(ROOT, "data", "collection-template.json")
STATEMENT_TEMPLATE = os.path.join(ROOT, "content", "collections", "_template.txt")
STATIC = os.path.join(ROOT, "static")

BANNER_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600">
<rect width="900" height="600" fill="#0d0d12"/>
<text x="450" y="290" text-anchor="middle" fill="#e8e2d0" font-family="ui-monospace, Menlo, monospace" font-size="44" letter-spacing="4">{title}</text>
<text x="450" y="345" text-anchor="middle" fill="#ff6fae" font-family="ui-monospace, Menlo, monospace" font-size="22">∑ ∞!</text>
</svg>
"""

WORK_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="600" height="750">
<rect width="600" height="750" fill="#0d0d12"/>
<rect x="60" y="60" width="480" height="630" fill="none" stroke="#e8e2d0" stroke-width="2" stroke-dasharray="8 10"/>
<text x="300" y="385" text-anchor="middle" fill="#e8e2d0" font-family="ui-monospace, Menlo, monospace" font-size="26">{title}</text>
</svg>
"""


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def save(cfg, path=SITE_JSON):
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n")


def fill(value, tokens):
    if isinstance(value, str):
        for key, sub in tokens.items():
            value = value.replace("{%s}" % key, sub)
        return value
    if isinstance(value, list):
        return [fill(v, tokens) for v in value]
    if isinstance(value, dict):
        return {k: fill(v, tokens) for k, v in value.items()}
    return value


def xml(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def write_new(path, text):
    """Never overwrite: a real banner or statement may already be there."""
    if os.path.exists(path):
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)
    return True


def find(cfg, slug):
    for coll in cfg.get("collections") or []:
        if coll.get("slug") == slug:
            return coll
    sys.exit("error: no collection %r in data/site.json (try: list)" % slug)


def cmd_list(cfg, _args):
    for coll in cfg.get("collections") or []:
        state = "on " if coll.get("enabled", True) else "off"
        where = ", ".join(k for k in ("in_nav", "on_home") if coll.get(k)) or "page only"
        print("%s  %-28s %s  (%s)" % (state, coll["slug"], coll.get("title", ""), where))


def cmd_new(cfg, args):
    title = args.title.strip()
    slug = args.slug or m.slugify(title)
    if not slug or not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", slug):
        sys.exit("error: slug must be lowercase words joined by '-', got %r" % slug)
    colls = cfg.setdefault("collections", [])
    if any(c.get("slug") == slug or m.slugify(c.get("title") or "") == slug for c in colls):
        sys.exit("error: a collection called %r already exists" % slug)

    tokens = {"slug": slug, "title": title, "nav_label": args.nav_label or title}
    entry = fill(load(TEMPLATE_JSON), tokens)
    colls.append(entry)
    save(cfg)
    print("added %r to data/site.json (switched off)" % slug)

    with open(STATEMENT_TEMPLATE, encoding="utf-8") as fh:
        statement = fh.read()
    files = [
        (os.path.join(ROOT, "content", "collections", "%s.txt" % slug), statement),
        (os.path.join(STATIC, entry["banner"]), BANNER_SVG.format(title=xml(title))),
    ]
    for work in entry.get("placeholder_works") or []:
        src = (work.get("image") or {}).get("src")
        if src:
            files.append((os.path.join(STATIC, src), WORK_SVG.format(title=xml(work["title"]))))
    for path, text in files:
        if write_new(path, text):
            print("created %s" % os.path.relpath(path, ROOT))
    print("fill in the TODOs, then: python3 scripts/collection.py on %s" % slug)


def cmd_switch(cfg, args, enabled):
    coll = find(cfg, args.slug)
    coll["enabled"] = enabled
    save(cfg)
    print("%s is now %s" % (args.slug, "on" if enabled else "off"))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list", help="show every collection and whether it is on")
    new = sub.add_parser("new", help="add a collection from the template, switched off")
    new.add_argument("title")
    new.add_argument("--slug", help="URL name; defaults to the title, lowercased and joined by '-'")
    new.add_argument("--nav-label", help="shorter menu label; defaults to the title")
    for name in ("on", "off"):
        sub.add_parser(name, help="switch a collection %s" % name).add_argument("slug")
    args = ap.parse_args(argv)

    cfg = load(SITE_JSON)
    if args.cmd == "list":
        cmd_list(cfg, args)
    elif args.cmd == "new":
        cmd_new(cfg, args)
    else:
        cmd_switch(cfg, args, args.cmd == "on")
    return 0


if __name__ == "__main__":
    sys.exit(main())
