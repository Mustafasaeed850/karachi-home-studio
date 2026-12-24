import json
from functools import cache
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from areas import AREAS
from house import HouseSpec, RuleError, design
from photo import PhotoReader, Unreadable, opened
from understand import Understander

app = FastAPI(title="Karachi Home Studio")


@app.get("/api/areas")
def areas():
    return AREAS


@app.post("/api/design")
def make_design(spec: HouseSpec):
    try:
        return design(spec)
    except RuleError as error:
        raise HTTPException(400, dict(message=str(error), fix=error.fix, fix_label=error.fix_label))


MODELS = Path(__file__).parent / "models"


def written(model, name):
    return json.loads((MODELS / model / f"{name}.json").read_text(encoding="utf-8"))


@app.get("/api/forecast")
def forecast():
    """The price forecast that is live, as ml/forecast/train.py made it."""
    return {**written("forecast", "forecast"), **written("forecast", "card")}


chat = cache(Understander)  # the model is loaded with the first message


class Said(BaseModel):
    text: str = Field(min_length=1, max_length=500)


@app.post("/api/understand")
def understand(said: Said):
    return chat()(said.text)


eyes = cache(PhotoReader)  # loaded with the first photo


class Shown(BaseModel):
    picture: str = Field(max_length=8_000_000)  # a data address


@app.post("/api/photo")
def look(shown: Shown):
    try:
        return eyes()(opened(shown.picture))
    except Unreadable as error:
        raise HTTPException(400, dict(message=str(error)))
    except FileNotFoundError:
        raise HTTPException(503, dict(message="Reading photos needs a model that isn’t on this computer yet. Run “python ml/photo/fetch.py --app”, then try again."))


@app.get("/api/models")
def models():
    """What is known about the live models and the versions before them, as ml/ops.py wrote it down."""
    found = {}
    for model in ("photo", "chat", "forecast"):
        if not (MODELS / model / "history.json").exists():
            continue  # not trained yet
        card = written(model, "card")
        found[model] = {**{key: value for key, value in card.items() if key not in ("words", "fields")}, "history": written(model, "history")}
    return found
