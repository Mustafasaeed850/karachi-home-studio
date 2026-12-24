"""Divides each floor into rooms.

A floor is cut into bands from the street to the rear. Bands of rooms alternate with lounges, so every room opens
onto a lounge. The rearmost lounge holds the stairs, at the same place on every floor. Lounges run the full width.
A band of rooms can have open parts, such as an open corner or a courtyard, with rooms beside them.
Room positions are measured from the floor's own front left corner.
"""
from dataclasses import dataclass

STAIR_WIDTH, STAIR_DEPTH = 6, 10
SHALLOWEST_ROOM, SHALLOWEST_LOUNGE = 9.5, 10.2
DOOR, ARCH = 2.8, 3.6
BATHROOM = 5  # usual and smallest width
DRESSING, DRESSING_NEEDS = 6.4, 12  # depth of a walk-in closet, and of a bathroom that can hold one
LOUNGES = ("lounge", "hall")

FIXED = {"entrance": 5, "passage": 5}
SHARE = {"bedroom": 1, "kitchen": 0.8, "drawing": 1.2, "dining": 1, "study": 1, "porch": 0.9, "garage": 1.2,
         "garage_3": 1.7, "garage_4": 2.2, "shop": 1, "office": 1, "store": 1}
MINIMUM = {"bedroom": 9.5, "kitchen": 8, "drawing": 10, "dining": 9.5, "study": 9.5, "porch": 9.5, "garage": 17,
           "garage_3": 25.5, "garage_4": 34, "shop": 9.5, "office": 9.5, "store": 5, "bathroom": BATHROOM} | FIXED
NAMES = {
    "porch": "Car porch", "garage": "Two-car garage", "garage_3": "Three-car garage", "garage_4": "Four-car garage", "store": "Store room",
    "kitchen": "Kitchen", "drawing": "Drawing room", "dining": "Dining room", "study": "Study",
    "entrance": "Entrance", "passage": "Passage",
}
PARKING = {"porch": 1, "garage": 2, "garage_3": 3, "garage_4": 4}  # cars side by side


@dataclass
class Row:
    """A stretch of rooms, with outside walls or open parts at both ends."""
    place: str  # front, middle or rear
    x: float
    z: float
    width: float
    depth: float
    ground: bool
    count: int  # how many bands of this floor have rooms
    split: bool  # there's another stretch in the same band
    host: bool  # the wider one, which gets the garage, the entrance, the kitchen or the passage
    by_stairs: bool  # opens onto the lounge with the stairs
    centre: float  # the middle of the building


def band_depth(depth: float) -> float:
    """Depth of a band of rooms, chosen from the ground floor and kept on every floor."""
    if depth >= 58:
        return min(max(depth * 0.21, 13.2 if depth >= 60.5 else 12), 16)  # 13.2 ft can hold a closed garage
    if depth >= 31:
        return min(max(depth / 3, 10), 17)
    return max(depth * 0.42, 9.5)


def bands(depth: float, rows: dict) -> list[tuple[str, float, float]]:
    """(place, start, depth) from front to rear. `rows` holds the depths that are the same on every floor: the front, middle
    and rear rooms and the rear lounge, which is 0 when the ground floor has only one lounge."""
    front, middle, hall, rear = rows["front"], rows["middle"], rows["hall"], rows["rear"]
    first = depth - front - middle - hall - rear
    if hall and first >= SHALLOWEST_LOUNGE - 1e-6:
        order = [("front", front), ("lounge", first), ("middle", middle), ("hall", hall), ("rear", rear)]
    elif depth - front - rear >= SHALLOWEST_LOUNGE - 1e-6:
        order = [("front", front), ("lounge", depth - front - rear), ("rear", rear)]
    else:
        order = [("lounge", depth - rear), ("rear", rear)]
    found, start = [], 0
    for place, size in order:
        found.append((place, start, size))
        start += size
    return found


def fit(sizes: list[float], lowest: list[float], total: float, own: dict[int, float], stiff: tuple = ()) -> list[float]:
    """Sizes that add up to `total`. `own` maps positions to your own sizes, oldest first. The other positions make space
    for them, down to their lowest size. `stiff` positions only change when nothing else can."""
    found = [max(own.get(i, size), low) for i, (size, low) in enumerate(zip(sizes, lowest))]
    chosen = [i for i in own if i < len(sizes)]
    free = [i for i in range(len(sizes)) if i not in chosen and i not in stiff]
    for group in [free, *([i] for i in chosen[:-1]), [i for i in stiff if i not in chosen], chosen[-1:]]:
        spare = total - sum(found)
        weights = [found[i] if spare > 0 else found[i] - lowest[i] for i in group]
        if abs(spare) < 1e-9 or sum(weights) <= 0:
            continue
        spare = max(spare, -sum(weights)) if spare < 0 else spare
        for i, weight in zip(group, weights):
            found[i] += spare * weight / sum(weights)
    return found


def row_depths(depth: float, own: dict[str, float]) -> dict:
    """Depths of the rows of rooms, worked out on the ground floor and kept on every floor, so walls and stairs line up."""
    rooms = band_depth(depth)
    spare = depth - 3 * rooms
    usual = dict(front=rooms, middle=rooms, rear=rooms, hall=spare / 2 if spare >= 2 * SHALLOWEST_LOUNGE + 0.2 else 0)
    layout = bands(depth, usual)
    names = [place for place, *_ in layout]
    lowest = [SHALLOWEST_LOUNGE + 0.1 if place in LOUNGES else SHALLOWEST_ROOM for place in names]
    found = fit([d for *_, d in layout], lowest, depth, {names.index(n): d for n, d in own.items() if n in names})
    return usual | {name: d for name, d in zip(names, found) if name != "lounge"}


def stairs_fit(depth: float, rows: dict) -> bool:
    return bands(depth, rows)[-2][2] >= STAIR_DEPTH


def garage_width(cars: int, space: float) -> float:
    """Width needed by the largest garage, for up to this many cars, that fits the space."""
    return max((MINIMUM[kind] for kind, n in PARKING.items() if n <= cars and MINIMUM[kind] <= space), default=0)


def rows_of(floor: dict, depths: dict, ground: bool, has_stairs: bool) -> tuple[dict[str, Row], list]:
    """The stretches of rooms by name, and the lounges as (place, z, depth)."""
    order = bands(floor["depth"], depths)
    lounges = [band for band in order if band[0] in LOUNGES]
    rows = {}
    for place, z, d in order:
        if place in LOUNGES:
            continue
        start, free = 0, []
        for x, width in sorted((c["x"] - floor["x"], c["width"]) for c in floor["cuts"] if c["row"] == place) + [(floor["width"], 0)]:
            if x - start > 0.01:
                free.append((start, x - start))
            start = x + width
        widest = max(free, key=lambda stretch: round(stretch[1], 3))
        for name, (x, width) in zip([place] if len(free) == 1 else [f"{place}_left", f"{place}_right"], free):
            rows[name] = Row(place, x, z, width, d, ground, len(order) - len(lounges), len(free) > 1, (x, width) == widest,
                             has_stairs and (place == "rear" or len(lounges) == 1), floor["width"] / 2)
    return rows, lounges


def house_choices(row: Row, beds: int, wants: set) -> list[list[str]]:
    """What can share a stretch with the bedrooms, best first."""
    spare = [[]] if beds else [["study"], ["store"]]
    if row.place == "middle":
        if not row.host:
            return spare
        return [["passage"]] if beds else [["study", "passage"], ["store", "passage"], ["passage"]]
    if not row.ground:
        if "upper_kitchen" in wants and row.place == "rear" and row.host:
            return [["kitchen"] if beds else ["kitchen", "bathroom"]] + spare
        return spare
    if row.place == "front":
        parking = [[kind] for kind in reversed(PARKING) if kind in wants]
        guests = [["drawing", "bathroom"], ["drawing"], *spare]
        if row.split:  # the front door is in the court between the two stretches
            if not row.host:
                return guests if parking and not beds else spare
            return [cars + rest for cars in parking for rest in ([[]] if beds else [["study"], []])] + (spare if parking or beds else guests)
        plain = [["drawing", "entrance"], ["entrance"]] if beds else \
            [["drawing", "bathroom", "entrance"], ["drawing", "entrance"], ["store", "entrance"]]
        parked = [["drawing", "entrance"], ["entrance"]] if beds else \
            [["drawing", "bathroom", "entrance"], ["drawing", "entrance"], ["bathroom", "entrance"], ["entrance"]]
        return [cars + rest for cars in parking for rest in parked] + plain
    if not row.host:
        return spare
    choices = [["kitchen"]] if beds else [["kitchen", "bathroom"], ["kitchen"]]
    if "dining" in wants and row.count < 3:  # deep houses get a dining hall instead
        choices = [["kitchen", "dining"] + c[1:] for c in choices] + choices
    if beds and (row.count == 1 or row.width < 22.5):
        choices.append([])  # small houses: the kitchen opens into the lounge instead
    return choices


def commercial_choices(row: Row) -> list[list[str]]:
    if row.count == 1:
        return [] if row.ground else [["office"] * max(1, int((row.width - 5) // 15)) + ["bathroom"]]
    if row.place == "front" and row.ground:
        return [["shop"] * max(1, int(row.width // 12))] if row.split else [["shop"] * max(1, int((row.width - 5) // 12)) + ["entrance"]]
    offices = ["store"] if row.ground else ["office"] * max(1, int((row.width - 5) // 15))
    extra = {"front": [], "middle": ["passage"], "rear": ["bathroom"]}[row.place] if row.host else []
    return [offices + extra, *([["passage"]] if extra == ["passage"] else [["store"]])]


def cells(row: Row, beds: int, use: str, wants: set, bath: float, door: str) -> list[tuple[str, float]] | None:
    """Room types and widths across one stretch, or None if they don't fit."""
    fixed = FIXED | {"bathroom": bath}
    bedrooms = []
    for n in range(beds):
        bedrooms += ["bedroom"] if n % 2 else ["bedroom", "bathroom"]
    for extra in house_choices(row, beds, wants) if use == "house" else commercial_choices(row):
        types = extra[:1] + bedrooms + extra[1:] if extra and extra[0] in PARKING else bedrooms + extra
        if types == ["passage"]:
            return [("passage", row.width)]
        spare = row.width - sum(fixed.get(t, 0) for t in types)
        shares = sum(SHARE.get(t, 0) for t in types)
        if not shares:
            continue
        found = [(t, fixed.get(t) or spare * SHARE[t] / shares) for t in types]
        if door == "middle" and "entrance" in types:
            found = centre_entrance(found, row)
        # The first room needs its door beyond the stairs.
        clear = not row.by_stairs or row.x + found[0][1] >= STAIR_WIDTH + 0.7 + DOOR
        if clear and all(w >= MINIMUM[t] - 1e-9 for t, w in found):
            return found
    return None


def centre_entrance(found: list[tuple[str, float]], row: Row) -> list[tuple[str, float]]:
    """Moves the entrance as near the middle of the building as it can go, but never between a bedroom and its bathroom."""
    entrance = next(c for c in found if c[0] == "entrance")
    rest = [c for c in found if c is not entrance]
    spots = [i for i in range(1, len(rest) + 1) if i == len(rest) or {rest[i - 1][0], rest[i][0]} != {"bedroom", "bathroom"}]
    at = min(spots, key=lambda i: abs(row.x + sum(w for _, w in rest[:i]) + entrance[1] / 2 - row.centre))
    return rest[:at] + [entrance] + rest[at:]


def capacity(rows: dict[str, Row], bath: float) -> dict[str, int]:
    """The most bedrooms that fit in each stretch of a floor. The best places for them come first."""
    order = sorted(rows, key=lambda name: (["rear", "front", "middle"].index(rows[name].place), rows[name].host))
    return {name: max((n for n in range(1, 9) if cells(rows[name], n, "house", set(), bath, "right")), default=0) for name in order}


def share_bedrooms(beds: int, limits: list[dict[str, int]]) -> list[dict[str, int]]:
    """One bedroom downstairs if there's space, then the upper floors evenly, then the rest downstairs."""
    chosen = [dict.fromkeys(limit, 0) for limit in limits]

    def add(i) -> bool:
        free = [name for name, most in limits[i].items() if chosen[i][name] < most]
        if free:
            chosen[i][min(free, key=lambda name: chosen[i][name])] += 1
        return bool(free)

    upper = range(1, len(limits))
    if beds and add(0):
        beds -= 1
    while beds:
        placed = 0
        for i in upper:
            if beds and add(i):
                beds, placed = beds - 1, placed + 1
        if not placed:
            add(0)
            beds -= 1
    return chosen


def plan_rooms(floors: list[dict], depths: dict, beds: int, use: str, wants: set, has_stairs: bool, bath: float, door: str,
               walk_in, own: dict | None = None) -> tuple[list[dict], list[dict], int]:
    """Returns rooms, inner doors, and the most bedrooms that fit. Rooms are empty if the plan doesn't work.
    `bath` is the usual bathroom width, `door` the side of the front door, and `walk_in(name)` tells if a bathroom gets a
    walk-in closet. `own` maps (floor, stretch, position) to your own room widths."""
    width = floors[0]["width"]
    if door == "left":  # plan the mirror image, then turn it around
        mirrored = [f | dict(cuts=[c | dict(x=2 * f["x"] + width - c["x"] - c["width"]) for c in f["cuts"]]) for f in floors]
        rooms, doors, most = plan_rooms(mirrored, depths, beds, use, wants, has_stairs, bath, "right", walk_in, own)
        for room in rooms:
            room["x"] = width - room["x"] - room["width"]
            if room.get("stairs"):
                room["stairs"] |= dict(x=width - STAIR_WIDTH, side="right")
            if room.get("head"):
                room["head"] = "left" if room["head"] == "right" else "right"
        for d in doors:
            d["x"] = width - d["x"]
        return rooms, doors, most

    layouts = [rows_of(f, depths, i == 0, has_stairs) for i, f in enumerate(floors)]
    limits = [capacity(rows, bath) for rows, _ in layouts]
    most = sum(sum(limit.values()) for limit in limits)
    if beds > most:
        return [], [], most

    rooms, doors, counts = [], [], {"bedroom": 0, "bathroom": 0, "shop": 0, "office": 0}

    def add_room(floor, kind, x, z, w, d, name=None, **extra):
        if kind in counts:
            counts[kind] += 1
            name = f"{kind.capitalize()} {counts[kind]}"
        room = dict(id=f"r{len(rooms)}", floor=floor, type=kind, name=name or NAMES[kind],
                    x=x, z=z, width=w, depth=d, **extra)
        rooms.append(room)
        return room

    def add_door(a, b, axis, x, z, size=DOOR, kind="door"):
        """`axis` is the direction the wall runs: "x" along the street, "z" from street to rear."""
        doors.append(dict(floor=a["floor"], rooms=[a["id"], b["id"]], axis=axis, x=x, z=z, width=size, height=7, kind=kind))

    for i, ((rows, halls), chosen) in enumerate(zip(layouts, share_bedrooms(beds, limits))):
        ground = i == 0
        lounges = []
        for k, (place, z, d) in enumerate(halls):
            last, two = k == len(halls) - 1, len(halls) == 2
            if use != "house":
                name = "Stair lobby" if two and last else "Lobby"
            elif ground:
                name = "Dining hall" if two and last else "Lounge"
            else:
                name = "Upper lounge" if two and last else "Family lounge"
            stairs = dict(x=0, z=z + d - STAIR_DEPTH, width=STAIR_WIDTH, depth=STAIR_DEPTH, side="left") if last and has_stairs else None
            lounges.append(add_room(i, "lounge" if use == "house" else "lobby", 0, z, width, d, name, row=place, stairs=stairs, least=(width, SHALLOWEST_LOUNGE + 0.1),
                                    dining=use == "house" and ground and two and last))

        for name, line in rows.items():
            here = wants if i < 2 else wants - {"upper_kitchen"}  # the second kitchen goes on the first floor
            types = cells(line, chosen[name], use, here, bath, door)
            if not types:
                return [], [], most
            lowest = [MINIMUM[t] for t, _ in types]
            if line.by_stairs:
                lowest[0] = max(lowest[0], STAIR_WIDTH + 0.7 + DOOR - line.x)
            mine = {k: size for (floor, where, k), size in (own or {}).items() if (floor, where) == (i, name)}
            if mine:
                stiff = tuple(k for k, (t, _) in enumerate(types) if t in FIXED or t == "bathroom")
                types = [(t, size) for (t, _), size in zip(types, fit([size for _, size in types], lowest, line.width, mine, stiff))]
            row, x, z, d = [], line.x, line.z, line.depth
            for k, (kind, size) in enumerate(types):
                row.append(add_room(i, kind, x, z, size, d, row=line.place, place=(i, name, k), least=(lowest[k], SHALLOWEST_ROOM)))
                x += size
            hall = lounges[-1 if line.place == "rear" else 0]
            wall = z + d if line.place == "front" else z

            for k, room in enumerate(row):
                start, end = room["x"], room["x"] + room["width"]
                kind = room["type"]
                beside = [r for r in row[max(k - 1, 0):k + 2] if r is not room and r["type"] == "bedroom"]
                if kind == "bedroom":
                    # The headboard goes on the side without the bathroom door.
                    room["head"] = "right" if k and row[k - 1]["type"] == "bathroom" else "left"
                if kind == "bathroom" and beside:
                    at = z + d / 2
                    if d >= DRESSING_NEEDS and walk_in(f"{i} {room['name']}"):
                        room["dressing"] = DRESSING  # at the lounge end, between the bedroom and the bathroom itself
                        at = wall + (5 if wall == z else -5)
                    for bed in beside:
                        add_door(room, bed, "z", start if bed["x"] < start else end, at, 2.4)
                    continue

                size = {"bathroom": 2.4, "entrance": ARCH, "passage": ARCH, "drawing": ARCH, "dining": ARCH}.get(kind, DOOR)
                middle = (start + end) / 2
                if kind == "bedroom":
                    middle = end - 2 if room["head"] == "left" else start + 2
                if hall["stairs"]:
                    middle = max(middle, STAIR_WIDTH + 0.2 + size / 2)
                middle = min(middle, end - 0.5 - size / 2)
                shape = "arch" if size == ARCH else "door"
                add_door(room, hall, "x", middle, wall, size, shape)
                if kind == "passage":
                    add_door(room, lounges[-1], "x", middle, z + d, size, shape)

        # Small plots: the kitchen opens into the lounge instead of having its own room.
        if (ground and use == "house" or i == 1 and "upper_kitchen" in wants) and not any(r["type"] == "kitchen" for r in rooms if r["floor"] == i):
            lounges[0]["open_kitchen"] = True
    return rooms, doors, most
