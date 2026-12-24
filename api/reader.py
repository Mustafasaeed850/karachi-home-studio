"""Turns a message into the words that the chat model reads. Training and the live chat both use this file."""

import re
import unicodedata

ONES = {w: n for n, words in enumerate(["zero sifar", "one ek aik", "two do", "three teen tin", "four char chaar", "five panch paanch", "six chay chhe chhay", "seven saat", "eight aath ath", "nine nau"]) for w in words.split()}
TENS = {w: 10 * n for n, words in enumerate(["twenty bees", "thirty tees", "forty chalis chalees", "fifty pachas pachaas", "sixty saath", "seventy sattar", "eighty assi", "ninety nabbay nabbe"], 2) for w in words.split()}
UNITS = {"gaz", "gz", "yard", "yards", "sq", "square", "feet", "foot", "ft", "fit", "by", "x"}  # after a real number of something
MOST_NUMBERS = 6


def _spelled(words):
    """Numbers above 20 written as words: "do sau chalis gaz" → "240 gaz". "do" and "so" are also everyday words, so they need company."""
    out, i = [], 0
    while i < len(words):
        rest = [*words[i + 1 : i + 5], "", "", "", ""]
        hundreds = words[i] in ONES and (rest[0] in ("sau", "hundred") or (rest[0] == "so" and (rest[1] in TENS or rest[1] in UNITS)))
        if hundreds:
            used, tens = 2, rest[2] if rest[1] in ("and", "aur") else rest[1]
            total = 100 * ONES[words[i]]
            if tens in TENS:
                total += TENS[tens]
                used += 2 if rest[1] in ("and", "aur") else 1
            out.append(str(total))
            i += used
        elif words[i] in TENS and (words[i] != "saath" or rest[0] in UNITS):
            out.append(str(TENS[words[i]]))
            i += 1
        else:
            out.append(words[i])
            i += 1
    return out


def _bucket(n):
    """How big a number is, in words: 240 can be a plot, 4 can't."""
    return str(int(n)) if n <= 5 else next(name for most, name in [(10, "6-10"), (20, "11-20"), (60, "21-60"), (150, "61-150"), (2000, "151-2000"), (float("inf"), "more")] if n <= most)


def read(text):
    """Returns the words, and the numbers written in digits. "240 gaz" → ["#1", "~151-2000", "gaz"], [240.0]"""
    text = unicodedata.normalize("NFKC", text).lower()
    text = re.sub(r"['’‘`]", "", text)
    text = re.sub(r"(?<=\d),(?=\d{3}\b)", "", text)  # 1,000
    text = re.sub(r"(?<=\d)\s*[*×]\s*(?=\d)", " x ", text)
    text = re.sub(r"([^\W\d])\1{2,}", r"\1", text)  # pleaseeee
    words = _spelled(re.findall(r"\d+(?:\.\d+)?|[^\W\d_]+|[+&?!,.;]", text))
    out, numbers = [], []
    for word in words:
        if word[0].isdigit() and len(numbers) < MOST_NUMBERS:
            numbers.append(float(word))
            out += [f"#{len(numbers)}", f"~{_bucket(numbers[-1])}"]
        else:
            out.append(word)
    return out, numbers
