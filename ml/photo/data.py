"""The photos and what they show, as written down in photos.csv, and the numbers SigLIP makes of them."""

import base64
import csv
import json
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path[:0] = [str(Path(__file__).parents[1]), str(Path(__file__).parents[2] / "api")]
from photo import LOOK_AT, PARTS, Eyes, seen, small  # noqa: E402

FIELDS = [field for field in LOOK_AT if field != "house"]


def photos():
    """Every labelled photo: {id, house: True, group, split, storeys: ["2"], roof: ["hip", "gable"], ...}. Where several answers are right, the best one comes first."""
    with open(Path(__file__).parent / "photos.csv", encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file))
    for row in rows:
        row.update(house=row["house"] == "yes", **{field: row[field].split() for field in FIELDS})
    return rows


def views(row):
    """How the model gets to see a photo, as (left, top, right, bottom, mirrored): whole, and a house also mirrored and in two pieces, so that there is more to learn from"""
    yield 0, 0, 1, 1, False
    if row["house"]:
        yield 0, 0, 1, 1, True
        rnd = random.Random(int(row["id"]))
        for mirrored in (False, True):
            width, height = rnd.uniform(0.72, 0.95), rnd.uniform(0.75, 0.95)
            left, top = rnd.uniform(0, 1 - width), rnd.uniform(0, 1 - height)
            yield left, top, left + width, top + height, mirrored


def cut(picture, left, top, right, bottom, mirrored):
    piece = small(picture.crop((int(left * picture.width), int(top * picture.height), int(right * picture.width), int(bottom * picture.height))))
    return piece[:, ::-1] if mirrored else piece


def look(rows, parts, folder):
    """The numbers of every photo: {id: views by 1 + PARTS by 768}. They are kept on disk, as making them takes a while; delete the folder "features" to make all of them again."""
    kept = folder / "features" / "photos.npz"
    known = dict(np.load(kept)) if kept.exists() else {}
    new = [row for row in rows if row["id"] not in known]
    eyes = Eyes(threads=6) if new else None
    for i, row in enumerate(new, 1):
        with Image.open(folder / "photos" / f"{row['id']}.jpg") as file:
            picture = file.convert("RGB")
        known[row["id"]] = seen(*eyes([cut(picture, *view) for view in views(row)]), parts)
        if i % 50 == 0 or i == len(new):
            print(f"  looked at {i} of {len(new)} photos", flush=True)
            np.savez(kept, **known)
    return known


def squares(folder, each=16):
    """Some squares of our own 3D pictures: their numbers, and how much of each of PARTS they show. Kept on disk too."""
    kept = folder / "features" / "squares.npz"
    if not kept.exists():
        with open(folder / "renders" / "shots.jsonl", encoding="utf-8") as file:
            shots = [*{shot["name"]: shot for shot in map(json.loads, file)}.values()]
        eyes, rnd, numbers, shown = Eyes(threads=6), np.random.default_rng(0), [], []
        for i, shot in enumerate(shots, 1):
            with Image.open(folder / "renders" / f"{shot['name']}.jpg") as file:
                square = eyes([small(file.convert("RGB"))])[0][0]
            some = rnd.choice(len(square), each, replace=False)
            numbers.append(square[some].astype(np.float16))
            shown.append(np.frombuffer(base64.b64decode(shot["squares"]), np.uint8).reshape(-1, len(PARTS))[some])
            if i % 200 == 0:
                print(f"  looked at {i} of {len(shots)} pictures", flush=True)
        kept.parent.mkdir(parents=True, exist_ok=True)
        np.savez(kept, numbers=np.array(numbers), shown=np.array(shown))
    with np.load(kept) as file:
        return file["numbers"].astype(np.float32), file["shown"].astype(np.float32) / 64
