"""How many messages a chat model understands. A message counts only when every request in it is right."""

from pathlib import Path

import grammar

HERE = Path(__file__).parent


def examples(name):
    """The messages of dev_messages.txt, test_messages.txt or outside_messages.txt, each with its right answers."""
    lines = [line.strip() for line in (HERE / f"{name}_messages.txt").read_text(encoding="utf-8").splitlines()]
    return [(text, [tidy(a) for a in answers.split(" | ")]) for text, answers in (line.split(" => ") for line in lines if line and line[0] != "#")]


def tidy(answer):
    """Requests in one order, and "add gym" for "add gym 1"."""
    return sorted(part.removesuffix(" 1") if part.startswith(("add ", "remove ")) else part for part in answer.split("; "))


def plainly(words, numbers):
    """An answer of the model in plain words, with its numbers filled in."""
    return grammar.plain([f"n:{numbers[int(w[3:]) - 1]:g}" if w.startswith("n:#") else w for w in words])


def check(understander, name):
    """Returns the share of messages it understands, and what it said to each one."""
    rows = []
    for text, right in examples(name):
        answers, numbers = understander.answers(text)
        sure, words = answers[0]
        rows.append((tidy(plainly(words, numbers)) in right, sure, text, plainly(words, numbers), any(tidy(plainly(w, numbers)) in right for _, w in answers)))
    return sum(r[0] for r in rows) / len(rows), rows
