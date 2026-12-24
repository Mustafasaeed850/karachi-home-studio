"""Training messages as numbers, made by several programs at once."""

import os
import random
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import reader
import sentences
from understand import ID, LONGEST, START, spell

MOST_WORDS = 40


def _some(seed, count, left_out):
    rnd, out = random.Random(seed), []
    while len(out) < count:
        _, said, requests = sentences.message(rnd)
        if len(said) <= MOST_WORDS and len(requests) < LONGEST and " ".join(said) not in left_out:
            out.append((" ".join(said), [ID[w] for w in requests]))
    return out


def make(count, seed=1, left_out=(), programs=8):
    """`count` messages. The ones that are also in a test file are left out."""
    part = count // (programs * 4)
    with ProcessPoolExecutor(programs) as pool:
        jobs = [pool.submit(_some, seed * 10_000 + i, part, frozenset(left_out)) for i in range(programs * 4)]
        return [message for job in jobs for message in job.result()]


def corrected(copies=100):
    """The messages someone corrected in the chat, from MongoDB. There are few, so each is repeated with new typing mistakes."""
    import pymongo

    url = os.environ.get("MONGO_URL", "mongodb://127.0.0.1:27017/karachi_home_studio")
    try:
        kept = [*pymongo.MongoClient(url, serverSelectionTimeoutMS=2000).get_default_database().messages.find({"meant.0": {"$exists": True}})]
    except pymongo.errors.ServerSelectionTimeoutError:
        print("MongoDB isn't running, so your corrections are left out")
        return []
    rnd, out = random.Random(1), []
    for message in kept:
        requests = [" ".join(v if isinstance(v, str) else f"<{v:g}>" for k, v in request.items() if k != "hex") for request in message["meant"]]
        for text in [message["text"], *(sentences.typed(rnd, message["text"]) for _ in range(copies - 1))]:
            said, numbers = reader.read(text)
            try:
                words = sentences.worded(requests, numbers)
            except ValueError:  # an answer from before the language changed
                break
            if len(said) <= MOST_WORDS and len(words) < LONGEST:
                out.append((" ".join(said), [ID[w] for w in words]))
    return out


class Messages:
    """All messages in arrays. Every different word is kept once, with its letters."""

    def __init__(self, messages, known=None, least=12):
        counts = Counter(word for text, _ in messages for word in text.split(" "))
        self.known = known or {word: i for i, word in enumerate(sorted(w for w, n in counts.items() if n >= least), 2)}
        surface = {word: i for i, word in enumerate(counts, 1)}
        self.letters = np.array([spell("")] + [spell(w) for w in surface], np.int64)
        self.numbers = np.array([0] + [self.known.get(w, 1) for w in surface], np.int64)
        self.special = np.array([True] + [w[0] in "#~" for w in surface])
        self.texts, self.said = np.zeros((len(messages), MOST_WORDS), np.int32), np.zeros((len(messages), LONGEST), np.int16)
        self.lengths = np.zeros(len(messages), np.int32)
        for row, (text, requests) in enumerate(messages):
            words = [surface[w] for w in text.split(" ")]
            self.texts[row, : len(words)] = words
            self.said[row, : len(requests) + 1] = [START, *requests]
            self.lengths[row] = len(words)

    def batches(self, size, rnd, hide=0.12):
        """Batches of messages of about the same length. Some known words are hidden, so that the model also learns to read letters."""
        order = rnd.permutation(len(self.texts))
        groups = [chunk[np.argsort(self.lengths[chunk], kind="stable")] for chunk in np.array_split(order, max(1, len(order) // (size * 40)))]
        batches = [group[i : i + size] for group in groups for i in range(0, len(group) - size + 1, size)]
        for at in rnd.permutation(len(batches)):
            rows = batches[at]
            text = self.texts[rows][:, : self.lengths[rows].max()]
            said = self.said[rows].astype(np.int64)
            words = self.numbers[text]
            words[(rnd.random(text.shape) < hide) & ~self.special[text]] = 1
            different, at = np.unique(text, return_inverse=True)
            yield words, self.letters[different], at.reshape(text.shape), said[:, : (said != 0).sum(1).max()]
