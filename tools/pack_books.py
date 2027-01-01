"""Versioned inventory for the two public books. Never walk the repository or private files."""
import hashlib
import json
from pathlib import Path
import shutil

HERE = Path(__file__).parent
# Only public reader files belong here. Notably not local memory, analytics or original books.
SCRIPTS = """reader-diary.js reader-atlas.js reader-pockets.css reader-anchor.js reader-journey.js reading-clock.js study-sound.js rain-glass.js study-atmosphere.js desk-chips.js
desk-whisky.js study-detail.js study-detail-worker.js desk-dice.js archive-art.js desk-squeeze.js desk-play.js desk-play.css
daio.css daio.js study-title.css study-actions.js passage.css passage.js
desk-locker.js desk-keepsakes.js desk-keepsakes.css study-whisper.js bookplate.js bookplate.css brain-labs.js brain-labs.css
nassau.js nassau.css nassau-room.js nassau-objects.js nassau-physics.js nassau-3d.js nassau-flaps.js three-study.js
lab-scenes.js lab-scenes.css evidence-share.js evidence-share.css evidence-qr.json""".split()
EXTRAS = ("offline.html", "offline.js", "shelf.webmanifest", "shelf-icon.svg", "shelf-192.png", "shelf-512.png")
BOOK_FILES = ("style.css", "sandboxes.js", "search_index.json")


def validate_library(paths: set[str]) -> None:
    required = {"index.html", "bookshelf.html", "mizuhara/index.html", *BOOK_FILES, *EXTRAS,
                "assets/brain/brain_atlas_nature.webp", "assets/brain/brain_atlas_dti.webp",
                "assets/book_cover_abyss.png", "assets/book_cover_homeplate.png", "assets/study/book01_tokeru_real.png",
                "assets/study/abyss.depth.webp", "assets/study/homeplate.depth.webp",
                "assets/study/nassau.webp", "assets/study/nassau_tall.webp",
                "assets/study/study-foley.mp3", "assets/study/study-room.mp3"}
    required.update(f"mizuhara/{f}" for f in BOOK_FILES)
    for sub, count in (("", 24), ("mizuhara/", 8)):
        required.update(f"{sub}ep{i:02}.html" for i in range(1, count + 1))
    required.update(f"assets/daio/{name}.png" for name in
                    ("companies", "timeline", "approvals", "via", "issue", "price", "dilution"))
    missing = required - paths
    if missing:
        raise ValueError(f"Missing required offline files: {sorted(missing)!r}")
    for prefix, minimum in (("assets/ep", 23), ("assets/vol", 4), ("mizuhara/assets/proofs/", 13)):
        if sum(p.startswith(prefix) for p in paths) < minimum:
            raise ValueError(f"Missing offline illustrations in {prefix}")


def pack_books(root: Path, *, full_edition: bool = True) -> None:
    for name in (*EXTRAS, "sw.js"):
        shutil.copyfile(HERE / name, root / name)
    public = {"index.html", "bookshelf.html", "dashboard.html", "reader-share.js",
              *SCRIPTS, *BOOK_FILES, *EXTRAS}
    second = root / "mizuhara"
    if (second / "index.html").exists():
        public.update("mizuhara/" + f for f in (
            "index.html", "brain-labs.js", "brain-labs.css", "rain-glass.js",
            "study-sound.js", *BOOK_FILES))
    for pattern in (
        "ep[0-9][0-9].html", "mizuhara/ep[0-9][0-9].html", "mizuhara/assets/proofs/*.png",
        "assets/daio/*.png", "assets/ep[0-9]*_card*_2x.png", "assets/vol[1-4]_cover_*.jpg",
        "assets/brain/brain_atlas_*.webp", "assets/book_cover_abyss.png", "assets/book_cover_homeplate.png",
        "assets/study/abyss.depth.webp", "assets/study/homeplate.depth.webp",
        "assets/study/nassau.webp", "assets/study/nassau_tall.webp",
        "assets/study/book01_tokeru_real.png", "assets/study/book01_tokeru_real.webp",
        "assets/study/book02_homeplate_real.webp", "assets/study/book0[34]_teaser_real.webp",
        "assets/study/bg_*.jpg", "assets/study/bg_*_tall.webp", "assets/study/locker_ball.png",
        "assets/study/study-*.mp3",
    ):
        public.update(p.relative_to(root).as_posix() for p in root.glob(pattern) if p.is_file())
    if full_edition:
        validate_library(public)
    files = []
    for name in sorted(public):
        path = root / name
        data = path.read_bytes()
        if full_edition and not data:
            raise ValueError(f"Empty offline asset: {name}")
        if path.suffix in {".html", ".js", ".css", ".json", ".webmanifest", ".svg"}:
            data = data.replace(b"\r\n", b"\n")  # git autocrlf on Windows
        files.append([name, len(data), hashlib.sha256(data).hexdigest()])
    version = hashlib.sha256(json.dumps(files).encode()).hexdigest()[:16]
    payload = {"version": version, "bytes": sum(f[1] for f in files), "files": files}
    (root / "offline-pack.json").write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8", newline="\n")
