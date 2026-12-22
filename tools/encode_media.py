#!/usr/bin/env python3
"""Encode project media from Media/ into assets/projects/<slug>/ and list it in
data/galleries.json.

    python3 tools/encode_media.py                 # encode anything not done yet
    python3 tools/encode_media.py losers          # only these projects (slugs)
    python3 tools/encode_media.py --force losers  # re-encode even if done

tools/media.csv says what goes in: one row per original, with
    slug     the project (as in js/projects-data.js)
    source   path under Media/, or "Documentation/..." for the Documentation folder
             on the Desktop (set WRO_DOCS if it moves)
    start    seconds into a video to start (blank = 0)
    length   seconds of video to keep (blank = to the end, at most 45; up to 60 if given)
    name     file name to use (blank = from the original), for several cuts of one video
    crf      video quality, lower is better (blank = 27, the 4 MB trim only applies then)
    audio    yes to keep the sound
    poster   seconds into the cut for the still frame (blank = 2)
New items are added to the end of the project's list in data/galleries.json,
in the order of media.csv. Reorder that list by hand to change the gallery;
re-running this keeps your order. Then run tools/sync_projects.py.

Settings (from the redesign guide):
  video   H.264 yuv420p, short side <= 720, <= 30 fps, CRF 27, preset slow,
          faststart, no audio unless asked for (AAC 128k), 8-45 s; trimmed further if it comes out over 4 MB.
          Plus a poster frame (JPEG) and a 480px thumbnail.
          HDR originals (iPhone HLG) go through macOS avconvert first, which maps
          them to normal colour; ffmpeg alone turns red light orange.
  photo   long edge 1600 with EXIF rotation applied, plus a 480px thumbnail.
          JPEG (q about 80) for now: this machine's ffmpeg has no WebP encoder.
          Install cwebp (brew install webp) and re-run with --force to switch
          photos to WebP q78.
Needs ffmpeg, ffprobe and exiftool (Homebrew: /opt/homebrew/bin).
"""
import csv
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIA = os.path.join(ROOT, "Media")
DOCS = os.environ.get("WRO_DOCS") or os.path.expanduser("~/Desktop/Documentation")
LIST = os.path.join(ROOT, "tools", "media.csv")
GALLERIES = os.path.join(ROOT, "data", "galleries.json")
OUT_ROOT = os.path.join(ROOT, "assets", "projects")

BIN = "/opt/homebrew/bin"
def tool(name):
    return shutil.which(name) or os.path.join(BIN, name)
FFMPEG, FFPROBE, EXIFTOOL, CWEBP = tool("ffmpeg"), tool("ffprobe"), tool("exiftool"), shutil.which("cwebp")

VIDEO_EXT = {".mov", ".mp4", ".m4v"}
PHOTO_EXT = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".tif", ".tiff"}
MAX_VIDEO = 4 * 1024 * 1024
MAX_LEN, MIN_LEN = 45.0, 8.0
LONGEST = 60.0
JOBS = 3
HDR = {"arib-std-b67", "smpte2084"}


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)


def probe(path):
    out = subprocess.run([FFPROBE, "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "format=duration:stream=r_frame_rate,avg_frame_rate,color_transfer", "-of", "json", path],
                         check=True, capture_output=True, text=True).stdout
    d = json.loads(out)
    st = d["streams"][0]
    def rate(s):
        n, _, m = s.partition("/")
        return float(n) / float(m or 1) if float(m or 1) else 0
    return float(d["format"]["duration"]), max(rate(st.get("avg_frame_rate", "0/1")), 0) or rate(st["r_frame_rate"]), st.get("color_transfer") in HDR


def path_of(source):
    if source.startswith("Documentation/"):
        return os.path.join(DOCS, source[len("Documentation/"):])
    return os.path.join(MEDIA, source)


def name_for(source):
    base = os.path.splitext(os.path.basename(source))[0]
    return re.sub(r"[^a-z0-9]+", "-", base.lower()).strip("-")


SHORT720 = "scale=w='if(gt(iw,ih),-2,min(720,iw))':h='if(gt(iw,ih),min(720,ih),-2)':flags=lanczos"


def encode_video(src, dst, start, length, fps, crf=27, audio=False):
    vf = SHORT720 + (",fps=30" if fps > 30.5 else "")
    cmd = [FFMPEG, "-y", "-v", "error", "-ss", f"{start:.3f}", "-i", src, "-t", f"{length:.3f}",
           "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-profile:v", "high",
           "-pix_fmt", "yuv420p", *(["-c:a", "aac", "-b:a", "128k", "-ac", "2"] if audio else ["-an"]),
           "-map_metadata", "-1", "-movflags", "+faststart", dst]
    run(cmd)


def sdr_cut(src, dst, start, length):
    """Cut an HDR original and map it to normal (BT.709) colour."""
    run(["avconvert", "--source", src, "--output", dst, "--preset", "Preset1920x1080",
         "--start", f"{start:.3f}", "--duration", f"{length:.3f}", "--replace"])


def still(src, dst, at, edge, video=True):
    """A JPEG frame (video) or the photo itself, long edge `edge`, EXIF rotation applied."""
    vf = [f"scale=w='if(gt(iw,ih),min({edge},iw),-2)':h='if(gt(iw,ih),-2,min({edge},ih))':flags=lanczos"]
    if not video:
        o = subprocess.run([EXIFTOOL, "-n", "-s3", "-Orientation", src], capture_output=True, text=True).stdout.strip()
        turn = {"3": "hflip,vflip", "6": "transpose=1", "8": "transpose=2"}.get(o)
        if turn:
            vf.insert(0, turn)
    cmd = [FFMPEG, "-y", "-v", "error"]
    if video:
        cmd += ["-ss", f"{at:.3f}"]
    else:
        cmd += ["-noautorotate"]  # rotation is applied above from the EXIF tag
    cmd += ["-i", src, "-frames:v", "1", "-vf", ",".join(vf), "-update", "1", "-q:v", "3", dst]
    run(cmd)


def encode(r, force):
    """Encode one row if needed; returns its gallery entry."""
    slug, source = r["slug"].strip(), r["source"].strip()
    src = path_of(source)
    if not os.path.exists(src):
        print(f"!! missing {source}")
        return None
    ext = os.path.splitext(src)[1].lower()
    name = (r.get("name") or "").strip() or name_for(source)
    outdir = os.path.join(OUT_ROOT, slug)
    os.makedirs(outdir, exist_ok=True)
    rel = lambda p: os.path.relpath(p, ROOT)

    if ext in VIDEO_EXT:
        mp4, poster, thumb = (os.path.join(outdir, f"{name}{s}") for s in (".mp4", ".jpg", "-thumb.jpg"))
        item = {"kind": "video", "src": rel(mp4), "poster": rel(poster), "thumb": rel(thumb)}
        if force or not os.path.exists(mp4):
            dur, fps, hdr = probe(src)
            start = float(r.get("start") or 0)
            length = min(float(r["length"]) if r.get("length") else MAX_LEN, LONGEST, dur - start)
            crf, audio = int(r.get("crf") or 27), (r.get("audio") or "").strip().lower() == "yes"
            with tempfile.TemporaryDirectory() as tmp:
                if hdr:
                    cut = os.path.join(tmp, "cut.mov")
                    sdr_cut(src, cut, start, length)
                    src, start = cut, 0
                encode_video(src, mp4, start, length, fps, crf, audio)
                # Over budget: keep a shorter piece, never under 8 s.
                size = os.path.getsize(mp4)
                if crf >= 27 and size > MAX_VIDEO and length > MIN_LEN:
                    length = max(MIN_LEN, length * MAX_VIDEO / size * .95)
                    encode_video(src, mp4, start, length, fps, crf, audio)
            at = float(r["poster"]) if r.get("poster") else min(length / 3, 2.0)
            still(mp4, poster, at, 1280)
            still(mp4, thumb, at, 480)
            print(f"   {rel(mp4)}  {length:.1f}s  {os.path.getsize(mp4) / 1048576:.1f} MB", flush=True)
        return item
    if ext in PHOTO_EXT:
        big, thumb = os.path.join(outdir, f"{name}.jpg"), os.path.join(outdir, f"{name}-thumb.jpg")
        if force or not os.path.exists(big):
            still(src, big, 0, 1600, video=False)
            still(src, thumb, 0, 480, video=False)
            print(f"   {rel(big)}  {os.path.getsize(big) / 1024:.0f} KB", flush=True)
        return {"kind": "image", "src": rel(big), "thumb": rel(thumb)}
    print(f"!! not a photo or video: {source}")
    return None


def main():
    args = sys.argv[1:]
    force = "--force" in args
    only = {a for a in args if not a.startswith("--")}

    with open(LIST, encoding="utf-8", newline="") as f:
        rows = [r for r in csv.DictReader(f) if r.get("slug") and not r["slug"].startswith("#")]
    galleries = {}
    if os.path.exists(GALLERIES):
        with open(GALLERIES, encoding="utf-8") as f:
            galleries = json.load(f)

    rows = [r for r in rows if not only or r["slug"].strip() in only]
    with ThreadPoolExecutor(JOBS) as pool:
        items = list(pool.map(lambda r: encode(r, force), rows))

    for r, item in zip(rows, items):
        if not item:
            continue
        slug = r["slug"].strip()
        g = galleries.setdefault(slug, [])
        if not any(x["src"] == item["src"] for x in g):
            g.append(item)
        else:  # keep William's order, refresh the paths that go with it
            for x in g:
                if x["src"] == item["src"]:
                    x.update(item)

    with open(GALLERIES, "w", encoding="utf-8") as f:
        json.dump(galleries, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"Updated {os.path.relpath(GALLERIES, ROOT)}. Now run tools/sync_projects.py and tools/size_report.py.")


if __name__ == "__main__":
    main()
