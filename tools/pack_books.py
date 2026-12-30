"""Versioned inventory for the two public books. Never walk the repository or private files."""
import hashlib
import json
from pathlib import Path
import shutil

HERE = Path(__file__).parent
# Only public reader files belong here. Notably not local memory, analytics or original books.
SCRIPTS = """reader-anchor.js reader-journey.js reading-clock.js study-sound.js rain-glass.js study-atmosphere.js desk-chips.js
desk-whisky.js study-detail.js desk-dice.js archive-art.js desk-play.js desk-play.css
desk-locker.js study-whisper.js brain-labs.js brain-labs.css
lab-scenes.js lab-scenes.css evidence-share.js evidence-share.css evidence-qr.json""".split()
EXTRAS = ("offline.html", "offline.js", "shelf.webmanifest", "shelf-icon.svg")
BOOK_FILES = ("style.css", "sandboxes.js", "search_index.json")


def pack_books(root: Path, extras=()) -> None:
    for name in (*EXTRAS, "sw.js", *extras):
        shutil.copyfile(HERE / name, root / name)
    public = {"index.html", "bookshelf.html", "dashboard.html", "reader-share.js",
              *SCRIPTS, *BOOK_FILES, *EXTRAS, *extras}
    second = root / "mizuhara"
    if (second / "index.html").exists():
        public.update("mizuhara/" + f for f in (
            "index.html", "brain-labs.js", "brain-labs.css", "rain-glass.js",
            "study-sound.js", *BOOK_FILES))
    for pattern in (
        "ep[0-9][0-9].html", "mizuhara/ep[0-9][0-9].html", "mizuhara/assets/proofs/*.png",
        "assets/ep[0-9]*_card*_2x.png", "assets/vol[1-4]_cover_*.jpg",
        "assets/brain/brain_atlas_*.webp", "assets/book_cover_homeplate.png",
        "assets/study/book01_tokeru_real.png", "assets/study/book01_tokeru_real.webp",
        "assets/study/book02_homeplate_real.webp", "assets/study/book0[34]_teaser_real.webp",
        "assets/study/bg_*.jpg", "assets/study/bg_*_tall.webp", "assets/study/locker_ball.png",
        "assets/study/study-*.mp3",
    ):
        public.update(p.relative_to(root).as_posix() for p in root.glob(pattern) if p.is_file())
    files = []
    for name in sorted(public):
        path = root / name
        data = path.read_bytes()
        if path.suffix in {".html", ".js", ".css", ".json", ".webmanifest", ".svg"}:
            data = data.replace(b"\r\n", b"\n")  # git autocrlf on Windows
        files.append([name, len(data), hashlib.sha256(data).hexdigest()])
    version = hashlib.sha256(json.dumps(files).encode()).hexdigest()[:16]
    payload = {"version": version, "bytes": sum(f[1] for f in files), "files": files}
    (root / "offline-pack.json").write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8", newline="\n")
