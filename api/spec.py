"""The design spec: one JSON object that describes a whole building. All lengths are in feet."""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, create_model, field_validator

Colour = Annotated[str, Field(pattern=r"^#[0-9A-Fa-f]{6}$")]
Feet = Annotated[float, Field(ge=0, le=300, allow_inf_nan=False)]

Stone = Literal[
    # marbles
    "ziarat_white", "carrara", "sunny_white", "sunny_grey", "ziarat_grey", "badal_grey", "botticina", "tavera", "verona",
    "zebrano", "indus_gold", "tropical", "red_white", "green_marble", "black_white", "black_gold", "jet_black",
    # onyx
    "honey_onyx", "green_onyx", "white_onyx",
    # granites
    "black_granite", "nagar_grey", "nagar_pink", "red_granite", "swat_white",
    # other stones
    "travertine", "gadap_stone", "slate",
]
Floor = Stone | Literal[
    "porcelain", "porcelain_grey", "ceramic", "checker", "hexagon", "cement_tiles", "mosaic", "terracotta", "brick",
    "terrazzo", "chips_green", "chips_red", "wood", "walnut", "grey_wood", "herringbone", "chevron", "parquet",
    "laminate", "vinyl", "concrete", "epoxy", "carpet",
]
WallFinish = Literal[
    "paint", "plaster", "moulding",
    # wallpapers
    "stripes", "damask", "floral", "geometric", "leaves", "stars", "clouds", "palms", "deco", "checks", "dots",
    # panels and tiles
    "marble", "tiles", "brick", "white_brick", "stone", "wood_panel", "slats", "fluted", "concrete",
]
Ceiling = Literal[
    "plain", "cove", "tray", "island", "layered", "split", "round", "oval", "waves", "petals", "hexagons", "medallion",
    "coffered", "beams", "wood", "jali", "lines", "stars",
]
DoorStyle = Literal["panel", "flush", "glass", "louvre", "carved", "grooved", "french", "jali"]
Part = Literal["front_left", "front_middle", "front_right", "middle_left", "middle_middle", "middle_right",
               "rear_left", "rear_middle", "rear_right"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Plot(Strict):
    area_sqyd: float = Field(gt=0, allow_inf_nan=False)
    width_ft: float = Field(gt=0, allow_inf_nan=False)


class RoomStyle(Strict):
    wall: Colour
    wall_finish: WallFinish
    floor: Floor
    stone: Stone  # marble walls, worktops and table tops in this room
    ceiling: Ceiling
    accent: Colour  # bed and sofa fabric, kitchen and bathroom cabinets, shop fittings
    fan: Literal["classic", "slim", "wooden", "royal", "crystal", "caged", "ring", "palm", "none"]
    fan_colour: Colour
    curtains: Literal["drapes", "sheer", "roman", "blinds", "shutters", "none"]


class DrawingStyle(RoomStyle):
    sofa: Literal["modern", "corner", "chesterfield", "carved", "majlis"]


class LoungeStyle(DrawingStyle):
    tv_wall: Literal["panel", "marble", "slats", "shelves", "arch"]


class DiningStyle(RoomStyle):
    table: Literal["wood", "glass", "marble", "round", "oval", "bench"]


class BedroomStyle(RoomStyle):
    bed: Literal["upholstered", "tufted", "wooden", "platform", "canopy", "arched", "bunk", "car", "house"]
    wardrobe: Literal["hinged", "sliding", "mirror", "open"]


class KitchenStyle(RoomStyle):
    layout: Literal["l_shape", "one_wall", "galley", "u_shape", "island", "peninsula"]
    cabinets: Literal["flat", "shaker", "glass", "two_tone", "raised", "louvre", "beadboard", "gloss"]
    backsplash: Literal["tiles", "slab", "mosaic", "moroccan", "glass", "brick"]
    oven: Literal["built_in", "range", "black", "retro"]
    hood: Literal["chimney", "angled", "curved", "hidden"]


class BathroomStyle(RoomStyle):
    shape: Literal["rectangle", "l_shape", "angled", "curved"]
    shower: Literal["glass", "rain", "open", "round", "none"]
    tub: Literal["none", "built_in", "freestanding", "corner", "clawfoot", "jacuzzi"]
    toilet: Literal["western", "wall_hung", "smart", "squat"]
    vanity: Literal["cabinet", "floating", "bowl", "double", "pedestal"]
    mirror: Literal["rectangle", "round", "arch", "led"]
    closet: Literal["none", "wardrobe", "walk_in"]


class Interior(Strict):
    """One look for each kind of room. `rooms` in the spec holds the exceptions."""
    lounge: LoungeStyle
    drawing: DrawingStyle
    dining: DiningStyle
    bedroom: BedroomStyle
    guest: BedroomStyle
    girls: BedroomStyle
    boys: BedroomStyle
    library: RoomStyle
    prayer: RoomStyle
    gym: RoomStyle
    cinema: RoomStyle
    playroom: RoomStyle
    kitchen: KitchenStyle
    bathroom: BathroomStyle
    porch: RoomStyle
    shop: RoomStyle
    office: RoomStyle
    lobby: RoomStyle


# The same choices as above, all optional, for changing a single room.
RoomChange = create_model("RoomChange", __base__=Strict, **{
    name: ((Annotated[(field.annotation, *field.metadata)] if field.metadata else field.annotation) | None, None)
    for style in (LoungeStyle, DiningStyle, BedroomStyle, KitchenStyle, BathroomStyle) for name, field in style.model_fields.items()
})


class Fittings(Strict):
    """Choices that are the same all over the building."""
    main_door: DoorStyle
    inner_door: DoorStyle
    door_colour: Colour
    stairs: Literal["u_turn", "winder", "spiral", "curved"]
    stair_material: Literal["marble", "wood", "floating", "iron", "concrete", "glass"]
    stair_stone: Stone
    stair_rail: Literal["glass", "bars", "turned", "cable", "jali", "wood"]


class Materials(Strict):
    """What the builder buys. These change the material list, and the cost where we have a price."""
    foundation_cement: Literal["src", "opc", "blended"]  # sulphate-resistant, ordinary, or blended with fly ash or slag
    structure_cement: Literal["opc", "blended"]
    tile_cement: Literal["white", "opc"]
    walls: Literal["solid_block", "hollow_block", "brick", "aac"]


class Solar(Strict):
    kw: Literal[0, 3, 5, 10, 15, 20]
    mount: Literal["low", "raised"]


class Measurements(Strict):
    """Your own measurements. The app chooses whatever is missing."""
    space: dict[Literal["front", "back", "left", "right"], Feet]  # open space around the house
    rows: dict[Literal["front", "lounge", "middle", "hall", "rear"], Feet]  # depth of each row of rooms, on every floor
    open: dict[Part, Feet]  # width of each open part
    rooms: dict[str, Feet] = Field(max_length=80)  # room widths, by floor and name, such as "1 Bedroom 2"
    bathroom: float = Field(ge=5, le=10)  # usual bathroom width
    floor_height: float = Field(ge=10, le=13)  # floor to floor
    window_width: float = Field(ge=2, le=10)
    window_height: float = Field(ge=2, le=7)


class HouseSpec(Strict):
    version: Literal[4] = 4
    area: Literal["gulshan", "dha", "malir_cantt"]
    plot: Plot
    facing: Literal["south", "west", "north", "east"]  # the way the front looks
    measurements: Measurements
    use: Literal["house", "commercial"]
    cuts: list[Part] = Field(max_length=6)  # open parts of the rectangle, which give the building its shape
    stepped: bool  # every floor sits behind the one below
    door_position: Literal["left", "middle", "right"]
    storeys: int = Field(ge=1, le=5)
    bedrooms: int = Field(ge=1, le=10)  # not counting the guest room; ignored for commercial buildings
    girls_rooms: int = Field(ge=0, le=10)  # how many of the bedrooms
    boys_rooms: int = Field(ge=0, le=10)
    guest_room: bool
    extra_rooms: list[Literal["library", "study", "prayer", "gym", "cinema", "playroom", "store"]] = Field(max_length=7)
    dining_room: bool
    upper_kitchen: bool  # a second kitchen on the first floor
    parking: int = Field(ge=0, le=4)  # cars under cover, side by side
    washing_area: bool
    geyser: Literal["none", "gas", "solar"]

    architecture: Literal["modern", "minimal", "contemporary", "classic", "neoclassical", "colonial", "spanish", "heritage",
                          "art_deco", "brick", "industrial", "farmhouse", "tudor", "tropical", "glass"]
    entrance: Literal["match", "canopy", "portico", "arch", "double_height", "frame", "pergola", "steps"]
    wall_material: Literal["paint", "texture", "rock_wall", "stone", "gadap_stone", "travertine", "brick", "gutka_brick",
                           "wood_panel", "louvres", "concrete", "metal", "tiles"]
    wall_colour: Colour
    trim_colour: Colour
    window_style: Literal["match", "plain", "grid", "tall", "shutters", "screen"]
    window_colour: Colour
    roof: Literal["flat", "domed", "gable", "hip", "shed", "butterfly", "curved", "mansard"]
    roof_tiles: Literal["clay", "slate", "green", "metal", "shingles"]
    roof_terrace: bool
    solar: Solar
    balcony: Literal["none", "room", "full"]
    railing: Literal["match", "glass", "bars", "turned", "jali", "cable", "solid"]  # balconies and roof terrace
    garage_door: Literal["open", "panel", "slats", "glass", "wood", "carriage"]
    carport: Literal["none", "steel", "fabric", "wood", "glass", "curved"]  # a canopy over the drive
    gate: Literal["bars", "panels", "slats", "wood", "laser", "royal"]
    boundary: Literal["plain", "stone", "brick", "jali", "railings", "hedge"]
    front_yard: Literal["garden", "lawn", "flowers", "zen", "fountain", "palms", "paved", "none"]
    back_yard: Literal["garden", "lawn", "flowers", "vegetables", "patio", "barbecue", "play", "pool", "paved", "none"]

    finish: Literal["standard", "premium", "luxury"]
    materials: Materials
    interior: Interior
    rooms: dict[str, RoomChange] = Field(max_length=80)  # changes to single rooms, by floor and name
    fittings: Fittings

    @field_validator("cuts")
    @classmethod
    def leave_some_rooms(cls, cuts):
        for row in ("front", "middle", "rear"):
            if sum(part.startswith(row) for part in set(cuts)) == 3:
                raise ValueError(f"The {row} row needs at least one part with rooms.")
        return list(dict.fromkeys(cuts))

    @field_validator("extra_rooms")
    @classmethod
    def once_each(cls, rooms):
        return list(dict.fromkeys(rooms))

    def look(self, style: str, room: str) -> dict:
        """The style of one room, such as look("bathroom", "1 Bathroom 2")."""
        change = self.rooms.get(room)
        return getattr(self.interior, style).model_dump() | (change.model_dump(exclude_none=True) if change else {})
