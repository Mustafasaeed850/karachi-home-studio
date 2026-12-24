"""Trains the photo model on top of SigLIP, tests it on houses it has never seen, and lets it go live if it is at least as good as the live one.

  python ml/photo/train.py    # about 10 minutes the first time, because it looks at every photo, and then about one

Our own 3D pictures (made with "npm run pictures" in web/) teach it what each square of a picture shows, such as wall, roof or sky. Photos labelled by eye teach it the rest. There
are only a few hundred of those, so it starts from what SigLIP already knows: how well a photo goes with the words in words.py."""

import json
import sys
import tempfile
import time
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path

import numpy as np
import torch
from tokenizers import Tokenizer

from data import FIELDS, PARTS, look, photos, squares
from words import WORDS

import grammar  # noqa: E402
import ops  # noqa: E402
from photo import PhotoReader, asked, shares, unit  # noqa: E402

HERE = Path(__file__).parent
LEAST = 0.7  # a model that is right less often never goes live
SURE = 0.5  # below this the page says that it is not sure (ENOUGH in web/src/photo.js)
HOLD = 2e-4  # keeps the models from learning the photos by heart
FEWEST = 3  # houses to learn a choice from
HOUSE = 2  # how much more a house counts than another photo, as turning a house away is the worse mistake
SCALE = 11.73  # a tenth of how strongly SigLIP itself counts words


def parts_model():
    """Says what a square shows: 768 weights and a start for each of PARTS. Kept next to the numbers of the photos, which are made with it."""
    kept = ops.DATA / "features" / "parts.npy"
    if kept.exists():
        return np.load(kept)
    torch.manual_seed(0)
    numbers, shown = squares(ops.DATA)
    x, y = torch.from_numpy(numbers.reshape(-1, 768)) * 8, torch.from_numpy(shown.reshape(-1, len(PARTS)))
    model = torch.nn.Linear(768, len(PARTS))
    optimizer = torch.optim.AdamW(model.parameters(), 3e-3, weight_decay=1e-3)
    for _ in range(12):
        for some in torch.randperm(len(x)).split(512):
            loss = -(y[some] * torch.log_softmax(model(x[some]), 1)).sum(1).mean()
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
        optimizer.param_groups[0]["lr"] *= 0.75
    head = np.vstack([8 * model.weight.detach().numpy().T, model.bias.detach().numpy()]).astype(np.float32)
    np.save(kept, head)
    return head


class Words:
    """SigLIP's other half, which turns words into the same kind of numbers"""

    def __init__(self):
        import onnxruntime

        self.tokenizer = Tokenizer.from_file(str(ops.DATA / "siglip" / "tokenizer.json")).compile()
        self.model = onnxruntime.InferenceSession(ops.DATA / "siglip" / "text_model_quantized.onnx", providers=["CPUExecutionProvider"])

    def __call__(self, texts):
        ids = np.array([(self.tokenizer.encode(text.lower()).ids + [1] * 64)[:64] for text in texts], np.int64)
        return unit(unit(self.model.run(["pooler_output"], {"input_ids": ids})[0]).mean(0))


def fit(x, y, weight, words):
    """The weights that say best which answer is right. They start from the words, and may count these more or less."""
    x, y, weight, start = (torch.tensor(a, dtype=torch.float32) for a in (x, y, weight / weight.sum(), x[:, :768] @ words * SCALE))
    more, first, trust = torch.zeros(x.shape[1], y.shape[1], requires_grad=True), torch.zeros(y.shape[1], requires_grad=True), torch.ones(1, requires_grad=True)
    optimizer = torch.optim.LBFGS([more, first, trust], max_iter=60, line_search_fn="strong_wolfe")

    def loss():
        optimizer.zero_grad()
        total = -(weight[:, None] * y * torch.log_softmax(trust * start + x @ more + first, 1)).sum() + HOLD * (more**2).sum()
        total.backward()
        return total

    optimizer.step(loss)
    head = np.vstack([more.detach().numpy(), first.detach().numpy()])
    head[:768] += trust.item() * SCALE * words
    return head


def wanted(right, values):
    """The right answers as shares: the best one counts most"""
    right = [value for value in right if value in values]
    return [0.0 if value not in right else 1.0 if len(right) == 1 else 0.65 if value == right[0] else 0.35 / (len(right) - 1) for value in values]


def train(rows, numbers, field, values, words):
    x = [asked(numbers[row["id"]], field) for row in rows]
    y = [[wanted(row[field], values)] * len(some) for row, some in zip(rows, x)]
    return fit(np.concatenate(x), np.concatenate(y), np.concatenate([np.full(len(some), 1 / len(some)) for some in x]), words)


def value_of(field, name):
    """How the page writes a choice"""
    return grammar.COLOURS[name] if field == "wall_colour" else int(name) if field == "storeys" else name


def check(reader, rows, numbers):
    """{field: (is it right, how sure is it) for every photo that shows this field}"""
    results = {}
    for field, values in reader.card["fields"].items():
        said = [(row, reader.likely(field, numbers[row["id"]][:2])) for row in rows if row[field]]
        results[field] = [(values[likely.argmax()] in [value_of(field, name) for name in row[field]], likely.max()) for row, likely in said]
    return results


def right(results):
    """The share of right answers, on average over the fields"""
    return float(np.mean([np.mean([good for good, _ in answers]) for answers in results.values()]))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    began = time.time()
    rows = photos()
    parts = parts_model()
    print(f"Knows what squares show ({time.time() - began:.0f} s)", flush=True)
    numbers, words = look(rows, parts, ops.DATA), Words()
    learn, test = ([row for row in rows if row["split"] == split] for split in ("train", "test"))
    houses, new = [row for row in learn if row["house"]], [row for row in test if row["house"]]
    ops.start("photo", f"{len(houses)} houses", {"houses": len(houses), "others": len(learn) - len(houses), "hold": HOLD, "fewest": FEWEST, "labels": sha256((HERE / "photos.csv").read_bytes()).hexdigest()[:12]})
    fold = {group: i % 5 for i, group in enumerate(np.random.default_rng(0).permutation(sorted({row["group"] for row in learn})))}

    heads, card = {"parts": parts}, {"fields": {}}
    trials, usual = {}, {}
    for field in FIELDS:
        showing = defaultdict(set)
        for row in houses:
            for value in row[field]:
                showing[value].add(row["group"])
        values = [value for value in WORDS[field] if len(showing[value]) >= FEWEST]
        meaning = np.stack([words(WORDS[field][value]) for value in values], 1)
        known = [row for row in houses if {*row[field]} & {*values}]
        trials[field] = []
        for k in range(5):  # each photo is answered by a model that hasn't seen this house
            head = train([row for row in known if fold[row["group"]] != k], numbers, field, values, meaning)
            for row in known:
                if fold[row["group"]] == k:
                    likely = shares(asked(numbers[row["id"]][:2], field) @ head[:-1] + head[-1]).mean(0)
                    trials[field].append((values[likely.argmax()] in row[field], likely.max()))
        heads[field] = train(known, numbers, field, values, meaning)
        card["fields"][field] = [value_of(field, value) for value in values]
        most = Counter(row[field][0] for row in known).most_common(1)[0][0]
        usual[field] = [(most in row[field], 1) for row in new if row[field]]
    is_house = np.array([row["house"] for row in learn])
    heads["house"] = fit(np.stack([numbers[row["id"]][0, 0] for row in learn]), np.stack([~is_house, is_house], 1), np.where(is_house, HOUSE, 1.0), np.zeros((768, 2)))

    with tempfile.TemporaryDirectory() as folder:
        files = Path(folder)
        np.savez(files / "heads.npz", **{name: head.astype(np.float32) for name, head in heads.items()})
        (files / "card.json").write_text(json.dumps({"version": 0, **card}), encoding="utf-8")
        reader = PhotoReader(files, eyes=object())  # the numbers are there already
        results = check(reader, new, numbers)
        live = right(check(PhotoReader(eyes=object()), new, numbers)) if (ops.LIVE / "photo" / "card.json").exists() else 0
        fields = {field: float(np.mean([good for good, _ in answers])) for field, answers in results.items()}
        answers = [answer for some in results.values() for answer in some]
        local = check(reader, [row for row in new if row["search"] == "local"], numbers)
        seen_as_house = [(reader.likely("house", numbers[row["id"]][:2])[1] >= SURE) == row["house"] for row in test]
        scores = {
            "test": right(results), "trials": right(trials), "usual": right(usual), "local": right(local), "sure": float(np.mean([sure >= SURE for _, sure in answers])),
            "sure_right": float(np.mean([good for good, sure in answers if sure >= SURE])), "house_right": float(np.mean(seen_as_house)), "houses_kept": float(np.mean([good for good, row in zip(seen_as_house, test) if row["house"]])),
        }
        ops.mlflow.log_metrics({**scores, "live_test": live, **{f"test_{field}": share for field, share in fields.items()}})
        for field in FIELDS:
            print(f"{field:14} {fields[field]:.0%} of {len(results[field])} test photos, {right({field: trials[field]}):.0%} of {len(trials[field])} in the trials, {right({field: usual[field]}):.0%} by always giving the usual answer")
        print({name: round(score, 3) for name, score in scores.items()}, f"live model: {live:.3f}")
        test_share = scores["test"]
        problems = [f"it is right {test_share:.1%} of the time, the live one {live:.1%}"] if test_share < live else [f"it is right only {test_share:.0%} of the time"] if test_share < LEAST else []
        counts = {"test_photos": len(new), "local_photos": sum(row["search"] == "local" for row in new), "training_photos": len(houses), "other_photos": len(learn) - len(houses), "training_pictures": len(squares(ops.DATA)[0])}
        ops.release("photo", files, {**{name: round(score, 4) for name, score in scores.items()}, "fields_right": {field: round(share, 4) for field, share in fields.items()}, **counts, **card}, problems)


if __name__ == "__main__":
    main()
