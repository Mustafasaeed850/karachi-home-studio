"""Forecasts the cost of building from two official price indexes: building materials and builders' wages.

Four simple ways of forecasting are averaged. Together they were wrong less often than any one of them.
"""

import warnings
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).parent
AHEAD = 24  # months
SHARES = {"input": 0.65, "wages": 0.35}  # their weights in the official price basket, 0.3765 and 0.2025
FIRST = 48  # the first months only teach


def load():
    """The two indexes, one row per month. The base year changed in July 2019, so the older months are rescaled to match."""
    rows = pd.read_csv(HERE / "index.csv", index_col=0)
    index = {}
    for name in SHARES:
        old, new = rows[f"{name}_2008"], rows[f"{name}_2016"]
        index[name] = new.fillna(old * (new / old).mean())
    return pd.DataFrame(index)


def problems(index):
    """What is wrong with the data, in words."""
    months = pd.PeriodIndex(index.index, freq="M")
    found = [f"{month} is missing" for month in pd.period_range(months[0], months[-1], freq="M").difference(months)]
    if index.isna().any().any() or not months.is_monotonic_increasing or months.has_duplicates:
        found.append("a value is missing or the months are out of order")
    jumps = index.pct_change().abs().max(axis=1)
    return found + [f"{month} jumps by {jump:.0%}" for month, jump in jumps.items() if jump > 0.1]


# Every way gets the logarithm of the months so far and returns the next 24.

def no_change(y):
    return np.full(AHEAD, y[-1])


def long_trend(y):
    return y[-1] + np.arange(1, AHEAD + 1) * np.diff(y).mean()


def seasonal(y):
    from statsmodels.tsa.statespace.sarimax import SARIMAX
    return SARIMAX(y, order=(1, 1, 0), seasonal_order=(1, 0, 0, 12), trend="c").fit(disp=False, maxiter=60).forecast(AHEAD)


def fading_trend(y):
    from statsmodels.tsa.exponential_smoothing.ets import ETSModel
    return ETSModel(y, error="add", trend="add", damped_trend=True).fit(disp=False, maxiter=200).forecast(AHEAD)


def boosted(y):
    """Machine learning on the last year's changes. Tested every time, but not part of the average: it isn't better."""
    from sklearn.ensemble import HistGradientBoostingRegressor
    last = lambda t: [y[t] - y[t - k] for k in (1, 3, 6, 12)]
    seen = [(last(t) + [h], (y[t + h] - y[t]) / h) for h in range(1, AHEAD + 1) for t in range(12, len(y) - h)]
    model = HistGradientBoostingRegressor(max_iter=80, learning_rate=0.06, max_leaf_nodes=8, min_samples_leaf=40, l2_regularization=5)
    model.fit(*map(np.array, zip(*seen)))
    return y[-1] + np.arange(1, AHEAD + 1) * model.predict([last(len(y) - 1) + [h] for h in range(1, AHEAD + 1)])


WAYS = {"No change": no_change, "Long trend": long_trend, "Seasonal ARIMA": seasonal, "Fading trend": fading_trend, "Gradient boosting": boosted}
MIXED = ["No change", "Long trend", "Seasonal ARIMA", "Fading trend"]


def growth(index):
    """How many times as expensive everything gets, by way of forecasting: {way: {index or 'cost': 24 numbers}}."""
    warnings.filterwarnings("ignore")
    found = {}
    for way, forecast in WAYS.items():
        found[way] = {name: np.exp(forecast(y := np.log(index[name].to_numpy())) - y[-1]) for name in SHARES}
    found["Average"] = {name: np.exp(np.mean([np.log(found[way][name]) for way in MIXED], axis=0)) for name in SHARES}
    for parts in found.values():
        parts["cost"] = sum(share * parts[name] for name, share in SHARES.items())
    return found


def _then(at):
    index, t = at
    return t, {way: parts["cost"] for way, parts in growth(index.iloc[: t + 1]).items()}


def backtest(index, workers):
    """Forecasts again from every past month with only what was known then. {way: real cost / forecast, by month and step}"""
    from concurrent.futures import ProcessPoolExecutor
    starts = range(FIRST, len(index) - 1)
    misses = {way: np.full((len(starts), AHEAD), np.nan) for way in [*WAYS, "Average"]}
    with ProcessPoolExecutor(workers) as pool:
        for t, ways in pool.map(_then, [(index, t) for t in starts]):
            steps = min(AHEAD, len(index) - 1 - t)
            real = sum(share * index[name].to_numpy()[t + 1 : t + 1 + steps] / index[name].iloc[t] for name, share in SHARES.items())
            for way, cost in ways.items():
                misses[way][t - FIRST, :steps] = real / cost[:steps]
    return misses


def spread(misses, share=0.8):
    """The factors between which that share of the past misses fell, for every step. Neighbouring steps help, so it is smooth."""
    low, high = [], []
    for h in range(1, AHEAD + 1):
        near = np.concatenate([np.log(misses[:, g - 1]) * h / g for g in range(max(1, h - 2), min(AHEAD, h + 2) + 1)])
        near = near[~np.isnan(near)]
        low.append(np.exp(np.quantile(near, (1 - share) / 2)))
        high.append(np.exp(np.quantile(near, (1 + share) / 2)))
    return np.array(low), np.array(high)
