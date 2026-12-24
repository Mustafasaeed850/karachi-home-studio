"""House spec -> plot rules -> layout and cost. All lengths are in feet.

Layout axes: x runs across the plot, z runs from the street (0) to the rear, y is up.
"""
import json
from itertools import groupby, product
from math import ceil
from pathlib import Path

from areas import AREAS, rule_for, usual_width
from plan import BATHROOM, DRESSING_NEEDS, NAMES, PARKING, bands, garage_width, plan_rooms, row_depths, stairs_fit
from spec import HouseSpec

RATES = json.loads((Path(__file__).parent / "rates.json").read_text(encoding="utf-8"))

# Our own assumptions, not regulations.
MIN_WIDTH, MIN_DEPTH = 15, 20  # smallest house we can plan rooms for
MIN_SHAPED = 24  # narrowest house that can have open parts
SQFT_PER_BEDROOM = 350
BALCONY_DEPTH = 3
STEP_DEPTH = 6  # how far each floor of a stepped house sits behind the one below
TOWER_STEP = 8  # the single step above the first two floors of a stepped commercial building
SHORTEST_CAR, LONGEST_CAR = 11.2, 14  # a small hatchback and a sedan
CAR_GAP = 1.4  # wall plus space behind and in front of a parked car
WINDOW_SPACE = 2  # open space a window needs in front of it
CARPORT = 8  # shallowest canopy over the drive
WALL_WASTE = 1.04
LITRES_PER_PERSON = 150  # a day
LITRES_PER_CUBIC_FOOT = 28.32
USUAL_HEIGHT = 11.5  # the published rates are for floors up to about this high
FLAT_ROOFS = ("flat", "domed")
PANEL_KW, PANEL_WIDTH, PANEL_LENGTH = 0.585, 3.7, 8.2  # a solar panel, with the space it needs on a flat roof
SHALLOWEST_YARD = dict(pool=9, barbecue=6, play=7, patio=5, vegetables=4, fountain=6, zen=4, flowers=4, palms=4)

EXTRA_ROOMS = dict(library="a library", study="a study", prayer="a prayer room", gym="a gym", cinema="a home cinema",
                   playroom="a playroom", store="a store room")
EXTRA_NAMES = dict(library="Library", study="Study", prayer="Prayer room", gym="Gym", cinema="Home cinema", playroom="Playroom", store="Store room")

# Which entry of `interior` a room uses. Anything else follows the lounge (or the lobby).
ROOM_STYLES = {t: t for t in ("lounge", "drawing", "dining", "bedroom", "kitchen", "bathroom", "shop", "office", "lobby", "library", "prayer",
                              "gym", "cinema", "playroom", "porch")} | dict(study="library")


class RuleError(ValueError):
    """The design breaks a rule. `fix` holds spec changes that would make it work."""

    def __init__(self, message: str, fix: dict | None = None, fix_label: str = ""):
        super().__init__(message)
        self.fix, self.fix_label = fix, fix_label


def design(spec: HouseSpec) -> dict:
    layout, notices = make_layout(spec)
    return {"spec": spec.model_dump(exclude_none=True), "layout": layout, "cost": cost(spec, layout), "notices": notices}


def make_layout(spec: HouseSpec) -> tuple[dict, list[str]]:
    area, house = AREAS[spec.area], spec.use == "house"
    size, plot_w = spec.plot.area_sqyd, spec.plot.width_ft
    rule = rule_for(spec.area, spec.use, size, plot_w)
    if not rule:
        low, high = area[spec.use]["smallest"], int(area[spec.use]["rows"][-1]["upto"])
        near = low if size < low else high
        raise RuleError(f"We can plan {'house' if house else 'commercial'} plots from {low} to {high:,} sq yd in {area['name']}.",
                        {"plot": {"area_sqyd": near, "width_ft": usual_width(spec.area, spec.use, near)}}, f"Use {near:,} sq yd")
    plot_sqft = size * 9
    plot_d = plot_sqft / plot_w
    normal = usual_width(spec.area, spec.use, size)
    usual = dict(fix={"plot": {"area_sqyd": size, "width_ft": normal}}, fix_label=f"Use {normal:g} ft wide")
    if abs(plot_w - normal) < 0.01 and spec.storeys > 1:  # the width is already fine
        usual = dict(fix={"storeys": spec.storeys - 1}, fix_label=f"Use {spec.storeys - 1} storey{'s' * (spec.storeys > 2)}")

    if spec.storeys > rule["max_storeys"]:
        raise RuleError(
            f"{spec.storeys} storeys aren't allowed on {size:,.0f} sq yd in {area['name']}. The most here is {rule['max_storeys']}.",
            {"storeys": rule["max_storeys"]}, f"Use {rule['max_storeys']} storeys",
        )
    if spec.girls_rooms + spec.boys_rooms > spec.bedrooms:
        n = min(spec.girls_rooms + spec.boys_rooms, 10)
        raise RuleError("There are more girls' and boys' rooms than bedrooms.", {"bedrooms": n}, f"Use {n} bedrooms")

    mine = spec.measurements
    for side, feet in mine.space.items():
        name = "rear" if side == "back" else side
        if feet < rule[name] - 0.01:
            where = dict(front="in front", back="at the back", left="on the left side", right="on the right side")[side]
            raise RuleError(f"{area['name']} needs at least {rule[name]:g} ft of open space {where} on this plot.",
                            {"measurements": mine.model_dump() | {"space": mine.space | {side: rule[name]}}}, f"Use {rule[name]:g} ft")
        rule = rule | {name: feet}
    if mine.space:  # these are the likely reason when nothing fits
        usual = dict(fix={"measurements": mine.model_dump() | {"space": {}}}, fix_label="Use the usual open space")

    width = plot_w - rule["left"] - rule["right"]
    free_depth = plot_d - rule["front"] - rule["rear"]
    depth = min(free_depth, plot_sqft * rule["footprint"] / width) if width > 0 else 0
    if width < MIN_WIDTH or depth < MIN_DEPTH:
        raise RuleError(f"A {plot_w:g} ft wide plot of {size:,.0f} sq yd leaves a house too narrow or shallow for proper rooms.", **usual)

    rows = row_depths(depth, mine.rows)
    band = rows["front"]
    parking = spec.parking if house and bands(depth, rows)[0][0] == "front" else 0
    terrace = spec.roof_terrace and spec.roof in FLAT_ROOFS
    has_stairs = spec.storeys > 1 or terrace

    def make_floors(cuts: list[str], scale: float, stepped: bool) -> list[dict] | None:
        """The outline of every floor, or None if this shape doesn't suit the plot."""
        back = [0] * spec.storeys  # how far each floor sits behind the ground floor
        if stepped:
            back = [STEP_DEPTH * i for i in range(spec.storeys)] if house else ([0, 0] + [TOWER_STEP] * 3)[:spec.storeys]
            if not back[-1]:
                return None
        parts = open_parts(cuts, width, parking, mine.open, scale)

        ground = width * depth
        upper = min(ground, plot_sqft * rule["upper"])
        areas = [ground] + [min(upper, ground - width * b) for b in back[1:]]
        # The top floor shrinks when all the floors together pass the total floor area limit.
        if rule["far"]:
            gone = sum(w * rows[row] for row, _, w in parts)
            areas[-1] -= max(sum(areas) - spec.storeys * gone - plot_sqft * rule["far"], 0)
        depths = [a / width for a in areas]
        if has_stairs and not all(stairs_fit(d, rows) for d in depths):
            return None
        if parts and not (width >= MIN_SHAPED and all({row for row, *_ in parts} <= {place for place, *_ in bands(d, rows)} for d in depths)):
            return None

        # Spare depth goes behind the house, unless there is only a front yard. The house also moves back when the space
        # in front is too shallow for the balcony or the parked car.
        need = [rule["front"] + free_depth - depth] if house and spec.back_yard == "none" != spec.front_yard else []
        need += [BALCONY_DEPTH] if house and spec.balcony != "none" and spec.storeys > 1 and not stepped else []
        need += [SHORTEST_CAR + CAR_GAP - band] if parking else []
        front = min(max([rule["front"]] + need), rule["front"] + free_depth - depth)
        if "front" in mine.space:
            front = rule["front"]
        elif "back" in mine.space:
            front = plot_d - rule["rear"] - depth

        floors = []
        for i, d in enumerate(depths):
            z = front + depth - d
            starts = {place: start for place, start, _ in bands(d, rows)}
            floors.append(dict(x=rule["left"], y=i * mine.floor_height, z=z, width=width, depth=d, height=mine.floor_height,
                               cuts=[dict(row=row, x=rule["left"] + x, z=z + starts[row], width=w, depth=rows[row]) for row, x, w in parts]))
        return floors

    beds = spec.bedrooms + spec.guest_room if house else 0
    extra = spec.extra_rooms if house else []
    wanted = {name for name, on in (("dining", spec.dining_room), ("upper_kitchen", house and spec.upper_kitchen)) if on}
    # The shape as asked for, then with smaller open parts, then with fewer of them, and last a plain rectangle.
    outer = [c for c in spec.cuts if not c.startswith("middle")]
    shapes = [(cuts, scale) for cuts, scales in ((spec.cuts, (1, 0.8, 0.6)), (outer, (1, 0.7))) for scale in scales if cuts] + [([], 1)]
    baths = dict.fromkeys([mine.bathroom, (mine.bathroom + BATHROOM) / 2, BATHROOM])
    for (cuts, scale), stepped, bath in product(shapes, [True, False] if spec.stepped else [False], baths):
        rooms, floors = [], make_floors(cuts, scale, stepped)
        if not floors:
            continue
        wants = set(wanted)
        if floors[0]["z"] + band - CAR_GAP >= SHORTEST_CAR - 1e-6:
            wants |= {kind for kind, cars in PARKING.items() if cars <= parking}
        covered = sum(built(f) for f in floors)
        plan = dict(floors=floors, depths=rows, use=spec.use, wants=wants, has_stairs=has_stairs, bath=bath, door=spec.door_position,
                    walk_in=lambda name: spec.look("bathroom", name)["closet"] == "walk_in")
        # Extra rooms can take over spare rooms. Without those they need a place of their own.
        for slots in range(beds, beds + len(extra) + 1):
            rooms, doors, most = plan_rooms(beds=slots, **plan)
            most = min(most, int(covered // SQFT_PER_BEDROOM))
            if slots > most:
                rooms = []
            if rooms and slots - beds + sum(r["type"] == "study" for r in rooms) >= len(extra):
                break
        if rooms:
            break
    if not floors:
        raise RuleError(f"The stairs don't fit when the plot is {plot_w:g} ft wide.", **usual)
    if house and slots > most:
        others = ["a guest room"] * spec.guest_room + [EXTRA_ROOMS[name] for name in extra]
        asked = " with " + " and ".join(filter(None, [", ".join(others[:-1]), others[-1]])) if others else ""
        n = max(most - len(others), 1)
        girls = min(spec.girls_rooms, n)
        fix = {"bedrooms": n, "girls_rooms": girls, "boys_rooms": min(spec.boys_rooms, n - girls)}
        if most <= len(others):
            fix |= {"guest_room": False, "extra_rooms": []}
        raise RuleError(
            f"{spec.bedrooms} bedroom{'s' * (spec.bedrooms != 1)}{asked} won't fit in {covered:,.0f} sq ft. The most here is {n}"
            f"{asked if most > len(others) else ' with no extra rooms' if others else ''}. You can also add a storey or choose a bigger plot.",
            fix, f"Use {n} bedroom{'s' * (n != 1)}",
        )
    if not rooms:
        raise RuleError(f"A plot {plot_w:g} ft wide doesn't leave space for a workable plan.", **usual)
    front, top, ground = floors[0]["z"], built(floors[-1]), built(floors[0])

    closed = spec.garage_door != "open" and band >= SHORTEST_CAR + 2
    name_rooms(spec, rooms)
    if mine.rooms:
        # Rooms keep their names and order, so plan again with your own widths.
        places = {f"{r['floor']} {r['name']}": r["place"] for r in rooms if "place" in r}
        own = {places[name]: feet for name, feet in mine.rooms.items() if name in places}
        rooms, doors, _ = plan_rooms(beds=slots, own=own, **plan)
        name_rooms(spec, rooms)
    for thing in rooms + doors:  # from here on, everything uses plot positions
        thing["x"] += floors[thing["floor"]]["x"]
        thing["z"] += floors[thing["floor"]]["z"]
    for room in rooms:
        room.pop("place", None)
        if room.get("stairs"):
            room["stairs"]["x"] += floors[room["floor"]]["x"]
            room["stairs"]["z"] += floors[room["floor"]]["z"]
        if room["type"] in PARKING:
            cars = PARKING[room["type"]]
            room |= dict(type="porch", cars=cars, closed=closed, car_length=min(LONGEST_CAR, band - 2 if closed else front + band - CAR_GAP),
                         name="Garage" if closed and cars == 1 else NAMES[room["type"]])
        room.setdefault("style", ROOM_STYLES.get(room["type"], "lounge" if house else "lobby"))

    house_end = front + depth
    walls = outside_walls(rooms)
    balconies = []
    reach = min(BALCONY_DEPTH, front)
    if house and spec.balcony != "none" and not stepped and reach >= 1:
        for f in range(1, spec.storeys if spec.balcony == "full" else min(spec.storeys, 2)):
            facing = [r for r in rooms if r["floor"] == f and on(r["z"], front) and r["type"] != "bathroom"]
            if spec.balcony == "room":
                facing = sorted(facing, key=lambda r: -r["width"])[:1]
            for room in facing:
                room["balcony"] = True
            if spec.balcony == "full":  # one along each stretch of the front
                facing = [w for w in join_walls([w for r in rooms if r["floor"] == f for w in walls[r["id"]]]) if w[0] == "front" and on(w[1], front)]
                spans = [(start, end) for *_, start, end in facing]
            else:
                spans = [(r["x"], r["x"] + r["width"]) for r in facing]
            balconies += [dict(floor=f, x=a, y=f * mine.floor_height, z=front - reach, width=b - a, depth=reach) for a, b in spans]
    openings = room_openings(spec, rule, floors, rooms, walls, plot_d - house_end)

    notices = []
    if area.get("unconfirmed"):
        notices.append(area["unconfirmed"])
    if not house and area[spec.use]["note"]:
        notices.append(area[spec.use]["note"])
    if not house and spec.storeys > 3:
        notices.append("A building this tall will probably need a lift. None is drawn, and the rates may not cover one.")

    # The shape
    if set(cuts) != set(spec.cuts):
        notices.append("This shape doesn't fit the plan, so a simpler one is drawn. A wider or deeper plot, or fewer rooms, would make space.")
    for part, feet in mine.open.items():
        got = {c["row"]: c["width"] for c in floors[0]["cuts"]}.get(part.split("_")[0])
        alone = sum(c.startswith(part.split("_")[0]) for c in cuts) == 1
        if part in cuts and alone and abs(got - feet) > 0.1:
            notices.append(f"The open part at the {part.replace('_', ' ')} is {got:.1f} ft wide instead of {feet:g}, because the rooms beside it need the space.")
    if spec.stepped and not stepped:
        notices.append(f"A stepped shape needs at least {2 if house else 3} storeys and a deeper plot, so the floors are drawn in line.")

    # Cars
    cars = next((r["cars"] for r in rooms if r["type"] == "porch"), 0)
    if house and spec.parking and not cars:
        notices.append("Covered parking doesn't fit this plan. A wider plot or fewer ground floor bedrooms would make space.")
    elif house and cars < spec.parking:
        notices.append(f"There's space for {cars} of the {spec.parking} cars. Each one needs 8.5 ft of width, so a wider plot would fit more.")
    if cars and spec.garage_door != "open" and not closed:
        notices.append(f"A garage door needs parking at least {SHORTEST_CAR + 2:.0f} ft deep. Here it's {band:.0f} ft, so it stays open.")
    carport = None
    if house and spec.carport != "none":
        porch = next((r for r in rooms if r["type"] == "porch"), None)
        if front >= CARPORT:
            wide = porch["width"] if porch else min(10, width / 2)
            at = porch["x"] if porch else rule["left"] + (width - wide if spec.door_position == "left" else 0)
            carport = dict(x=at, z=0.8, width=wide, depth=min(front - 1, 17))
        else:
            notices.append(f"A canopy over the drive needs at least {CARPORT} ft of open space in front, so it isn't drawn.")

    # Rooms
    types = {r["type"] for r in rooms}
    if house and spec.dining_room and "dining" not in types and not any(r.get("dining") for r in rooms):
        lounge = next(r for r in rooms if r["type"] == "lounge")
        if lounge["width"] >= 28 and lounge["depth"] >= 11:
            lounge |= dict(name="Lounge and dining", dining_corner=True)
        else:
            notices.append("A dining space doesn't fit this plan. A wider plot would make space.")
    if house and spec.upper_kitchen:
        if spec.storeys == 1:
            notices.append("An upper floor kitchen needs at least 2 storeys, so it isn't drawn.")
        elif not any(r["type"] == "kitchen" and r["floor"] == 1 for r in rooms):
            notices.append("The upper floor kitchen opens into the family lounge, because the bedrooms leave no space for a separate room.")
    if bath < mine.bathroom - 0.01:
        notices.append(f"Bathrooms are {bath:g} ft wide instead of {mine.bathroom:g}, because the bedrooms need the space.")
    attached = {id for d in doors if d["axis"] == "z" for id in d["rooms"]}
    if any(r["type"] == "bathroom" and r["id"] in attached and "dressing" not in r
           and spec.look("bathroom", f"{r['floor']} {r['name']}")["closet"] == "walk_in" for r in rooms):
        notices.append(f"A walk-in closet needs a bathroom at least {DRESSING_NEEDS} ft long, so a wardrobe is drawn instead.")
    if mine.floor_height > USUAL_HEIGHT:
        notices.append(f"The rates are for floors up to about {USUAL_HEIGHT:g} ft high. Floors of {mine.floor_height:g} ft cost more than shown.")
    actual = {f"{r['floor']} {r['name']}": r["width"] for r in rooms}
    for name, feet in mine.rooms.items():
        if abs(actual.get(name, feet) - feet) > 0.1:
            notices.append(f"{name.split(' ', 1)[1]} is {actual[name]:.1f} ft wide instead of {feet:g}, because the rooms beside it need the space.")
    found = {r["row"]: r["depth"] for r in rooms if r["floor"] == 0}
    for row, feet in mine.rows.items():
        if abs(found.get(row, feet) - feet) > 0.1:
            where = dict(front="front rooms are", lounge="first lounge is", middle="middle rooms are", hall="second lounge is", rear="rear rooms are")[row]
            notices.append(f"The {where} {found[row]:.1f} ft deep instead of {feet:g}, because the other rooms need the space.")
    if spec.roof_terrace and not terrace:
        notices.append("A roof terrace needs a flat roof, so it isn't drawn.")
    if house and spec.balcony != "none" and not balconies and not stepped:
        notices.append("A balcony needs at least 2 storeys, so it isn't drawn." if spec.storeys == 1
                       else "There's no open space in front for a balcony on this plot, so it isn't drawn.")
    if house and spec.storeys == 3 and area["third_storey"]:
        notices.append(area["third_storey"])
    if rule["far"] and abs(covered - plot_sqft * rule["far"]) < 0.5 and floors[-1]["depth"] < depth - 0.1:
        notices.append(f"The top floor is smaller ({top:,.0f} sq ft) to stay inside the total floor area limit.")
    lit = {o["room"] for o in openings}
    dark = [r["name"] for r in rooms if r["type"] == "bedroom" and r["id"] not in lit]
    if dark:
        notices.append(f"{' and '.join(dark)} would need a light duct, because no outside wall is free for a window.")

    yards = dict(front=dict(z=0, depth=front, style=spec.front_yard), back=dict(z=house_end, depth=plot_d - house_end, style=spec.back_yard))
    for side, yard in yards.items():
        needs = SHALLOWEST_YARD.get(yard["style"], 0)
        if house and yard["depth"] < needs:
            what = dict(pool="A pool", barbecue="A barbecue area", play="A play area", patio="A patio", vegetables="A vegetable garden",
                        fountain="A fountain", zen="A zen garden", flowers="A flower garden", palms="A palm garden")[yard["style"]]
            notices.append(f"{what} needs a {side} yard at least {needs} ft deep. Here it's {yard['depth']:.1f} ft, so it's paved.")
            yard["style"] = "paved"

    top_floor = floors[-1]
    stairs = next((r["stairs"] for r in rooms if r["floor"] == spec.storeys - 1 and r.get("stairs")), None)
    roof = None
    if terrace:
        roof = dict(x=top_floor["x"], y=top_floor["y"] + mine.floor_height, z=top_floor["z"],
                    width=width, depth=top_floor["depth"], cuts=top_floor["cuts"], stairs=stairs)
    washing = geyser = None
    if house and spec.washing_area:
        washing = washing_spot(plot_w, plot_d, rule, floors[0], roof)
        if not washing:
            notices.append("A washing area needs a back yard at least 4 ft deep or a roof terrace, so it isn't drawn.")
    if house and spec.geyser != "none":
        geyser = geyser_spot(spec, plot_w, plot_d, floors, rooms, walls, openings, stairs)
        if not geyser:
            notices.append("There's no free outside wall or flat roof for the geyser, so it isn't drawn.")
    solar = None
    if spec.solar.kw:
        solar = solar_panels(spec, top_floor, stairs, terrace, washing, geyser)
        if solar["count"] < solar["wanted"]:
            notices.append(f"There's space for {solar['count']} of the {solar['wanted']} solar panels, about {solar['count'] * PANEL_KW:.1f} kW.")

    return dict(
        roof_terrace=roof, yards=yards if house else None, washing=washing, geyser=geyser, solar=solar, carport=carport,
        water=water(beds) if house else None,
        plot=dict(width=plot_w, depth=plot_d, front=rule["front"], rear=rule["rear"], left=rule["left"], right=rule["right"]),
        floors=floors, rooms=rooms, doors=doors, openings=openings, balconies=balconies,
        ground_sqft=ground, covered_sqft=covered,
    ), notices


def open_parts(cuts: list[str], width: float, parking: int, own: dict, scale: float) -> list[tuple[str, float, float]]:
    """The open parts of each row, as (row, start, width). Two parts side by side become one."""
    found = []
    for row in ("front", "middle", "rear"):
        sides = [side for side in ("left", "middle", "right") if f"{row}_{side}" in cuts]
        if not sides:
            continue
        cars = garage_width(parking, width - 13) if row == "front" else 0
        keep = max(cars + 5, 14.5 if row == "front" else 12)  # the garage and the entrance, or the kitchen
        if sides == ["left", "right"]:
            usual = {side: max(4.5, min(width * 0.22, (width - keep) / 2)) for side in sides}
        elif sides == ["middle"]:
            usual = dict(middle=max(8, width * 0.2))
            keep = max(keep, garage_width(parking, width - usual["middle"] - 10) + 9.5) if row == "front" else 19.5
        elif len(sides) == 2:
            usual = {side: min(width * 0.52, width - keep) / 2 for side in sides}
        else:
            usual = {sides[0]: max(8, min(width * 0.36, width - keep))}
        least = 6 if row == "front" and sides == ["middle"] else 3  # the front door is in this court
        sizes = {side: max(own.get(f"{row}_{side}", size) * scale, least) for side, size in usual.items()}
        shrink = min((width - keep) / sum(sizes.values()), 1)
        sizes = {side: size * shrink for side, size in sizes.items()}
        if sides == ["middle"]:
            size, cars = sizes["middle"], garage_width(parking, width - sizes["middle"] - 9.5) if row == "front" else 0
            found.append((row, max((width - size) / 2, cars), size))
            continue
        together = "middle" in sizes
        if "left" in sizes:
            found.append((row, 0, sum(sizes.values()) if together else sizes["left"]))
        if "right" in sizes:
            size = sum(sizes.values()) if together else sizes["right"]
            found.append((row, width - size, size))
    return found


def on(a: float, b: float) -> bool:
    return abs(a - b) < 1e-6


def built(floor: dict) -> float:
    """Floor area without the open parts."""
    return floor["width"] * floor["depth"] - sum(c["width"] * c["depth"] for c in floor["cuts"])


def name_rooms(spec: HouseSpec, rooms: list[dict]) -> None:
    """The first bedroom is for guests, the last ones are the boys' and girls' rooms. Spare rooms take the extra rooms you
    asked for. Any that are left become a study or a prayer room."""
    if spec.use == "commercial":
        return
    left = [r for r in rooms if r["type"] == "bedroom"]
    spare = [r for r in rooms if r["type"] == "study"]
    if spec.guest_room:
        left.pop(0).update(name="Guest room", style="guest")
    for kind in spec.extra_rooms:
        (spare or left).pop().update(type=kind, name=EXTRA_NAMES[kind])
    for room in spare[1::2]:
        room.update(type="prayer", name="Prayer room")
    for name, count, style in (("Boys' room", spec.boys_rooms, "boys"), ("Girls' room", spec.girls_rooms, "girls")):
        for n in range(count, 0, -1):
            left.pop().update(name=f"{name} {n}" if count > 1 else name, style=style)
    for n, room in enumerate(left, 1):
        room["name"] = f"Bedroom {n}"
    seen = {}
    for room in rooms:  # two studies on one floor need different names
        n = seen[room["floor"], room["name"]] = seen.get((room["floor"], room["name"]), 0) + 1
        if n > 1:
            room["name"] += f" {n}"


def outside_walls(rooms: list[dict]) -> dict[str, list[tuple[str, float, float, float]]]:
    """For every room, the stretches of wall with no room behind them, as (face, position, start, end). `face` is the way
    the wall looks: front, rear, left or right."""
    found = {}
    for _, here in groupby(rooms, key=lambda r: r["floor"]):
        boxes = [(r["id"], r["x"], r["x"] + r["width"], r["z"], r["z"] + r["depth"]) for r in here]
        for id, x0, x1, z0, z1 in boxes:
            found[id] = []
            for face, at, start, end, behind in (
                ("rear", z1, x0, x1, [(a, b) for _, a, b, z, _ in boxes if abs(z - z1) < 1e-6]),
                ("front", z0, x0, x1, [(a, b) for _, a, b, _, z in boxes if abs(z - z0) < 1e-6]),
                ("left", x0, z0, z1, [(a, b) for _, _, x, a, b in boxes if abs(x - x0) < 1e-6]),
                ("right", x1, z0, z1, [(a, b) for _, x, _, a, b in boxes if abs(x - x1) < 1e-6]),
            ):
                for a, b in sorted(behind) + [(end, end)]:
                    if min(a, end) - start > 0.01:
                        found[id].append((face, at, start, min(a, end)))
                    start = max(start, b)
    return found


def join_walls(walls: list[tuple]) -> list[tuple]:
    """Joins stretches that continue each other."""
    found = []
    for face, at, start, end in sorted(walls, key=lambda w: (w[0], round(w[1], 4), w[2])):
        if found and found[-1][0] == face and on(found[-1][1], at) and on(found[-1][3], start):
            found[-1] = (face, at, found[-1][2], end)
        else:
            found.append((face, at, start, end))
    return found


def room_openings(spec: HouseSpec, rule: dict, floors: list[dict], rooms: list[dict], walls: dict, back_space: float) -> list[dict]:
    """Outside doors and windows. `at` is the line of the wall, `u` where the opening starts along it and `v` its height
    above the floor. Walls on the plot boundary, or close to it, get no windows, because the neighbour can build against them."""
    found = []
    # Without an entrance room, the front door goes in the lounge's widest front wall.
    fronts = [w for r in rooms if r["floor"] == 0 and r["row"] == "lounge" for w in walls[r["id"]] if w[0] == "front"]
    front_door = max(fronts, key=lambda w: w[3] - w[2]) if fronts and not any(r["type"] == "entrance" for r in rooms) else None

    for room in rooms:
        floor, kind = floors[room["floor"]], room["type"]
        left, right, end_z = floor["x"], floor["x"] + floor["width"], floor["z"] + floor["depth"]
        widest = max((r["width"] for r in rooms if r["floor"] == room["floor"] and on(r["z"], floor["z"]) and r["type"] != "bathroom"), default=0)
        set_back = room["floor"] > 0 and floor["depth"] < floors[room["floor"] - 1]["depth"] - 1
        mine = []

        def add(kind, u, v, width, height):
            mine.append(dict(floor=room["floor"], room=room["id"], face=face, at=at, kind=kind, u=u, v=v, width=width, height=height))

        def windows(start, end):
            w, h = spec.measurements.window_width, spec.measurements.window_height
            if kind == "bathroom":
                w, h = 2, 2
            if kind == "kitchen":
                h = min(h, 4)  # above the worktop
            w = min(w, end - start - 1.5)
            if w < 2:
                return
            count = 1 if kind == "bathroom" else max(1, int((end - start) // (w + 3)))
            for n in range(count):
                add("window", start + (n + 0.5) * (end - start) / count - w / 2, 7.5 - h, w, h)

        for wall in walls[room["id"]]:
            face, at, start, end = wall
            if face == "left" and on(at, left) and rule["left"] < WINDOW_SPACE or face == "right" and on(at, right) and rule["right"] < WINDOW_SPACE \
                    or face == "rear" and on(at, end_z) and back_space < WINDOW_SPACE:
                continue
            street = face == "front" and on(at, floor["z"])
            if stairs := room.get("stairs"):  # nothing goes behind the stairs
                s0, s1 = stairs["x"], stairs["x"] + stairs["width"]
                if face in ("front", "rear") and (face == "rear" or stairs["z"] - at < 3):
                    start, end = (max(start, s1 + 0.3), end) if stairs["side"] == "left" else (start, min(end, s0 - 0.3))
                elif face == stairs["side"] and (on(at, s0) or on(at, s1)):
                    end = min(end, stairs["z"] - 0.3)

            long, middle = end - start, (start + end) / 2
            if kind == "porch":
                if street:
                    add("garage_door" if room["closed"] else "gate", start + 0.6, 0, long - 1.2, 7.8 if room["closed"] else 8.6)
            elif kind == "shop" and street:
                add("shopfront", start + 0.7, 0, long - 1.4, 8.4)
            elif kind == "entrance" and street:
                add("door", middle - 2, 0, 4, 7.5)
            elif room["floor"] == 0 and wall == front_door:
                u = {"left": start + 1.5, "middle": middle - 2, "right": end - 5.5}[spec.door_position if street else "middle"]
                add("door", u, 0, 4, 7.5)
                windows(start, u - 0.5)
                windows(u + 4.5, end)
            elif kind in ("kitchen", "bathroom") and mine:  # one wall is enough, and the cabinets need the others
                continue
            elif kind == "kitchen" and face == "rear" and room["floor"] == 0 and back_space >= 3 and on(at, end_z):
                add("back_door", start + 0.8, 0, 2.8, 7)
                windows(start + 3.8, end)
            elif long >= 5 and (street and (room.get("balcony") or set_back and room["width"] == widest and kind != "bathroom")
                                or not street and room["floor"] == 0 and kind in ("lounge", "lobby") and face in ("front", "rear")):
                w = min(6, long - 2)
                add("glass_door", middle - w / 2, 0, w, 7.5)
            else:
                windows(start, end)
        found += mine
    return found


def washing_spot(plot_w: float, plot_d: float, rule: dict, ground: dict, roof: dict | None) -> dict | None:
    """Space to wash and hang clothes: behind the house, on the roof, or in a wide side passage."""
    house_end = ground["z"] + ground["depth"]
    if plot_d - house_end >= 4:
        w, d = min(9, plot_w - 3), min(plot_d - house_end - 1.2, 6)
        return dict(place="back", x=plot_w - 1 - w, y=0, z=plot_d - 0.7 - d, width=w, depth=d)
    if roof and roof["depth"] >= 21 and not any(c["row"] == "rear" for c in roof["cuts"]):
        x = roof["x"] + 1 if roof["stairs"]["side"] == "right" else roof["x"] + roof["width"] - 10
        return dict(place="roof", x=x, y=roof["y"], z=roof["z"] + roof["depth"] - 7, width=9, depth=6)
    if rule["right"] >= 5:
        return dict(place="side", x=plot_w - rule["right"] + 0.3, y=0, z=house_end - 14, width=rule["right"] - 1, depth=9)
    return None


def geyser_spot(spec, plot_w: float, plot_d: float, floors: list[dict], rooms: list[dict], walls: dict, openings: list[dict],
                stairs: dict | None) -> dict | None:
    """A solar geyser goes on the flat roof. A gas one goes beside a stretch of outside wall without windows, or on the roof."""
    ground, top, size = floors[0], floors[-1], 2.6
    roof = None
    if spec.roof in FLAT_ROOFS:
        away = -1 if stairs and stairs["side"] == "right" else 1  # beside the stairs, or where they would be
        x = (stairs["x"] + stairs["width"] / 2 if stairs else top["x"] + 3) + away * 5.2
        z = stairs["z"] + stairs["depth"] - 3 if stairs else top["z"] + top["depth"] - 3
        roof = dict(place="roof", face="rear", y=top["y"] + top["height"], x=x, z=min(z, top["z"] + top["depth"] - 3))
    if spec.geyser == "solar" and roof:
        return roof
    edges = (("rear", ground["z"] + ground["depth"], plot_d - ground["z"] - ground["depth"]),
             ("right", ground["x"] + ground["width"], plot_w - ground["x"] - ground["width"]), ("left", ground["x"], ground["x"]))
    for face, at, free in edges:
        if free < size:
            continue
        for room in rooms:
            if room["floor"] or room["type"] == "porch":
                continue
            for start, end in ((a, b) for f, line, a, b in walls[room["id"]] if f == face and on(line, at)):
                taken = sorted((o["u"], o["u"] + o["width"]) for o in openings if o["room"] == room["id"] and o["face"] == face and on(o["at"], at))
                for (_, a), (b, _) in reversed(list(zip([(0, start)] + taken, taken + [(end, 0)]))):
                    if b - a >= size:
                        x, z = (b - size / 2, at) if face == "rear" else (at, b - size / 2)
                        return dict(place="wall", face=face, x=x, y=0, z=z)
    return roof


def solar_panels(spec: HouseSpec, top: dict, stairs: dict | None, terrace: bool, washing: dict | None, geyser: dict | None) -> dict:
    """How many panels fit and where. Panels look south. On a sloped roof the web page lays them on the slope."""
    wanted = ceil(spec.solar.kw / PANEL_KW)
    # x runs left to right as seen from the street, so south is behind the house when the front looks north.
    south = dict(south="front", north="rear", east="left", west="right")[spec.facing]
    raised = terrace or spec.solar.mount == "raised"
    if spec.roof not in FLAT_ROOFS:
        return dict(wanted=wanted, count=min(wanted, int(built(top) * 0.3 / (PANEL_WIDTH * PANEL_LENGTH))), south=south, raised=False, spots=None)

    w, d = (PANEL_WIDTH, PANEL_LENGTH) if south in ("front", "rear") else (PANEL_LENGTH, PANEL_WIDTH)
    kept = [(c["x"] - 1, c["z"] - 1, c["x"] + c["width"] + 1, c["z"] + c["depth"] + 1) for c in top["cuts"]]
    if stairs:  # the stair room, or the water tank that stands in its place
        kept.append((stairs["x"] - 1.5, stairs["z"] - 4 * terrace, stairs["x"] + stairs["width"] + 1.5, stairs["z"] + stairs["depth"] + 1))
    else:
        kept.append((top["x"], top["z"] + top["depth"] - 9, top["x"] + 9, top["z"] + top["depth"]))
    if geyser and geyser["place"] == "roof":
        kept.append((geyser["x"] - 3.5, geyser["z"] - 4, geyser["x"] + 3.5, geyser["z"] + 4))
    if washing and washing["place"] == "roof" and not raised:
        kept.append((washing["x"], washing["z"], washing["x"] + washing["width"], washing["z"] + washing["depth"]))
    x0, x1, z0, z1 = top["x"] + 1.5, top["x"] + top["width"] - 1.5, top["z"] + 1.5, top["z"] + top["depth"] - 1.5
    spots = []
    for j in range(int((z1 - z0) // d)):  # start at the back, so the panels hide behind the front of the roof
        for i in range(int((x1 - x0) // w)):
            x, z = x1 - (i + 1) * w, z1 - (j + 1) * d
            if not any(x < c and a < x + w and z < e and b < z + d for a, b, c, e in kept):
                spots.append(dict(x=x + w / 2, z=z + d / 2))
    return dict(wanted=wanted, count=min(wanted, len(spots)), south=south, raised=raised, spots=spots[:wanted])


def water(beds: int) -> dict:
    """Tank sizes: two people to a bedroom, two days of water underground and one day on the roof."""
    daily = beds * 2 * LITRES_PER_PERSON
    return dict(people=beds * 2, underground_litres=daily * 2, roof_litres=daily, roof_cubic_ft=daily / LITRES_PER_CUBIC_FOOT)


def cost(spec: HouseSpec, layout: dict) -> dict:
    area = layout["covered_sqft"]
    floors = floor_prices(spec, layout["rooms"])
    if spec.use == "commercial":
        rates = RATES["commercial"]
        return dict(total=[area * r for r in rates["finishes"][spec.finish]], grey=None, finishing=None, materials=[], floors=floors,
                    as_of=rates["as_of"], sources=rates["sources"])
    materials, more = building_materials(spec, layout)
    rate = RATES["finishes"][spec.finish]
    grey = [area * r + more for r in rate["grey"]]
    finishing = [area * r for r in rate["finishing"]]
    return dict(
        total=[grey[0] + finishing[0], grey[1] + finishing[1]], grey=grey, finishing=finishing, materials=materials, materials_change=round(more),
        floors=floors, as_of=RATES["as_of"], materials_as_of=RATES["materials_as_of"], sources=RATES["sources"],
        material_sources=RATES["cement"]["sources"] + RATES["walls"]["sources"],
    )


def building_materials(spec: HouseSpec, layout: dict) -> tuple[list[dict], float]:
    """The main materials, and how much your choices change the cost compared with ordinary cement and solid blocks."""
    area, rooms = layout["covered_sqft"], layout["rooms"]
    outer = sum(end - start for walls in outside_walls(rooms).values() for *_, start, end in walls)
    inner = (sum(2 * (r["width"] + r["depth"]) for r in rooms) - outer) / 2  # each inner wall is shared by two rooms
    height = spec.measurements.floor_height
    faces = dict(outer=outer * height - sum(o["width"] * o["height"] for o in layout["openings"]),
                 inner=inner * height - sum(d["width"] * d["height"] for d in layout["doors"]))

    def walls(kind):
        wall = RATES["walls"][kind]
        return sum(wall[side] * face for side, face in faces.items()) * WALL_WASTE, wall["price"]

    found, more = [], 0
    cement = RATES["cement"]
    for use, share in cement["uses"].items():
        kind, bags = getattr(spec.materials, use), cement["bags_per_sqft"] * share * area
        found.append(dict(name=use, kind=kind, unit="bags", quantity=round(bags), cost=round(bags * cement["prices"][kind])))
        more += bags * (cement["prices"][kind] - cement["prices"]["opc"])
    kind = spec.materials.walls
    pieces, price = walls(kind)
    found.append(dict(name="walls", kind=kind, unit=RATES["walls"][kind]["unit"], quantity=round(pieces), cost=price and round(pieces * price)))
    if price:
        usual, usual_price = walls("solid_block")
        more += pieces * price - usual * usual_price
    for m in RATES["materials"]:
        found.append(dict(name=m["name"], unit=m["unit"], quantity=round(m["per_sqft"] * area), cost=round(m["per_sqft"] * area * m["price"])))
    return found, more


def floor_prices(spec: HouseSpec, rooms: list[dict]) -> dict:
    """The floors you chose, with what they cost to lay. This is already part of the finishing cost."""
    areas = {}
    for room in rooms:
        kind = spec.look(room["style"], f"{room['floor']} {room['name']}")["floor"]
        areas[kind] = areas.get(kind, 0) + room["width"] * room["depth"]
    prices = RATES["floors"]["prices"]
    return dict(
        items=[dict(kind=kind, area=round(area), cost=[round(area * p) for p in prices[kind][:2]] if kind in prices else None,
                    source=prices[kind][2] if kind in prices else None) for kind, area in sorted(areas.items(), key=lambda item: -item[1])],
        as_of=RATES["floors"]["as_of"], sources=RATES["floors"]["sources"])
