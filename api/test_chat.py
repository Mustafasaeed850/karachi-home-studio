import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

import grammar
import reader
from main import app
from understand import ID, WORDS, decode, meaning

client = TestClient(app)


def understand(text):
    reply = client.post("/api/understand", json={"text": text})
    assert reply.status_code == 200
    return reply.json()


@pytest.mark.parametrize("text, words, numbers", [
    ("240 gaz", ["#1", "~151-2000", "gaz"], [240]),
    ("do sau chalis gaz", ["#1", "~151-2000", "gaz"], [240]),
    ("Plot 1,000 sq yd", ["plot", "#1", "~151-2000", "sq", "yd"], [1000]),
    ("30*60", ["#1", "~21-60", "x", "#2", "~21-60"], [30, 60]),
    ("pleaseeee add a GYM!", ["please", "add", "a", "gym", "!"], []),
    ("do kamre", ["do", "kamre"], []),  # small numbers in words stay words
])
def test_reads_words_and_numbers(text, words, numbers):
    assert reader.read(text) == (words, numbers)


def test_only_the_first_numbers_count():
    words, numbers = reader.read("1 2 3 4 5 6 7 8")
    assert numbers == [1, 2, 3, 4, 5, 6] and words[-2:] == ["7", "8"]


@pytest.mark.parametrize("text", ["add gym", "set wall blue kitchen", "set wall blue kitchen; add gym", "count bedrooms 5", "size plot 240", "undo", "theme royal"])
def test_requests_in_words_and_back(text):
    assert grammar.plain(grammar.parse(text)) == text


@pytest.mark.parametrize("text", ["", "add", "add blue", "paint wall blue", "set wall blue; ", "gym add"])
def test_nothing_outside_the_language(text):
    with pytest.raises((ValueError, KeyError)):
        grammar.parse(text)


@pytest.mark.parametrize("seed", range(20))
def test_whatever_the_model_scores_the_answer_is_valid(seed):
    rnd = np.random.default_rng(seed)
    numbers = [240.0, 5.0][: seed % 3]
    for sure, words in decode(lambda begun: np.log(rnd.dirichlet(np.full(len(WORDS), 0.05), len(begun)) + 1e-12), len(numbers)):
        assert 0 <= sure <= 1 and words[-1] == grammar.END and all(w in ID for w in words)
        said = []
        for word in words[:-1]:
            assert word == grammar.NEXT or word in grammar.following(said)
            said = [] if word == grammar.NEXT else [*said, word]
        for request in meaning(words, numbers):
            assert "do" in request and all(value is not None for value in request.values())


def test_requests_carry_the_numbers_and_colours():
    words = ["do:size", "measure:plot", "n:#1", grammar.NEXT, "do:set", "field:wall", "value:blue", "room:bedroom", "n:#2", grammar.END]
    assert meaning(words, [240.0, 2.0]) == [
        {"do": "size", "measure": "plot", "n": 240.0},
        {"do": "set", "field": "wall", "value": "blue", "hex": grammar.COLOURS["blue"], "room": "bedroom", "which": 2.0},
    ]


# The messages that no model may get wrong
@pytest.mark.parametrize("text, requests", [
    ("add a gym", [{"do": "add", "thing": "gym"}]),
    ("undo", [{"do": "undo"}]),
    ("make it cheaper", [{"do": "cheaper"}]),
    ("240 gaz ka plot", [{"do": "size", "measure": "plot", "n": 240}]),
    ("kitchen ki deewarein neeli karo", [{"do": "set", "field": "wall", "value": "blue", "hex": grammar.COLOURS["blue"], "room": "kitchen"}]),
])
def test_the_live_model(text, requests):
    found = understand(text)
    assert found["requests"] == requests and found["sure"] > 0.75 and found["version"] >= 1


@pytest.mark.parametrize("text", ["?", "🏠🏠", "بیڈروم", "1 2 3 4 5 6 7 8 9", "a" * 500, "gym " * 125, "'; drop table houses; --", "\u0000"])
def test_strange_messages(text):
    found = understand(text)
    assert found["requests"] and 0 <= found["sure"] <= 1


def test_empty_and_endless_messages_are_refused():
    for text in ("", "a" * 501):
        assert client.post("/api/understand", json={"text": text}).status_code == 422


def test_the_web_tests_have_the_same_language():
    kept = Path(__file__).parent.parent / "web/src/language.json"
    now = subprocess.run([sys.executable, "-B", "grammar.py"], cwd=Path(__file__).parent, capture_output=True, text=True, check=True).stdout
    assert json.loads(kept.read_text(encoding="utf-8")) == json.loads(now), "Refresh it: python grammar.py > ../web/src/language.json"
