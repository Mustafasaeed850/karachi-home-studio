"""The small language of requests that the chat understands.

A message becomes one or more requests, for example "set wall blue kitchen; add bedrooms 2".
`following` is the whole grammar. The model may only write what it allows, so every answer is something the page can do.
"""

from typing import Literal, get_args, get_origin

import spec

COLOURS = {
    "white": "#F4F1EA", "ivory": "#F2EEE6", "cream": "#EFE7DA", "beige": "#E3D5BC", "yellow": "#F2D98B", "mustard": "#C98F2E", "gold": "#B08D57", "orange": "#E0935A", "peach": "#F0C9AE",
    "terracotta": "#B5654A", "rust": "#B4532F", "brown": "#6F4E37", "red": "#8E2B2B", "maroon": "#6B2F3A", "pink": "#EBB8C4", "hot_pink": "#C2307A", "rose": "#C25B7C", "lavender": "#CFC4E0",
    "purple": "#7A5C99", "plum": "#6B3F5A", "sky": "#CFE0EC", "blue": "#5F8FB4", "navy": "#2C3E5C", "turquoise": "#6FB5B3", "teal": "#4C7F83", "mint": "#CBE3D3", "sage": "#B9C9B8", "green": "#6E9A76",
    "olive": "#7C7F4E", "forest": "#34493F", "light_grey": "#CFCAC0", "grey": "#9AA0A3", "charcoal": "#3A3D42", "black": "#23282B", "silver": "#B9BEC2", "bronze": "#5A3B25", "oak": "#A9794C",
    "teak": "#7B4A2B", "walnut": "#4A2C1A",
}
ROOMS = ["here", "all", "lounge", "drawing", "dining", "bedroom", "master", "guest", "girls", "boys", "library", "study", "prayer", "gym", "cinema", "playroom", "kitchen", "bathroom", "porch", "store", "lobby", "shop", "office"]
FLOORS = ["ground", "first", "second", "third", "fourth"]
NUMBERS = [str(n) for n in range(21)]

# ---- what each action needs ----

ROOM_THINGS = ["fan", "curtains", "ceiling", "tub", "shower", "closet"]
COUNTED = ["storeys", "upper", "bedrooms", "girls_rooms", "boys_rooms", "bathrooms", "parking", "solar"]  # upper: the storeys above the ground floor
THINGS = [*COUNTED, "guest_room", "dining_room", "drawing_room", "upper_kitchen", "library", "study", "prayer", "gym", "cinema", "playroom", "store", "carport", "front_yard", "back_yard", "balcony", "roof_terrace",
          "washing_area", "geyser", "garage_door", *ROOM_THINGS]
TRAYS = ["wall", "floor", "ceiling", "fan", "curtains", "sofa", "tv_wall", "table", "bed", "wardrobe", "layout", "cabinets", "worktop", "backsplash", "oven", "hood", "bath", "shower", "tub", "toilet", "vanity", "mirror",
         "closet", "theme", "door", "stairs", "architecture", "entrance", "walls", "windows", "roof", "terrace", "railing", "balcony", "garage_door", "carport", "gate", "boundary", "front_yard", "back_yard", "washing", "geyser",
         "solar", "houses", "shape", "add"]
OUTSIDE_TRAYS = TRAYS[TRAYS.index("door"):]
MEASURES = ["plot", "plot_sqft", "plot_marla", "plot_kanal", "plot_width", "plot_depth", "front_space", "back_space", "left_space", "right_space", "floor_height", "window_width", "window_height", "width", "depth"]
GROWS = ["size", "it", "plot", "front_space", "back_space", "left_space", "right_space", "floor_height", "windows", "window_width", "window_height", "balcony", "solar"]  # what can be bigger or smaller
THEMES = ["modern", "classic", "minimal", "coastal", "heritage", "royal", "nordic", "loft", "boho", "deco", "spa", "family", "compact", "traditional", "vintage", "hotel"]
HOUSES = ["travertine", "terraces", "butterfly", "columns", "mansard", "bungalow", "patio", "haveli", "deco", "brick", "loft", "farmhouse", "tudor", "tropical", "gallery", "gizri", "court", "sea", "ledges", "gutka", "black",
          "louvres", "rose", "chalet", "tower", "plaza", "arcade", "corner", "steps", "mill", "bank", "studio", "stone", "white"]
SHAPES = ["rectangle", "l_left", "l_right", "l_back", "u_front", "u_back", "h", "t_back", "t_front", "z", "s", "plus", "wide_open", "courtyard", "side_left", "side_right", "i"]
PLACES = ["outside", "front", "back", "top", "corner", "plan", "inside", "roof", "materials", "sizes", "at"]
ALONE = ["undo", "restart", "surprise", "cheaper", "cost", "forecast", "save", "ar", "photo", "hello", "thanks", "help", "none"]

# ---- the fields you can set, and their values ----


def _choices(model, *left_out):
    """The fields of a part of the design that have a list to choose from."""
    lists = {name: [v for v in get_args(field.annotation) if v not in ("none", "match")] for name, field in model.model_fields.items() if get_origin(field.annotation) is Literal}
    return {name: values for name, values in lists.items() if name not in left_out}


IN_ROOMS = {}
for _kind in spec.Interior.model_fields.values():
    IN_ROOMS |= _choices(_kind.annotation)
IN_ROOMS["floor"] = [v for part in get_args(spec.Floor) for v in (get_args(part) or [part])]
IN_ROOMS["worktop"] = IN_ROOMS.pop("stone")
IN_ROOMS["fan"] = [*IN_ROOMS["fan"], "chandelier"]
for _name in ["wall", "accent", "fan_colour", "sofa_colour", "curtains_colour", "bed_colour", "cabinets_colour", "vanity_colour", "chairs_colour"]:
    IN_ROOMS[_name] = [*COLOURS]
FIELDS = {
    **_choices(spec.HouseSpec, "version"), **_choices(spec.Materials), **_choices(spec.Fittings), "solar_mount": ["low", "raised"], "stepped": ["yes", "no"],
    **{name: [*COLOURS] for name in ["wall_colour", "trim_colour", "window_colour", "door_colour", "it"]}, **IN_ROOMS,
}
FIELDS["garage_door"].remove("open")

# ---- the grammar ----

NEXT, END = ";", "."
_FIRST = {
    "add": ("thing", THINGS), "remove": ("thing", THINGS), "count": ("thing", COUNTED), "set": ("field", [*FIELDS]), "open": ("tray", TRAYS), "size": ("measure", MEASURES), "more": ("measure", GROWS), "less": ("measure", GROWS),
    "theme": ("theme", THEMES), "house": ("house", HOUSES), "shape": ("shape", SHAPES), "show": ("place", PLACES),
}
_NUMBERS = [f"n:{n}" for n in [*NUMBERS, "#1", "#2", "#3", "#4", "#5", "#6"]]  # #1 is the first number written in digits in the message
_FLOORS = [f"level:{f}" for f in FLOORS]
_ROOMS = [f"room:{r}" for r in ROOMS]
_STOP = [NEXT, END]


def following(said):
    """The words that may come next in a request. `said` holds the ones so far, each with its kind: ["do:set", "field:roof"]."""
    if not said:
        return [f"do:{a}" for a in [*_FIRST, *ALONE]]
    action = said[0][3:]
    kind, word = said[-1].split(":", 1)
    if kind == "do":
        name, words = _FIRST.get(action, ("", []))
        return [f"{name}:{w}" for w in words] or _STOP
    if kind == "field":
        return [f"value:{v}" for v in FIELDS[word]]
    if kind == "value":
        return _ROOMS + _STOP if said[1][6:] in IN_ROOMS else _STOP
    if kind == "thing":
        return _NUMBERS if action == "count" else (_ROOMS if word in ROOM_THINGS else _NUMBERS) + _STOP
    if kind == "tray":
        return _STOP if word in OUTSIDE_TRAYS else _ROOMS + _STOP
    if kind == "measure":
        return _NUMBERS if action == "size" else _ROOMS if word == "size" else _STOP
    if kind == "theme":
        return _ROOMS + _STOP
    if kind == "place":
        return _ROOMS if word == "at" else _FLOORS + _STOP if word in ("plan", "inside") else _STOP
    if kind == "room":
        return _NUMBERS + _FLOORS + _STOP
    if kind == "n":
        if any(w.startswith("room:") for w in said):
            return _FLOORS + _STOP
        return _ROOMS if said[1] in ("measure:width", "measure:depth") else _STOP
    return _STOP  # after a floor, a house or a shape


def vocabulary():
    """Every word of the language, in a fixed order."""
    words = [NEXT, END, *following([]), *_NUMBERS, *_FLOORS, *_ROOMS]
    for action in _FIRST:
        for first in following([f"do:{action}"]):
            words.append(first)
            if first.startswith("field:"):
                words += following(["do:set", first])
    return [*dict.fromkeys(words)]


def parse(text):
    """'set wall blue kitchen; add gym' → the words with their kinds. Raises ValueError for anything outside the language."""
    words, said = [], []
    for part in text.replace(";", " ; ").split():
        if part == NEXT and NEXT in following(said):
            words, said = [*words, NEXT], []
            continue
        match = [w for w in following(said) if w.split(":", 1)[-1] == part]
        if not match and "n:#1" in following(said) and part.replace(".", "", 1).isdigit():
            match = [f"n:{part}"]
        if not match:
            raise ValueError(f"“{part}” can’t come here: {text}")
        said.append(match[0])
        words.append(match[0])
    if END not in following(said):
        raise ValueError(f"Not finished: {text}")
    return [*words, END]


def plain(words):
    """The other way round: words with their kinds → 'set wall blue kitchen; add gym'."""
    text = " ".join(w.split(":", 1)[-1] for w in words if w != END)
    return text.replace(" ;", ";")


if __name__ == "__main__":  # the same language and the plot rules for the web tests, which check that the page can do all of it
    import json

    from areas import AREAS

    print(json.dumps({"colours": COLOURS, "rooms": ROOMS, "inRooms": [*IN_ROOMS], "counted": COUNTED, "roomThings": ROOM_THINGS, "things": THINGS, "trays": TRAYS, "measures": MEASURES, "grows": GROWS, "themes": THEMES,
                      "houses": HOUSES, "shapes": SHAPES, "places": PLACES, "alone": ALONE, "fields": FIELDS, "areas": AREAS}))
