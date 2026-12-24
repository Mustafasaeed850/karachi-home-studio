"""Designs for the tests. Run it to get one design for every plot size, which the web tests draw and measure."""
import json
from itertools import count
from typing import get_args

from areas import AREAS, rule_for, usual_width
from house import design
from spec import Fittings, HouseSpec, Interior

SHAPES = dict(
    box=[], l_right=["front_right"], l_left=["front_left"], l_back=["rear_right"], u_front=["front_middle"], u_back=["rear_middle"],
    h=["front_middle", "rear_middle"], t_front=["front_left", "front_right"], t_back=["rear_left", "rear_right"], z=["front_left", "rear_right"],
    s=["front_right", "rear_left"], plus=["front_left", "front_right", "rear_left", "rear_right"], court=["middle_middle"],
    c_right=["middle_right"], c_left=["middle_left"], i=["middle_left", "middle_right"], half=["front_middle", "front_right"],
)


def choices(field) -> list:
    """The names a field can take, or an empty list for colours."""
    found = get_args(field.annotation)
    return [name for part in found for name in get_args(part) or [part]]  # Floor is Stone | Literal[...]


def sample_spec(area="gulshan", size=120, width=None, use="house", shape="box", measurements=None, fittings=None, materials=None, **changes) -> dict:
    """A plain design. `changes` replaces whole fields of the spec."""
    def first(model):
        """The first choice of every field, and one colour everywhere."""
        return {name: (choices(field) or ["#B08D57"])[0] for name, field in model.model_fields.items()}

    return dict(
        version=4, area=area, use=use, plot=dict(area_sqyd=size, width_ft=width or usual_width(area, use, size)), facing="south",
        measurements=dict(space={}, rows={}, open={}, rooms={}, bathroom=5, floor_height=10.5, window_width=4.5, window_height=4.5) | (measurements or {}),
        cuts=SHAPES[shape], stepped=False, door_position="right",
        storeys=2, bedrooms=1, girls_rooms=0, boys_rooms=0, guest_room=False, extra_rooms=[], dining_room=True, upper_kitchen=False, parking=1,
        washing_area=False, geyser="none", architecture="modern", entrance="match", wall_material="paint", wall_colour="#E8E0D0", trim_colour="#FFFFFF",
        window_style="match", window_colour="#2B2B2B", roof="flat", roof_tiles="clay", roof_terrace=True, solar=dict(kw=0, mount="low"),
        balcony="room", railing="match", garage_door="open", carport="none", gate="bars", boundary="plain", front_yard="garden", back_yard="garden",
        finish="standard", materials=dict(foundation_cement="opc", structure_cement="opc", tile_cement="opc", walls="solid_block") | (materials or {}),
        interior={name: first(field.annotation) for name, field in Interior.model_fields.items()}, rooms={},
        fittings=first(Fittings) | (fittings or {}),
    ) | changes


def samples() -> list[dict]:
    """Every plot once. Choices with a list of names step through that list, so every one of them is drawn somewhere."""
    turn = {}

    def step(name, field):
        options = choices(field) or ["#C8B69A", "#3F5E5A", "#7A2E2E", "#E3D9C6"]
        return options[next(turn.setdefault(name, count())) % len(options)]

    found = []
    for area in AREAS:
        for use in ("house", "commercial"):
            for size, width in AREAS[area][use]["sizes"].items():
                n = len(found)
                plain = {name: step(name, field) for name, field in HouseSpec.model_fields.items()
                         if name in ("architecture", "entrance", "wall_material", "wall_colour", "trim_colour", "window_style", "window_colour", "roof", "roof_tiles",
                                     "railing", "garage_door", "carport", "gate", "boundary", "front_yard", "back_yard", "facing", "door_position", "balcony")}
                found.append(sample_spec(
                    area, size, use=use, storeys=rule_for(area, use, size, width)["max_storeys"], bedrooms=2,
                    extra_rooms=["library", "gym", "cinema", "playroom", "prayer", "store"][n % 6:][:1 + (size > 300)],
                    measurements=dict(floor_height=[10.5, 12, 11, 13][n % 4], window_width=[6.5, 3, 9][n % 3], window_height=[6, 3.5, 7][n % 3], bathroom=[5, 6.5, 8][n % 3]),
                    girls_rooms=n % 2, boys_rooms=1, stepped=n % 5 == 4, upper_kitchen=n % 2 == 1, parking=1 + n % 4, washing_area=True,
                    shape=list(SHAPES)[n % len(SHAPES)], geyser=["gas", "solar"][n % 2], solar=dict(kw=[0, 5, 10][n % 3], mount=["low", "raised"][n % 2]),
                    interior={kind: {name: step(name, f) for name, f in field.annotation.model_fields.items()} for kind, field in Interior.model_fields.items()},
                    fittings={name: step(name, field) for name, field in Fittings.model_fields.items()},
                    **plain))
    return found


if __name__ == "__main__":
    print(json.dumps([design(HouseSpec(**spec)) for spec in samples()]))
