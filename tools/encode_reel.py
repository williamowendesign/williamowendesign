#!/usr/bin/env python3
"""Encode the highlight reel for the letters of the home-page name.

Every letter plays this one file from its own start point (js/home.js), so it
is kept small: 360p, H.264 CRF 30, a keyframe every second so seeking is fast,
no audio, faststart. The whole reel is used when it comes out at about 2 MB or
less; otherwise pass --start and --length to pick the strongest 15-30 s.

    python3 tools/encode_reel.py
    python3 tools/encode_reel.py --start 12 --length 24

Needs ffmpeg (Homebrew: /opt/homebrew/bin).
"""
import argparse
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "Media", "Home Page VIDEO.mov")
OUT = os.path.join(ROOT, "assets", "home", "reel.mp4")
TARGET_BYTES = 2 * 1024 * 1024


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--start", type=float, default=0, help="seconds into the reel to start")
    ap.add_argument("--length", type=float, help="seconds to keep (default: to the end)")
    args = ap.parse_args()

    ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
    if not os.path.exists(SOURCE):
        sys.exit(f"Missing {SOURCE}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)

    cmd = [ffmpeg, "-y", "-v", "error", "-ss", str(args.start), "-i", SOURCE]
    if args.length:
        cmd += ["-t", str(args.length)]
    cmd += [
        "-vf", "scale=-2:360:flags=lanczos,fps=30",
        "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-profile:v", "high",
        "-pix_fmt", "yuv420p", "-g", "30", "-an", "-movflags", "+faststart", OUT,
    ]
    subprocess.run(cmd, check=True)

    size = os.path.getsize(OUT)
    print(f"{os.path.relpath(OUT, ROOT)}: {size / 1024:.0f} KB")
    if size > TARGET_BYTES:
        print("Over about 2 MB: rerun with --start and --length to keep the strongest 15-30 s.")


if __name__ == "__main__":
    main()
