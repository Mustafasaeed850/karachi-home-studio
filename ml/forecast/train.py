"""Makes the price forecast, tests it on every past month, and lets it go live if it is good enough.

  python ml/forecast/update.py   # the newest official prices
  python ml/forecast/train.py    # about a minute
"""

import csv
import json
import os
import sys
import tempfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
import model  # noqa: E402

SOURCES = [
    {"name": "Monthly Review on Price Indices", "url": "https://www.pbs.gov.pk/price-statistics/"},
    {"name": "Prices in Karachi", "url": "https://www.pbs.gov.pk/price-statistics/"},
]


def main():
    import ops
    sys.stdout.reconfigure(encoding="utf-8")
    index = model.load()
    problems = model.problems(index)
    if problems:
        sys.exit(f"The price data has problems: {'; '.join(problems)}")
    card_file = ops.LIVE / "forecast" / "card.json"
    live = json.loads(card_file.read_text(encoding="utf-8")) if card_file.exists() else None
    if live and live["until"] == index.index[-1] and "--again" not in sys.argv:
        print(f"The live version already knows the prices until {live['until']}. Use --again to train it anyway.")
        return

    ops.start("forecast", f"until {index.index[-1]}", {"until": index.index[-1], "months": len(index), "mixed": ", ".join(model.MIXED), "materials_share": model.SHARES["input"]})
    misses = model.backtest(index, max(1, os.cpu_count() - 4))
    wrong = {way: [round(float(np.nanmean(np.abs(m[:, h - 1] - 1))), 4) for h in (6, 12, 24)] for way, m in misses.items()}
    for way, errors in wrong.items():
        print(f"{way:18s} wrong by " + ", ".join(f"{error:.1%} {months} months ahead" for error, months in zip(errors, (6, 12, 24))))
        ops.mlflow.log_metrics({f"wrong_{months}_months.{way.replace(' ', '_')}": error for error, months in zip(errors, (6, 12, 24))})

    ahead = model.growth(index)["Average"]
    low, high = model.spread(misses["Average"])
    now = index.iloc[-1]
    history = {name: [round(v / now[name], 4) for v in index[name]] for name in index}
    history["cost"] = [round(sum(share * history[name][t] for name, share in model.SHARES.items()), 4) for t in range(len(index))]
    with open(model.HERE / "karachi.csv", encoding="utf-8", newline="") as file:
        head, *rows = csv.reader(file)
    forecast = {
        "from": index.index[0], "until": index.index[-1], "history": history,
        "ahead": {**{name: [round(float(v), 4) for v in values] for name, values in ahead.items()}, "low": [round(float(v), 4) for v in ahead["cost"] * low], "high": [round(float(v), 4) for v in ahead["cost"] * high]},
        "karachi": {"months": [row[0] for row in rows], "prices": {name: [float(row[i]) for row in rows] for i, name in enumerate(head) if i}},
        "sources": SOURCES,
    }

    year = ahead["cost"][11] - 1
    old = live["wrong"]["Average"][1] if live else 1
    best = wrong["Average"][1]
    print(f"In a year: {year:+.1%} ({ahead['cost'][11] * low[11] - 1:+.1%} to {ahead['cost'][11] * high[11] - 1:+.1%})")
    if best > 0.9 * wrong["No change"][1]:
        problems.append(f"wrong by {best:.1%} a year ahead, hardly better than expecting no change")
    if best > 1.1 * old:
        problems.append(f"wrong by {best:.1%} a year ahead, the live one by {old:.1%}")
    if not -0.1 < year < 0.4:
        problems.append(f"{year:+.0%} in a year isn't believable")
    with tempfile.TemporaryDirectory() as folder:
        files = Path(folder)
        (files / "forecast.json").write_text(json.dumps(forecast, ensure_ascii=False), encoding="utf-8")
        ops.release("forecast", files, {"until": index.index[-1], "tested_months": len(misses["Average"]), "wrong": wrong}, problems)


if __name__ == "__main__":
    main()
