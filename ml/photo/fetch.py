"""Downloads what the photo model needs to ~/karachi-home-data. What is there already stays.

  python ml/photo/fetch.py --app   # only what the app needs: Google's SigLIP vision model (186 MB, Apache-2.0)
  python ml/photo/fetch.py         # also its text model (111 MB) and the photos to learn from (about 80 MB, from Wikimedia Commons, see photos.csv)
"""

import csv
import hashlib
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

DATA = Path(os.environ.get("HOME_STUDIO_DATA", Path.home() / "karachi-home-data"))
SIGLIP = "https://huggingface.co/Xenova/siglip-base-patch16-224/resolve/4649052661e53c7000355844105f8a1792088239/"
MODELS = [  # address, SHA-256
    ("onnx/vision_model_fp16.onnx", "7287a8e9cbf4f2eedd66e8dc5cf584be03108f4e4a24331879ac6ef7ac7c878f"),
    ("onnx/text_model_quantized.onnx", "ad0329b1f35acc66d8953ff2559ce358da8eb0a7011794cf951523d63a4dbce2"),
    ("tokenizer.json", "4a17c975210be5ab4c36b47d8dae4eefb866dbfb1e676e394aad85dc30a3ae08"),
]
AGENT = {"User-Agent": "HouseStyleStudyBot/1.0 (one-time educational download of thumbnails)"}


def save(url, file):
    """Keeps a file only when all of it has arrived."""
    file.parent.mkdir(parents=True, exist_ok=True)
    part = file.with_suffix(".part")
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60) as reply, open(part, "wb") as out:
        while piece := reply.read(1 << 20):
            out.write(piece)
    return part


def models(wanted):
    for name, mark in wanted:
        file = DATA / "siglip" / name.split("/")[-1]
        if file.exists():
            continue
        print("Getting", name, flush=True)
        part = save(SIGLIP + name, file)
        with open(part, "rb") as read:
            if hashlib.file_digest(read, "sha256").hexdigest() != mark:
                part.unlink()
                sys.exit(f"{name} isn't the file this project was made with.")
        part.rename(file)


def photos():
    """One after the other and slowly, as Wikimedia asks programs to."""
    with open(Path(__file__).parent / "photos.csv", encoding="utf-8", newline="") as file:
        missing = [(DATA / "photos" / f"{row['id']}.jpg", row["thumb"]) for row in csv.DictReader(file) if not (DATA / "photos" / f"{row['id']}.jpg").exists()]
    if missing:
        print(f"Getting {len(missing)} photos, about {len(missing) * 2.3 / 60:.0f} minutes", flush=True)
    refused = 0
    for file, url in missing:
        try:
            save(url, file).rename(file)
            refused = 0
        except urllib.error.HTTPError as error:
            if error.code not in (403, 429):
                print(f"{url}: {error}")
                continue
            refused += 1
            if refused == 4:
                sys.exit("Wikimedia refuses the downloads for now. Please try again tomorrow.")
            time.sleep(int(error.headers.get("Retry-After") or 30))
        time.sleep(1.2)


if __name__ == "__main__":
    models(MODELS[:1] if "--app" in sys.argv else MODELS)
    if "--app" not in sys.argv:
        photos()
