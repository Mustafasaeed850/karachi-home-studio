"""The live models answer, and the page can build what they say. `python ml/run.py` runs these too before a new version stays live."""

import base64
import io
import json

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

import main
import photo
from house import HouseSpec
from sample_designs import sample_spec

client = TestClient(main.app)


def address(picture, **options):
    file = io.BytesIO()
    picture.save(file, "JPEG", **options)
    return "data:image/jpeg;base64," + base64.b64encode(file.getvalue()).decode()


@pytest.mark.parametrize("name", ["chat", "photo", "forecast"])
def test_what_the_page_tells_about_a_model(name):
    model = client.get("/api/models").json()[name]
    assert [row["version"] for row in model["history"] if row["live"]] == [model["version"]]
    assert "words" not in model and "fields" not in model


def test_the_forecast_covers_two_years():
    found = client.get("/api/forecast").json()
    ahead = found["ahead"]
    assert len(ahead["cost"]) == len(ahead["low"]) == len(ahead["high"]) == 24
    assert all(low <= cost <= high for low, cost, high in zip(ahead["low"], ahead["cost"], ahead["high"]))
    assert 0.5 < ahead["cost"][11] < 2  # anything else is a mistake, not a price
    assert found["history"]["cost"][-1] == 1  # the past is told in shares of today's cost


# ---- photos ----

needs_eyes = pytest.mark.skipif(not photo.EYES.exists(), reason="needs the vision model: python ml/photo/fetch.py --app")


def test_every_answer_about_a_photo_can_be_built():
    fields = json.loads((photo.HERE / "card.json").read_text(encoding="utf-8"))["fields"]
    assert {*fields} | {"house"} == {*photo.LOOK_AT}
    for field, values in fields.items():
        for value in values:
            HouseSpec.model_validate(sample_spec(**{field: value}))


@needs_eyes
def test_a_photo_is_read():
    picture = Image.open(photo.Path(__file__).parent / "test_house.jpg")
    seen = client.post("/api/photo", json={"picture": address(picture)}).json()
    assert seen["house"] > 0.5
    for choices in seen["found"].values():
        sure = [choice["sure"] for choice in choices]
        assert len(sure) == 3 and sure == sorted(sure, reverse=True) and sum(sure) < 1.01
    assert {field: choices[0]["value"] for field, choices in seen["found"].items()}.items() >= {"storeys": 2, "roof": "hip"}.items()


@needs_eyes
def test_what_shows_no_house_is_noticed():
    noise = np.random.default_rng(0).integers(0, 255, (300, 400, 3), np.uint8)
    assert client.post("/api/photo", json={"picture": address(Image.fromarray(noise))}).json()["house"] < 0.5


def test_a_photo_taken_sideways_is_turned():
    picture = Image.new("RGB", (40, 20))
    turned = picture.getexif()
    turned[0x0112] = 6  # the camera was held upright
    assert photo.opened(address(picture, exif=turned)).size == (20, 40)


@pytest.mark.parametrize("picture", ["", "hello", "data:image/jpeg;base64,", "data:image/jpeg;base64,!!!", "data:image/jpeg;base64," + base64.b64encode(b"not a picture").decode()])
def test_what_is_no_picture_is_refused(picture, monkeypatch):
    monkeypatch.setattr(main, "eyes", lambda: None)
    reply = client.post("/api/photo", json={"picture": picture})
    assert reply.status_code == 400 and "can’t be opened" in reply.json()["detail"]["message"]


def test_a_missing_vision_model_is_explained(monkeypatch, tmp_path):
    monkeypatch.setattr(main, "eyes", lambda: photo.Eyes(tmp_path / "nothing.onnx"))
    reply = client.post("/api/photo", json={"picture": address(Image.new("RGB", (20, 20)))})
    assert reply.status_code == 503 and "ml/photo/fetch.py" in reply.json()["detail"]["message"]
