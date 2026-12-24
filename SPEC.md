# Karachi Home Studio: spec

*Version 4 of the house description. Updated 24 December 2026.*

How to start it and how the models work is in [README.md](README.md). This page holds the rules: what describes a house, what may be built, and where the numbers come from.

## 1. One object describes the house

The page, the chat, the photo reader and the phone all change the same JSON object, the spec. The 3D house, the floor plan and the cost are always worked out from it, never stored as separate truths. `api/spec.py` lists every field and value, and anything else is refused.

| Part of the spec | What it holds |
|---|---|
| `area`, `plot`, `facing`, `use` | Gulshan-e-Iqbal, DHA or Malir Cantt; size and width; which way the front looks; house or commercial |
| `cuts`, `stepped`, `storeys` | The shape of the building: open parts of a 3 by 3 grid, and floors that step back |
| `bedrooms`, `girls_rooms`, `boys_rooms`, `guest_room`, `dining_room`, `upper_kitchen`, `extra_rooms`, `parking` | The rooms, and 0 to 4 covered cars |
| `architecture`, `entrance`, `wall_material`, `window_style`, `roof`, `balcony`, `gate`, `boundary`, `front_yard`, `back_yard` and more | The outside |
| `interior`, `rooms` | One look for each kind of room, and the exceptions for single rooms |
| `fittings`, `materials`, `finish` | Doors and stairs; cement and wall blocks; standard, premium or luxury |
| `solar`, `geyser`, `washing_area`, `carport` | The extras |
| `measurements` | Your own sizes. Whatever is missing is chosen by the planner |

`POST /api/design` takes the whole spec and returns `{spec, layout, cost, notices}`. A design that isn't allowed returns the reason and a change that fixes it. A design that is allowed but can't be drawn completely returns notices, such as a canopy that needs more open space.

## 2. How much may be built

`api/areas.py` holds the tables. Open space is front / left / right / rear, in feet.

**Gulshan-e-Iqbal**, houses. Regulation 25-2.1 of the Karachi Building and Town Planning Regulations, 2023 amendment, as published by [NF Sons](https://nfsons.com/blog/sbca-setback-far-rules-plot-size-karachi).

| Plot (sq yd) | Ground floor | Total floor area | Storeys | Open space |
|---|---|---|---|---|
| 60 to 119 | 70% | 2.0 x plot | 3 | none |
| 120 to 199 | 70% | 2.0 x plot | 3 | 3 / 0 / 0 / 3 |
| 200 to 299 | 65% | 2.0 x plot | 3 | 5 / 0 / 5 / 7 |
| 300 to 399 | 65% | 1.95 x plot | 3 | 5 / 0 / 5 / 7 |
| 400 to 499 | 65% | 1.3 x plot | 2 | 7 / 5 / 5 / 7 |
| 500 to 999 | 50% | 1.0 x plot | 2 | 10 / 7 / 7 / 7.5 |
| 1,000 | 50% | 1.0 x plot | 2 | 15 / 7 / 7 / 10 |

The default is ground plus one. A [second floor needs extra SBCA charges](https://nfsons.com/blog/how-many-floors-legally-build-karachi), and the page says so.

**DHA**, houses. [DHA bye-laws 2020](https://www.dhakarachi.org/wp-content/uploads/2022/07/Revised-DHA-ByLaws-2020-New.pdf).

| Plot (sq yd) | Ground floor | Storeys | Open space |
|---|---|---|---|
| 60 to 200 | 90% | 2 | none |
| 201 to 400 | 75% | 2 | 5 / 0 / 5 / 3 |
| 401 to 700 | 65% | 2 | 10 / 5 / 5 / 5 |
| 701 to 1,000 | 50% | 2 | 20 / 10 / 10 / 10 (sides 7.5 on narrow plots from 950) |

**Malir Cantt**, houses. From the [neighbouring cantonments' 2023 bye-laws](http://www.pcp.gov.pk/SiteImage/Downloads/1611(23)%20Ex.%20Gaz-II%20Defence.pdf), because Malir's own copy could not be read. The page says so.

| Plot (sq yd) | Ground floor | Storeys | Open space |
|---|---|---|---|
| 61 to 240 | 85% | 3 | none |
| 241 to 399 | 75% | 3 | 0 / 0 / 3 / 3 |
| 400 to 500 | 70% | 2 | 7.5 / 0 / 5 / 5 |
| 501 to 700 | 60% | 2 | 10 / 5 / 5 / 7.5 |
| 701 to 1,000 | 58% | 2 | 10 / 5 / 5 / 10 |

**Commercial** plots have their own tables, up to 5 storeys. Their sources are next to them in `api/areas.py`.

```
ground floor = the smaller of (plot minus open space) and (plot x ground floor share)
covered area = the smaller of (all floors) and (plot x total floor area)
```

If the total limit cuts in, only the top floor shrinks. Your own open space can be larger than the rule, never smaller.

## 3. How the rooms are planned

`api/plan.py` puts the rooms in rows from the street to the back, with the lounge and the stairs in the middle, so every room can be reached and most get a window. Rooms share the width of their row by weight, and never get smaller than their smallest size: bedrooms, dining rooms and a one-car porch 9.5 ft, drawing rooms 10 ft, kitchens 8 ft, two cars 17 ft. When you ask for a size, the rooms beside it make space. When they can't, a notice says what it became.

These are our assumptions, not rules: the usual widths of plots, at least 350 sq ft of covered area for each bedroom, the smallest sizes above, and two people for each bedroom at 150 litres of water a day.

## 4. What it costs

`api/rates.json` holds every rate with its date and source, so they can change without touching code.

```
cost = covered area x (grey structure + finishing)   + what your cement and walls change
```

| Finish | Grey structure (Rs per sq ft) | Finishing | Together |
|---|---|---|---|
| Standard | 2,700 to 3,100 | 3,300 to 4,200 | 6,000 to 7,300 |
| Premium | 3,100 to 3,500 | 4,500 to 6,000 | 7,600 to 9,500 |
| Luxury | 3,500 to 4,000 | 6,500 to 9,000 | 10,000 to 13,000 |

From [Zell](https://www.zell.pk/guides/house-construction-cost-karachi), July 2026, matched by [Elite Construction](https://eliteconstruction.com.pk/house-construction-cost-per-square-foot-karachi), September 2026. Commercial buildings: standard 6,000 to 9,000, premium 8,000 to 12,000, luxury 13,000 to 20,000, from [NF Sons](https://nfsons.com/blog/commercial-construction-karachi), May 2026.

**Not in the cost:** land, design fees, approvals, furniture, yards, boundary walls, solar panels and water tanks. Looks don't change it either, apart from the finish. Cement and wall blocks change it only where we have a Karachi price.

**The list of materials** under the total is a part of the cost, not on top of it.

| Material | For each sq ft of covered area | Price |
|---|---|---|
| Cement | 0.40 bag: 15% foundations, 80% structure, 5% tiles (the split is our assumption) | Rs 1,515 a bag, [17 December 2026](https://www.pricedata.pk/construction/cement-rate-in-pakistan) |
| Steel, Grade 60 | 3.3 kg | Rs 260 a kg, [December 2026](https://renobild.com/construction-material-rates-pakistan) |
| Sand | 1.6 cubic ft | Rs 82, [November 2026](https://www.pricedata.pk/blog/sand-crush-delivered-cost-pakistan) |
| Crush | 1.2 cubic ft | Rs 93, same source; dealers ask 160 to 180 |
| Blocks or bricks | Counted from the walls that are drawn | About Rs 82 a block, [November 2026](https://smartconstruction.pk/calculators/block-masonry); Rs 18 a brick |

The quantities are [rules of thumb](https://qaaf.com.pk/grey-structure-cost-calculator), not an engineer's bill of quantities. Prices for laid floors come from Islamabad and Lahore, and the page says so.

## 5. The chat's language

The chat model writes requests in a small language, and `api/grammar.py` is all of it. The model can't write anything else. The page carries them out in `web/src/requests.js`, and the building rules decide as they do for a click.

| Request | For example |
|---|---|
| `set field value room` | "kitchen ki deewar neeli kar do" becomes `set wall blue kitchen` |
| `add`, `remove` or `count`, with a thing and a number | "aik aur bedroom chahiye" becomes `add bedrooms 1` |
| `more`, `less` | "make the lounge bigger" |
| `size measure number` | "my plot is 240 gaz" |
| `theme`, `house`, `shape` | "make it look like a haveli" |
| `open` (a list of choices), `show` (a place) | "show me sofas", "go to the roof" |
| single words | undo, start again, make it cheaper, what will it cost next year, save |

`;` joins several requests from one message.

Below a set certainty the page doesn't act. It asks "Did you mean" and offers its best guesses.

## 6. What must stay true

1. The covered area that is drawn is the covered area that is priced.
2. Every change to the spec shows in 3D, and in the cost when it should.
3. A design that breaks a rule is refused with the reason and a way out, never quietly changed.
4. Every estimate shows a range, its date and its sources.
5. A model goes live only through its tests (README, "How a new model goes live").

The Python tests (272) go through all areas, plot sizes, shapes and styles; the web tests build the 3D house from the same designs.

## To confirm

Before anyone relies on it:

- **Gulshan-e-Iqbal:** read the table against the official SBCA PDF. SBCA lists [amendments from August 2025](https://sbca.gos.pk/By_Laws_Ordinance) that we have not read.
- **Malir Cantt:** get the board's own bye-laws (S.R.O. 1071(I)/2023).
- **Shops in Gulshan-e-Iqbal** normally need an 8 ft covered arcade in front. It isn't drawn.
- **Costs:** compare with two or three quotes from Karachi contractors. Published "standard" rates run from about Rs 4,300 to 12,500 per sq ft.
