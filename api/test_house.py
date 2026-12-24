import itertools
import random

import pytest
from fastapi.testclient import TestClient

from areas import AREAS, rule_for, usual_width
from house import RuleError, built, design, on, outside_walls
from main import app
from sample_designs import SHAPES, sample_spec
from spec import HouseSpec

client = TestClient(app)
TABLES = [(area, use) for area in AREAS for use in ("house", "commercial")]
PLOTS = [(area, use, size) for area, use in TABLES for size in AREAS[area][use]["sizes"]]
DOORS = ["right", "left", "middle"]


def post(*args, **changes):
    return client.post("/api/design", json=sample_spec(*args, **changes))


# The table in SPEC.md, section 4.
@pytest.mark.parametrize("area, size, storeys, ground, covered, low, high", [
    ("gulshan", 80, 2, 504, 1008, 0.60, 0.74),
    ("gulshan", 120, 2, 756, 1512, 0.91, 1.10),
    ("gulshan", 120, 3, 756, 2160, 1.30, 1.58),
    ("gulshan", 200, 2, 1170, 2340, 1.40, 1.71),
    ("gulshan", 240, 2, 1404, 2808, 1.68, 2.05),
    ("gulshan", 240, 3, 1404, 4212, 2.53, 3.07),
    ("gulshan", 400, 2, 2320, 4640, 2.78, 3.39),
    ("gulshan", 500, 2, 2250, 4500, 2.70, 3.29),
    ("dha", 125, 2, 1012.5, 2025, 1.22, 1.48),
    ("dha", 250, 2, 1687.5, 3375, 2.02, 2.46),
    ("dha", 500, 2, 2925, 5850, 3.51, 4.27),
    ("dha", 1000, 2, 4500, 9000, 5.40, 6.57),
    ("malir_cantt", 266, 2, 1795.5, 3591, 2.15, 2.62),
    ("malir_cantt", 375, 2, 2531.25, 5062.5, 3.04, 3.70),
    ("malir_cantt", 500, 2, 3150, 6300, 3.78, 4.60),
    ("malir_cantt", 760, 2, 3967.2, 7934.4, 4.76, 5.79),
])
def test_spec_table(area, size, storeys, ground, covered, low, high):
    body = post(area, size, storeys=storeys).json()
    assert body["layout"]["ground_sqft"] == pytest.approx(ground, abs=0.5)
    assert body["layout"]["covered_sqft"] == pytest.approx(covered, abs=0.5)
    assert [round(x / 1e7, 2) for x in body["cost"]["total"]] == pytest.approx([low, high], abs=0.0101)


@pytest.mark.parametrize("args, changes, words", [
    (("gulshan", 400), dict(storeys=3), "most here is 2"),
    (("dha", 125), dict(storeys=3), "most here is 2"),
    (("gulshan", 80), dict(bedrooms=10), "most here is 2"),
    (("gulshan", 45), {}, "from 60 to 1,000 sq yd"),
    (("malir_cantt", 2400), {}, "from 61 to 1,000 sq yd"),
    (("dha", 640), dict(use="commercial"), "from 60 to 400 sq yd"),
    (("dha", 333.3), dict(storeys=3), "333 sq yd"),
    (("gulshan", 120), dict(bedrooms=4, guest_room=True, extra_rooms=["library"], girls_rooms=2, boys_rooms=1), "a library won't fit"),
    (("gulshan", 240), dict(bedrooms=1, girls_rooms=2), "more girls' and boys' rooms"),
    (("gulshan", 120, 12), {}, "too narrow"),
    (("gulshan", 120, 300), {}, "too narrow"),
])
def test_rejections_come_with_a_fix_that_works(args, changes, words):
    reply = post(*args, **changes)
    assert reply.status_code == 400
    detail = reply.json()["detail"]
    assert words in detail["message"] and detail["fix_label"]
    assert post(*args, **(changes | detail["fix"])).status_code == 200


@pytest.mark.parametrize("area, size, storeys, ground, covered", [
    ("gulshan", 100, 2, 630, 1260),  # 70%
    ("gulshan", 233.4, 2, 1365.39, 2730.78),  # 65%
    ("gulshan", 300, 3, 1755, 5265),  # 65%, and 1.95 x the plot allows three full floors
    ("gulshan", 600, 2, 2700, 5400),  # 50%
    ("dha", 200, 2, 1620, 3240),  # 90%
    ("dha", 201, 2, 1311, 2622),  # one sq yd more and the open spaces and the 75% limit start
    ("dha", 300, 2, 2025, 4050),
    ("malir_cantt", 120, 2, 918, 1836),  # 85%
    ("malir_cantt", 600, 2, 3240, 6480),  # 60%
])
def test_any_plot_size(area, size, storeys, ground, covered):
    layout = post(area, size, storeys=storeys).json()["layout"]
    assert layout["plot"]["width"] * layout["plot"]["depth"] == pytest.approx(size * 9)
    assert layout["ground_sqft"] == pytest.approx(ground, abs=0.5)
    assert layout["covered_sqft"] == pytest.approx(covered, abs=0.5)


@pytest.mark.parametrize("changes", [
    dict(storeys=6), dict(bedrooms=0), dict(roof="dome"), dict(wall_colour="red"), dict(pool=True), dict(solar=dict(kw=4, mount="low")),
    dict(cuts=["front_left", "front_middle", "front_right"]), dict(rooms={"0 Lounge": dict(floor="lava")}),
])
def test_values_outside_the_spec(changes):
    assert post(**changes).status_code == 422


def test_other_areas_are_refused():
    assert client.post("/api/design", json=sample_spec() | dict(area="clifton")).status_code == 422


def overlap(a, b):
    return (min(a["x"] + a["width"], b["x"] + b["width"]) - max(a["x"], b["x"]) > 0.01
            and min(a["z"] + a["depth"], b["z"] + b["depth"]) - max(a["z"], b["z"]) > 0.01)


def check_layout(layout, use, terrace):
    plot, floors, rooms = layout["plot"], layout["floors"], layout["rooms"]
    by_id = {r["id"]: r for r in rooms}
    assert sum(built(f) for f in floors) == pytest.approx(layout["covered_sqft"])
    assert sum(r["type"] == "kitchen" or r.get("open_kitchen", False) for r in rooms if r["floor"] == 0) == (use == "house")
    assert any(r["type"] == "shop" for r in rooms) == (use == "commercial")
    assert sum(o["kind"] == "door" for o in layout["openings"]) == 1
    for f in floors:
        assert f["x"] >= plot["left"] - 1e-6 and f["x"] + f["width"] <= plot["width"] - plot["right"] + 1e-6
        assert f["z"] >= plot["front"] - 1e-6 and f["z"] + f["depth"] <= plot["depth"] - plot["rear"] + 1e-6

    for i, f in enumerate(floors):
        here = [r for r in rooms if r["floor"] == i]
        assert sum(r["width"] * r["depth"] for r in here) == pytest.approx(built(f))
        assert not any(overlap(a, b) for a, b in itertools.combinations(here + f["cuts"], 2))
        assert all(f["x"] - 1e-6 <= c["x"] and c["x"] + c["width"] <= f["x"] + f["width"] + 1e-6 for c in f["cuts"])
        # Open parts line up on every floor, apart from floors that sit behind the one below.
        for c, below in zip(f["cuts"], floors[0]["cuts"]):
            assert (c["x"], c["width"], c["depth"]) == pytest.approx((below["x"], below["width"], below["depth"]))
            assert c["z"] == pytest.approx(below["z"] + (f["z"] - floors[0]["z"]) * (c["row"] == "front"))
        # Every room can be reached through the doors, starting from the lounge with the stairs.
        reached, waiting = set(), [next(r for r in reversed(here) if r["type"] in ("lounge", "lobby"))["id"]]
        while waiting:
            now = waiting.pop()
            reached.add(now)
            waiting += [o for d in layout["doors"] if now in d["rooms"] for o in d["rooms"] if o not in reached]
        assert reached == {r["id"] for r in here}

    stairs = [r["stairs"] for r in rooms if r.get("stairs")]
    assert len(stairs) == (len(floors) if len(floors) > 1 or terrace else 0)
    assert all(s == pytest.approx(stairs[0]) for s in stairs)

    for d in layout["doors"]:
        half = d["width"] / 2
        for r in (by_id[i] for i in d["rooms"]):
            along, start, length = (d["x"], r["x"], r["width"]) if d["axis"] == "x" else (d["z"], r["z"], r["depth"])
            across, near, far = (d["z"], r["z"], r["z"] + r["depth"]) if d["axis"] == "x" else (d["x"], r["x"], r["x"] + r["width"])
            assert along - half >= start - 1e-6 and along + half <= start + length + 1e-6
            assert min(abs(across - near), abs(across - far)) < 1e-6
        if stairs and d["axis"] == "x":  # nothing opens onto the side of the stairs
            s = stairs[0]
            assert not (s["z"] - 1e-6 <= d["z"] <= s["z"] + s["depth"] + 1e-6 and d["x"] - half < s["x"] + s["width"] and d["x"] + half > s["x"])

    # A parked car stays inside the plot, and behind the door if there is one.
    for r in rooms:
        if r["type"] == "porch":
            assert r["width"] >= max(8.5 * r["cars"], 9.5) - 1e-6 and 11.2 - 1e-6 <= r["car_length"] <= 14
            assert r["z"] + r["depth"] - r["car_length"] >= (r["z"] if r["closed"] else 0) + 1

    ground = floors[0]
    if spot := layout["washing"]:
        yard = layout["roof_terrace"] if spot["place"] == "roof" else dict(x=0, z=0, width=plot["width"], depth=plot["depth"], y=0)
        assert spot["y"] == yard["y"] and overlap(spot, yard)
        assert spot["x"] >= yard["x"] and spot["x"] + spot["width"] <= yard["x"] + yard["width"]
        assert spot["z"] >= yard["z"] and spot["z"] + spot["depth"] <= yard["z"] + yard["depth"]
        assert spot["place"] == "roof" or not overlap(spot, ground)
    if (spot := layout["geyser"]) and spot["place"] == "wall":
        along, at = (spot["x"], spot["z"]) if spot["face"] == "rear" else (spot["z"], spot["x"])
        near = [(o["u"], o["u"] + o["width"]) for o in layout["openings"] if o["floor"] == 0 and o["face"] == spot["face"] and on(o["at"], at)]
        assert all(b <= along - 1.3 + 1e-6 or a >= along + 1.3 - 1e-6 for a, b in near)
        assert not any(overlap(dict(x=spot["x"] - 0.5, z=spot["z"] - 0.5, width=1, depth=1), c) for c in ground["cuts"])
    for b in layout["balconies"]:
        assert b["z"] >= -1e-6 and b["z"] + b["depth"] == pytest.approx(ground["z"])
    if canopy := layout["carport"]:
        assert canopy["z"] >= 0 and canopy["z"] + canopy["depth"] <= ground["z"] and 0 <= canopy["x"] and canopy["x"] + canopy["width"] <= plot["width"]
    if (solar := layout["solar"]) and solar["spots"] is not None:
        assert solar["count"] == len(solar["spots"])
        w, d = (3.7, 8.2) if solar["south"] in ("front", "rear") else (8.2, 3.7)
        panels = [dict(x=p["x"] - w / 2, z=p["z"] - d / 2, width=w, depth=d) for p in solar["spots"]]
        top = floors[-1]
        assert not any(overlap(a, b) for a, b in itertools.combinations(panels, 2))
        for p in panels:
            assert top["x"] <= p["x"] and p["x"] + w <= top["x"] + top["width"] and top["z"] <= p["z"] and p["z"] + d <= top["z"] + top["depth"]
            assert not any(overlap(p, thing) for thing in top["cuts"] + stairs[:1])

    # Every opening is in an outside wall of its room, clear of the others and of the stairs, and never faces a neighbour's wall.
    walls, spans = outside_walls(rooms), {}
    for o in layout["openings"]:
        assert any(face == o["face"] and on(at, o["at"]) and start - 1e-6 <= o["u"] and o["u"] + o["width"] <= end + 1e-6 for face, at, start, end in walls[o["room"]])
        assert o["v"] >= 0 and o["v"] + o["height"] < 9 and o["width"] >= 2
        spans.setdefault((o["floor"], o["face"], round(o["at"], 3)), []).append((o["u"], o["u"] + o["width"]))
        if o["face"] in ("left", "right"):
            assert 2 - 1e-6 <= o["at"] <= plot["width"] - 2 + 1e-6
        if s := by_id[o["room"]].get("stairs"):
            if o["face"] == "rear":
                assert o["u"] + o["width"] <= s["x"] + 1e-6 or o["u"] >= s["x"] + s["width"] - 1e-6
    for found in spans.values():
        found.sort()
        assert all(a[1] <= b[0] + 1e-6 for a, b in zip(found, found[1:]))


def try_layout(area, use, size, width, usual, storeys, bedrooms, shape, n):
    """`n` steps through the other choices."""
    guest, extras, house = n % 2 == 0, n // 2 % 2 == 0, use == "house"
    more = ["library", "gym", "store"][:n % 4 if bedrooms > 2 else 0]
    spec = sample_spec(area, size, width, use, storeys=storeys, bedrooms=bedrooms, guest_room=guest, shape=shape, stepped=n % 5 == 0, door_position=DOORS[n % 3],
                       extra_rooms=more, girls_rooms=min(bedrooms - 1, 1), boys_rooms=min(max(bedrooms - 2, 0), 2),
                       measurements=dict(window_width=6.5, window_height=6, bathroom=[5, 7, 9][n % 3]), parking=(bedrooms % 4 + 1) * extras,
                       garage_door="panel" if guest else "open", upper_kitchen=guest, dining_room=extras, roof_terrace=extras, washing_area=True,
                       geyser=["gas", "solar"][n % 2], solar=dict(kw=[0, 5, 20][n % 3], mount=["low", "raised"][n % 2]), facing=["south", "east", "north", "west"][n % 4],
                       front_yard="none" if extras else "fountain", back_yard="none" if guest else "pool", carport=["none", "steel"][n % 2], balcony=["room", "full", "none"][n % 3])
    spec["interior"]["bathroom"]["closet"] = "walk_in"
    beds = bedrooms + guest + len(more)
    try:
        layout = design(HouseSpec(**spec))["layout"]
    except RuleError as error:
        assert not usual or beds > 1, error  # the usual width always works, for at least one bedroom
        return
    kinds = [r["type"] for r in layout["rooms"]]
    assert kinds.count("bedroom") == (bedrooms + guest if house else 0)
    assert all(kinds.count(kind) >= house for kind in more)
    check_layout(layout, use, extras)


@pytest.mark.parametrize("area, use, size", PLOTS)
@pytest.mark.parametrize("scale", [0.8, 0.9, 1, 1.1, 1.25])
def test_every_layout_works(area, use, size, scale):
    width = usual_width(area, use, size)
    n = 0
    for shape in SHAPES:
        for storeys in range(1, rule_for(area, use, size, width)["max_storeys"] + 1):
            for bedrooms in range(1, 11 if use == "house" else 5):
                try_layout(area, use, size, width * scale, scale == 1, storeys, bedrooms, shape, n)
                n += 1


@pytest.mark.parametrize("area, use", TABLES)
def test_every_size_in_between_works(area, use):
    table = AREAS[area][use]
    n = 0
    for size in range(table["smallest"], int(table["rows"][-1]["upto"]) + 1, 7):
        for shape in SHAPES:
            try_layout(area, use, size, usual_width(area, use, size), True, 2, 1 + n % 4, shape, n)
            n += 1


def test_shapes_change_the_area_and_the_cost():
    """DHA 500 sq yd: 40 ft wide, 73.125 ft deep, front rooms 15.36 ft deep."""
    def total(**changes):
        body = post("dha", 500, bedrooms=2, **changes).json()
        assert body["notices"] == []
        return body["layout"]["covered_sqft"], body["cost"]["total"][0], next(m for m in body["cost"]["materials"] if m["name"] == "walls")["quantity"]

    box, front = total(), 73.125 * 0.21
    assert box[0] == pytest.approx(5850)
    gone = dict(l_right=0.36 * 40, l_left=0.36 * 40, l_back=0.36 * 40, u_front=8, u_back=8, h=16, court=8, c_left=0.36 * 40, t_front=2 * 0.22 * 40, plus=4 * 0.22 * 40)
    for shape, width in gone.items():
        found = total(shape=shape)
        assert found[0] == pytest.approx(5850 - 2 * width * front), shape
        assert box[1] / box[0] == pytest.approx(found[1] / found[0])
    assert total(stepped=True)[0] == pytest.approx(5850 - 6 * 40)
    assert total(shape="u_front")[2] > total(shape="l_right")[2]  # a courtyard has more outside wall than an open corner


@pytest.mark.parametrize("door", DOORS)
def test_door_position(door):
    layout = post("dha", 500, bedrooms=3, door_position=door).json()["layout"]
    middle = next(o["u"] + 2 for o in layout["openings"] if o["kind"] == "door") - layout["floors"][0]["x"]
    assert dict(left=middle < 6, middle=12 < middle < 28, right=middle > 34)[door]
    stairs = next(r["stairs"] for r in layout["rooms"] if r.get("stairs"))
    assert (stairs["side"], stairs["x"]) == (("right", 39) if door == "left" else ("left", 5))


def test_a_left_door_mirrors_the_plan():
    right, left = (post("dha", 500, bedrooms=4, shape=shape, door_position=door).json()["layout"] for shape, door in (("l_right", "right"), ("l_left", "left")))
    assert len(right["rooms"]) == len(left["rooms"])
    for a, b in zip(right["rooms"], left["rooms"]):
        assert (a["name"], a["z"], a["width"]) == (b["name"], b["z"], b["width"])
        assert a["x"] + a["width"] / 2 + b["x"] + b["width"] / 2 == pytest.approx(50)


def test_shapes_that_do_not_fit_are_explained():
    body = post("gulshan", 240, shape="court").json()
    assert "a simpler one is drawn" in " ".join(body["notices"]) and body["layout"]["floors"][0]["cuts"] == []
    body = post("dha", 500, shape="plus", bedrooms=2, storeys=2, measurements=dict(open=dict(front_left=9, front_right=9))).json()
    assert [c["width"] for c in body["layout"]["floors"][0]["cuts"] if c["row"] == "front"] == pytest.approx([9, 9])
    body = post("dha", 500, shape="l_back", bedrooms=2, measurements=dict(open=dict(rear_right=35))).json()
    assert body["layout"]["floors"][0]["cuts"][0]["width"] == pytest.approx(28)
    assert "28.0 ft wide instead of 35" in " ".join(body["notices"])


def test_commercial_shapes():
    layout = post("dha", 400, use="commercial", storeys=3, shape="u_front").json()["layout"]
    fronts = [r["type"] for r in layout["rooms"] if r["floor"] == 0 and r["row"] == "front"]
    assert set(fronts) == {"shop"} and len(fronts) >= 2 and len(layout["floors"][0]["cuts"]) == 1


@pytest.mark.parametrize("area, size, shape, cars", [
    ("gulshan", 120, "box", 2), ("gulshan", 240, "l_right", 2), ("gulshan", 240, "box", 3), ("dha", 500, "u_front", 2), ("dha", 500, "box", 4),
])
def test_large_garages(area, size, shape, cars):
    body = post(area, size, shape=shape, parking=cars).json()
    porch = next(r for r in body["layout"]["rooms"] if r["type"] == "porch")
    assert porch["cars"] == cars and porch["name"] == {2: "Two-car garage", 3: "Three-car garage", 4: "Four-car garage"}[cars]
    # The garage is part of the ground floor, so it only changes the cost when an open corner has to shrink for it.
    one = post(area, size, shape=shape, parking=1).json()["cost"]["total"]
    assert body["cost"]["total"][0] > one[0] if shape == "l_right" else body["cost"]["total"] == pytest.approx(one)


def test_yards_can_be_left_out():
    """Malir 266 sq yd: 3 ft is required behind the house, and 8.5 ft of depth is left over."""
    both, front, back = (post("malir_cantt", 266, front_yard=f, back_yard=b).json()["layout"]["yards"]
                         for f, b in (("garden", "lawn"), ("garden", "none"), ("none", "lawn")))
    assert front["back"]["depth"] == pytest.approx(3) and front["front"]["depth"] > 8
    assert back["back"]["depth"] > 8 and both["back"]["depth"] == back["back"]["depth"]
    assert (back["front"]["style"], back["back"]["style"]) == ("none", "lawn")


def test_washing_area_and_geyser():
    def places(*args, **changes):
        layout = post(*args, washing_area=True, **(dict(geyser="gas") | changes)).json()["layout"]
        return [layout[k] and layout[k]["place"] for k in ("washing", "geyser")]

    assert places("gulshan", 240) == ["back", "wall"]
    assert places("dha", 125) == ["roof", "roof"]
    assert places("gulshan", 240, geyser="solar") == ["back", "roof"]
    assert places("gulshan", 240, geyser="solar", roof="gable") == ["back", "wall"]
    assert places("dha", 125, roof="gable") == [None, None]
    notices = " ".join(post("dha", 125, roof="gable", washing_area=True, geyser="gas").json()["notices"])
    assert "washing area needs" in notices and "geyser" in notices


def test_kitchens():
    def kitchens(*args, **changes):
        rooms = post(*args, **changes).json()["layout"]["rooms"]
        return [(r["floor"], r["type"]) for r in rooms if r["type"] == "kitchen" or r.get("open_kitchen")]

    assert kitchens("dha", 500, bedrooms=3) == [(0, "kitchen")]
    assert kitchens("dha", 500, bedrooms=3, upper_kitchen=True) == [(0, "kitchen"), (1, "kitchen")]
    assert kitchens("dha", 500, bedrooms=3, upper_kitchen=True, storeys=1) == [(0, "kitchen")]
    crowded = post("gulshan", 240, bedrooms=4, guest_room=True, upper_kitchen=True).json()
    assert any("family lounge" in n for n in crowded["notices"])


def test_garages_that_do_not_fit_are_explained():
    assert "parking doesn't fit" in " ".join(post("gulshan", 80, parking=2).json()["notices"])
    assert "space for 2 of the 4 cars" in " ".join(post("gulshan", 120, parking=4).json()["notices"])
    shallow = post("gulshan", 120, parking=1, garage_door="panel").json()
    assert "so it stays open" in " ".join(shallow["notices"])
    assert not any(o["kind"] == "garage_door" for o in shallow["layout"]["openings"])


def test_your_own_measurements():
    own = dict(space=dict(front=14, back=9, left=6), rows=dict(rear=18), rooms={"0 Kitchen": 12, "1 Bedroom 2": 15.5}, floor_height=12)
    body = post("dha", 500, bedrooms=4, measurements=own).json()
    layout, usual = body["layout"], post("dha", 500, bedrooms=4).json()
    house, plot = layout["floors"][0], layout["plot"]
    assert (house["x"], house["z"]) == (6, 14) and plot["depth"] - house["z"] - house["depth"] == pytest.approx(9)
    rooms = {(r["floor"], r["name"]): r for r in layout["rooms"]}
    assert rooms[0, "Kitchen"]["width"] == pytest.approx(12) and rooms[1, "Bedroom 2"]["width"] == pytest.approx(15.5)
    assert all(r["depth"] == pytest.approx(18) for r in layout["rooms"] if r["row"] == "rear")
    assert layout["floors"][1]["y"] == 12
    assert body["cost"]["total"][0] < usual["cost"]["total"][0]  # more open space, so less to build
    assert any("up to about 11.5 ft" in n for n in body["notices"])


def test_measurements_that_do_not_fit():
    body = post("gulshan", 240, bedrooms=2, measurements=dict(rooms={"0 Kitchen": 40}, rows=dict(lounge=4))).json()
    kitchen = next(r for r in body["layout"]["rooms"] if r["type"] == "kitchen")
    assert 8 < kitchen["width"] < 31
    assert any("Kitchen is" in n and "instead of 40" in n for n in body["notices"])
    assert any("first lounge is" in n and "instead of 4" in n for n in body["notices"])
    detail = post("dha", 500, measurements=dict(space=dict(front=4))).json()["detail"]
    assert "at least 10 ft of open space in front" in detail["message"]
    assert post("dha", 500, **detail["fix"]).json()["layout"]["yards"]["front"]["depth"] == pytest.approx(10)
    detail = post("gulshan", 120, measurements=dict(space=dict(left=11))).json()["detail"]
    assert post("gulshan", 120, **detail["fix"]).status_code == 200


def extras_parts(extras):
    return SHAPES[extras["shape"]]


@pytest.mark.parametrize("seed", range(6))
def test_any_measurements_give_a_working_plan(seed):
    pick = random.Random(seed)
    for _ in range(250):
        area = pick.choice(list(AREAS))
        size = pick.choice(list(AREAS[area]["house"]["sizes"]))
        extras = dict(bedrooms=pick.randint(1, 4), guest_room=pick.random() < 0.5, upper_kitchen=True, parking=pick.randint(0, 4),
                      shape=pick.choice(list(SHAPES)), stepped=pick.random() < 0.2, door_position=pick.choice(DOORS),
                      storeys=pick.randint(1, 2), washing_area=True, geyser=pick.choice(["gas", "solar"]))
        try:
            first = design(HouseSpec(**sample_spec(area, size, **extras)))["layout"]
        except RuleError:
            continue
        names = [f"{r['floor']} {r['name']}" for r in first["rooms"] if r["row"] not in ("lounge", "hall")]
        rule = rule_for(area, "house", size, usual_width(area, "house", size))
        own = dict(
            rooms={name: round(pick.uniform(3, 30), 1) for name in pick.sample(names, min(len(names), 4))},
            rows={row: round(pick.uniform(3, 30), 1) for row in pick.sample(["front", "lounge", "middle", "hall", "rear"], 2)},
            space={side: rule["rear" if side == "back" else side] + round(pick.uniform(0, 4), 1) for side in pick.sample(["front", "back", "left", "right"], 2)},
            open={part: round(pick.uniform(3, 30), 1) for part in extras_parts(extras)},
            bathroom=pick.choice([5, 6, 8, 10]), floor_height=pick.choice([10, 11.5, 13]), window_width=pick.uniform(2, 10), window_height=pick.uniform(2, 7))
        try:
            layout = design(HouseSpec(**sample_spec(area, size, measurements=own, **extras)))["layout"]
        except RuleError:
            continue
        check_layout(layout, "house", True)


def test_rooms_for_the_family():
    rooms = post("dha", 500, bedrooms=4, girls_rooms=1, boys_rooms=2, guest_room=True, extra_rooms=["library"]).json()["layout"]["rooms"]
    names = {r["name"]: r["style"] for r in rooms}
    assert names["Girls' room"] == "girls" and names["Boys' room 2"] == "boys" and names["Library"] == "library"
    assert names["Guest room"] == "guest" and names["Bedroom 1"] == "bedroom" and "Bedroom 2" not in names


def test_extra_rooms():
    rooms = post("dha", 1000, bedrooms=4, guest_room=True, extra_rooms=["library", "prayer", "gym", "cinema", "playroom", "store"]).json()["layout"]["rooms"]
    names = {r["name"]: r["style"] for r in rooms}
    assert {"Library": "library", "Prayer room": "prayer", "Gym": "gym", "Home cinema": "cinema", "Playroom": "playroom"}.items() <= names.items()
    assert "Store room" in names and sum(r["type"] == "bedroom" for r in rooms) == 5


def test_bathroom_sizes_and_closets():
    def bathrooms(*args, **changes):
        body = post(*args, bedrooms=3, **changes).json()
        return body, [r for r in body["layout"]["rooms"] if r["type"] == "bathroom"]

    _, usual = bathrooms("dha", 500)
    body, wide = bathrooms("dha", 500, measurements=dict(bathroom=8))
    assert all(r["width"] == 5 for r in usual) and all(r["width"] == 8 for r in wide) and body["notices"] == []
    body, narrow = bathrooms("gulshan", 120, measurements=dict(bathroom=10))
    assert all(r["width"] < 10 for r in narrow) and "instead of 10, because the bedrooms" in " ".join(body["notices"])

    # A walk-in closet in one bathroom only: its door moves to the lounge end.
    name = next(f"{r['floor']} {r['name']}" for r in usual if r["floor"] == 1)
    body, found = bathrooms("dha", 500, rooms={name: dict(closet="walk_in")})
    assert [f"{r['floor']} {r['name']}" for r in found if r.get("dressing")] == [name]
    assert body["spec"]["rooms"] == {name: dict(closet="walk_in")}
    body, found = bathrooms("gulshan", 120, rooms={f"{r['floor']} {r['name']}": dict(closet="walk_in") for r in narrow})
    assert not any(r.get("dressing") for r in found) and "a wardrobe is drawn instead" in " ".join(body["notices"])


def test_looks_do_not_change_the_cost():
    plain = post().json()["cost"]
    spec = sample_spec(architecture="heritage", wall_material="travertine", entrance="portico", fittings=dict(stairs="spiral", main_door="carved"))
    spec["interior"]["bathroom"] |= dict(tub="jacuzzi", wall_finish="marble")
    assert client.post("/api/design", json=spec).json()["cost"] == plain


def test_building_materials():
    def materials(**kinds):
        cost = post("dha", 500, bedrooms=3, materials=kinds).json()["cost"]
        return cost, {m["name"]: m for m in cost["materials"]}

    usual, plain = materials()
    assert usual["materials_change"] == 0 and plain["foundation_cement"]["quantity"] == round(5850 * 0.4 * 0.15)
    src, found = materials(foundation_cement="src")
    assert src["materials_change"] == pytest.approx(5850 * 0.4 * 0.15 * 90, abs=1)
    assert src["total"][0] - usual["total"][0] == pytest.approx(src["materials_change"], abs=1)
    brick, found = materials(walls="brick")
    assert brick["materials_change"] > 0 and found["walls"]["unit"] == "bricks" and found["walls"]["quantity"] > 4 * plain["walls"]["quantity"]
    aac, found = materials(walls="aac")
    assert aac["total"] == usual["total"] and found["walls"]["cost"] is None  # no price we trust, so no change


def test_floor_prices_follow_the_rooms():
    spec = sample_spec("dha", 500, bedrooms=3, rooms={"0 Drawing room": dict(floor="black_gold"), "1 Family lounge": dict(floor="carpet")})
    body = client.post("/api/design", json=spec).json()
    items = {i["kind"]: i for i in body["cost"]["floors"]["items"]}
    drawing = next(r for r in body["layout"]["rooms"] if r["name"] == "Drawing room")
    assert items["black_gold"]["area"] == round(drawing["width"] * drawing["depth"])
    assert items["black_gold"]["cost"][0] == pytest.approx(drawing["width"] * drawing["depth"] * 1400, abs=1)
    assert items["carpet"]["cost"] is None
    assert sum(i["area"] for i in items.values()) == pytest.approx(5850, abs=3)


def test_solar_panels():
    layout = post("dha", 500, solar=dict(kw=10, mount="low")).json()["layout"]
    assert (layout["solar"]["count"], layout["solar"]["raised"]) == (18, True)  # over a terrace, so they stand on a frame
    assert post("dha", 500, roof_terrace=False, solar=dict(kw=10, mount="low")).json()["layout"]["solar"]["raised"] is False
    small = post("gulshan", 80, solar=dict(kw=20, mount="low")).json()
    assert "solar panels, about" in " ".join(small["notices"])
    assert post("dha", 500, facing="west", solar=dict(kw=5, mount="low")).json()["layout"]["solar"]["south"] == "right"


def test_canopies_balconies_and_yards():
    layout = post("dha", 500, carport="steel", balcony="full", shape="u_front").json()["layout"]
    assert layout["carport"] and len(layout["balconies"]) == 2  # one on each side of the court
    assert len(post("dha", 500, balcony="full").json()["layout"]["balconies"]) == 1
    assert "canopy over the drive needs" in " ".join(post("gulshan", 120, carport="steel").json()["notices"])
    body = post("dha", 500, back_yard="pool").json()
    assert body["layout"]["yards"]["back"]["style"] == "paved" and "A pool needs a back yard at least 9 ft deep" in " ".join(body["notices"])


@pytest.mark.parametrize("area, size, storeys, covered, low, high", [
    ("gulshan", 200, 3, 4500, 2.70, 4.05),  # stopped by the floor area limit of 2.5 x the plot
    ("gulshan", 300, 5, 10220, 6.13, 9.20),  # 2,120 ground, limited by the open spaces, then 2,025 above
    ("dha", 100, 5, 4500, 2.70, 4.05),
    ("dha", 400, 5, 15750, 9.45, 14.18),  # 52.5 ft deep behind the 7.5 ft rear open space
    ("malir_cantt", 200, 5, 7800, 4.68, 7.02),
])
def test_commercial_table(area, size, storeys, covered, low, high):
    body = post(area, size, use="commercial", storeys=storeys).json()
    assert body["layout"]["covered_sqft"] == pytest.approx(covered, abs=0.5)
    assert [x / 1e7 for x in body["cost"]["total"]] == pytest.approx([low, high], abs=0.01)
    assert body["cost"]["materials"] == [] and body["layout"]["water"] is None


def test_a_wide_house_gets_everything_asked_for():
    body = post("dha", 500, bedrooms=4, guest_room=True).json()
    rooms = body["layout"]["rooms"]
    assert {"porch", "drawing", "kitchen"} <= {r["type"] for r in rooms}
    assert any(r["name"] == "Guest room" and r["floor"] == 0 for r in rooms)
    assert any(r["name"] == "Dining hall" for r in rooms)
    assert body["layout"]["roof_terrace"] and body["layout"]["yards"]["back"]["depth"] >= 5
    assert body["layout"]["water"]["underground_litres"] == 5 * 2 * 150 * 2
    assert body["notices"] == []


def test_what_does_not_fit_is_explained():
    notices = " ".join(post("gulshan", 80, bedrooms=2).json()["notices"])
    assert "parking" in notices and "dining space" in notices
    assert "flat roof" in " ".join(post(roof="gable").json()["notices"])


def test_malir_limits_are_marked_unconfirmed():
    assert "confirm them with Cantonment Board Malir" in post("malir_cantt", 375).json()["notices"][0]


def test_balcony_on_one_storey_is_explained():
    body = post(storeys=1).json()
    assert body["layout"]["balconies"] == [] and any("2 storeys" in n for n in body["notices"])
