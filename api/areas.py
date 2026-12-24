"""Plot rules for the three areas. Lengths in feet; `far` None means the area sets no total floor area limit.

Each table is a list of rows, one for every range of plot sizes. `sizes` holds the usual plot sizes and the widths they
normally have. The widths are our assumption, not a rule. `smallest` is the smallest plot our planner can fill.
Sources are in SPEC.md.
"""


def row(upto, footprint, storeys, front=0, left=0, right=0, rear=0, far=None, upper=None):
    """Covers plots up to `upto` sq yd. `upper` is the footprint allowed above the ground floor, when it differs."""
    return dict(upto=upto, footprint=footprint, upper=upper or footprint, max_storeys=storeys,
                front=front, left=left, right=right, rear=rear, far=far)


CANTONMENT = "http://www.pcp.gov.pk/SiteImage/Downloads/1611(23)%20Ex.%20Gaz-II%20Defence.pdf"

AREAS = {
    "gulshan": dict(
        name="Gulshan-e-Iqbal",
        third_storey="The default is ground plus one. A second floor needs extra SBCA charges and approval.",
        house=dict(
            url="https://nfsons.com/blog/sbca-setback-far-rules-plot-size-karachi",
            smallest=60, sizes={80: 20, 120: 24, 200: 30, 240: 36, 400: 50, 500: 50},
            rows=[
                row(119.99, 0.70, 3, far=2.0),
                row(199.99, 0.70, 3, front=3, rear=3, far=2.0),
                row(299.99, 0.65, 3, front=5, right=5, rear=7, far=2.0),
                row(399.99, 0.65, 3, front=5, right=5, rear=7, far=1.95),
                row(499.99, 0.65, 2, front=7, left=5, right=5, rear=7, far=1.3),
                row(999.99, 0.50, 2, front=10, left=7, right=7, rear=7.5, far=1.0),
                row(1000, 0.50, 2, front=15, left=7, right=7, rear=10, far=1.0),
            ]),
        commercial=dict(
            url="https://growsafehse.com/uploads/2024/01/KARACHI-BUILDING-TOWN-PLANNING-REGULATIONS-2002CHAPTER-1.pdf",
            note="An 8 ft covered arcade is normally required in front of the shops. It isn't drawn here, so the shops would be shallower.",
            smallest=80, sizes={120: 24, 200: 30, 300: 45},
            rows=[row(299.99, 0.85, 3, far=2.5), row(399.99, 0.85, 5, right=5, rear=7, far=4.0, upper=0.75)]),
    ),
    "dha": dict(
        name="DHA",
        third_storey="",
        house=dict(
            url="https://www.dhakarachi.org/wp-content/uploads/2022/07/Revised-DHA-ByLaws-2020-New.pdf",
            smallest=60, sizes={125: 25, 250: 37.5, 500: 50, 1000: 75},
            rows=[
                row(200, 0.90, 2),
                row(400, 0.75, 2, front=5, right=5, rear=3),
                row(700, 0.65, 2, front=10, left=5, right=5, rear=5),
                row(1000, 0.50, 2, front=20, left=10, right=10, rear=10),
            ]),
        commercial=dict(
            url="https://www.dhakarachi.org/wp-content/uploads/2022/08/DHA_BCTP_2020_Approved_Black.pdf", note="",
            smallest=60, sizes={100: 20, 200: 40, 400: 60},
            rows=[row(250, 1.0, 5), row(400, 0.90, 5, rear=7.5)]),
    ),
    "malir_cantt": dict(
        name="Malir Cantt",
        # Faisal Cantonment's notice. Karachi and Manora have the same table; Malir's own (S.R.O. 1071) wasn't readable.
        unconfirmed="These limits come from the neighbouring cantonments' 2023 bye-laws, which match each other. "
                    "We couldn't read Malir's own copy, so confirm them with Cantonment Board Malir.",
        third_storey="A second floor needs extra charges set by the Cantonment Board, and isn't allowed on MEO leased land or in bazaar areas.",
        house=dict(
            url=CANTONMENT, smallest=61, sizes={266: 40, 375: 45, 500: 50, 760: 60},
            rows=[
                row(240, 0.85, 3),
                row(399.99, 0.75, 3, right=3, rear=3),
                row(500, 0.70, 2, front=7.5, right=5, rear=5),
                row(700, 0.60, 2, front=10, left=5, right=5, rear=7.5),
                row(1000, 0.58, 2, front=10, left=5, right=5, rear=10),
            ]),
        commercial=dict(
            url="http://www.pcp.gov.pk/SiteImage/Downloads/1613(23)%20Ex.%20Gaz-II%20Defence.pdf", note="",
            smallest=65, sizes={100: 20, 200: 40},
            rows=[row(99.99, 1.0, 4, rear=5), row(250, 1.0, 5, rear=6)]),
    ),
}


def rule_for(area: str, use: str, size: float, width: float) -> dict | None:
    """The row for this plot size, or None when we have no rules for it."""
    table = AREAS[area][use]
    if size < table["smallest"]:
        return None
    rule = next((r for r in table["rows"] if size <= r["upto"]), None)
    if rule and area == "dha" and use == "house" and size >= 950 and width <= 64:
        rule = rule | dict(left=7.5, right=7.5)  # DHA eases the sides on narrow 950-1,000 sq yd plots
    return rule


def usual_width(area: str, use: str, size: float) -> float:
    """The width of the nearest usual plot, scaled to this size."""
    sizes = AREAS[area][use]["sizes"]
    near = min(sizes, key=lambda s: abs(s - size))
    return sizes[near] if near == size else round(2 * sizes[near] * (size / near) ** 0.5) / 2
