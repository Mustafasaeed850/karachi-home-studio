"""Adds the months that the Pakistan Bureau of Statistics published since the last time.

  python ml/forecast/update.py

index.csv gets the two price indexes from the Monthly Review on Price Indices, karachi.csv the prices in Karachi.
"""

import csv
import io
import json
import re
import sys
import urllib.request
import zipfile
from pathlib import Path
from xml.etree import ElementTree

HERE = Path(__file__).parent
SITE = "https://www.pbs.gov.pk/wp-json/wp/v2/media?per_page=30&orderby=date&order=desc&_fields=source_url&search="
MONTHS = "january february march april may june july august september october november december".split()


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (house cost study)"}), timeout=120) as answer:
        return answer.read()


def newest(words, ending):
    return [found["source_url"] for found in json.loads(fetch(SITE + words)) if found["source_url"].endswith(ending)]


def month_in(text):
    found = re.search(rf"({'|'.join(MONTHS)})\W*(20\d\d)", text, re.I)
    return found and f"{found[2]}-{MONTHS.index(found[1].lower()) + 1:02d}"


def before(month, months):
    count = int(month[:4]) * 12 + int(month[5:]) - 1 - months
    return f"{count // 12}-{count % 12 + 1:02d}"


def read_review(pdf):
    """The index of materials and wages in a review: {name: (this month, last month, a year ago)}"""
    from pypdf import PdfReader
    text = "\n".join(page.extract_text() for page in PdfReader(io.BytesIO(pdf)).pages)
    urban = text[text.index("Annexure A") if "Annexure A" in text else 0 :]
    return {name: tuple(re.search(rf"(?i){words}\s+0\.\d+\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)", urban).groups()) for name, words in (("input", "construction input items"), ("wages", "construction wage rates"))}


def read_prices(xlsx):
    """The month and the row of Karachi in a price list."""
    tag = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    book = zipfile.ZipFile(io.BytesIO(xlsx))
    words = ["".join(t.text or "" for t in item.iter(tag + "t")) for item in ElementTree.fromstring(book.read("xl/sharedStrings.xml")).iter(tag + "si")]
    rows = [[words[int(c.find(tag + "v").text)] if c.get("t") == "s" else c.find(tag + "v").text for c in row.iter(tag + "c") if c.find(tag + "v") is not None] for row in ElementTree.fromstring(book.read("xl/worksheets/sheet1.xml")).iter(tag + "row")]
    return next(filter(None, (month_in(" ".join(row)) for row in rows))), next(row for row in rows if row and row[0].strip() == "Karachi")[1:13]


def table(name):
    with open(HERE / name, encoding="utf-8", newline="") as file:
        head, *rows = csv.reader(file)
    return head, {row[0]: row[1:] for row in rows}


def save(name, head, rows):
    with open(HERE / name, "w", encoding="utf-8", newline="") as file:
        csv.writer(file, lineterminator="\n").writerows([head, *([month, *rows[month]] for month in sorted(rows))])


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    head, rows = table("index.csv")
    reviews = {month_in(url): url for url in reversed(newest("Monthly-Review", ".pdf"))}
    for month in sorted(m for m in reviews if m and m > max(rows)):
        found = read_review(fetch(reviews[month]))
        for months, place in ((1, 1), (12, 2)):  # the review repeats two older months, so mistakes show
            known, said = rows[before(month, months)][2:], [found[name][place] for name in ("input", "wages")]
            if known != said:
                sys.exit(f"The review of {month} gives {said} for {before(month, months)}, index.csv has {known}. Please check it by hand.")
        rows[month] = ["", "", found["input"][0], found["wages"][0]]
        print(f"{month}: materials {found['input'][0]}, wages {found['wages'][0]}")
    save("index.csv", head, rows)

    head, prices = table("karachi.csv")
    for url in newest("Urbn-Construction", ".xlsx"):
        month, row = read_prices(fetch(url))
        if month <= max(prices):
            break
        prices[month] = [f"{float(price):.2f}" for price in row]
        print(f"{month}: prices in Karachi")
    save("karachi.csv", head, prices)
    print(f"The data ends in {max(rows)}.")


if __name__ == "__main__":
    main()
