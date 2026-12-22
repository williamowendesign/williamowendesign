#!/usr/bin/env python3
"""Rebuild js/projects-data.js from the project spreadsheet export.

    python3 tools/sync_projects.py                      # reads _redesign/projects.csv
    python3 tools/sync_projects.py path/to/export.csv

Run it again after every new export. It:
  - makes a slug from each title ("Swinewomb (2026)" -> swinewomb-2026);
  - turns a parenthetical in a title into a separate edition, shown only on the
    script's title page ("Greater Than or Equal To (Show)" -> title + "Show");
  - maps Favorite (TRUE/FALSE) to `favorite`, which puts a red flag on the cover;
  - maps the Icon description to a drawing in js/icons.js (ICON_KEYS below);
  - leaves blank cells out, and never copies Notes;
  - takes each project's gallery from data/galleries.json, which is the list to
    reorder by hand; projects no longer in the CSV drop out of the site, and their
    gallery lists are reported (not deleted) so nothing is lost by accident;
  - sorts newest first: by year, then month; no month goes last in its year.
    Within a month, slugs listed in data/project-order.json come first, in that
    order; the rest follow in spreadsheet order;
  - adds the coming-soon covers from data/coming-soon.json. These carry no
    title, only type, date, icon, the title's word lengths (for the filler
    under the tape) and, if set, the producer (which puts the cover on that
    partner's shelf too), so an unannounced name never reaches the site.
Text is copied as written. Nothing in a description is changed.
"""
import csv
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_DEFAULT = os.path.join(ROOT, "_redesign", "projects.csv")
GALLERIES = os.path.join(ROOT, "data", "galleries.json")
ORDER = os.path.join(ROOT, "data", "project-order.json")
SOON = os.path.join(ROOT, "data", "coming-soon.json")
OUT = os.path.join(ROOT, "js", "projects-data.js")

MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]

# The spreadsheet's Icon column, lower-cased, to the drawing's name in js/icons.js.
# A new description needs a new drawing: add it to icons.js, then a line here.
ICON_KEYS = {
    "a brain": "brain",
    "crt television": "crt",
    "≥ sign": "gte",
    "≥ sign in circle": "gteRecord",
    "bold letter f followed by a *": "fStar",
    "storm cloud with lightning": "storm",
    "record player": "record",
    "coffee cup": "coffee",
    "a magazine cover": "magazine",
    "cocktail glass": "cocktail",
    "security camera": "cctv",
    "upside down cross": "crossDown",
    "moon": "moon",
    "jack-o'-lantern": "pumpkin",
    "globe": "globe",
    "an ocean wave": "wave",
    "a needle": "needle",      # drawn as a medical syringe
    "a tree": "tree",
    "a football": "football",
    "a disco ball": "discoBall",
}


def slugify(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def split_edition(name):
    m = re.match(r"^(.*?)\s*\(([^)]+)\)\s*$", name)
    return (m.group(1), m.group(2)) if m else (name, "")


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else CSV_DEFAULT
    with open(src, encoding="utf-8-sig", newline="") as f:
        rows = [{k.strip(): (v or "").strip() for k, v in r.items() if k} for r in csv.DictReader(f)]

    galleries = {}
    if os.path.exists(GALLERIES):
        with open(GALLERIES, encoding="utf-8") as f:
            galleries = json.load(f)

    projects, problems, seen = [], [], set()
    for i, r in enumerate(rows):
        name = r.get("Project", "")
        if not name:
            continue
        title, edition = split_edition(name)
        slug = slugify(name)
        if slug in seen:
            problems.append(f"Two projects share the slug {slug!r}")
        seen.add(slug)

        icon_text = r.get("Icon", "")
        icon = ICON_KEYS.get(icon_text.lower())
        if not icon:
            problems.append(f"{name}: no drawing for the icon {icon_text!r} (add it to js/icons.js and ICON_KEYS)")

        month = r.get("Month", "")
        if month and month not in MONTHS:
            problems.append(f"{name}: unknown month {month!r}")
        year = r.get("Year", "")
        if not year.isdigit():
            problems.append(f"{name}: year {year!r} is not a number")

        p = {
            "slug": slug,
            "title": title,
            "edition": edition,
            "year": int(year) if year.isdigit() else 0,
            "month": month,
            "type": r.get("Category", ""),
            "produced": r.get("Produced by", ""),
            "role": r.get("Role", ""),
            "venue": r.get("Venue", ""),
            "media": r.get("Media Design", ""),
            "direction": r.get("Direction", ""),
            "author": r.get("Authorship", ""),
            "credit": f"Photos by {r['Photo credits']}" if r.get("Photo credits") else "",
            "icon": icon or "",
            "favorite": r.get("Favorite", "").upper() == "TRUE",
            "desc": r.get("Description", ""),
            "gallery": galleries.get(slug, []),
        }
        # Blank cells are left out (title, slug, year, gallery and favorite always stay).
        p = {k: v for k, v in p.items() if v not in ("", None) or k in ("gallery",)}
        p["_order"] = i
        projects.append(p)

    # Coming soon: a cover with its title taped over. No name is stored anywhere.
    if os.path.exists(SOON):
        with open(SOON, encoding="utf-8") as f:
            soon = json.load(f)
        for k, c in enumerate(soon):
            m = MONTHS.index(c["month"]) + 1 if c.get("month") in MONTHS else 0
            slug = f"coming-soon-{c['year']}-{m:02d}"
            if slug in seen:
                slug += f"-{k + 1}"
            seen.add(slug)
            projects.append({"title": "", "slug": slug, "soon": True, "words": c.get("words", [6]),
                             "year": c["year"], "month": c.get("month", ""), "type": c.get("type", ""),
                             "produced": c.get("produced", ""), "icon": c.get("icon", ""), "gallery": [], "_order": len(rows) + k})
            projects[-1] = {k2: v for k2, v in projects[-1].items() if v != "" or k2 == "title"}

    # Newest first; a project with no month sorts as month 0, so last in its year.
    # Within a month, the hand-set order in data/project-order.json comes first,
    # then the rest in spreadsheet order.
    order = []
    if os.path.exists(ORDER):
        with open(ORDER, encoding="utf-8") as f:
            order = json.load(f)
    unknown = [s for s in order if s not in seen]
    if unknown:
        print("data/project-order.json lists slugs not in the CSV: " + ", ".join(unknown))

    def key(p):
        m = MONTHS.index(p["month"]) + 1 if p.get("month") in MONTHS else 0
        if p["slug"] in order:
            return (p["year"], m, 1, -order.index(p["slug"]))
        return (p["year"], m, 0, -p["_order"])
    projects.sort(key=key, reverse=True)
    for p in projects:
        del p["_order"]

    gone = sorted(set(galleries) - seen)

    body = json.dumps(projects, ensure_ascii=False, indent=1)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("// Generated by tools/sync_projects.py from the project spreadsheet. Don't edit by hand:\n"
                "// change the spreadsheet (text) or data/galleries.json (photos and video), then re-run it.\n"
                f"const PROJECTS = {body};\n")

    print(f"{len(projects)} projects -> {os.path.relpath(OUT, ROOT)}")
    for p in projects:
        flag = " *" if p.get("favorite") else ""
        print(f"  {p.get('month', '?'):>9} {p['year']}  {p['slug']}{flag}  ({len(p['gallery'])} in gallery)")
    if gone:
        print("Gallery lists for projects no longer in the CSV (kept in data/galleries.json, not shown):")
        for s in gone:
            print("  " + s)
    if problems:
        print("Problems:")
        for m in problems:
            print("  " + m)
        sys.exit(1)


if __name__ == "__main__":
    main()
