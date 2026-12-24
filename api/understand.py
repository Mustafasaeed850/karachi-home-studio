"""Understands a chat message: words in, requests out. The model is trained in ml/chat and runs here with ONNX Runtime."""

import json
import time
from functools import lru_cache
from pathlib import Path

import numpy as np

import grammar
import reader

HERE = Path(__file__).parent / "models" / "chat"
WORDS = ["<pad>", "<start>", *grammar.vocabulary()]
ID = {word: i for i, word in enumerate(WORDS)}
START, END, NEXT = 1, ID[grammar.END], ID[grammar.NEXT]
LETTERS = {letter: i for i, letter in enumerate("abcdefghijklmnopqrstuvwxyz0123456789#~-.,+&?!;", 2)}
LONGEST_WORD, LONGEST = 16, 48


def spell(word):
    """A word as letter numbers: 0 is empty, 1 is any other letter."""
    codes = [LETTERS.get(letter, 1) for letter in word[:LONGEST_WORD]]
    return codes + [0] * (LONGEST_WORD - len(codes))


@lru_cache(maxsize=4096)
def _allowed(request, numbers):
    """The numbers of the words that may follow, for a message with so many numbers in digits."""
    words = grammar.following([WORDS[i] for i in request])
    return np.array([ID[w] for w in words if not w.startswith("n:#") or int(w[3:]) <= numbers])


def decode(score, numbers, beams=4):
    """The likeliest answers, best first, as (probability, words). `score` gives the log-probability of every next word after each beginning."""
    going, done = [(0.0, [START], ())], []
    while going and len(going[0][1]) < LONGEST:
        options = []
        for (total, said, request), row in zip(going, score(np.array([g[1] for g in going]))):
            allowed = _allowed(request, numbers)
            for i in allowed[np.argsort(-row[allowed])[:beams]]:
                options.append((total + float(row[i]), [*said, int(i)], () if i == NEXT else (*request, int(i))))
        options.sort(key=lambda o: -o[0])
        done += [o for o in options[:beams] if o[1][-1] == END]
        going = [o for o in options[:beams] if o[1][-1] != END]
        best = max((d[0] for d in done), default=-np.inf)
        going = [g for g in going if g[0] > best - 5]  # an answer only gets less likely as it grows
    return [(float(np.exp(total)), [WORDS[i] for i in said[1:]]) for total, said, _ in sorted(done, key=lambda d: -d[0])[:beams]]


def meaning(words, numbers):
    """The words of an answer as a list of requests: {"do": "set", "field": "wall", "value": "blue", "hex": "#5F8FB4", "room": "bedroom", "which": 2}"""
    requests, one = [], {}
    for word in words:
        if word in (grammar.NEXT, grammar.END):
            requests.append(one)
            one = {}
            continue
        kind, name = word.split(":", 1)
        if kind == "n":
            kind, name = "which" if "room" in one else "n", numbers[int(name[1:]) - 1] if name[0] == "#" else float(name)
        one[kind] = name
        if kind == "value" and grammar.FIELDS[one["field"]] == [*grammar.COLOURS]:
            one["hex"] = grammar.COLOURS[name]
    return requests


class Understander:
    def __init__(self, folder=HERE):
        import onnxruntime

        options = onnxruntime.SessionOptions()
        options.intra_op_num_threads = 2
        self.card = json.loads((folder / "card.json").read_text(encoding="utf-8"))
        self.known = {word: i for i, word in enumerate(self.card["words"], 2)}
        self.encoder, self.decoder = (onnxruntime.InferenceSession(folder / f"{part}.onnx", options) for part in ("encoder", "decoder"))

    def answers(self, text):
        """The likeliest answers to a message, and the numbers written in it."""
        said, numbers = reader.read(text)
        said = said[:LONGEST] or ["?"]
        words = np.array([[self.known.get(w, 1) for w in said]])
        letters = np.array([[spell(w) for w in said]])
        memory = self.encoder.run(None, {"words": words, "letters": letters})[0]
        score = lambda begun: self.decoder.run(None, {"memory": np.repeat(memory, len(begun), 0), "words": np.repeat(words, len(begun), 0), "said": begun})[0]  # noqa: E731
        return decode(score, len(numbers)), numbers

    def __call__(self, text):
        began = time.perf_counter()
        answers, numbers = self.answers(text)
        readings = [{"sure": round(sure, 3), "requests": meaning(words, numbers)} for sure, words in answers]
        return {**readings[0], "others": [r for r in readings[1:] if r["sure"] >= 0.04], "version": self.card["version"], "ms": round((time.perf_counter() - began) * 1000)}
