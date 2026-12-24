"""What each choice looks like, in words. SigLIP has seen many pictures with words like these, so it has an idea of them before it learns from a single labelled photo."""

COLOURS = ["white", "ivory", "cream", "beige", "yellow", "mustard", "orange", "peach", "terracotta", "rust", "brown", "red", "maroon", "pink", "purple", "blue", "sky", "navy", "teal", "mint", "green", "light_grey", "grey", "silver", "charcoal", "black"]
WORDS = {
    "architecture": {
        "modern": ["a modern house with a flat roof and large windows", "a modern box-shaped villa"],
        "minimal": ["a minimalist white house without decoration", "a plain white cube house"],
        "contemporary": ["a contemporary suburban house with mixed materials", "a new family house"],
        "classic": ["a classic European villa", "a traditional house with mouldings"],
        "neoclassical": ["a neoclassical mansion with white columns", "a greek revival house with a portico"],
        "colonial": ["a colonial bungalow with a veranda", "a colonial plantation house with verandas"],
        "spanish": ["a spanish colonial revival house with white stucco and red clay tiles", "a mediterranean villa"],
        "heritage": ["a mughal haveli with arches and jharokhas", "an old Indian haveli"],
        "art_deco": ["an art deco building", "an art deco house with rounded corners and stripes"],
        "brick": ["a red brick house", "an exposed brick house"],
        "industrial": ["an industrial style house of concrete and steel", "a warehouse loft building"],
        "farmhouse": ["a farmhouse with a gable roof", "a white country farmhouse"],
        "tudor": ["a tudor house with half-timbered walls", "a house with dark beams and white plaster"],
        "tropical": ["a tropical house with a hipped roof and palm trees", "a tropical villa in Bali"],
        "glass": ["a glass house", "a house with glass walls and steel frames"],
    },
    "storeys": {"1": ["a single storey house", "a bungalow"], "2": ["a two storey house"], "3": ["a three storey house"], "4": ["a four storey building"], "5": ["a tall apartment building with many floors"]},
    "roof": {
        "flat": ["a house with a flat roof"], "domed": ["a building with domes on the roof"], "gable": ["a house with a gable roof"], "hip": ["a house with a hip roof"],
        "shed": ["a house with a single sloping shed roof"], "butterfly": ["a house with a butterfly roof"], "curved": ["a house with a curved roof"], "mansard": ["a house with a mansard roof"],
    },
    "roof_tiles": {"clay": ["a roof with red clay tiles"], "slate": ["a grey slate roof"], "green": ["a roof with green tiles"], "metal": ["a corrugated metal roof"], "shingles": ["a roof with asphalt shingles"]},
    "wall_material": {
        "paint": ["a house with painted plaster walls"], "texture": ["a house with rough textured plaster"], "rock_wall": ["a house with rock texture walls"], "stone": ["a house with stone walls"],
        "travertine": ["a house clad in travertine"], "brick": ["a house with brick walls"], "wood_panel": ["a house with wooden walls"], "louvres": ["a house with vertical louvres"],
        "concrete": ["a house of bare concrete"], "metal": ["a house with metal panels"], "tiles": ["a house with large wall tiles"],
    },
    "entrance": {
        "match": ["a house with a simple front door"], "canopy": ["a house with a flat canopy over the door"], "portico": ["a house with a portico with columns"], "arch": ["a house with an arched entrance"],
        "pergola": ["a house with a pergola"], "steps": ["a house with wide steps to the door"], "double_height": ["a house with a double height entrance"], "frame": ["a house with a framed entrance"],
    },
    "balcony": {"none": ["a house without a balcony"], "room": ["a house with a small balcony"], "full": ["a house with a balcony along the whole front", "a house with a long veranda upstairs"]},
    "wall_colour": {colour: [f"a {colour.replace('_', ' ')} house", f"a house with {colour.replace('_', ' ')} walls"] for colour in COLOURS},
}
