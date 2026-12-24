"""Reads the looks of a house from a photo.

Google's SigLIP (Apache-2.0) turns a picture into numbers: 768 for the whole picture, and 768 for each of its 14 by 14 squares. Small models on top of them, trained in ml/photo,
do the rest. The first one says what each square shows, such as wall, roof or sky. Each of the others answers one question, such as which roof it is, from the whole picture and
the squares of the part in question."""

import base64
import binascii
import io
import json
import os
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

HERE = Path(__file__).parent / "models" / "photo"
EYES = Path(os.environ.get("HOME_STUDIO_DATA", Path.home() / "karachi-home-data")) / "siglip" / "vision_model_fp16.onnx"
SIDE = 224  # SigLIP's picture in pixels
PARTS = ["sky", "wall", "trim", "roof", "glass", "frame", "door", "plants", "ground", "boundary", "other"]
LOOK_AT = {  # the parts that tell the most, next to the whole picture
    "house": [], "architecture": ["wall", "roof"], "storeys": [], "roof": ["roof"], "roof_tiles": ["roof"], "wall_material": ["wall"], "wall_colour": ["wall"], "entrance": ["trim"], "balcony": ["wall"],
}
LARGEST = 40_000_000  # pixels


class Unreadable(ValueError):
    """The picture can't be opened."""


def opened(address):
    """The picture in a data address ("data:image/jpeg;base64,..."), the right way up."""
    try:
        picture = Image.open(io.BytesIO(base64.b64decode(address.split(",", 1)[1], validate=True)))
        if picture.width * picture.height > LARGEST:
            raise Unreadable("This picture is too large.")
        return ImageOps.exif_transpose(picture).convert("RGB")
    except (IndexError, binascii.Error, OSError, Image.DecompressionBombError) as error:
        raise Unreadable("This picture can’t be opened.") from error


def small(picture):
    return np.asarray(picture.resize((SIDE, SIDE), Image.BICUBIC))


def unit(numbers):
    return numbers / np.linalg.norm(numbers, axis=-1, keepdims=True)


def shares(scores):
    """Scores as probabilities"""
    likely = np.exp(scores - scores.max(-1, keepdims=True))
    return likely / likely.sum(-1, keepdims=True)


class Eyes:
    """SigLIP: pictures in, numbers out."""

    def __init__(self, file=EYES, threads=4):
        import onnxruntime

        if not file.exists():
            raise FileNotFoundError(file)
        options = onnxruntime.SessionOptions()
        options.intra_op_num_threads = threads
        self.model = onnxruntime.InferenceSession(file, options, providers=["CPUExecutionProvider"])

    def __call__(self, pictures):
        """(numbers of the squares, numbers of the whole) of pictures given as arrays of SIDE by SIDE pixels"""
        pixels = np.stack(pictures).astype(np.float32).transpose(0, 3, 1, 2) / 127.5 - 1
        squares, whole = self.model.run(None, {"pixel_values": pixels})
        return unit(squares), unit(whole)


def seen(squares, whole, parts):
    """The numbers of each picture, as the whole and for each of PARTS the average of the squares that show it. `parts` is the model that knows what they show."""
    showing = shares(squares @ parts[:-1] + parts[-1])
    average = np.einsum("psk,psn->pkn", showing, squares) / showing.sum(1)[..., None]
    return np.concatenate([whole[:, None], unit(average)], 1)


def asked(numbers, field):
    """The numbers that count for one question, in one row for each picture"""
    return numbers[:, [0, *(1 + PARTS.index(part) for part in LOOK_AT[field])]].reshape(len(numbers), -1)


class PhotoReader:
    """What a photo shows: how sure it is that this is a house from outside, and for each field the three likeliest choices with how sure they are."""

    def __init__(self, folder=HERE, eyes=None):
        self.card = json.loads((folder / "card.json").read_text(encoding="utf-8"))
        with np.load(folder / "heads.npz") as heads:
            self.heads = {name: heads[name] for name in heads.files}
        self.eyes = eyes or Eyes()

    def likely(self, field, numbers):
        head = self.heads[field]
        return shares(asked(numbers, field) @ head[:-1] + head[-1]).mean(0)

    def __call__(self, picture):
        began = time.perf_counter()
        pixels = small(picture)
        numbers = seen(*self.eyes([pixels, pixels[:, ::-1]]), self.heads["parts"])  # as it is and mirrored, which makes the answers steadier
        found = {}
        for field, values in self.card["fields"].items():
            likely = self.likely(field, numbers)
            found[field] = [{"value": values[i], "sure": round(float(likely[i]), 3)} for i in np.argsort(-likely)[:3]]
        return {"house": round(float(self.likely("house", numbers)[1]), 3), "found": found, "version": self.card["version"], "ms": round(1000 * (time.perf_counter() - began))}
