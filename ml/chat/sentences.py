"""Makes training messages for the chat model: a message as people type it, and the requests it means.

In a pattern, {a|b} picks one, and <F> stands for a word that is filled in. Numbers in the requests are written as <4> until the message
has been read, because the model points at numbers written in digits ("#1") and names the ones written in words ("char").
"""

import random
import re
import sys
from functools import cache
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[2] / "api"))
import grammar  # noqa: E402
import reader  # noqa: E402
import words as W  # noqa: E402

KNOWN = {*grammar.vocabulary()}
BRACES, SLOT = re.compile(r"\{([^{}]*)\}"), re.compile(r"<([A-Za-z]\w*)>")
ENDINGS = {
    "KARO": "kar do|kardo|karo|karein|ho jaye|kar dein|krdo|kr do|karna hai|kar den|kardein|kro|karwa do|kar dain", "LAGAO": "laga do|lagao|lagwa do|lagwao|laga dein|lagana hai|lagado|lga do|lagwana hai|laga den|daal do|lagwani hai",
    "BANAO": "bana do|banao|banwa do|bana dein|banana hai|bnado|banado|bna do|banwao|bana den|banani hai", "RAKHO": "rakho|rakh do|rakhna hai|rakhein|rakhna|rakhni hai", "CHAHIYE": "chahiye|chahye|chaiye|chahie|chaheye|chahiay|chahiyay|chayie|chahiye hai",
    "HATAO": "hata do|hatao|hata dein|nikal do|nikalo|hatado|hta do|khatam kar do|khatam karo|remove karo|remove kar do|hatana hai|nikaal dein|uda do|hata den|nahi chahiye|nahin chahiye|ki zaroorat nahi|nai chahye|mat lagao|mat rakho",
    "DIKHAO": "dikhao|dikha do|dikhaen|dikhaein|dekhna hai|dikhado|dekhni hai|dikhaiye", "BADLO": "change karo|change kar do|badal do|badlo|change karna hai|badalna hai|change krdo|change karne hain|tabdeel karo|badalni hai", "MEIN": "mein|main|me|mein|mai|ke andar", "KA": "ka|ki|ke",
    "WANT": "i want|i need|we want|we need|i would like|id like|give me|get me|can i have|can we have|i prefer|lets have|please give me|we would love|could we have", "MAKE": "make|turn|change|set|switch|convert", "MUJHE": "mujhe|hamein|humein|muje|mujhay|hum ko|mjhe",
    "PUT": "add|add|install|install|put|put in|include|use|build|create|make|have|get|fit|set up|design|provide|introduce|incorporate|integrate|place|arrange|bring in|insert|try|choose|go for|consider adding|consider", "PAR": "par|pe|peh|pr|per",
}
ENDINGS = {k: "{" + v + "}" for k, v in ENDINGS.items()}


def fill(rnd, pattern, **parts):
    for name, choice in ENDINGS.items():
        pattern = pattern.replace(name, choice)
    while "{" in pattern:
        pattern, found = BRACES.subn(lambda m: rnd.choice(m[1].split("|")), pattern)
        assert found, f"A bracket isn't closed in: {pattern}"
    return SLOT.sub(lambda m: str(parts[m[1]]), pattern)


def pick(rnd, phrases):
    return rnd.choice(phrases.split("|"))


SPELLED = {1: "one|ek|aik|a single", 2: "two|do|a couple of", 3: "three|teen|tin", 4: "four|char|chaar", 5: "five|panch|paanch", 6: "six|chay|chhe", 7: "seven|saat", 8: "eight|aath", 9: "nine|nau", 10: "ten|das|dus", 12: "twelve|barah|bara", 15: "fifteen|pandrah", 20: "twenty|bees"}


@cache
def options(text):
    """The phrases in "a|b {c|d}|e". The bars inside braces belong to one phrase."""
    phrases, inside = [""], 0
    for c in text:
        inside += (c == "{") - (c == "}")
        if c == "|" and not inside:
            phrases.append("")
        else:
            phrases[-1] += c
    return phrases


def number(rnd, n, digits=0.72):
    return str(n) if rnd.random() < digits or n not in SPELLED else pick(rnd, SPELLED[n]).replace("a couple of", "two").replace("a single", "one")


# ---- where ----


def where(rnd, rooms=None, plain=0.86):
    """A room: its English name, its Urdu name before "mein", and the request words for it."""
    room = rnd.choice(rooms or ["lounge", "lounge", "kitchen", "kitchen", "bathroom", "bedroom", "bedroom", *grammar.ROOMS])
    english, urdu = (pick(rnd, names) for names in W.ROOMS[room])
    if room in ("here", "all", "master") or rnd.random() < plain:
        return english, urdu, room
    if rnd.random() < 0.6 and room in ("bedroom", "bathroom", "shop", "office", "girls", "boys"):
        n, one = rnd.randint(1, 5), {"bedroom": "bedroom", "bathroom": "bathroom", "shop": "shop", "office": "office", "girls": "girls room", "boys": "boys room"}[room]
        if n < 5 and rnd.random() < 0.35:
            name = f"{pick(rnd, W.ORDINALS[n])} {one}"
        else:
            name = f"{one} {rnd.choice(['', '', 'number ', 'no '])}{n}"
        return name, name, f"{room} <{n}>"
    floor = rnd.choice(["ground", "first", "first", "second"])
    word, one = pick(rnd, W.FLOORS[floor]), pick(rnd, W.ROOMS[room][0]).replace("all ", "").replace("every ", "").replace("the ", "")
    name = rnd.choice([f"{word} {one}", f"{word} {one}", f"{one} on the {word}" if "wala" not in word else f"{word} {one}"])
    return name, name, f"{room} {floor}"


# ---- set a field to a value ----

PLAIN = [
    "{MAKE} {the |}<F> {to |into |}<V>", "<V> <F>", "<V> <F>", "WANT {a |the |}<V> <F>", "PUT {a |the |some |new |}<V> <F>", "PUT {a |the |some |new |}<V> <F>", "{the |}<F> {should be|must be|in|as|to be|can be|:|to|will be} <V>", "<F> <V>", "{replace|swap} {the |}<F> with {a |}<V> {one|<F>}", "how about {a |}<V> <F>", "{can|could} you make the <F> <V>",
    "<V> <F> {LAGAO|KARO|BANAO|CHAHIYE|RAKHO|LAGAO|CHAHIYE}", "<F> <V> {KARO|RAKHO|BANAO|CHAHIYE|LAGAO|ho|hona CHAHIYE|wala KARO|wali KARO|KARO|KARO}", "<F> ko <V> {KARO|BANAO|mein badal do|KARO}", "MUJHE <V> <F> CHAHIYE", "MUJHE <F> <V> CHAHIYE", "<V> {wala|wali|type ka} <F> {LAGAO|CHAHIYE|}",
    "{the |}<F> {would look better|looks better|would be nice} {in |}<V>", "change the <F> to {a |}<V> {one|style|}", "<V> {style|type|design} <F>", "i {like|love|prefer} <V> <F>",
    "{choose|use|pick|select|go with|opt for} {a |}<V> for {the |}<F>", "{use|put} <V> on {the |}<F>", "<V> for {the |}<F>",
    "{change|switch|update|upgrade|convert} {the |our |my |}<F> {type |style |design |}{to|into} {a |}<V>{ one| ones|}", "replace {the |}{old |current |existing |}<F> with {a |}<V> {one|ones|<F>}", "{the |}<F> {needs|need} to be <V>", "<V> <F> {dein|de dein|bana dein|create karo|install karo|add karo}", "<V> <F> {needed|required|only|everywhere}",
]
ROOMY = [
    "{MAKE} the <R> <F> {to |into |}<V>", "<V> <F> {in|for} {the |}<R>", "<V> <F> {in|for} {the |}<R>", "PUT {a |some |new |}<V> <F> {in|for|to} {the |my |our |}<R>", "PUT {a |some |}<V> <F> {in|for} {the |my |our |}<R>", "WANT {a |}<V> <F> {in|for} {the |my |our |}<R>", "<R> <F> <V>", "<V> <R> <F>", "in {the |}<R> {make|put|use|have} {the |a |}<V> <F>",
    "{the |}<R> {needs|should have|gets|with|must have} {a |}<V> <F>", "make the <F> in {the |my |}<R> <V>", "change the <F> in the <R> to <V>", "{the |}<F> {in|of} the <R> {should be|to|must be} <V>", "<R>: <V> <F>", "replace the <R> <F> with <V>", "change the <R> <F> to <V>",
    "<U> MEIN <V> <F> {LAGAO|KARO|CHAHIYE|LAGAO|BANAO|}", "<U> {KA|KA|MEIN} <F> <V> {KARO|RAKHO|BANAO|LAGAO|ho|CHAHIYE|}", "<U> ke liye <V> <F> {CHAHIYE|LAGAO|}", "<V> <F> <U> MEIN LAGAO", "<U> <F> <V> {KARO|}", "<U> KA <F> ko <V> KARO", "<U> MEIN <V> {wala|wali} <F> {LAGAO|CHAHIYE|}",
    "{choose|use|pick|select} {a |}<V> for {the |}<R> <F>", "{use|put} <V> on {the |}<R> <F>", "<R> <F> {of|in|made of} <V>", "{update|upgrade|switch} {the |}<R> <F> to <V>", "<V> <R> <F> {dein|please|needed|CHAHIYE}", "PUT {a |}<V> <F> <U> MEIN", "<V> <F> {needed|required} in {the |}<R>",
]
ALONE = ["PUT {a |an |the |some |new |}<V>", "PUT {a |an |}{small |big |nice |new |}<V>", "WANT {a |an |some |}<V>", "<V>", "<V> {please|plz}", "<V> {LAGAO|CHAHIYE|BANAO|add karo|add kar do|bhi CHAHIYE|LAGAO}", "how about {a |}<V>", "MUJHE <V> CHAHIYE", "{could|can} you {add|put in} {a |}<V>", "we {want|need} {a |}<V>"]
ALONE_ROOMY = ["PUT {a |an |}<V> {in|for|to|into} {the |my |our |}<R>", "PUT {a |an |}{nice |big |new |modern |}<V> {in|to} {the |}<R>", "<V> {in|for} {the |}<R>", "WANT {a |}<V> in {the |my |}<R>", "<U> MEIN <V> {LAGAO|CHAHIYE|BANAO|}", "<U> ke liye <V> {CHAHIYE|LAGAO|}", "<R> with {a |}<V>", "{the |}<R> needs {a |}<V>", "<V> <U> MEIN LAGAO"]
PAINT = ["paint {the |my |}<R> {walls |}<V>", "{make|colour|paint} {the |my |}<R> {walls |}<V>", "<V> <R>", "<V> {walls|paint|colour} {in|for} {the |}<R>", "<R> {walls|colour|paint|wall} <V>", "<R> in <V>", "<V> for the <R>", "<R> <V>", "paint {the |}<R> in <V>", "WANT {a |}<V> <R>", "i want the <R> {to be |painted |in |}<V>",
         "<U> {ko|KA rang|KA colour|ki deewarein|ki deewar|MEIN|KA paint} <V> {KARO|rang karo|paint karo|KARO|BANAO|}", "<U> <V> {KARO|rang ka KARO|colour KARO|}", "<U> MEIN <V> {rang|colour|paint} {KARO|LAGAO|CHAHIYE|}", "<U> MEIN <V> {deewarein|walls|wall} {KARO|CHAHIYE|}",
         "paint {the |my |}<R> {walls |}in {a |}<V> {colour|shade|tone|}", "paint {the |}walls {in|of} {the |my |}<R> <V>", "change {the |}<R> {wall |walls |}colour to <V>", "use <V> {paint|colour} in {the |}<R>", "{the |}<R> walls {in|to} {a |}<V> {colour|tone|}", "make {the |}walls {in|of} {the |}<R> <V>"]
TINT = ["paint {the |}<F> <V>", "<F> {ka rang|ka colour|colour} <V> {KARO|ho|}", "<F> <V> {rang|colour} {ka|ki|ke|mein} {KARO|}", "<V> {colour|coloured|rang ka|rang ki} <F>", "colour the <F> <V>", "<F> in <V>", "change {the |}<F> {colour |}to {a |}<V> {colour|}", "{change|turn} {the |}<F> <V>", "make the colour of the <F> <V>", "paint {the |}<F> in {a |}<V> {colour|tone|shade}", "<F> colour {should be |to |in |}<V>", "{keep|have} {the |}<F> <V>"]
IT = ["make it <V>", "paint it <V>", "{isko|is ko|isay|usko} <V> KARO", "{is|us} ka rang <V> KARO", "{ye|yeh} <V> KARO", "change it to <V>", "<V>", "{i want|i need} it {in |}<V>", "<V> KARO", "<V> {colour|rang}", "it should be <V>", "try <V>", "<V> colour {CHAHIYE|LAGAO}"]
EVERYWHERE = ["<V> everywhere", "<V> {all over|throughout|across|in} {the |}{house|whole house|home}", "PUT <V> {throughout|all over} {the |}{house|home}", "<V> throughout", "{put|use|install} <V> everywhere", "WANT <V> everywhere", "har jagah <V> {LAGAO|CHAHIYE|}", "<V> har jagah {LAGAO|KARO|}", "<V> {in|on} every floor"]
OUTDOORS = ["<V> {finish |}outside", "<V> {finish |look |}on the outside", "outside <V>", "bahar <V> {LAGAO|KARO|CHAHIYE|}", "<V> bahar {LAGAO|KARO|}", "<V> {finish |}{in front|on the front}", "{use|put} <V> {outside|on the outside|in front}", "samne <V> {LAGAO|KARO|CHAHIYE|}"]
SPECIAL = {
    "area": ["{in |at |}<V>", "<V> MEIN", "{my |the |}{plot|house|land} is in <V>", "{ghar|plot|mera plot|hamara ghar} <V> MEIN {hai|banana hai|}", "{location|area} <V>", "change the {area|location} to <V>", "<V> MEIN {plot|ghar} {hai|CHAHIYE|}", "{shift|move} {it |the house |}to <V>", "<V> {area|location|karachi}", "{house|home|plot} in <V>", "we live in <V>", "its {a plot |}in <V>"],
    "facing": ["<V> facing", "facing <V>", "<V> open", "{house|plot|it} {faces|is facing|should face} {the |}<V>", "plot <V> {open|facing} hai", "mera plot <V> {facing|open} hai", "turn the house to face <V>", "<V> ki taraf {rukh|munh} {hai|karo}", "<V> facing {plot|house}", "<V> open plot", "face {the |}<V>", "<V> side ka plot"],
    "door_position": ["{front |main |}door {on|at|in|to} the <V>", "{move|put|shift} the {main |front |}door {to|on|in} the <V>", "{darwaza|main door|entrance} <V> {RAKHO|KARO|MEIN|MEIN RAKHO|side}", "entrance {on|in|at} the <V>", "door <V>", "{main |front |}door should be {on|in} the <V>", "<V> MEIN {darwaza|entrance} {RAKHO|CHAHIYE}"],
    "finish": ["<V> {finish|finishing|quality|material}", "<V> {finish|finishing|material} {CHAHIYE|LAGAO|KARO|RAKHO}", "{finish|finishing|quality} <V> {KARO|RAKHO|ho|}", "use <V> {materials|finishing|quality|finishes}", "make {it|the house|everything} <V>", "upgrade to <V>", "{switch|change} {to |the finish to |finishing to }<V>", "WANT <V> {finishing|quality|finishes}", "ghar <V> {CHAHIYE|BANAO}"],
    "walls": ["{use|build with|build the walls with} <V>", "walls {of|in|made of|from} <V>", "<V> {ki|wali} {deewarein|deewar|chunai}", "<V> {for|in} {the |}{walls|masonry|construction}", "<V> {use karo|use kar do|LAGAO}", "deewarein <V> {se|ki} BANAO", "construction <V> se {karo|BANAO}", "i want <V> {walls|for the walls}", "{use|build with|take|} <V> {walls |}instead of <O>", "<O> ki jagah <V> {LAGAO|use karo}", "{change|switch} from <O> to <V>", "<V> not <O>", "{use|make} <V> walls", "<V> walls {not|instead of} <O>"],
    "balcony": ["{MAKE} the balcony {to |}<V>", "<V> balcony", "WANT a <V> balcony", "balcony <V> {KARO|BANAO|CHAHIYE|RAKHO|ho|}", "balcony {should be|to be} <V>", "{add|put} a <V> balcony", "<V> balcony {CHAHIYE|BANAO|LAGAO}"],
}
LOOKS = ["make {the front|the house|it|the outside|the building|our house} look {more |}<V>", "{give|design} {the house|it|the front|the outside} {a |}<V> {look|style|feel|design}", "{the |}{front|outside|exterior|facade|elevation} in {a |}<V> {style|look}", "<V> {look|style|feel|elevation} {outside|in front|CHAHIYE|for the house|for the front}",
         "make {the front|the house|it} look like {a |an |}<V> {house|home|building}", "ghar ko <V> {look|style} {do|dein}", "{front|elevation|bahar ka look} <V> {style |}{BANAO|KARO|CHAHIYE|}", "i want {the outside|the front|it} {to look |}<V>", "{change|switch} {the |}{style|architecture|look|front} to <V>", "design {the |}{front|exterior|elevation} in <V> style"]
FIXED = {
    ("use", "house"): "make it a house|residential|change to a house|residential building|i want a house not a shop|ghar banana hai dukan nahi|make it residential|residential plot|convert to a house|back to a house|rehaishi ghar|a home instead of shops|its for living|family house instead of commercial",
    ("use", "commercial"): "commercial|commercial building|make it commercial|shops and offices|office building|commercial plaza|dukanein banani hain|shops on the ground floor|convert to commercial|commercial project|turn it into an office building|make it a commercial plaza|commercial plot|dukan aur office|i want to build shops|neeche dukanein upar offices|market building|shopping building|commercial banao|a building for shops|office wali building|make a plaza|shops at the bottom and offices on top|business building",
    ("foundation_cement", "src"): "sulphate resistant cement in the foundation|src cement for the foundation|src cement|sulphate resistant cement|sulphate resisting cement for foundations|neev mein src cement|bunyad mein src cement lagao|src in the foundation",
    ("foundation_cement", "opc"): "ordinary cement in the foundation|opc for the foundation|normal cement for foundations|bunyad mein aam cement|foundation with ordinary cement|neev mein opc", ("foundation_cement", "blended"): "blended cement in the foundation|slag cement for the foundation|bunyad mein blended cement|blended cement foundation",
    ("structure_cement", "opc"): "ordinary cement for the slabs|opc for the structure|ordinary portland cement for columns and slabs|structure mein opc cement|normal cement for the structure|slab mein aam cement|opc for beams and columns", ("structure_cement", "blended"): "blended cement for the structure|blended cement for the slabs|structure mein blended cement|composite cement for columns|blended cement in slabs and beams",
    ("tile_cement", "white"): "white cement for the tiles|white cement for the floors|tiles mein white cement|safed cement tiles ke liye|white cement grout", ("tile_cement", "opc"): "ordinary cement for the tiles|normal cement under the tiles|tiles mein aam cement|grey cement for tiles",
    ("stepped", "yes"): "step back the upper floors|stepped terraces|each floor smaller than the one below|upper floors set back|stepped house|stepped building|make the floors step back|stepped upper floors|upar ki manzil peeche karo|terraced floors|every floor a bit further back|upper floor smaller than the lower one",
    ("stepped", "no"): "all floors the same size|not stepped|dont step back the floors|no stepped floors|remove the steps in the building|upper floors straight up|sab manzilen barabar|stop stepping back",
}
PAINTED = ("wall_colour", "trim_colour", "window_colour", "door_colour", "fan_colour", "accent", "sofa_colour", "curtains_colour", "bed_colour", "cabinets_colour", "vanity_colour", "chairs_colour")
HOMES = {  # rooms where people would ask for these things
    "sofa": ["lounge", "drawing", "lounge", "study"], "tv_wall": ["lounge"], "table": ["dining"], "bed": ["bedroom", "master", "guest", "girls", "boys"], "wardrobe": ["bedroom", "master", "guest", "girls", "boys"],
    **{f: ["kitchen"] for f in ["layout", "cabinets", "worktop", "backsplash", "oven", "hood", "cabinets_colour"]}, **{f: ["bathroom"] for f in ["shape", "shower", "tub", "toilet", "vanity", "mirror", "closet", "vanity_colour"]},
    "sofa_colour": ["lounge", "drawing"], "bed_colour": ["bedroom", "master", "guest", "girls", "boys"], "chairs_colour": ["dining"],
    "curtains": ["lounge", "bedroom", "drawing", "master", "study", "guest", "girls", "boys", "dining"], "curtains_colour": ["lounge", "bedroom", "drawing", "master", "guest", "girls", "boys"],
}
RARELY = {"foundation_cement": 0.4, "structure_cement": 0.4, "tile_cement": 0.4, "stepped": 0.6, "walls": 0.6, "stair_stone": 0.6, "solar_mount": 0.4, "it": 0.8, "accent": 0.6, "trim_colour": 0.7}
OFTEN = {"wall": 4, "floor": 3.4, "wall_finish": 2.2, "ceiling": 2, "wall_colour": 2, "architecture": 2, "wall_material": 1.8, "roof": 1.8, "fan": 1.6, "front_yard": 1.6, "back_yard": 1.8, "worktop": 1.5, "area": 1.4, "use": 1.3, "tub": 1.3, "bed": 1.4}
FIELD_NAMES = [*grammar.FIELDS]
FIELD_WEIGHTS = [OFTEN.get(f, RARELY.get(f, 1)) for f in FIELD_NAMES]


def value_words(rnd, field, value):
    """How to say a value. Returns the words, and whether they say it all by themselves."""
    lists = W.COLOURS if field in PAINTED or field in ("wall", "it") else W.STONES if field == "worktop" else W.VALUES[field]
    phrase = pick(rnd, lists[value])
    if phrase[0] == "~":
        return f"{phrase[1:]} {rnd.choice(['ka', 'ki', 'ke', 'wala', 'wali', 'ka', 'ki'])}", False
    return phrase.lstrip("*"), phrase[0] == "*"


def set_value(rnd, field=None, room=None):
    """One "set" request. Returns the message and the requests."""
    field = field or rnd.choices(FIELD_NAMES, FIELD_WEIGHTS)[0]
    value = rnd.choice(grammar.FIELDS[field])
    if (field, value) in FIXED:
        return pick(rnd, FIXED[field, value]), [f"set {field} {value}"]
    said, alone = value_words(rnd, field, value)
    if field == "it":
        return fill(rnd, rnd.choice(IT), V=said), [f"set it {value}"]
    if field in ("wall_material", "wall_colour") and not alone and rnd.random() < 0.25:
        return fill(rnd, rnd.choice(OUTDOORS), V=said), [f"set {field} {value}"]
    if field == "railing" and not alone and value != "solid" and rnd.random() < 0.2:
        return fill(rnd, rnd.choice(["<V> balcony", "WANT a <V> balcony", "<V> {balcony|terrace} {LAGAO|CHAHIYE|BANAO}", "balcony {in|with|made of} <V>", "{make the |}balcony <V>"]), V=said), [f"set railing {value}"]
    if field in SPECIAL:
        other, _ = value_words(rnd, field, rnd.choice([v for v in grammar.FIELDS[field] if v != value]))
        return fill(rnd, rnd.choice(SPECIAL[field]), V=said, O=other), [f"set {field} {value}"]
    if field == "architecture" and rnd.random() < 0.4:
        return fill(rnd, rnd.choice(LOOKS), V=said), [f"set architecture {value}"]
    name = pick(rnd, W.FIELDS[field])
    request = f"set {field} {value}"
    if field in grammar.IN_ROOMS and not room and rnd.random() < 0.03:
        return fill(rnd, rnd.choice(EVERYWHERE), V=said if alone or field == "floor" and re.search("tile|marble|wood|carpet|brick|granite", said) else f"{said} {name}"), [f"{request} all"]
    if field in grammar.IN_ROOMS and not room and rnd.random() < 0.05:
        place, who = rnd.choice([("boys", "{my |our |the |}{son|boys|boy|little boy|sons}"), ("girls", "{my |our |the |}{daughter|girls|girl|little girl|daughters}"), ("guest", "{the |our |}guests"), ("all", "")])
        if place == "all":
            return fill(rnd, rnd.choice(EVERYWHERE), V=said if alone else f"{said} {name}"), [f"{request} all"]
        return fill(rnd, rnd.choice(["<V> for <W>", "{add|put|get} {a |}<V> for <W>", "WANT {a |}<V> for <W>"]), V=said if alone else f"{said} {name}", W=fill(rnd, who)), [f"{request} {place}"]
    if field in grammar.IN_ROOMS and (room or rnd.random() < (0.35 if field in HOMES else 0.72)):
        english, urdu, place = room or where(rnd, HOMES.get(field) if rnd.random() < 0.9 else None)
        patterns = ALONE_ROOMY if alone else PAINT if field == "wall" and rnd.random() < 0.6 else ROOMY
        return fill(rnd, rnd.choice(patterns), V=said, F=name, R=english, U=urdu), [f"{request} {place}"]
    patterns = ALONE if alone else TINT if field in (*PAINTED, "wall") and rnd.random() < 0.35 else PLAIN
    text = fill(rnd, rnd.choice(patterns), V=said, F=name)
    if not alone and field not in (*PAINTED, "wall") and rnd.random() < 0.09:  # "solar geyser instead of gas"
        other, _ = value_words(rnd, field, rnd.choice([v for v in grammar.FIELDS[field] if v != value]))
        text = fill(rnd, rnd.choice(["<V> <F> instead of <O>", "<V> <F> not <O>", "replace {the |}<O> <F> with <V>{ <F>| ones|}", "replace {the |}<O> <F> with <V>{ <F>| ones|}", "swap {the |}<O> <F> for <V>{ <F>| ones|}", "{change|switch|convert} {the |}<O> <F> {to|into} <V>{ <F>| ones|}", "<O> <F> HATAO {aur |}<V> LAGAO", "no more <O> <F>, use <V>", "<O> <F> ki jagah <V> {LAGAO|CHAHIYE|}", "<O> nahi <V> <F> {LAGAO|CHAHIYE}", "<O> ki jagah <V> <F> {LAGAO|KARO}", "change <F> from <O> to <V>"]), V=said, F=name, O=other)
    return text, [request]


# ---- things: add, remove, count ----

ADD = ["PUT {a |an |another |one more |}<T>", "PUT {a |an |}<T>", "PUT {a |an |}{small |big |nice |modern |beautiful |proper |separate |new |large |cosy |simple |luxury |little |built in |good |}<T>", "<T> {needed|required|is needed|is required|wanted|zaroori hai|is a must|create karo|install karo|include karo|dein|BANAO}", "{there should be|it must have|make sure there is|dont forget} {a |an |}<T>", "add {a |an |}<T>", "WANT {a |an |another |one more |}<T>", "{put|build|include|make|insert} {in |}{a |an |}<T>", "{can|could} you add {a |an |}<T>", "<T>", "<T> {please|plz|too|also}", "we {want|need|also need} {a |an |}<T>", "with {a |an |}<T>", "need {a |an |}<T>", "i {also |}want {a |an |}<T> {too|as well|}",
       "<T> {BANAO|LAGAO|CHAHIYE|add karo|add kar do|add krdo|bhi CHAHIYE|bhi BANAO|daalo|BANAO|CHAHIYE|bhi ho|shamil karo}", "{ek|aik|1} <T> {BANAO|CHAHIYE|LAGAO|aur BANAO|bhi}", "MUJHE {ek |aik |}<T> {CHAHIYE|BANAO}", "{ek|aik} aur <T> {BANAO|CHAHIYE|add karo|}", "<T> ka intezam karo", "{is there space for|do we have room for|can we fit} {a |an |}<T>"]
ADD_MORE = ["PUT {a |one more |another |an extra |}<T>", "PUT a {second|third|2nd|new|extra} <T>", "{add |need |we need |}more <P>", "increase {the |}{number of |}<P>", "more <P> {please|CHAHIYE|BANAO|needed|add karo}", "one more <T>", "another <T>", "{ek|aik} aur <T> {BANAO|CHAHIYE|add karo|KARO|}", "extra <T> {please|CHAHIYE|BANAO|}", "add one <T>", "<T> {barhao|barha do|increase karo|add karo|ziada karo}", "increase {the |}<P> by one", "WANT {one more|another|an extra} <T>", "<T> add {karo|kar do|krdo}", "{ek|aik|1} <T> {aur|or} {BANAO|CHAHIYE}"]
ADD_N = ["PUT <N> {more |extra |new |additional |}<P>", "increase {the |}{number of |}<P> by <N>", "add <N> {more |extra |}<P>", "<N> {more|extra|additional} <P>", "<N> <P> {aur|mazeed|or} {BANAO|CHAHIYE|add karo|}", "<N> {aur|mazeed} <P> {BANAO|CHAHIYE|add karo|}", "add <N> <P>", "<N> <P> add {karo|kar do|krdo}", "i {want|need} <N> more <P>", "{put|build} <N> {more |}<P>"]
REMOVE = ["remove {the |}<T>", "remove {the |}<T>", "{eliminate|scrap|erase|exclude|cut|omit|take off} {the |}<T>", "<T> {not needed|is not needed|not required|ki zaroorat nahi}", "{i|we} no longer {need|want} {the |a |}<T>", "no <T>", "{take out|take away|delete|get rid of|drop|skip|cancel} {the |}<T>", "{we|i} {dont|do not} {need|want} {the |a |any |}<T> {anymore|any more|}", "without {a |the |}<T>", "<T> HATAO", "<T> HATAO", "<T> HATAO", "bina <T> ke", "<T> ko HATAO", "no need {for|of} {a |the |}<T>", "<T> {out|gone|off}", "leave out the <T>", "{can|could} you {remove|take out} the <T>", "<T> {cancel karo|kam karo|delete kar do}"]
REMOVE_ONE = ["remove {a |one |}<T>", "one <T> less", "{one|1} less <T>", "{ek|aik} <T> {kam KARO|HATAO|kam}", "<T> kam {karo|kar do|krdo}", "{too many|too much} <P>", "reduce {the |}<P> {by one|}", "fewer <P>", "take out one <T>", "drop {a|one} <T>"]
REMOVE_N = ["remove <N> <P>", "<N> <P> {kam KARO|HATAO}", "<N> less <P>", "<N> fewer <P>", "take {out|away} <N> <P>", "reduce {the |}<P> by <N>", "cut <N> <P>"]
COUNT = ["<N> <P>", "<N> <P>", "make it <N> <P>", "WANT <N> <P>", "{the |}<P> should be <N>", "<N> <P> {CHAHIYE|BANAO|RAKHO|KARO|hon|wala ghar|ka ghar}", "total <N> <P>", "<P> <N> {KARO|RAKHO|}", "with <N> <P>", "change {it |}to <N> <P>", "{only|just|sirf} <N> <P> {CHAHIYE|}", "MUJHE <N> <P> {CHAHIYE|}", "<N> <P> {house|home|ghar}", "we need <N> <P> {in total|altogether|}", "at least <N> <P>", "kam se kam <N> <P>", "set {the |}<P> to <N>", "<N> <P> {please|enough|kaafi hain|bas}", "house with <N> <P>", "it should have <N> <P>",
         "{change|set|make|bring} {the |}{number of |total |}<P> to <N>", "{increase|reduce|decrease|change|bring} {the |}{number of |total |}<P> {from <M> |}to <N>", "{change|reduce|increase|bring} {the |}{number of |}<P> from <M> to <N>", "<N> <P> instead of <M>", "{the |}number of <P> {should be |to be |must be |to |}<N>", "<P> <M> se <N> {KARO|}", "<M> ki jagah <N> <P> {KARO|BANAO|CHAHIYE|}"]
STOREYS = ["<N> {storey|story|storied|storeyed|floor|manzil|manzila|level} {house|home|ghar|building|}", "{make|build} {it |}<N> {storey|storeys|floors|story|stories}", "<N> {floors|manzilen|manzil|storeys} {CHAHIYE|BANAO|RAKHO|KARO|please|}", "WANT <N> {floors|storeys|levels|stories}", "{only|just|sirf} <N> {floor|floors|storey|manzil} {CHAHIYE|BANAO|}", "house with <N> {floors|storeys}", "ghar <N> {manzil|manzila|storey} {ka |}{ho|KARO|BANAO|CHAHIYE}", "<N> {storey|story} {please|}", "{change|reduce|increase|bring} {the |}{number of |}{floors|storeys|stories} {from <M> |}to <N>", "{number of |}{floors|storeys} {should be|to be|:} <N>", "<N> {floors|storeys} instead of <M>", "{floors|manzilen} <M> se <N> KARO", "PUT <N> {floors|storeys} {in total|total}"]
STOREY_WORDS = {1: "no stairs only {ground floor|one floor}|no stairs {make|keep} it ground level|everything on {the ground|one} floor|{all|everything} on ground level|no stairs {CHAHIYE|in the house}|ground level {only|house}|we cant climb stairs keep it on one floor|seedhiyan nahi chahiye sirf ground floor|single storey|single story|single floor|only the ground floor|ground floor only|sirf ground floor|one level|ek manzila|bungalow without upstairs|no upstairs", 2: "double storey|double story|two storied|double storied|do manzila|duplex", 3: "triple storey|triple story|teen manzila|three storied"}
UPPER = ["{ground|g} {plus|+|and} <N>", "{ground|g} {plus|+} <N> {CHAHIYE|BANAO|KARO|house|ghar|building|floors}", "<N> floors {above|over|on top of} {the |}ground{ floor|}", "ground floor {aur|and|plus} <N> {upar|upper floors|more floors}", "g <N>"]
PARKING = ["{parking|space|room|place|jagah|garage|porch} for <N> {cars|car|vehicles}", "<N> car {parking|garage|porch|spaces|space|park}", "<N> {gariyon|garion|gari|cars|gaariyon} ki {parking|jagah|garage} {CHAHIYE|BANAO|}", "<N> {cars|gariyan|gari|car} {parking |}{CHAHIYE|khari hon|ki jagah|}", "WANT {parking|a garage|a porch} for <N> cars", "park <N> cars", "{we|i} have <N> {cars|car}", "hamare paas <N> {gariyan|cars|gaariyan} hain", "<N> car", "<N> cars", "garage for <N>", "make the {garage|porch|parking} for <N> cars", "<N> covered {cars|parkings|parking}",
           "{increase|change|reduce|extend|expand} {the |}{car |}{parking|garage|porch} {space |area |}{to|for} <N> {cars|slots|spaces|vehicles|car}", "PUT {a |}{garage|parking|car porch|car parking} for <N> {cars|vehicles|car}", "{parking|garage} <N> {cars|gariyon} ke liye {BANAO|CHAHIYE|}", "<N> {parking |}{slots|spaces} {CHAHIYE|for cars|}", "PUT {a |}<N> car {garage|parking|porch}", "make {space|room} for <N> {cars|vehicles}"]
SOLAR = ["<N> {kw|kilowatt|kilo watt|kva} {solar|solar system|solar panels|ka solar|solar plates} {LAGAO|CHAHIYE|please|}", "solar <N> {kw|kilowatt} {LAGAO|KARO|ka|}", "{add|install|put|make it} {a |}<N> {kw|kilowatt} {solar|solar system|system|solar panels}", "WANT <N> {kw|kilowatt} {of |}solar", "solar system <N> kw {CHAHIYE|}", "{increase|change|upgrade} {the |}solar {system |power |panels |}to <N> {kw|kilowatt}", "PUT {a |}<N> {kw|kilowatt} {solar|solar system|solar panels} {on the roof|}"]
KIDS = {
    "girls_rooms": "my daughter needs {a|her own} room|beti ke liye {alag |}{kamra|room} {CHAHIYE|BANAO}|a room for {my|our} {little |}girl|{meri |}beti ka {alag |}kamra {BANAO|CHAHIYE}|room for our daughter|we have a daughter|larki ka kamra {BANAO|CHAHIYE}",
    "boys_rooms": "my son needs {a|his own} room|bete ke liye {alag |}{kamra|room} {CHAHIYE|BANAO}|a room for {my|our} {little |}boy|{mere |}bete ka {alag |}kamra {BANAO|CHAHIYE}|room for our son|we have a son|larke ka kamra {BANAO|CHAHIYE}",
    "guest_room": "guests {often |}{come|stay} {over |}|mehman aate {rehte |}hain|place for guests to {stay|sleep}|room where guests can stay|mehmanon ke rehne ki jagah {CHAHIYE|BANAO}", "playroom": "bachon ke khelne ki jagah {BANAO|CHAHIYE}|{place|area|room} {for|where} {the |my |}{kids|children} {to|can} play|bache kahan khelenge",
    "study": "i work from home|{place|room|desk} {to|where i can} {study|work}|office ka kaam ghar se karta hoon|bachon ki parhai ke liye {kamra|jagah} {CHAHIYE|BANAO}", "prayer": "{jagah|kamra} namaz {parhne |}ke liye {CHAHIYE|BANAO}|{somewhere|a place|a quiet place} to pray|namaz parhne ki jagah {BANAO|CHAHIYE}", "gym": "{place|room} to {exercise|work out}|exercise karne ki jagah {BANAO|CHAHIYE}|i want to work out at home",
    "washing_area": "{place|area|room} {to|where we can} {wash|dry} {the |}clothes|kapre dhone ki jagah {CHAHIYE|BANAO}|kapre sukhane ki jagah {BANAO|CHAHIYE}|washing machine kahan rakhein", "store": "{place|room} to {store|keep} {things|stuff|our things}|saman rakhne ki jagah {CHAHIYE|BANAO}", "cinema": "{place|room} to watch {movies|films}|filmein dekhne ka kamra {BANAO|CHAHIYE}",
    "library": "{place|room} for {my |our |}books|kitabein rakhne ka kamra {BANAO|CHAHIYE}", "roof_terrace": "{place|somewhere} to sit on the roof|chhat {par|pe} baithne ki jagah {BANAO|CHAHIYE}|chat pe sitting {BANAO|CHAHIYE}|use the roof for sitting", "dining_room": "{place|room|table} {to|where we can} eat {together|}|khana khane ki {alag |}jagah {BANAO|CHAHIYE}",
    "solar": "{we want to save|save} electricity|bijli ka bill kam {karo|KARO|karna hai}|load shedding ka hal|electricity from the sun|bijli ka masla hai solar LAGAO", "carport": "{shade|cover|roof} {for|over} {the |my |}{car|cars|drive|driveway}|gari dhoop mein khari hoti hai|dhoop se gari bachao", "geyser": "hot water {in the bathrooms|in winter|}|{sardiyon mein |}garam pani {CHAHIYE|ka intezam karo}",
    "front_yard": "{some |}{green|greenery|plants|garden} {in front|at the front}|samne {thora |}{garden|lawn} {BANAO|CHAHIYE}", "back_yard": "{some |}{green|garden|greenery} {behind|at the back}|peeche {garden|lawn} {BANAO|CHAHIYE}", "upper_kitchen": "{kitchen|a kitchen} on {the |}{first|upper|top} floor {too|also|}|upar {bhi |}{kitchen|bawarchi khana} {BANAO|CHAHIYE}|{a |}separate kitchen upstairs",
}
SINGLE = [t for t in grammar.THINGS if t not in ("upper", "solar", "storeys", "bedrooms", "girls_rooms", "boys_rooms", "bathrooms", "parking")]
MANY = ["bedrooms", "bedrooms", "bedrooms", "storeys", "storeys", "girls_rooms", "boys_rooms", "bathrooms", "parking"]
GONE = {"back_yard": ["pool", "vegetables", "patio", "barbecue", "play"], "front_yard": ["fountain", "palms", "zen"], "tub": ["jacuzzi"], "fan": ["chandelier"]}


def thing(rnd, action=None):
    action = action or rnd.choices(["add", "remove", "count"], [5, 4, 5])[0]
    if action == "count":
        kind = rnd.choices(["bedrooms", "storeys", "upper", "parking", "solar", "girls_rooms", "boys_rooms", "bathrooms"], [6, 4, 1.2, 4, 2, 0.8, 0.8, 1])[0]
        n = rnd.choice({"bedrooms": [1, 2, 3, 3, 4, 4, 5, 6, 7, 8, 10], "storeys": [1, 2, 2, 3, 3, 4, 5], "upper": [1, 1, 2, 2, 3, 4], "parking": [1, 1, 2, 2, 3, 4, 5, 6, 10], "solar": [3, 5, 5, 8, 10, 10, 12, 15, 20, 7, 6], "girls_rooms": [1, 2, 2, 3], "boys_rooms": [1, 2, 2, 3], "bathrooms": [1, 2, 3, 4, 5, 6]}[kind])
        if kind == "storeys" and n in STOREY_WORDS and rnd.random() < 0.3:
            return fill(rnd, rnd.choice(options(STOREY_WORDS[n]))) + rnd.choice(["", " house", " ghar", " ghar chahiye", " please", " building"]), [f"count storeys {n}"]
        if kind == "parking" and n <= 2 and rnd.random() < 0.3:
            return fill(rnd, rnd.choice(["PUT {a |}<T>", "<T>", "WANT {a |}<T>", "<T> {CHAHIYE|BANAO|please}"]), T=fill(rnd, "{single|one car|1 car|single car} {garage|parking|porch|car porch}" if n == 1 else "{double|double car|two car|2 car} {garage|garage parking|parking|porch|car porch}")), [f"count parking <{n}>"]
        patterns = {"storeys": STOREYS, "upper": UPPER, "parking": PARKING, "solar": SOLAR}.get(kind, COUNT)
        return fill(rnd, rnd.choice(patterns), N=number(rnd, n), M=number(rnd, rnd.choice([m for m in range(1, 8) if m != n])), P=pick(rnd, W.THINGS[kind][1] or "x")), [f"count {kind} <{n}>"]
    if rnd.random() < 0.42:
        kind = rnd.choice(MANY)
        one, several = W.THINGS[kind]
        if kind != "parking" and rnd.random() < 0.4:
            n = rnd.choice([2, 2, 2, 3, 3, 4])
            return fill(rnd, rnd.choice(ADD_N if action == "add" else REMOVE_N), N=number(rnd, n), P=pick(rnd, several)), [f"{action} {kind} <{n}>"]
        if action == "add" and kind in KIDS and rnd.random() < 0.4:
            return fill(rnd, rnd.choice(options(KIDS[kind]))), [f"add {kind}"]
        said = pick(rnd, one)
        if kind == "storeys" and rnd.random() < 0.25:
            return pick(rnd, "add another floor on top|ek manzil aur upar|one more level on top|build one more floor above|upar ek aur floor" if action == "add" else "remove the top floor|top floor hata do|upar wali manzil hata do|take off the top floor|one floor less|aakhri manzil hata do|upar ka floor nahi chahiye"), [f"{action} storeys"]
        if kind == "parking":
            if action == "add" and rnd.random() < 0.4:
                return pick(rnd, "one more car|space for another car|parking for one more car|ek aur gari ki jagah|ek aur gari ki parking|another car space|more car parking|more parking|more parking space|more car parking spaces|increase the parking|increase car parking|parking barhao|zyada parking chahiye|extend the car parking|more space for cars|more parking spaces|bigger parking for another car"), ["add parking"]
            return fill(rnd, rnd.choice(ADD if action == "add" else REMOVE), T=said), [f"{action} parking"]
        return fill(rnd, rnd.choice(ADD_MORE if action == "add" else REMOVE_ONE), T=said, P=pick(rnd, several)), [f"{action} {kind}"]
    kind = rnd.choice([*SINGLE, "solar", "solar"])
    if action == "remove" and kind in GONE and rnd.random() < 0.35:
        value = rnd.choice(GONE[kind])
        named = [p[1:] for p in W.VALUES[kind][value].split("|") if p[0] == "*"] or [value]
        return fill(rnd, rnd.choice(REMOVE), T=rnd.choice(named)), [f"remove {kind}"]
    if action == "add" and kind in KIDS and rnd.random() < 0.35:
        return fill(rnd, rnd.choice(options(KIDS[kind]))), [f"add {kind}"]
    said = pick(rnd, W.THINGS[kind][0])
    if kind in grammar.ROOM_THINGS and rnd.random() < 0.45:
        english, urdu, place = where(rnd, ["bathroom"] if kind in ("tub", "shower", "closet") else None)
        text = fill(rnd, rnd.choice(["PUT {a |}<T> {in|to|for|into} {the |my |our |}<R>", "PUT {a |}<T> {in|to} {the |}<R>", "PUT {a |}<T> <U> MEIN", "<T> {for|in} {the |}<R>", "<U> MEIN <T> {LAGAO|CHAHIYE|add karo}", "<T> in the <R>", "the <R> needs {a |}<T>", "WANT {a |}<T> in the <R>"] if action == "add" else ["{remove|take|delete} {the |}<T> {from|in|out of} {the |my |}<R>", "{remove|no} <T> {from|in} {the |}<R>", "remove the <T> {from|in} the <R>", "no <T> in the <R>", "<U> {se|MEIN|KA} <T> HATAO", "<R> without {a |}<T>", "take the <T> out of the <R>", "{we |i |}dont {want|need} {a |}<T> in the <R>", "<U> MEIN <T> nahi CHAHIYE"]), T=said, R=english, U=urdu)
        return text, [f"{action} {kind} {place}"]
    return fill(rnd, rnd.choice(ADD if action == "add" else REMOVE), T=said), [f"{action} {kind}"]


# ---- sizes ----

FT = "{feet|ft|foot|fit|feet|ft|}"
GAZ = "{gaz|gaz|sq yd|sq yards|yards|square yards|gz|yard|sq yard|yds|guz}"
SIZES = {
    "plot": [f"{{my |the |our |}}plot {{is |size |area |of |size is |}}<N> {GAZ}", f"<N> {GAZ}", f"<N> {GAZ} {{ka |}}{{plot|ghar|house|makan}} {{hai|CHAHIYE|}}", f"plot <N> {GAZ} {{ka |}}{{hai|KARO|}}", f"{{change|make|set}} the plot {{to |size to |}}<N> {GAZ}", f"mera plot <N> {GAZ} ka hai", f"<N> {GAZ} {{plot|house|home}}", f"{{i|we}} have {{a |}}<N> {GAZ} {{plot|of land|}}", f"plot size <N> {GAZ}", "plot size <N>", "plot of <N>", f"{{reduce|increase|extend|change|set}} {{the |my |}}{{plot|plot size|plot area|land|size of the plot}} to <N> {GAZ}"],
    "plot_sqft": ["{reduce|increase|change|set|make|bring} {the |my |}{house|plot|total|covered|floor|land} {area|size} to <N> {sq ft|square feet|sqft}", "{reduce|increase} {the |my |}{house|plot} to <N> {sq ft|square feet|sqft}", "<N> {sq ft|square feet|sqft|sq feet|square foot} {plot|house|ka plot|}", "plot {is |size |area |}<N> {sq ft|square feet|sqft|sq feet}", "mera plot <N> {square feet|sq ft} {ka |}hai"], "plot_marla": ["<N> marla", "<N> marla {plot|house|ka plot|ghar|ka ghar|makan}", "plot <N> marla {hai|ka hai|}", "{my plot is|i have} <N> marla"],
    "plot_kanal": ["<N> kanal", "<N> kanal {plot|house|ka plot|ghar|ka ghar|kothi}", "plot <N> kanal {hai|ka hai|}", "{my plot is|i have} <N> kanal"],
    "plot_width": [f"plot {{width|front|frontage}} {{is |of |}}<N> {FT}", "{the |my |}plot is <N> {feet|ft} wide", "<N> {feet|ft} wide plot", "plot {ki chaurai|ka front} <N> {feet|ft} {hai|KARO|}", f"width of {{the |}}plot <N> {FT}", "{make|set} the plot <N> {feet|ft} wide", "<N> {feet|ft} front {ka plot|hai|plot}"],
    "plot_depth": [f"plot {{depth|length}} {{is |}}<N> {FT}", "{the |my |}plot is <N> {feet|ft} {deep|long}", "<N> {feet|ft} deep plot", "plot ki {lambai|gehrai} <N> {feet|ft} {hai|KARO|}", f"{{depth|length}} of {{the |}}plot <N> {FT}"],
    "front_space": ["{increase|reduce|change|set} {the |}front {yard|space|setback|open space} to <N> {feet|ft}", f"leave <N> {FT} {{open |empty |free |}}{{in front|at the front|on the front side}}", f"front {{space|setback|open space|gap}} <N> {FT}", "{samne|aage|agay} <N> {feet|ft} {khali|jagah|khuli jagah} {chhoro|RAKHO|chor do|}", "<N> {ft|feet} front setback", "<N> {feet|ft} {space|gap} {in front|at the front}", "make the front space <N> {feet|ft}"],
    "back_space": ["{increase|reduce|change|set} {the |}{back|rear} {yard|space|setback|open space} to <N> {feet|ft}", f"leave <N> {FT} {{open |empty |free |}}{{behind|at the back|at the rear|on the back side}}", f"{{back|rear}} {{space|setback|open space|gap}} <N> {FT}", "{peeche|peechay|pichli taraf} <N> {feet|ft} {khali|jagah|khuli jagah} {chhoro|RAKHO|chor do|}", "<N> {ft|feet} rear setback", "<N> {feet|ft} {space|gap} {behind the house|at the back}"],
    "left_space": [f"leave <N> {FT} {{open |empty |}}on the left {{side|}}", f"left {{side |}}{{space|setback|gap}} <N> {FT}", "{left side|baen taraf} <N> {feet|ft} {khali|jagah} {chhoro|RAKHO|}", "<N> {feet|ft} on the left side"], "right_space": [f"leave <N> {FT} {{open |empty |}}on the right {{side|}}", f"right {{side |}}{{space|setback|gap}} <N> {FT}", "{right side|daen taraf} <N> {feet|ft} {khali|jagah} {chhoro|RAKHO|}", "<N> {feet|ft} on the right side"],
    "floor_height": ["{increase|raise|reduce|lower|change|set} {the |}{ceiling|floor|room} height to <N> {feet|ft}", f"{{ceiling|floor|room|storey|roof}} height {{should be |of |to |}}<N> {FT}", "{make|set} the ceilings <N> {feet|ft} {high|}", "{chhat|ceiling|chat} ki {oonchai|unchai} <N> {feet|ft} {RAKHO|KARO|}", "<N> {feet|ft} {high|} ceilings", f"floor to floor <N> {FT}", "{rooms|floors} <N> {feet|ft} high", "<N> {feet|ft} ceiling height", "height of {the |each |}{floor|floors|ceiling} <N> {feet|ft}"],
    "window_width": ["{make the |}windows <N> {feet|ft} wide", f"window width {{to |of |}}<N> {FT}", "{khirki|khirkiyon} ki chaurai <N> {feet|ft} {RAKHO|KARO|}", "<N> {feet|ft} wide windows", "width of the windows <N>"], "window_height": ["{make the |}windows <N> {feet|ft} {high|tall}", f"window height {{to |of |}}<N> {FT}", "{khirki|khirkiyon} ki {oonchai|unchai} <N> {feet|ft} {RAKHO|KARO|}", "<N> {feet|ft} {high|tall} windows", "height of the windows <N>"],
    "width": ["{increase|reduce|change|extend|set} {the |}<R> width to <N> {feet|ft}", "{increase|reduce|change|set} {the |}width of {the |}<R> to <N> {feet|ft}", "{make |}{the |my |}<R> <N> {feet|ft} wide", f"<R> width {{to |of |should be |}}<N> {FT}", "<U> ki chaurai <N> {feet|ft} {KARO|RAKHO|}", "{the |}<R> should be <N> {feet|ft} wide", "widen the <R> to <N> {feet|ft}", "<N> {feet|ft} wide <R>", "width of the <R> <N> {feet|ft|}", "<U> <N> {feet|ft} {chaura|chora|wide} {KARO|}"],
    "depth": ["{increase|reduce|change|extend|set} {the |}<R> {length|depth} to <N> {feet|ft}", "{increase|reduce|change|set} {the |}{length|depth} of {the |}<R> to <N> {feet|ft}", "{make |}{the |my |}<R> <N> {feet|ft} {deep|long}", f"<R> {{depth|length}} {{to |of |should be |}}<N> {FT}", "<U> ki {lambai|gehrai} <N> {feet|ft} {KARO|RAKHO|}", "<N> {feet|ft} {long|deep} <R>", "{length|depth} of the <R> <N> {feet|ft|}", "<U> <N> {feet|ft} {lamba|long} {KARO|}"],
}
RANGES = {"plot": [80, 120, 120, 150, 200, 200, 240, 240, 300, 350, 400, 400, 500, 500, 600, 800, 1000, 1200], "plot_sqft": [900, 1080, 1200, 1800, 2160, 2400, 2700, 3600, 4500, 9000], "plot_marla": [3, 4, 5, 7, 8, 10, 12, 15], "plot_kanal": [1, 1, 2], "plot_width": [*range(18, 80)], "plot_depth": [*range(30, 130, 5)], "front_space": [*range(3, 26)], "back_space": [*range(3, 26)],
          "left_space": [*range(3, 14)], "right_space": [*range(3, 14)], "floor_height": [10, 10.5, 11, 11.5, 12, 13, 9, 14], "window_width": [3, 4, 5, 6, 7, 8, 4.5, 5.5], "window_height": [3, 4, 5, 6, 7, 4.5], "width": [*range(8, 31), 12.5, 14.5], "depth": [*range(8, 31)]}
GROW_WORDS = {"more": ("bigger|larger|more spacious|a bit bigger|much bigger|a little larger", "bara|bari|thora bara|aur bara|khula|zyada bara|barra|thori bari|aur bari"), "less": ("smaller|a bit smaller|tighter|much smaller|a little smaller", "chota|choti|thora chota|chhota|aur chota|thori choti|chhoti")}
UNITS = "percent|feet|ft|sq ft|square feet|square yards|gaz|yards|square meters|meters||".split("|")
GROW_NAMES = {"plot": ("plot|plot|plot|plot|land|total area|floor area|covered area|house area|floor space|living space|floor size|total floor area|house size|square footage|size of the house", "plot|plot|ghar|zameen|floor area|covered area"), "front_space": ("front yard|space in front|front open space|front garden", "front yard|samne ki jagah|aage ki jagah"), "back_space": ("back yard|space behind the house|backyard|back garden", "back yard|peeche ki jagah|pichla sehan"), "left_space": ("space on the left|left side space|left passage", "left side ki jagah|baen taraf ki jagah"),
              "right_space": ("space on the right|right side space|right passage", "right side ki jagah|daen taraf ki jagah"), "windows": ("windows|all windows|house windows|window|the windows", "khirkiyan|windows|khirkian|khirki"), "balcony": ("balcony|balconies", "balcony"), "solar": ("solar system|solar", "solar|solar system")}
GROW_FIXED = {
    ("more", "floor_height"): "higher ceilings|ceiling oonchi karo|taller rooms|make the ceilings higher|ceiling thori oonchi kar do|more ceiling height|raise the ceiling|chhat oonchi karo|high ceilings please|increase the height of the rooms|{increase|raise} {the |}{ceiling|room|floor|roof} height {again|a bit|slightly|by <N> {feet|foot|inches}|in the {lounge|bedrooms|master bedroom|kitchen}|}|{the |}{ceilings|ceiling|rooms} should be {higher|taller}|high ceilings {in the lounge|everywhere|}", ("less", "floor_height"): "lower ceilings|ceiling neechi karo|make the ceilings lower|chhat neechi kar do|ceilings are too high|reduce the ceiling height|less ceiling height|{reduce|decrease|lower} {the |}{ceiling|room|floor} height {again|a bit|slightly|by <N> {feet|foot|inches}|}|{the |}{ceilings|ceiling} should be lower",
    ("more", "windows"): "windows on {all|every} {sides|side}|windows everywhere|{lots of|many|plenty of|big|large|huge|bigger} windows{ everywhere| for more light| to let in {sunlight|light}| in all rooms|}|{let in |}more {light|sunlight|daylight|natural light} {inside|in the rooms|}|zyada roshni {CHAHIYE|}|brighter rooms|{add|install} more windows|windows more add KARO|increase {the |}number of windows|{aur|zyada} khirkiyan {LAGAO|CHAHIYE}",
    ("less", "windows"): "fewer windows|less windows|remove some windows|too many windows|windows kam KARO|{reduce|decrease} {the |}number of windows|khirkiyan kam KARO",
    ("more", "window_width"): "wider windows|make the windows wider|khirkiyan chaudi karo|windows ko chora karo|increase the window width", ("less", "window_width"): "narrower windows|make the windows narrower|khirkiyan kam chaudi karo|reduce the window width", ("more", "window_height"): "higher windows|make the windows taller|taller windows|khirkiyan oonchi karo|increase the window height|windows ki height barhao",
    ("less", "window_height"): "shorter windows|make the windows shorter|reduce the window height|lower windows|windows ki height kam karo", ("more", "solar"): "more solar panels|zyada solar|more panels|solar barhao|a stronger solar system|solar panels zyada karo", ("less", "solar"): "fewer solar panels|less solar|solar kam karo|fewer panels|solar panels kam kar do",
    ("more", "front_space"): "more space in front|leave more space in front|samne zyada jagah chhoro|a deeper front yard|aage zyada khuli jagah", ("less", "front_space"): "less space in front|samne kam jagah chhoro|a shorter front yard", ("more", "back_space"): "more space behind|peeche zyada jagah chhoro|more open space at the back|leave more room at the back", ("less", "back_space"): "less space behind|peeche kam jagah chhoro",
}
GROW = {
    "more": ["double {the |}<R>", "<R> {size |area |}doubled {please|}", "<R> {two times|twice as} {bigger|big}", "increase {the |}<R> {size |area |}KARO", "<R> {size |area |}increase KARO", "<R> {big|bigger|large} KARO", "{make |}{the |my |}<R> <B>", "<B> <R>", "WANT a <B> <R>", "<U> <S> {KARO|BANAO|CHAHIYE|KARO}", "<U> ko <S> {KARO|BANAO}", "{the |}<R> is too small", "<U> {bohat |buhat |}{chota|choti|chhota} hai", "increase the size of {the |}<R>", "{enlarge|expand|extend} the <R>", "more space in the <R>", "<U> MEIN zyada jagah {CHAHIYE|}", "<U> ka size {barhao|barha do|bara karo}",
             "{increase|expand|enlarge|extend} {the |my |our |}<R> {size |area |space |}{by <N> <X>|slightly|a bit|a little|more|again|further|}", "{increase|expand|enlarge|extend} {the |}<R> {size|area|}", "make {the |my |}<R> <N> <X> {bigger|larger}", "{a |}{big|large|spacious|huge|very big} <R>", "<R> size {increase|bara} {KARO|}", "double the size of {the |}<R>", "{the |}<R> should be {bigger|larger|more spacious}", "add {more |<N> <X> |}{space |}to {the |}<R>", "<R> {bigger|barhao|increase karo}"],
    "less": ["reduce {the |}<R> {size |area |}KARO", "<R> {size |area |}reduce KARO", "<R> {small|smaller} KARO", "half {the |}<R> {size|area}", "{make |}{the |my |}<R> <B>", "<B> <R>", "WANT a <B> <R>", "<U> <S> {KARO|BANAO|CHAHIYE|KARO}", "<U> ko <S> {KARO|BANAO}", "{the |}<R> is too {big|large}", "<U> {bohat |buhat |}{bara|bari} hai", "reduce the size of {the |}<R>", "{shrink|reduce} the <R>", "less space in the <R>", "<U> ka size {kam karo|chota karo|kam kar do}",
             "{reduce|decrease|shrink|cut} {the |my |our |}<R> {size |area |space |}{by <N> <X>|slightly|a bit|a little|again|further|}", "{reduce|decrease|shrink} {the |}<R> {size|area|}", "make {the |my |}<R> <N> <X> smaller", "{a |}{small|little|very small} <R>", "<R> size {reduce|kam|chota} {KARO|}", "{the |}<R> should be smaller", "<R> {kam karo|reduce karo}"],
}
GROW_IT = {"more": "make it bigger|bigger|bara karo|isko bara karo|aur bara|a bit bigger|make it larger|bigger please|isay bara kar do|too small|thora aur bara|increase it", "less": "make it smaller|smaller|chota karo|isko chota karo|aur chota|a bit smaller|smaller please|isay chota kar do|too big|thora chota|decrease it"}
SIZED = [r for r in grammar.ROOMS if r not in ("here", "all")]


def size(rnd):
    chance = rnd.random()
    if chance < 0.1:  # 30 by 60
        a, b = rnd.choice(RANGES["plot_width"]), rnd.choice(RANGES["plot_depth"])
        pattern = rnd.choice(["<A> <X> <B>", "<A> <X> <B> {feet |ft |}{plot|ka plot|house|}", "{my |the |}plot {is |size |}<A> <X> <B> {feet|ft|}", "plot <A> <X> <B> {feet |}{hai|ka hai|}", "<A> feet <X> <B> feet {plot|}"])
        return fill(rnd, pattern, A=a, B=b, X=rnd.choice(["x", "x", "by", "*", "into", "by"])), [f"size plot_width <{a}>", f"size plot_depth <{b}>"]
    if chance < 0.18:
        a, b = rnd.randint(8, 24), rnd.randint(8, 24)
        english, urdu, place = where(rnd, SIZED)
        pattern = rnd.choice(["{make |}{the |}<R> <A> <X> <B> {feet|ft|}", "<A> <X> <B> {feet |ft |}<R>", "<U> <A> <X> <B> {KARO|ka KARO|}", "<R> {should be|of} <A> <X> <B>", "WANT a <A> <X> <B> <R>"])
        return fill(rnd, pattern, A=a, B=b, X=rnd.choice(["x", "x", "by", "*"]), R=english, U=urdu), [f"size width <{a}> {place}", f"size depth <{b}> {place}"]
    measure = rnd.choices([*SIZES], [7, 1, 1.5, 1.2, 2, 1, 1.5, 1.5, 0.8, 0.8, 2, 1.2, 1.2, 3, 1.5])[0]
    n = rnd.choice(RANGES[measure])
    english, urdu, place = where(rnd, SIZED)
    text = fill(rnd, rnd.choice(SIZES[measure]), N=number(rnd, n, 0.88), R=english, U=urdu)
    if measure == "plot" and n % 100 == 0 and n <= 900 and rnd.random() < 0.1:
        text = text.replace(str(n), f"{pick(rnd, SPELLED[n // 100])} {rnd.choice(['sau', 'sau', 'hundred'])}")
    elif measure == "plot" and n in (120, 150, 240, 350) and rnd.random() < 0.12:
        tens = {20: "bees", 50: "pachas", 40: "chalis"}[n % 100]
        text = text.replace(str(n), f"{pick(rnd, SPELLED[n // 100])} {rnd.choice(['sau', 'sau', 'so'])} {tens}")
    return text, [f"size {measure} <{n}>" + (f" {place}" if measure in ("width", "depth") else "")]


def grow(rnd):
    way = rnd.choice(["more", "less"]) if rnd.random() < 0.8 else "more"
    chance = rnd.random()
    if chance < 0.08:
        return pick(rnd, GROW_IT[way]), [f"{way} it"]
    if chance < 0.3:
        key = rnd.choice([k for k in GROW_FIXED if k[0] == way])
        return fill(rnd, rnd.choice(options(GROW_FIXED[key])), N=rnd.randint(1, 5)), [" ".join(key)]
    english_way, urdu_way = (pick(rnd, w) for w in GROW_WORDS[way])
    if chance < 0.55:
        measure = rnd.choice([*GROW_NAMES, "windows", "windows"])
        english, urdu = (pick(rnd, names) for names in GROW_NAMES[measure])
        request = f"{way} {measure}"
    else:
        english, urdu, place = where(rnd, SIZED)
        request = f"{way} size {place}"
    return fill(rnd, rnd.choice(GROW[way]), R=english, U=urdu, B=english_way, S=urdu_way, N=number(rnd, rnd.choice([1, 2, 3, 4, 5, 10, 10, 15, 20, 25, 50, 50, 100])), X=rnd.choice(UNITS)), [request]


# ---- opening choices, themes, whole designs, going somewhere ----

OPEN = ["change {the |my |}<T>", "change {the |my |}<T>", "show me {other|more|some|different|new|all|the} <T>", "<T> BADLO", "<T> BADLO", "<T> {options|designs|choices|styles}", "{other|different|another|new} <T>", "i {dont|do not} like {the |this |}<T>", "<T> {pasand nahi|achha nahi|theek nahi} {aya|lag raha|hai|}", "<T> ke {design|options|styles} DIKHAO", "{what|which} <T> {are there|can i have|can i choose|do you have}",
        "let me {choose|pick|select} {the |a |}<T>", "i want to {change|choose|select} {the |my |}<T>", "{doosre|dusre|aur|naye|koi aur} <T> DIKHAO", "<T>", "{can|could} i {change|see other} <T>", "{koi |}aur <T>", "<T> choose karna hai", "different <T> please", "update {the |}<T>", "{improve|upgrade|redesign|redo|modernise|refresh|rethink} {the |my |}<T>", "fix the <T> {design|style|look}", "new <T> {please|dein|DIKHAO|CHAHIYE|}", "<T> change {KARO|kar dein|}", "<T> {needs|need} {a change|to change|something better|improvement}", "show {me |}{different|other|more} <T>"]
OPEN_ROOMY = ["<R> <T> {needed|required|need to change|{needs|need} work}", "<R> <T> change KARO", "new <R> <T>", "<U> MEIN <T> change KARO", "change the <R> <T>", "change the <T> in {the |}<R>", "<U> KA <T> BADLO", "<U> KA <T> BADLO", "other <T> for the <R>", "<R> <T> {options|designs|}", "i dont like the <T> in the <R>", "show me <T> for {the |}<R>", "<U> ke liye <T> DIKHAO"]
THEME = ["<T> {theme|interior|furniture|interiors|decor|interior style}", "<T> {theme|interior} {CHAHIYE|LAGAO|KARO|}", "make {the interior|the inside|the furniture} <T>", "WANT {a |}<T> {theme|interior|decor}", "interior <T> {KARO|style mein|ho|}", "andar se <T> {KARO|look CHAHIYE}", "decorate it in {a |}<T> style"]
THEME_ROOMY = ["<T> <R> design", "<T> <R> design", "<R> {in |}{a |}<T> design", "<T> {theme|style|look|decor|interior} {in|for} {the |my |}<R>", "make {the |my |}<R> {look |}<T>", "<T> <R>", "<T> {theme |style |}<R>", "<U> ko <T> {BANAO|KARO|look do|style do}", "<U> MEIN <T> {theme|style} {LAGAO|CHAHIYE|KARO|}", "decorate {the |}<R> in {a |}<T> style", "<R> {in|with} {a |}<T> {style|theme|look}", "<U> <T> {style mein |jaisa |}{KARO|BANAO|CHAHIYE|}", "give {the |my |}<R> a <T> {look|feel|style|theme}", "WANT {a |}<T> <R>", "{the |}<R> should {look|feel|be} <T>"]
HOUSE = ["make {it|the house|the front|the outside|the building} look like {a |an |the |}<T>", "i want {it|the house} to look like {a |the |}<T>", "{front|ghar|bahar} <T> {jaisa|jaisi} {BANAO|CHAHIYE|KARO|}", "make it like {a |the |}<T>", "<T> {design|style house|}", "show me {the |a |}<T>", "WANT {a |the |}<T>", "<T> {BANAO|CHAHIYE|DIKHAO|LAGAO}", "{use|try|load|pick|choose} the <T> {design|}", "<T> {jaisa|type} {ghar|house|design} {CHAHIYE|BANAO|}", "build {me |}a <T>", "ghar <T> jaisa {BANAO|ho|}", "{change|switch|turn} it {to|into} {a |the |}<T>", "something like {a |the |}<T>"]
SHAPE = ["<T> {house|plan|building|home|ghar|design|layout}", "make {it|the house|the building} <T>", "<T> {shape |}{ka|ki} {ghar|building|house} {CHAHIYE|BANAO|}", "{the |}house should be <T>", "<T> {wala |}ghar {CHAHIYE|BANAO}", "change the {shape|house shape} to <T>", "WANT {a |an |}<T> {house|building|plan}", "ghar <T> {ho|BANAO|KARO}", "house shape <T>", "ghar ki shape <T> {KARO|ho|}", "build it <T>"]
SHOW = {
    "outside": "show me the outside|bahar se dikhao|go outside|exterior view|outside view|bahar chalo|take me outside|let me see it from outside|bahar ka view|exit the house|bahar niklo|show the exterior", "front": "front view|show the front|samne se dikhao|from the front|street view|front side dikhao|see it from the street|look at the front|front se dikhao|show me the front elevation|aage se dikhao",
    "back": "back view|peeche se dikhao|show me the back|rear view|from behind|back side dikhao|look at the back|see it from behind|back se dikhao|peechay ka view", "top": "top view|from above|upar se dikhao|birds eye view|drone view|aerial view|see it from above|view from the top|upar se view|look down from above", "corner": "corner view|3d view|from the corner|side view|show me the side|kone se dikhao|see it from the side|perspective view|side se dikhao",
    "plan": "floor plan|show the plan|naqsha|naksha|naqsha dikhao|2d plan|map of the house|plan dikhao|layout dikhao|show me the floor plan|open the floor plan|house plan|show me the layout|room plan|ghar ka naqsha", "inside": "go inside|walk inside|andar chalo|andar se dikhao|take me inside|interior view|walk through the house|let me walk around|andar le chalo|see it from the inside|enter the house|show me the inside|ghar ke andar jao|andar ka view",
    "roof": "show the roof|go to the roof|chat dikhao|take me to the terrace|chhat par chalo|see the roof|roof dikhao|show me the terrace|chat pe le chalo|go up to the roof", "materials": "show the materials|material list|cement kitna lagega|how much cement|how many blocks|how many bricks|kitna sariya lagega|how much steel|material quantities|list of materials|kitna cement chahiye|how many bags of cement|kitni eentein lagengi|sariya kitna|materials ki list|quantity of materials|how many tiles do i need|grey structure materials",
    "sizes": "show sizes|measurements|room sizes|dimensions|kamron ke size|open the sizes|size of the rooms|custom sizes|i want to enter my own measurements|size change karna hai|room dimensions|apne size daalne hain",
}
SHOW_FLOOR = {"plan": ["<L> {floor |}plan", "plan of the <L>", "<L> {ka|ki} {naqsha|plan|naksha} {DIKHAO|}", "show me the <L> plan", "naqsha <L> ka {DIKHAO|}", "layout of the <L>"], "inside": ["go to the <L>", "<L> {par|pe} {chalo|jao|le chalo}", "take me {to the |}<L>", "show me the <L>", "<L> DIKHAO", "let me see the <L>", "walk on the <L>"]}
FLOOR_NAMES = {"ground": "ground floor|lower floor|neeche wali manzil|ground", "first": "first floor|upper floor|1st floor|pehli manzil|upstairs|upar wali manzil", "second": "second floor|2nd floor|doosri manzil", "third": "third floor|3rd floor|teesri manzil", "fourth": "fourth floor|4th floor"}
SHOW_AT = ["show me {the |my |}<R>", "go to {the |}<R>", "<U> {DIKHAO|DIKHAO|MEIN chalo|MEIN le chalo|MEIN jao}", "take me to {the |}<R>", "{let me|i want to|can i} see {the |my |}<R>", "visit the <R>", "{enter|walk into|step into} the <R>", "<R> {view|DIKHAO}", "how does the <R> look", "<U> kaisa {lag raha hai|dikhta hai|hai}", "show <R>"]
SINGLES = {
    "undo": "ye theek nahi wapas lo|ye acha nahi laga wapas karo|pasand nahi aya wapas kar do|nahi ye nahi wapas lo|wapas lo|wapas le lo|ye galat hai wapas karo|that looks bad undo|i dont like it go back|no go back|bring back the old one|pehle wala behtar tha|remove the last change|it was better before|undo|undo that|undo the last change|go back|wapas karo|wapas|pehle jaisa kar do|pehle wala theek tha|revert|cancel that|take that back|wapis karo|ulta karo|not that go back|i dont like that change it back|back|previous one was better|pichla wala wapas lao|undo karo|undo kar do|ghalti ho gayi wapas karo|put it back|change it back|wapas pehle wala|no undo it|galti se hua wapas karo|restore the last one|ctrl z|purana wala",
    "restart": "start over|start again|reset|reset everything|new design|begin again|shuru se karo|sab khatam karo|naya ghar shuru karo|clear everything|from the beginning|phir se shuru karo|dobara shuru karo|start from scratch|sab reset kar do|erase everything|naye siray se|fresh start|delete everything and start again|sab kuch hata do|wipe it|start a new house",
    "surprise": "surprise me|random design|kuch naya dikhao|koi bhi design|show me something random|anything|you choose|khud se bana do|random|give me a random house|apni marzi ka banao|kuch alag dikhao|mix it up|shuffle|i dont know you decide|koi aur design|something different|kuch bhi bana do|feeling lucky|show me something new",
    "cheaper": "make it cheaper|cheaper|sasta karo|reduce the cost|bring the price down|too expensive|bohat mehnga hai|budget kam hai|kam paise mein banao|lower the cost|less expensive|save money|kharcha kam karo|sasta ghar chahiye|cost kam karo|i cant afford this|my budget is less|how can i save money|thora sasta|kam budget|price kam karo|cut the cost|its over my budget|itne paise nahi hain|mehnga hai|out of my budget|reduce the budget|sasta wala|low cost house|make it more affordable",
    "cost": "how much will it cost|what is the cost|total cost|kitna kharcha ayega|kitne paise lagenge|price|cost|estimate|kharcha|kitne ka banega|construction cost|what will i pay|total price|show me the cost|cost breakdown|how much money|kitna kharcha hoga|budget kitna chahiye|cost batao|how much for this house|kul kharcha|rate|per square foot rate|what does it cost to build|kitne lakh lagenge|kitne crore|grey structure cost|finishing cost|price kya hai|estimate do|explain the cost|why is it so expensive",
    "forecast": "will prices go up|price forecast|agle saal kitna hoga|cement ka rate barhega|should i wait|build now or later|future cost|prices next year|qeematein barhengi|kya abhi banana chahiye|what will it cost next year|forecast|cost in 6 months|steel ka rate barhega kya|agle mahine rate|is it better to wait|price prediction|will cement get cheaper|kya wait karna chahiye|mehngai kitni hogi|inflation|cost after one year|when should i build|kab banana chahiye|will it be cheaper later|rates barhenge|sariya ka rate kya hoga",
    "save": "save|save this|save my design|save it|save karo|save kar do|mehfooz karo|keep this design|save this house|isko save karo|store this design|my designs|my saved designs|open my designs|saved designs|mere designs|show my saved houses|save design|save krdo|bookmark this|purane designs dikhao|load my design",
    "ar": "ar|show it in ar|augmented reality|see it in ar|ar mein dikhao|show it on my table|view in my room|see it on my phone|phone pe dikhao|ar view|put the house on my plot|mere plot par dikhao|show it in the real world|camera se dikhao|view on my plot with the camera|open ar|ar mode|apne plot pe dekhna hai|qr code|see the house in front of me|real size on my land|table pe rakh ke dekhna hai",
    "photo": "use a photo|i have a picture|upload a picture|photo se banao|make it like this photo|tasveer se banao|upload photo|from an image|copy this house from a photo|i will send a photo|picture upload karni hai|google se photo hai|here is a photo|i found a house on google|can you copy a picture|tasveer hai mere paas|design from an image|read my photo|photo upload|image se design banao|aisa ghar chahiye jaisa photo mein hai|pinterest photo|use my picture",
    "hello": "hello|hi|hey|salam|assalam o alaikum|aoa|assalamualaikum|good morning|hi there|hello there|salam bhai|hey there|adaab|good evening|kya haal hai|how are you|kaise ho|helo|hii|slaam|asalam alikum|aslam o alikum|yo",
    "thanks": "thanks|thank you|shukriya|great|nice|very good|zabardast|awesome|perfect|bohat acha|acha hai|wow|good job|thank you so much|meherbani|jazakallah|love it|looks great|mast hai|kamal hai|good|ok thanks|thnx|thx|bohat shukriya|beautiful|theek hai|ok|okay|achha|nice work|shabash|khoobsurat|bht acha|cool|i like it|pasand aya",
    "help": "help|what can you do|how does this work|madad karo|kya kya kar sakte ho|what can i say|how do i use this|kaise use karun|instructions|guide me|show me what you can do|commands|what can i change|kya change kar sakta hoon|help me|i am confused|samajh nahi aya|options kya hain|how to use|kya likhun|what should i type|tutorial|mujhe samjhao",
}
OTHER = """what is the weather today|weather kaisa hai|tell me a joke|koi lateefa sunao|who is the prime minister|what time is it|time kya hua hai|play a song|gana lagao|cricket score|match kaun jeeta|what is your name|tumhara naam kya hai|how old are you|are you a robot|do you love me|i am hungry|mujhe bhook lagi hai|order a pizza|biryani kahan milegi|book a flight
call my wife|send an email|open whatsapp|what is 2 plus 2|solve this equation|write an essay|translate this|who made you|where do you live|pakistan ka capital kya hai|what is love|news sunao|dollar ka rate|stock market|bitcoin price|gold ka rate|petrol ki qeemat|how to cook rice|recipe for karahi|tell me a story|kahani sunao|i am bored|i am sad|good night|bye|allah hafiz|khuda hafiz|see you|talk to you later|mera phone kharab hai|fix my laptop
write python code|homework help|who won the world cup|movie recommend karo|best restaurant in karachi|traffic kaisa hai|uber bulao|doctor ka number|find me a job|sell my car|buy a phone|rent a house|property dealer ka number|sell this house|ghar bechna hai|find a contractor|contractor ka number do|call an architect|can you visit my site|labour bhejo|start the construction tomorrow|get the approval from sbca|sbca approval|map passing|bank loan|home loan|installment plan|print the page|download pdf
add a lift|lift lagao|install an elevator|elevator chahiye|basement|basement banao|tehkhana banao|servant quarter|servant quarter chahiye|naukar ka kamra|mezzanine floor|fireplace|fireplace lagao|air conditioner|ac lagao|split ac lagwana hai|inverter ac|generator|generator lagao|ups lagwao|cctv cameras|cameras lagao|security guard room|chowkidar ka kamra|tennis court|cricket pitch|helipad|elevator to the roof|escalator|fridge|dishwasher|tv kharidna hai|led tv lagao|water filter|borewell|boring karwao|water motor|light fixtures|street light
sauna|steam room|bowling alley|snooker table|billiard room|dog house|kennel|chicken coop|murghi khana|stable for horses|gate motor|automatic gate opener|door bell|smart lock|alarm system|fire alarm|sprinklers|chimney for the fireplace|wine cellar|bar in the lounge|aquarium|fish tank|lights lagao|ceiling lights|lamps|spot lights|switch board|sockets|wiring|plumbing|pipes|sewerage line|septic tank|gutter|drainage|tree house|treehouse in the garden|gazebo|statue at the front|name plate|house number|flag|letter box
make it green energy certified|earthquake proof|soundproof the walls|insulation|heat proofing|water proofing|termite treatment|paint brand|dulux paint|which company tiles|master tiles or shabbir tiles|who will build it|how long will it take|kitne din lagenge|when will it be ready|kab tak banega|is it legal|can i build this|kya ye allowed hai|is this safe|structure strong hai|soil test|bearing capacity|foundation depth|kitni gehri bunyad|which floor is best|which marble is best|advice do|what do you think|do you like it|is it nice|kaisa lag raha hai ghar"""
OTHER += """
swimming in the sea|we went to the beach|i like swimming|the sea is far from here|my car is white|my car broke down|gari kharab ho gayi|the kitchen is dirty|kitchen mein kaam kar raha hoon|i was in the gym today|gym ja raha hoon|i am in the bathroom|the door is open|darwaza khula hai|my bed is broken|i am going to bed|sone ja raha hoon
the roof is leaking|chhat tapak rahi hai|paani nahi aa raha|pani ka masla hai|gas nahi aa rahi|light chali gayi|light nahi hai|bijli nahi hai|the fan is not working|pankha kharab hai|my room is hot|garmi bohat hai|bachay so rahe hain|the garden is wet|barish ho rahi hai|the walls are wet|deewar mein seelan hai|i was in dha today|dha ja raha hoon|gulshan mein rehta hoon
my father is an architect|my brother lives in malir|the neighbours are loud|this is for my mother|ye ghar meri ami ka hai|we will move next year|agle saal shift honge|i have two kids|we are five people|hum paanch log hain|i am an engineer|i work in a bank|let me think|sochne do|one minute|ek minute|wait|ruko|not now|abhi nahi|maybe later|baad mein|i will ask my wife|biwi se poochna hai|let me ask my father
hmm|hmmm|umm|acha acha|lol|haha|hahaha|what|kya|kyun|why|who|when|where|how|test|testing|abc|123 test|hello hello mic testing|so|and then|phir|phir kya|then what|really|sach mein|no way|omg|interesting|i see|samajh gaya|got it|yes|haan|no|nahi|nope|yep|sure|fine
"""
OTHER = [line.strip() for line in OTHER.strip().replace("\n", "|").split("|")]
RANDOM_WORDS = "apple river computer school teacher monday morning paani khana bazaar dost safar kitna cricket music shoes phone summer winter doctor sky moon jungle lion camel train ticket money office boss salary exam result marriage shaadi dholki uncle aunty baccha sweet mithai chai coffee sugar mausam barish garmi sardi raat din subah shaam zindagi khushi gham dil jaan pyar movie hero song dance party birthday gift letter newspaper radio engine petrol road signal police hospital medicine".split()


def other(rnd):
    chance = rnd.random()
    if chance < 0.62:
        text = rnd.choice(OTHER)
    elif chance < 0.8:
        text = " ".join(rnd.choices(RANDOM_WORDS, k=rnd.randint(1, 6)))
    elif chance < 0.9:
        text = "".join(rnd.choices("abcdefghijklmnopqrstuvwxyz", k=rnd.randint(2, 9))) + rnd.choice(["", " " + "".join(rnd.choices("abcdefghijklmnopqrstuvwxyz", k=rnd.randint(2, 7)))])
    else:
        text = fill(rnd, rnd.choice(["what is {a |the |}<W>", "where is {the |my |}<W>", "do you know <W>", "<W> kahan hai", "<W> kya hai", "i like <W>", "MUJHE <W> CHAHIYE", "tell me about <W>", "buy {a |}<W>", "<W> <X> <Y>"]), W=rnd.choice(RANDOM_WORDS), X=rnd.choice(RANDOM_WORDS), Y=rnd.choice(RANDOM_WORDS))
    return text, ["none"]


# Things for a house that the page can't do. They are asked for in the same words as the things it can do.
WISHES = """lift|elevator|basement|basement stairs|stairs to the basement|servant quarter|maid room|driver room|guard room|mezzanine|attic|loft storage|fireplace|chimney|air conditioner|ac|split ac|central ac|heater|underfloor heating|central heating|exhaust fan|smart lights|smart lighting|smart home system|home automation|voice control|motion sensors|dimmer switches|led strips|spot lights|recessed lights|wall lamps|floor lamp|bedside lamps|table lamp|light fixtures|outdoor lights|garden lights|solar garden lights
skylight|roof window|bay window|double glazed windows|tinted windows|window grills|mosquito nets|automatic doors|sliding doors to the garden|glass doors to the garden|door handles|door locks|door knobs|smart lock|fingerprint lock|door bell|intercom|security system|security cameras|cctv|alarm|fire alarm|smoke detectors|electric fence|face recognition entry|safe room|safe|generator|ups|inverter|battery backup|ev charger|car charger|car lift|car wash area|water filter|filter plant|water softener|water motor|borewell|water pump
greenhouse|irrigation system|sprinkler system|drip irrigation|indoor plants|plants inside the house|vertical garden|fire pit|gazebo|pavilion in the garden|tree house|pond|fish pond|waterfall|outdoor shower|outdoor kitchen|outdoor bathroom|hammock|swing chair|trampoline|basketball hoop|badminton court|tennis court|mini golf|skating ramp|dog house|bird cage|chicken coop|statue|flag pole|name plate|letter box|garden shed|tool shed|workshop
sauna|steam room|steam shower|hot tub on the roof|bar|wine cellar|snooker table|table tennis room|music room|recording studio|art studio|bookshelf|bookshelves|shoe rack|coat hooks|coffee table|side tables|dressing table|bar stools|bean bags|rocking chair|piano|paintings|photo frames|wall clock|big clock|aquarium|fridge|double door fridge|dishwasher|microwave|washing machine|dryer|water dispenser|coffee machine|sound system|speakers|projector|gaming setup|computer desk
sound proofing|insulation|heat proofing|water proofing|expansion joints|earthquake proofing|bigger pipes|copper pipes|new wiring|more sockets|switch boards|usb sockets|rain water harvesting|septic tank|garbage chute|laundry chute|dumbwaiter|wheelchair ramp|grab bars|baby gate|pet door|rooftop helipad|open plan|open plan layout|glass floor|secret door|secret room|indoor garden|indoor pool|rock climbing wall|slide from the first floor"""
WISHES = [w.strip() for w in WISHES.replace("\n", "|").split("|")]
WISHES += "double glazing|triple glazing|sound proof windows|sound proof doors|flood lights|outdoor lights|garden lights|lights in the garden|smart fans|smart switches|temperature control|walls between the rooms|partition walls|inner walls".split("|")
NO_WALLS = "{remove|knock down|break|take out|demolish|open up} {the |}{inner |}walls {between {the |}{rooms|living rooms|bedrooms|lounge and {the |}kitchen|lounge and {the |}dining room}|inside the house|inside|}{, open plan| for an open plan|, open plan instead|}|remove {the |}wall between {the |}{lounge|kitchen|dining room} and {the |}{kitchen|dining room|bedroom}|{open plan|open concept} {layout|living|kitchen|ground floor|please|instead|}|{lounge|kitchen} aur {dining|bedroom} ke beech ki deewar HATAO|deewar tor do|{merge|join} {the |}{lounge|two bedrooms|rooms} {and|with} {the |}{kitchen|dining room|balcony}"
MOVES = ["{move|shift|relocate} {the |}<R> to {the |}{back|rear|front|middle|centre|left side|right side|other side|corner}{ of {the |}{house|plot}|}", "{move|shift} {the |}<R> {near|next to|beside} the <O>", "<U> {peeche|aage|side par|beech mein} {shift KARO|le jao}", "swap the <R> and the <O>", "<R> {next to|beside|opposite|facing} the <O>", "<R> {at|in} {the |}{middle|centre|center|back|side} of {the |}house"]


def wish(rnd):
    chance = rnd.random()
    if chance < 0.07:
        return fill(rnd, rnd.choice(options(NO_WALLS))), ["none"]
    if chance < 0.15:  # where a room is can't be chosen
        name = lambda: pick(rnd, rnd.choice(["stairs|staircase", "car parking|parking|garage", *(W.ROOMS[r][0] for r in ("lounge", "kitchen", "dining", "drawing", "master", "bathroom", "guest"))]))  # noqa: E731
        room = name()
        return fill(rnd, rnd.choice(MOVES), R=room, U=room, O=name()), ["none"]
    thing, english, urdu = rnd.choice(WISHES), *where(rnd)[:2]
    if chance < 0.24:
        colour = rnd.choice(["matte black", "brushed gold", "steel", "modern", "glass", pick(rnd, W.COLOURS[rnd.choice([*W.COLOURS])]).lstrip("~*")])
        pattern = rnd.choice(["{update|change|upgrade|convert} {the |}<T> to <V>{ finish| colour| style|}", "PUT <T> and <O>", "<T> aur <O> {LAGAO|CHAHIYE}", "PUT <T> {for|with} <O>", "replace {the |}{windows|doors|lights|fans|walls} with <T>"])
        return fill(rnd, pattern, T=thing, O=rnd.choice(WISHES), V=colour), ["none"]
    patterns = [*ADD, *ADD, "PUT {a |an |some |}<T> {in|for|near|to} {the |my |}<R>", "PUT {a |an |some |}{smart |automatic |modern |small |new |}<T> in {the |}<R>", "PUT {a |an |}<T> in {the |}{garden|front yard|back yard|terrace|balcony|garage}", "<U> MEIN <T> {LAGAO|CHAHIYE|}", "<T> in {the |}<R>", "PUT {a |an |}<T> {throughout|across} the house",
                "remove {the |}<T>", "{more|better|bigger} <T>", "{upgrade|update|change} {the |}<T>", "PUT <N> <T>"]
    return fill(rnd, rnd.choice(patterns), T=thing, R=english, U=urdu, N=number(rnd, rnd.randint(1, 5))), ["none"]


def visit(rnd):
    place = rnd.choice([*SHOW, "at", "at", "at", "at", "at"])
    if place == "at":
        english, urdu, room = where(rnd, [r for r in grammar.ROOMS if r not in ("here", "all")], 0.75)
        return fill(rnd, rnd.choice(SHOW_AT), R=english, U=urdu), [f"show at {room}"]
    if place in SHOW_FLOOR and rnd.random() < 0.45:
        floor = rnd.choices(grammar.FLOORS, [4, 5, 3, 1.5, 0.7])[0]
        return fill(rnd, rnd.choice(SHOW_FLOOR[place]), L=pick(rnd, FLOOR_NAMES[floor])), [f"show {place} {floor}"]
    return pick(rnd, SHOW[place]), [f"show {place}"]


COLOURLESS = ["gate", "gate", "boundary", "railing", "stairs", "toilet", "tub", "garage_door", "carport", "roof", "roof"]  # their colour can't be chosen on its own
BED_SIZES = "queen bed|queen size bed|king size bed|king bed|single bed|double bed|bigger bed|two single beds|bara bed"
WIDER = {  # sizes that can't be chosen, but there is something to choose
    "door": "{wider|bigger|larger|taller|stronger} doors|make {the |}doors {wider|bigger|taller|stronger}|{the |}doors {need to|should|must} be {wider|bigger|taller}|{big|wide} doors {please|CHAHIYE|}|doors {wide|big|wider} KARO|{the |}doors are too {small|narrow}|darwaze {bare|chaure} KARO|increase the {width|size} of {the |}doors",
    "stairs": "{wider|bigger} stairs|make {the |}{stairs|staircase} {wider|bigger|less steep}|{the |}stairs are too {narrow|steep}|seedhiyan chauri KARO", "gate": "{bigger|wider|taller} gate|make {the |}gate {bigger|wider|taller}|gate bara KARO", "bath": "make the bathroom more {comfortable|practical}|bathroom {needs|need} {a |}{redesign|renovation|makeover|upgrade}|{redesign|renovate|upgrade} {the |}bathroom",
}
UNKNOWN = "alabaster|bamboo|cork|gypsum|rubber|titanium|gold plated|fibreglass|plastic|paper|silk|granito|foam|coconut wood|designer|branded|unique|special|different|luxury brand|expensive|cheap|low maintenance|easy to clean|eco friendly|heat resistant|non slip|anti slip".split("|")
SOMEHOW = ["<V> <F>", "PUT {a |some |}<V> <F>", "WANT {a |}<V> <F>", "change {the |}<F> to <V>", "change to <V> <F>", "{MAKE} the <F> <V>", "<V> <F> {LAGAO|CHAHIYE}", "upgrade to <V> <F>"]
UNWANTED = {"floor": "floor", "worktop": "worktop", "wall_finish": "wall", "roof": "roof", "gate": "gate", "sofa": "sofa", "ceiling": "ceiling", "cabinets": "cabinets", "wall_material": "walls", "stairs": "stairs", "bed": "bed", "vanity": "vanity"}


def open_tray(rnd):
    if rnd.random() < 0.05:
        tray = rnd.choice(COLOURLESS)
        return fill(rnd, rnd.choice(["<T> <V>", "<V> <T>", "<T> <V>", "{MAKE} the <T> <V>", "<V> <T> {CHAHIYE|LAGAO}", "<T> ka rang <V> KARO", "paint the <T> <V>"]), T=pick(rnd, W.TRAYS[tray].replace(" design", "").replace(" style", "")), V=pick(rnd, rnd.choice([*W.COLOURS.values()])).lstrip("*~")), [f"open {tray}"]
    chance = rnd.random()
    if chance < 0.04:  # no colour named
        tray = rnd.choice(COLOURLESS)
        name = pick(rnd, W.TRAYS[tray].replace(" design", "").replace(" style", ""))
        return fill(rnd, rnd.choice(["change {the |my |}<T> colour", "change the colour of {the |}<T>", "<T> ka rang {BADLO|KARO}", "{another|different|other} colour for {the |}<T>", "<T> colour change {KARO|please}", "change {the |}<T> colour to <V>", "<T> colour <V>"]), T=name, V=pick(rnd, rnd.choice([*W.COLOURS.values()])).lstrip("*~")), [f"open {tray}"]
    if chance < 0.09:  # "remove the marble from the floor" doesn't say what should be there instead
        field = rnd.choice([*UNWANTED])
        said, _ = value_words(rnd, field, rnd.choice([v for v in grammar.FIELDS[field] if v not in ("paint", "plain")]))
        return fill(rnd, rnd.choice(["remove the <V> from {the |}<F>", "{i |we |}dont {want|like} {the |a |}<V> <F>", "no more <V> <F>", "get rid of the <V> <F>", "remove {the |}<V> <F>", "<V> <F> {pasand nahi|HATAO|nahi CHAHIYE}", "<F> se <V> HATAO", "anything but <V> {for the |}<F>"]), V=said, F=pick(rnd, W.FIELDS[field])), [f"open {UNWANTED[field]}"]
    if chance < 0.105:
        tray = rnd.choice([*WIDER])
        return fill(rnd, rnd.choice(options(WIDER[tray]))), [f"open {tray}"]
    if chance < 0.16:  # a material that isn't there
        tray = rnd.choice(["ceiling", "ceiling", "floor", "floor", "worktop", "cabinets", "door", "wall", "gate", "stairs", "sofa", "bed", "table", "curtains", "toilet", "vanity", "wardrobe", "windows", "roof"])
        text = fill(rnd, rnd.choice(SOMEHOW), V=rnd.choice(UNKNOWN), F=pick(rnd, W.TRAYS[tray].replace(" design", "").replace(" style", "")))
        if tray in grammar.OUTSIDE_TRAYS or rnd.random() < 0.6:
            return text, [f"open {tray}"]
        english, _, place = where(rnd, HOMES.get(tray, ["all", "lounge", "bedroom", "bathroom", "kitchen", "drawing"] if tray in ("floor", "wall", "ceiling") else ["bathroom"]))
        return f"{text} in {english}", [f"open {tray} {place}"]
    if chance < 0.19:
        english, urdu, place = where(rnd, HOMES["bed"])
        text, somewhere = pick(rnd, BED_SIZES), rnd.random() < 0.6
        pattern = rnd.choice(["PUT a <T> in {the |my |}<R>", "<T> in {the |}<R>", "<U> MEIN <T> {LAGAO|CHAHIYE|}"] if somewhere else ["PUT a <T>", "WANT a <T>", "<T> {CHAHIYE|LAGAO|}"])
        return fill(rnd, pattern, T=text, R=english, U=urdu), [f"open bed {place}" if somewhere else "open bed"]
    if chance < 0.22:  # a colour and a wallpaper, but no pattern: the walls get the colour, and the patterns open
        english, urdu, place = where(rnd, ["bedroom", "girls", "boys", "master", "lounge", "drawing", "guest", "dining", "study", "playroom"])
        colour = rnd.choice([*grammar.COLOURS])
        text = fill(rnd, rnd.choice(["<V> wallpaper in {the |my |}<R>", "PUT {a |}<V> wallpaper {in|for} {the |my |}<R>", "<R> <V> wallpaper", "<U> MEIN <V> wallpaper {LAGAO|CHAHIYE|}", "<V> wallpaper for {the |}<R>"]), V=pick(rnd, W.COLOURS[colour]), R=english, U=urdu)
        return text, [f"set wall {colour} {place}", f"open wall {place}"]
    tray = rnd.choice(grammar.TRAYS)
    name = pick(rnd, W.TRAYS[tray])
    if tray not in grammar.OUTSIDE_TRAYS and rnd.random() < 0.35:
        english, urdu, place = where(rnd, HOMES.get(tray, None if tray in ("wall", "floor", "ceiling", "fan", "theme") else ["bathroom"]))
        return fill(rnd, rnd.choice(OPEN_ROOMY), T=name, R=english, U=urdu), [f"open {tray} {place}"]
    return fill(rnd, rnd.choice(OPEN), T=name), [f"open {tray}"]


def theme(rnd):
    kind = rnd.choice(grammar.THEMES)
    baths = kind in ("spa", "family", "compact", "traditional", "vintage", "hotel")
    if baths or rnd.random() < 0.7:
        english, urdu, place = where(rnd, ["bathroom", "bathroom", "bathroom", "master"] if baths else ["lounge", "bedroom", "drawing", "master", "girls", "boys", "kitchen", "guest", "all", "bathroom", "dining", "here", "all"], 0.93)
        return fill(rnd, rnd.choice(THEME_ROOMY), T=pick(rnd, W.THEMES[kind]), R=english, U=urdu), [f"theme {kind} {place}"]
    return fill(rnd, rnd.choice(THEME), T=pick(rnd, W.THEMES[kind])), [f"theme {kind}"]


def whole(rnd):
    if rnd.random() < 0.55:
        house = rnd.choice(grammar.HOUSES)
        return fill(rnd, rnd.choice(HOUSE), T=pick(rnd, W.HOUSES[house])), [f"house {house}"]
    shape = rnd.choice(grammar.SHAPES)
    phrase = pick(rnd, W.SHAPES[shape])
    return fill(rnd, rnd.choice(ALONE if phrase[0] == "*" else SHAPE), V=phrase[1:], T=phrase), [f"shape {shape}"]


def single(rnd):
    action = rnd.choice([*SINGLES])
    return pick(rnd, SINGLES[action]), [action]


# ---- two requests in one phrase ----

STYLED = {  # what it is like, and its colour
    "wall_finish": "wall", "sofa": "sofa_colour", "curtains": "curtains_colour", "bed": "bed_colour", "cabinets": "cabinets_colour", "vanity": "vanity_colour", "fan": "fan_colour", "main_door": "door_colour", "window_style": "window_colour",
}


def styled(rnd):
    """pink striped wallpaper in the girls room"""
    field = rnd.choice(["wall_finish", "wall_finish", *STYLED])
    painted = STYLED[field]
    value = rnd.choice([v for v in grammar.FIELDS[field] if v not in ("paint", "plain", "chandelier", "marble", "brick", "white_brick", "stone", "wood", "walnut")])
    colour = rnd.choice([*grammar.COLOURS])
    said, alone = value_words(rnd, field, value)
    phrase = f"{pick(rnd, W.COLOURS[colour])} {said}" + ("" if alone else " " + pick(rnd, W.FIELDS[field]))
    requests = [f"set {painted} {colour}", f"set {field} {value}"]
    if field in ("main_door", "window_style"):
        return fill(rnd, rnd.choice(ALONE), V=phrase), requests
    english, urdu, place = where(rnd, HOMES.get(field, ["lounge", "bedroom", "girls", "boys", "master", "drawing", "guest", "study", "dining", "all"]))
    return fill(rnd, rnd.choice(ALONE_ROOMY), V=phrase, R=english, U=urdu), [f"{r} {place}" for r in requests]


def swapped(rnd):
    """a library instead of the gym"""
    if rnd.random() < 0.3:
        old, new = rnd.sample(["tub", "shower", "closet"], 2)
        english, urdu, place = where(rnd, ["bathroom", "bathroom", "master", "guest"], 0.9)
        pattern = rnd.choice(["replace the <O> with a <T> in {the |}<R>", "<U> MEIN <T> LAGAO {aur|or} <O> HATAO", "<U> MEIN <O> HATAO {aur|or} <T> LAGAO", "<U> MEIN <O> ki jagah <T> {LAGAO|CHAHIYE}", "{a |}<T> instead of {a |the |}<O> in {the |}<R>", "in {the |}<R> remove the <O> and PUT a <T>"])
    else:
        old, new = rnd.sample([t for t in SINGLE if t not in ("garage_door", *grammar.ROOM_THINGS)], 2)
        english = urdu = place = ""
        pattern = rnd.choice(["replace {the |}<O> with {a |}<T>", "{a |}<T> instead of {the |a |}<O>", "<O> ki jagah <T> {BANAO|CHAHIYE|}", "<O> HATAO {aur|or} <T> {BANAO|LAGAO}", "<T> {BANAO|LAGAO} {aur|or} <O> HATAO", "{turn|change|convert} the <O> into {a |}<T>", "swap the <O> for {a |}<T>", "<O> ko <T> {bana do|mein badal do}", "remove the <O> and {PUT|make} {a |}<T> {there|instead|in its place|}", "not {a |}<O>, {a |}<T>"])
    text = fill(rnd, pattern, O=pick(rnd, W.THINGS[old][0]), T=pick(rnd, W.THINGS[new][0]), R=english, U=urdu)
    return text, [f"remove {old} {place}".strip(), f"add {new} {place}".strip()]


KINDS = [(set_value, 34), (thing, 25), (size, 10), (grow, 9), (open_tray, 9), (theme, 5), (whole, 6), (visit, 7), (single, 12), (other, 7), (wish, 7), (styled, 4), (swapped, 3)]

# Words around a wish that change nothing about it
WHERE = "upstairs|downstairs|on the first floor|on the ground floor|on the second floor|on the upper floor|on the lower level|on the top floor|near the kitchen|near the stairs|next to the lounge|near the entrance|by the window|at the back of the house|upar|neeche|pehli manzil par|for the whole family".split("|")
WHY = options("for extra space|for more space|for the family|for a modern look|for energy efficiency|for better air flow|for convenience|for privacy|for safety|for daily use|for parties|for a luxurious feel|for aesthetics|to relax|to save energy|to make it look nice|to impress guests|so it looks nice|so it looks modern|as soon as possible|this time|instead|as well|if there is space|with good lighting|with enough space|with nice finishing|like in modern houses|to let in more light|for my parents|for better insulation|for a long life|to save money|for more comfort|for the summer|to make room for {more things|something else}|for the look")

# ---- several requests in one message ----

AND = [" and ", " and ", ", ", ", ", " aur ", " aur ", " & ", " also ", ". ", " + ", " plus ", " then ", ", and ", " or ", " phir ", ", then ", " and also ", " aur phir "]


def listed(rnd, items):
    """a, b and c"""
    return items[0] if len(items) == 1 else rnd.choice([", ", ", ", rnd.choice(AND)]).join(items[:-1]) + rnd.choice([" and ", " and ", " aur ", ", ", " & ", " plus "]) + items[-1]


def shared_verb(rnd):
    """add a gym, a study and a pool"""
    action = rnd.choice(["add", "add", "remove"])
    kinds = rnd.sample([t for t in SINGLE if t not in ("garage_door", *grammar.ROOM_THINGS)] + ["solar"], rnd.choice([2, 2, 2, 3, 3, 4]))
    names, requests = [], []
    for kind in kinds:
        names.append(rnd.choice(["", "", "a ", "the " if action == "remove" else "a "]) + pick(rnd, W.THINGS[kind][0]))
        requests.append(f"{action} {kind}")
    if action == "add" and rnd.random() < 0.35:  # "a pool" is a kind of back yard
        field = rnd.choice(["back_yard", "back_yard", "front_yard"])
        value = rnd.choice([v for v in grammar.FIELDS[field] if "*" in W.VALUES[field][v]])
        at = rnd.randrange(len(names))
        names[at] = rnd.choice(["", "a "]) + rnd.choice([p[1:] for p in W.VALUES[field][value].split("|") if p[0] == "*"]).removeprefix("a ")
        requests[at] = f"set {field} {value}"
    if action == "add" and rnd.random() < 0.35:
        kind = rnd.choice(["bedrooms", "bedrooms", "storeys", "girls_rooms", "boys_rooms"])
        if rnd.random() < 0.5:
            names.insert(0, f"one more {pick(rnd, W.THINGS[kind][0])}")
            requests.insert(0, f"add {kind}")
        else:
            names.insert(0, f"2 more {pick(rnd, W.THINGS[kind][1])}")
            requests.insert(0, f"add {kind} <2>")
    text = listed(rnd, names)
    if action == "add":
        return fill(rnd, rnd.choice(["add <L>", "add <L>", "WANT <L>", "<L> {CHAHIYE|BANAO|add karo|add kar do}", "{put in|include|build} <L>", "<L> bhi {CHAHIYE|BANAO}", "with <L>", "MUJHE <L> CHAHIYE", "<L>"]), L=text), requests
    return fill(rnd, rnd.choice(["remove <L>", "remove <L>", "<L> HATAO", "{take out|delete|drop} <L>", "no <L>", "we dont need <L>", "without <L>"]), L=text), requests


def shared_room(rnd):
    """white walls, an oak floor and a chandelier in the lounge"""
    room = where(rnd, ["lounge", "bedroom", "drawing", "dining", "master", "guest", "girls", "boys", "kitchen", "bathroom", "study", "here", "all"], 0.93)
    base = room[2].split()[0]
    fields = ["wall", "wall_finish", "floor", "ceiling", "fan", "fan_colour", *(["curtains", "curtains_colour"] if base not in ("kitchen", "bathroom") else [])]
    fields += {"lounge": ["sofa", "tv_wall", "sofa_colour"], "drawing": ["sofa", "sofa_colour"], "dining": ["table", "chairs_colour"], "kitchen": ["cabinets", "cabinets_colour", "worktop", "backsplash", "oven", "hood", "layout"], "bathroom": ["tub", "shower", "toilet", "vanity", "mirror", "closet"]}.get(base, ["bed", "wardrobe", "bed_colour"] if base in ("bedroom", "master", "guest", "girls", "boys") else [])
    parts, requests = [], []
    after = rnd.random() < 0.25  # "floor wooden, walls white"
    for field in rnd.sample(fields, rnd.choice([2, 2, 2, 3, 3, 4])):
        value = rnd.choice(grammar.FIELDS[field])
        said, alone = value_words(rnd, field, value)
        name = pick(rnd, W.FIELDS[field])
        parts.append(rnd.choice(["", "", "", "a "]) + (said if alone else f"{name} {said}" if after else f"{said} {name}"))
        requests.append(f"set {field} {value} {room[2]}")
    pattern = rnd.choice(["<L> in {the |my |}<R>", "<L> in {the |my |}<R>", "<U> MEIN <L> {LAGAO|KARO|CHAHIYE|}", "<U> MEIN <L> {LAGAO|KARO|CHAHIYE|}", "in {the |}<R> {i want |put |use |}<L>", "<R>: <L>", "<R> with <L>", "<L> for {the |my |}<R>", "make the <R> with <L>", "{the |}<R> should have <L>", "<U> ke liye <L> {CHAHIYE|}", "put <L> in the <R>"])
    return fill(rnd, pattern, L=listed(rnd, parts), R=room[0], U=room[1]), requests


def rooms_apart(rnd):
    """lounge blue and kitchen white"""
    field = rnd.choice(["wall", "wall", "wall", "floor", "floor", "ceiling", "fan"])
    parts, requests, seen = [], [], set()
    urdu = rnd.random() < 0.4
    while len(parts) < rnd.choice([2, 2, 2, 3]):
        room, value = where(rnd, ["lounge", "kitchen", "drawing", "dining", "master", "guest", "girls", "boys", "bedroom", "bathroom", "study"], 0.93), rnd.choice(grammar.FIELDS[field])
        said, alone = value_words(rnd, field, value)
        if alone or room[2] in seen:
            continue
        seen.add(room[2])
        name = "" if field == "wall" or field == "floor" and rnd.random() < 0.4 else " " + pick(rnd, W.FIELDS[field])
        parts.append((room, said, name))
        requests.append(f"set {field} {value} {room[2]}")
    shape = rnd.choice(["<R> {MEIN |KA |}<V><F>", "<R> <V><F>"] if urdu else ["<R> <V><F>", "<V><F> {in|for} {the |}<R>", "{the |}<R> {in |to |}<V><F>", "<V><F> <R>", "<R>: <V><F>"])
    text = rnd.choice([" and ", " and ", " aur ", ", ", " & "] if not urdu else [" aur ", " aur ", ", "]).join(fill(rnd, shape, R=room[urdu], V=said, F=name) for room, said, name in parts)
    return rnd.choice(["", "", "paint ", "make "] if field == "wall" and not urdu else ["", "", "", "use "] if not urdu else [""]) + text + (fill(rnd, " {KARO|KARO|CHAHIYE|LAGAO|}") if urdu else ""), requests


def brief(rnd):
    """240 gaz, 4 bed, 2 car, dha"""
    plot, beds, cars, floors = rnd.choice(RANGES["plot"]), rnd.randint(2, 7), rnd.randint(1, 4), rnd.randint(1, 4)
    area, style = rnd.choice(["gulshan", "dha", "malir_cantt"]), rnd.choice(grammar.FIELDS["architecture"])
    extra = rnd.choice([t for t in SINGLE if t not in ("garage_door", *grammar.ROOM_THINGS)] + ["solar"])
    area_words, style_words = pick(rnd, W.VALUES["area"][area]), pick(rnd, W.VALUES["architecture"][style]).lstrip("*~")
    n = lambda value: number(rnd, value, 0.85)  # noqa: E731
    parts = {
        "plot": (fill(rnd, f"<N> {GAZ} {{plot|}}", N=plot), f"size plot <{plot}>"), "beds": (fill(rnd, "<N> {bed|beds|bedrooms|bedroom|kamre|rooms|bed rooms}", N=n(beds)), f"count bedrooms <{beds}>"),
        "cars": (fill(rnd, "<N> {car|cars|car parking|gari|car garage|car porch|gariyan}", N=n(cars)), f"count parking <{cars}>"), "floors": (fill(rnd, "<N> {storey|floors|manzil|story|floor}", N=n(floors)), f"count storeys <{floors}>"),
        "area": (area_words, f"set area {area}"), "style": (style_words + rnd.choice(["", " style", " design", " house"]), f"set architecture {style}"), "extra": (pick(rnd, W.THINGS[extra][0]), f"add {extra}"),
        "facing": (fill(rnd, "{north|west|east|south} {facing|open}"), "facing"),
    }
    parts["facing"] = (parts["facing"][0], f"set facing {parts['facing'][0].split()[0]}")
    if rnd.random() < 0.55:
        chosen = [parts[k] for k in rnd.sample([*parts], rnd.choice([2, 3, 3, 4, 4, 5]))]
        joint = rnd.choice([", ", ", ", " ", " / ", " aur ", ", "])
        text = joint.join(p for p, _ in chosen)
        return fill(rnd, rnd.choice(["<L>", "<L>", "<L> house", "house <L>", "<L> {CHAHIYE|ka ghar CHAHIYE|please}", "WANT <L>", "MUJHE <L> CHAHIYE", "ghar: <L>"]), L=text), [r for _, r in chosen]
    order = [("style", "<S>"), ("floors", "<F>"), ("plot", "<P>"), ("area", "<A>"), ("beds", "<B>"), ("cars", "<C>"), ("extra", "<E>")]
    pattern = rnd.choice([
        "{i want |we want |build |make |design |}{a |}<S> house {in|at} <A> with <B> and <C>", "<S> house {on|of} <P> in <A> with <B>", "{a |}<F> <S> house with <B>, <C> and {a |}<E>", "<P> plot in <A>, <B>, <C>", "{mera |hamara |}<P> ka plot hai <A> mein, <B> aur <C> {CHAHIYE|}", "<A> mein <P> ka ghar, <F>, <B>", "{MUJHE |}<A> mein <F> ghar {CHAHIYE|BANAO} <B> ke sath",
        "<F> house {with|and} <B> {and|aur} <E>", "house in <A> with <B>, <C> and {a |}<E>", "<P>, <F>, <B>, <C>", "{we have|i have} <P> in <A> and {want|need} <B>", "<B> <F> house in <A>", "<S> <F> house",
    ])
    found = sorted((pattern.index(slot), key) for key, slot in order if slot in pattern)
    return fill(rnd, pattern, S=parts["style"][0].replace(" house", ""), F=parts["floors"][0], P=parts["plot"][0], A=parts["area"][0], B=parts["beds"][0], C=parts["cars"][0], E=parts["extra"][0]), [parts[key][1] for _, key in found]


def one(rnd):
    maker = rnd.choices([k for k, _ in KINDS], [w for _, w in KINDS])[0]
    text, requests = maker(rnd)
    if maker is thing and requests[0].split()[0] == "add" and requests[0].split()[1] in (*MANY, "gym", "library", "study", "prayer", "cinema", "playroom", "store", "guest_room", "drawing_room", "dining_room", "balcony") and "storeys" not in requests[0] and rnd.random() < 0.2:
        text += " " + rnd.choice(WHERE)
    if maker is thing and requests[0] == "add solar" and rnd.random() < 0.3:
        text += fill(rnd, " {on the roof|on the rooftop|on roof|to the roof|to roof|to the rooftop|for the roof|roof PAR|chhat PAR|on top of the house|on the house}")
    if maker in (thing, set_value, wish, styled) and rnd.random() < 0.1:
        text += " " + fill(rnd, rnd.choice(WHY))
    return text, requests


def joined(rnd):
    parts = []
    while len(parts) < rnd.choice([2, 2, 2, 2, 3, 3, 4]):
        text, requests = one(rnd)
        if requests[0] in ("none", "hello", "thanks", "help") and rnd.random() < 0.9:
            continue
        parts.append((text, requests))
    text = parts[0][0]
    for more, _ in parts[1:]:
        text += rnd.choice(AND) + more
    return text, [r for _, requests in parts for r in requests]


KEEP = ["dont {change|touch|remove} the <T>", "leave the <T> as {it is|they are}", "<T> ko {mat chhero|rehne do|waise hi rehne do}", "keep the <T>", "the <T> {is|are} fine", "<T> theek hai", "i like the <T>", "<T> change nahi karna"]


def kept(rnd):
    """don't change the roof, just add solar"""
    keep = fill(rnd, rnd.choice(KEEP), T=pick(rnd, W.TRAYS[rnd.choice(grammar.TRAYS[:-2])]))
    if rnd.random() < 0.2:
        return keep, ["none"]
    text, requests = one(rnd)
    while requests[0] in ("none", "hello", "thanks", "help"):
        text, requests = one(rnd)
    return (keep + rnd.choice([" but ", ", just ", " bas ", ", ", " lekin ", ", only ", " sirf ", " and "]) + text if rnd.random() < 0.75 else text + rnd.choice([" but ", ", ", " lekin ", " and "]) + keep), requests


# ---- how people type ----

BEFORE = ["please", "hey", "ok", "bhai", "yaar", "now", "actually", "acha", "can you", "could you please", "i think", "zara", "ab", "so", "and", "aur", "also", "suno", "sir", "plz", "ok now", "acha ab", "next", "hmm", "bhai jaan", "jee", "ji", "wait", "yes", "haan", "lets", "kindly", "just", "bas", "well", "no,", "nahi,", "assalam o alaikum", "salam", "hello", "is it possible to", "main chahta hoon ke", "i was thinking", "maybe", "shayad"]
AFTER = ["please", "plz", "thanks", "na", "yaar", "bhai", "now", "jaldi", "pls", "ok", "please bhai", "if possible", "ji", "for me", "too", "bhi", "agar ho sakay", "thank you", "right now", "asap", "sir", "jaldi se", "shukriya", "kya", "ho sakta hai"]
NEAR = {"a": "sqz", "b": "vn", "c": "xv", "d": "sf", "e": "wr", "f": "dg", "g": "fh", "h": "gj", "i": "uo", "j": "hk", "k": "jl", "l": "k", "m": "n", "n": "bm", "o": "ip", "p": "o", "q": "w", "r": "et", "s": "ad", "t": "ry", "u": "yi", "v": "cb", "w": "qe", "x": "zc", "y": "tu", "z": "x"}


def slip(rnd, word):
    """A typing mistake, or a vowel left out as people do in Roman Urdu."""
    if len(word) < 4 or not word.isalpha():
        return word
    i = rnd.randrange(1, len(word))
    kind = rnd.random()
    if kind < 0.3:
        vowels = [j for j in range(1, len(word)) if word[j] in "aeiou"]
        if vowels:
            i = rnd.choice(vowels)
        return word[:i] + word[i + 1 :]
    if kind < 0.45:
        return word[:i] + word[i + 1 :]
    if kind < 0.62 and i < len(word) - 1:
        return word[:i] + word[i + 1] + word[i] + word[i + 2 :]
    if kind < 0.8:
        return word[:i] + word[i] + word[i:]
    if kind < 0.9:
        swaps = [("ee", "i"), ("aa", "a"), ("oo", "u"), ("i", "ee"), ("u", "oo"), ("ph", "f"), ("ck", "k"), ("c", "k"), ("w", "v"), ("v", "w"), ("z", "s"), ("ay", "e"), ("y", "ie"), ("ou", "o"), ("ei", "ie")]
        for old, new in rnd.sample(swaps, len(swaps)):
            if old in word[1:]:
                return word[0] + word[1:].replace(old, new, 1)
        return word
    return word[:i] + rnd.choice(NEAR.get(word[i], "e")) + word[i + 1 :]


def typed(rnd, text):
    if rnd.random() < 0.5:
        text = text.replace("colour", "color")
    if rnd.random() < 0.3:
        text = text.replace("grey", "gray")
    if rnd.random() < 0.22:
        text = f"{rnd.choice(BEFORE)}{rnd.choice([' ', ' ', ', '])}{text}"
    if rnd.random() < 0.16:
        text = f"{text}{rnd.choice([' ', ' ', ', '])}{rnd.choice(AFTER)}"
    if rnd.random() < 0.34:
        parts = text.split(" ")
        for _ in range(rnd.choice([1, 1, 1, 2, 2, 3])):
            i = rnd.randrange(len(parts))
            parts[i] = slip(rnd, parts[i])
        text = " ".join(parts)
    if rnd.random() < 0.06:  # "bthrm bra kr do"
        text = " ".join(w if rnd.random() < 0.4 or len(w) < 4 or not w.isalpha() else w[0] + re.sub("[aeiou]", "", w[1:], count=rnd.choice([1, 1, 2])) for w in text.split(" "))
    if rnd.random() < 0.05:  # words run together
        text = text.replace(" ", "", 1) if text.count(" ") > 1 else text
    if rnd.random() < 0.04:
        parts = text.split(" ")
        if len(parts) > 3:
            del parts[rnd.randrange(len(parts))]
            text = " ".join(parts) if not any(c.isdigit() for c in text) else text
    return text + rnd.choices(["", ".", "!", "?", "..", " !!"], [70, 14, 5, 6, 3, 2])[0]


def worded(requests, numbers):
    """["count bedrooms <4>"] → the words of the language. A number that is in the message in digits becomes its place there: #1."""
    free = [*enumerate(numbers, 1)]

    def point(match):
        at = next((k for k in free if k[1] == float(match[1])), None)
        if not at:
            return match[1]
        free.remove(at)
        return f"#{at[0]}"

    return grammar.parse(re.sub(r"<([\d.]+)>", point, "; ".join(requests)))


def message(rnd):
    """One training message: the words as the model reads them, and the words of the requests with their kinds."""
    maker = rnd.choices([one, joined, shared_verb, shared_room, rooms_apart, brief, kept], [58, 15, 6, 9, 3, 8, 3])[0]
    text, requests = maker(rnd)
    text = typed(rnd, re.sub(r"\s+", " ", text).strip())
    said, numbers = reader.read(text)
    words = worded(requests, numbers)
    return (text, said, words) if KNOWN.issuperset(words) else message(rnd)  # a slip of the finger can hit a number


if __name__ == "__main__":
    rnd = random.Random(1)
    for _ in range(int(sys.argv[1]) if len(sys.argv) > 1 else 40):
        text, _, requests = message(rnd)
        print(f"{text}  =>  {grammar.plain(requests)}")
