#!/usr/bin/env python3
"""Report what the site weighs, against the redesign budget.

    python3 tools/size_report.py

Budget: at most 25 MB per project (assets/projects/<slug>/), 600 MB for the
whole site, every file under 25 MB, and no AVIF, HEIC or MOV files in assets/.
Exits with an error if anything is over.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MB = 1024 * 1024
PROJECT_MAX, SITE_MAX, FILE_MAX = 25 * MB, 600 * MB, 25 * MB
BANNED = {".avif", ".heic", ".heif", ".mov"}
# Only what gets deployed: tracked and untracked files git doesn't ignore.
files = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard"],
                       cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
files = [f for f in files if f and os.path.isfile(os.path.join(ROOT, f))]
size = {f: os.path.getsize(os.path.join(ROOT, f)) for f in files}

problems = []
projects = {}
for f, s in size.items():
    parts = f.split("/")
    if parts[:2] == ["assets", "projects"] and len(parts) > 3:
        projects[parts[2]] = projects.get(parts[2], 0) + s
    if s > FILE_MAX:
        problems.append(f"file over 25 MB: {f} ({s / MB:.1f} MB)")
    if f.startswith("assets/") and os.path.splitext(f)[1].lower() in BANNED:
        problems.append(f"not allowed in assets/: {f}")

print("Projects (assets/projects/):")
for slug, s in sorted(projects.items(), key=lambda x: -x[1]):
    mark = "  OVER" if s > PROJECT_MAX else ""
    print(f"  {s / MB:6.1f} MB  {slug}{mark}")
    if s > PROJECT_MAX:
        problems.append(f"project over 25 MB: {slug} ({s / MB:.1f} MB)")

groups = {}
for f, s in size.items():
    key = "/".join(f.split("/")[:2]) if "/" in f else "(top level)"
    groups[key] = groups.get(key, 0) + s
print("By folder:")
for k, s in sorted(groups.items(), key=lambda x: -x[1])[:12]:
    print(f"  {s / MB:6.1f} MB  {k}")
total = sum(size.values())
print(f"Site total: {total / MB:.1f} MB of 600 MB")
if total > SITE_MAX:
    problems.append(f"site over 600 MB ({total / MB:.1f} MB)")
if problems:
    print("Over budget:")
    for p in problems:
        print("  " + p)
    sys.exit(1)
print("Within budget.")
