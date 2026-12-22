#!/usr/bin/env python3
"""Make the photos that show on the project covers on hover: assets/covers/<slug>.jpg

    python3 tools/cover_photos.py              # all of them
    python3 tools/cover_photos.py tree-play    # just one

Each is cropped to the cover's shape from a picture in assets/projects/<slug>/, turned
black and white, evened out in brightness (the shows are dark, the type on top is light)
and printed as a halftone. css/projects.css prints it black on red. To change a cover's
picture or crop, edit PICKS and re-run. Needs ffmpeg.
"""
import math
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 480, 622          # 8.5 x 11, about twice the size a cover is drawn at
DOT = 8                  # halftone spacing in pixels
PRINT = .3               # how strongly the halftone shows: 0 is a plain photo, 1 is all dots
MEAN = .34               # average brightness every photo is brought to
TOP = .85                # brightest tone, so the type stays readable

# slug: picture, centre of the crop (x, y) and its height, as fractions of the picture
PICKS = {
    "fantasia-iii": ("wall.jpg", .68, .5, 1),
    "tree-play": ("dsc00808.jpg", .56, .5, 1),
    "coming-home-song": ("evolution-hand.jpg", .53, .42, .82),
    "absolution-3414": ("take.jpg", .42, .68, .62),
    "the-search-for-what-i-left": ("the-search-for-what-i-left-thumbnail.jpg", .5, .5, 1),
    "swinewomb-2026": ("tv-transition.jpg", .49, .5, .62),
    "greater-than-or-equal-to-show": ("greater-than-or-equal-to-show-thumbnail.jpg", .5, .5, 1),
    "greater-than-or-equal-to-fundraiser": ("greater-than-or-equal-to-fundraiser-thumbnail.jpg", .5, .55, .7),
    "get-f-cked": ("get-fucked-thumbnail.jpg", .76, .72, .6),
    "undying-weather": ("undying-weather-thumbnail.jpg", .38, .5, 1),
    "fantasia-ii": ("img-0863.jpg", .5, .5, .7),
    "noa-digital-signage": ("img-9993.jpg", .5, .5, .7),
    "the-sexiest-man-alive": ("img-0855.jpg", .5, .55, .7),
    "get-fundraised": ("get-fundraised-thumbnail.jpg", .48, .5, 1),
    "swinewomb-2025": ("swinewomb-thumbnail.jpg", .53, .5, 1),
    "halloween-blvd": ("img-9368.jpg", .5, .45, .7),
    "lost-in-the-world": ("img-3706.jpg", .52, .4, .8),
    "moonstone-orchard": ("rgb0997.jpg", .57, .5, 1),
    "losers": ("img-9977.jpg", .5, .55, .7),
}


def make(slug):
    pic, cx, cy, size = PICKS[slug]
    src = os.path.join(ROOT, "assets", "projects", slug, pic)
    out = os.path.join(ROOT, "assets", "covers", slug + ".jpg")
    # The crop is `size` of the picture's height, or as much as its width allows.
    h = f"min(ih*{size},iw*{H}/{W})"
    w = f"{h}*{W}/{H}"
    vf = (f"crop=w='{w}':h='{h}':x='max(0,min(iw-ow,iw*{cx}-ow/2))':y='max(0,min(ih-oh,ih*{cy}-oh/2))',"
          f"scale={W}:{H}:flags=lanczos,format=gray")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", vf, "-frames:v", "1",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    order = sorted(raw)
    # Clip the darkest tenth to black, which also hides video noise in the shadows.
    lo, hi = order[len(raw) // 10] + 3, order[-len(raw) // 200]
    tone = [min(1, max(0, (v - lo) / max(1, hi - lo))) for v in range(256)]
    count = [raw.count(v) for v in range(256)]
    a, b = .5, 2.5      # find the gamma that gives the photo the average brightness
    for _ in range(24):
        g = (a + b) / 2
        mean = sum(n * t ** g for n, t in zip(count, tone)) / len(raw)
        a, b = (g, b) if mean > MEAN else (a, g)
    tone = [t ** g for t in tone]
    k = 2 * math.pi / DOT * math.sqrt(.5)
    px = bytearray(W * H)
    for y in range(H):
        for x in range(W):
            t = tone[raw[y * W + x]]
            screen = (math.cos((x + y) * k) + math.cos((x - y) * k)) / 4 + .5
            dot = min(1, max(0, (t - screen) * 3 + .5))
            px[y * W + x] = round(255 * TOP * ((1 - PRINT) * t + PRINT * dot))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}",
                    "-i", "-", "-q:v", "5", out], input=bytes(px), check=True)
    print(f"{slug}: {pic}, gamma {g:.2f}, {os.path.getsize(out) // 1000} KB")


for name in sys.argv[1:] or PICKS:
    make(name)
