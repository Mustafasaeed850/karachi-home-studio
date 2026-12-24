// Which furniture goes where in every kind of room. Stairs are always on the left here; inside.js mirrors the rooms that need it.
import * as THREE from 'three'
import { BEDS, HEADS, WARDROBES, beanbag, dollhouse, dressingTable, football, hoop, rocket, toyShelf } from './beds.js'
import { bathroom } from './bathroom.js'
import { car } from './cars.js'
import { airConditioner, armchair, art, bookcase, coffeeTable, console, desk, dresser, floorLamp, nightstand, plant, prayerMat, roundRug, rug, sideTable, sideboard, tvStand } from './furniture.js'
import { kitchen, kitchenette } from './kitchen.js'
import { ballPit, benchPress, bigScreen, bike, blackboard, gymBall, indoorSlide, mirrorWall, playTable, projector, punchBag, recliners, softFloor, soundPanel, teepee, treadmill, wallLamp, weights, yogaMat } from './leisure.js'
import { over } from './materials.js'
import { against, ball, beam, block, box, cutout, cylinder, finder, gaps, inset, placed, pseudo, spans, tagged, turned } from './parts.js'
import { DEEP, diningSet, sofa, tvWall } from './seating.js'
import { GOODS, clothesRail, mannequin, rack, till } from './shops.js'

const ALL = ['left', 'right', 'front', 'rear']
const OTHER = { left: 'right', right: 'left', front: 'rear', rear: 'front' }
const TURNS = { rear: 0, left: Math.PI / 2, front: Math.PI, right: -Math.PI / 2 } // turns something that points to the rear

// Stands furniture along the walls without blocking doors, stairs or anything placed earlier
function arranger({ room, layout, style }) {
  const r = inset(room)
  const space = finder(r.x0, r.x1, r.z0, r.z1)
  const items = []
  const aside = style.curtains === 'none' ? 0 : 0.65 // tall things leave room for the curtains
  const rect = (side, at, wide, deep) => ({
    front: [at - wide / 2, at + wide / 2, r.z0, r.z0 + deep], rear: [at - wide / 2, at + wide / 2, r.z1 - deep, r.z1],
    left: [r.x0, r.x0 + deep, at - wide / 2, at + wide / 2], right: [r.x1 - deep, r.x1, at - wide / 2, at + wide / 2],
  }[side])
  const free = ([x0, x1, z0, z1]) => x0 > r.x0 - 0.01 && x1 < r.x1 + 0.01 && z0 > r.z0 - 0.01 && z1 < r.z1 + 0.01 && space.free([x0 + 0.01, x1 - 0.01, z0 + 0.01, z1 - 0.01])
  for (const [side, holes] of Object.entries(gaps(room, layout))) {
    for (const g of holes) if (g.bottom < 1) space.keep(rect(side, (g.start + g.end) / 2, g.end - g.start + 0.3, 2.9))
  }
  const s = room.stairs
  if (s) space.keep([s.x, s.x + s.width + 0.5, s.z - 2.6, s.z + s.depth])
  return {
    r, items, free, rect, keep: space.keep, w: r.x1 - r.x0, d: r.z1 - r.z0, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2,
    add: (...things) => items.push(...things),
    // In the free place closest to a point
    near(wide, deep, point, make) {
      const at = space.near(wide, deep, point)
      if (at) items.push(placed(make(), at.x + wide / 2, at.z + deep / 2))
      return at
    },
    // As wide as possible between `least` and `most`, on the first of these walls that has space
    stand(sides, [least, most], deep, make, { tall = false, clear = 1.7, middle = false } = {}) {
      for (let wide = most; wide > least - 0.01; wide -= 0.5) {
        for (const side of sides) {
          for (const [a, b] of spans(room, layout, side, tall, aside)) {
            const spots = Array.from({ length: Math.max(0, Math.floor((b - a - wide) / 0.25 + 1.01)) }, (_, i) => a + wide / 2 + i * 0.25)
            const centre = side === 'front' || side === 'rear' ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2
            spots.sort((p, q) => (Math.abs(p - centre) - Math.abs(q - centre)) * (middle ? 1 : -1))
            const at = spots.find((spot) => free(rect(side, spot, wide, deep + clear)))
            if (at === undefined) continue
            space.keep(rect(side, at, wide, deep))
            items.push(against(r, side, at, make(wide)))
            return { side, at, wide }
          }
        }
      }
      return null
    },
  }
}

const greenery = (a, m, size = 1) => a.stand(ALL, [2 * size, 2 * size], 2 * size, () => plant(m, 0, size, size), { clear: 0 })
// Pictures on walls that are still empty
const pictures = (a, m, names, width = 3.4) => names.forEach((name) => a.stand(ALL, [2.2, width], 0.15, (size) => art(m, name, 0, 4.1, size, size * 0.7), { tall: true, clear: 0.6, middle: true }))
// A single seat to match the sofas
const seat = (m, kind) => (['carved', 'chesterfield'].includes(kind) ? tagged('sofa', sofa(m, 3.1, kind)) : kind === 'majlis' ? tagged('sofa', sofa(m, 2.5, kind)) : placed(armchair(m), 0, 0))
// Two chairs with a small table between them, on a round rug. It takes about 8 x 4 ft.
const sitting = (m) => [...roundRug(m, 0, 0, 2.6), placed(armchair(m), -3.9, 0, -Math.PI / 2), placed(armchair(m), 3.9, 0, Math.PI / 2), ...sideTable(m, 0, 0)]

// Very big rooms get more places to sit, and more along their walls
function fill(a, m, from = a.r.x0) {
  const extra = Math.min(5, Math.floor(((a.r.x1 - from) * a.d) / 230) - 1)
  for (let i = 0; i < extra; i++) {
    a.near(8.4, 3.6, [i % 2 ? from + 5 : a.r.x1 - 5, a.z], () => sitting(m))
    a.stand(ALL, [3, 4.6], 1.1, (size) => console(m, size), { tall: true, clear: 1.4 })
    pictures(a, m, [['dunes', 'stars', 'shapes', 'sea'][i % 4]])
    greenery(a, m, 1.1)
  }
}

function bedroom(c) {
  const { m, room, layout, style, H } = c
  const a = arranger(c)
  const { r, d, w, z: mid } = a
  const { head } = room
  const foot = OTHER[head]
  const kid = room.style === 'girls' || room.style === 'boys'
  const wide = Math.min({ bunk: 3.6, car: 4.2, house: 4.4 }[style.bed] ?? (kid ? 4.4 : 5.9), d - 3)
  const long = style.bed === 'bunk' ? 8.3 : 7.5
  const x = (from) => (head === 'left' ? r.x0 + from : r.x1 - from)
  const by = (from, to, z0, z1) => [Math.min(x(from), x(to)), Math.max(x(from), x(to)), z0, z1]
  a.add(against(r, head, mid, [tagged('bed', BEDS[style.bed](m, wide, kid))]))
  a.keep(by(0, long, mid - wide / 2 - 0.55, mid + wide / 2 + 0.55))
  a.add(...(room.style === 'girls' ? roundRug(m, x(7), mid, Math.min(2.6, d / 2 - 1, w - 7.2)) : rug(m, x(4.6), mid, Math.min(6.4, w - 2), Math.min(wide + 3.4, d - 0.6), room.style === 'guest')))
  for (const side of [-1, 1]) {
    const z = mid + side * (wide / 2 + 1.35)
    if (!a.free(by(0, 1.5, z - 0.7, z + 0.7))) continue
    a.add(against(r, head, z, nightstand(m)))
    a.keep(by(0, 1.5, z - 0.7, z + 0.7))
  }
  const wood = kid ? m.white : room.style === 'guest' ? m.walnut : m.wood
  a.stand([foot, 'front', 'rear', head], [2.6, 8], 2.1, (size) => [tagged('wardrobe', WARDROBES[style.wardrobe](m, wood, size))], { tall: true, clear: 1.5 })
  const above = HEADS[style.bed] && HEADS[style.bed] + 0.4 // pictures over the bed
  const hang = (name) => above && a.add(against(r, head, mid, art(m, name, 0, above, 3, Math.min(2.1, H - 1.2 - above))))
  if (room.style === 'girls') {
    a.stand(ALL, [2.8, 3.6], 1.6, (size) => dressingTable(m, size), { tall: true, clear: 1.6 })
    a.stand(ALL, [2.4, 2.4], 1.2, () => dollhouse(m), { clear: 1 })
    a.stand(ALL, [2.6, 4.6], 1.1, (size) => toyShelf(m, size), { clear: 1.2 })
    a.stand(ALL, [2.8, 2.8], 2.8, () => beanbag(m), { clear: 0.2 })
    hang('rainbow') || pictures(a, m, ['rainbow'], 2.8)
  } else if (room.style === 'boys') {
    a.stand(ALL, [3.6, 5], 2.2, (size) => desk(true)(m, size), { clear: 1.9 })
    a.stand(ALL, [2.6, 5], 1.1, (size) => [...toyShelf(m, size), ...football(m, -size / 2 + 0.6, 2.72, 0.55), ...rocket(m, size / 2 - 0.6, 2.72, 0.55)], { clear: 1.2 })
    a.stand(ALL, [2.8, 2.8], 2.8, () => beanbag(m), { clear: 0.2 })
    hang('planets') || pictures(a, m, ['planets'], 2.8)
    a.stand([foot, 'front', 'rear'], [2.6, 2.6], 0.2, () => hoop(m), { tall: true, clear: 1.5 })
  } else {
    if (!a.stand([foot], [3.6, 5], 1.5, (size) => tvStand(m, size), { tall: true, clear: 1.2, middle: true })) a.stand(ALL, [3, 4.2], 1.5, (size) => dresser(m, size), { tall: true, clear: 1.2 })
    else a.stand(ALL, [3, 4.6], 1.5, (size) => dresser(m, size), { tall: true, clear: 1.5 })
    if (!(w > 18 && a.near(8.4, 3.4, [x(w - 6), mid], () => sitting(m)))) a.stand(ALL, [4.6, 4.6], 2.8, () => [placed(armchair(m), -0.8, 0), ...sideTable(m, 1.5, 1.2)], { clear: 0.6 })
    hang(room.style === 'guest' ? 'stars' : 'shapes') || pictures(a, m, ['sea'])
  }
  greenery(a, m, 0.95)
  const [from, to] = spans(room, layout, foot, true)[0] ?? [mid, mid]
  a.add(against(r, foot, Math.min(Math.max(mid, from + 1.5), Math.max(to - 1.5, from + 1.5)), airConditioner(m), H - 1.5))
  return a.items
}

// A sofa and what stands around it, facing `side`. `gap` is how far its back is from that wall.
function seating(a, m, { kind, side, at, gap, length, table = true }) {
  const { r } = a
  const across = side === 'right' || side === 'left'
  const facing = { right: [{ x0: r.x1 - gap }, 'left'], left: [{ x1: r.x0 + gap }, 'right'], rear: [{ z0: r.z1 - gap }, 'front'], front: [{ z1: r.z0 + gap }, 'rear'] }[side]
  const deep = kind === 'corner' ? 3 : DEEP[kind] ?? 3
  const between = gap - deep - 1.5
  // From the middle of the seating to the layout: `out` runs from the wall to the sofa, `along` beside them
  const spot = (out, along) => (across ? [side === 'right' ? r.x1 - out : r.x0 + out, at + along] : [at + along, side === 'rear' ? r.z1 - out : r.z0 + out])
  const aside = kind === 'corner' ? { right: 1.5, left: -1.5, rear: -1.5, front: 1.5 }[side] : 0 // away from the long end of a corner sofa
  const [x, z] = spot(1.5 + between / 2, 0)
  const [long, wide] = [length + 1.2, Math.max(between + 0.6, 3)]
  a.add(...rug(m, x, z, across ? wide : long, across ? long : wide, kind === 'carved' || kind === 'chesterfield' || kind === 'majlis'), against(...facing, at, [tagged('sofa', sofa(m, length, kind))]))
  if (table && between > 3.4) a.add(placed(coffeeTable(m, Math.min(3.8, length - (kind === 'corner' ? 3.9 : 2))), ...spot(1.5 + between / 2 + (kind === 'corner' ? 0.3 : 0), aside), across ? Math.PI / 2 : 0))
  const [p, q] = [spot(0, -length / 2 - 0.3), spot(gap, length / 2 + 0.3)]
  return { zone: [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])], x, z, between }
}

function lounge(c) {
  const { m, room, layout, spec, style, H, look } = c
  const a = arranger(c)
  const { r, d: deep, z: mid } = a
  const left = room.stairs ? room.stairs.x + room.stairs.width + 0.7 : r.x0
  const free = r.x1 - left
  const { table } = spec.interior.dining
  const eat = (x, length) => a.add(placed([tagged('table', diningSet(over(m, look(spec.interior.dining)), table, length, H))], x, mid))
  if (room.dining) {
    const length = Math.min(10, free - 5)
    const x = (left + r.x1) / 2
    a.add(...rug(m, x, mid, length + 2, Math.min(8, deep - 1), true))
    eat(x, length)
    a.keep([x - length / 2 - 0.8, x + length / 2 + 0.8, mid - 4, mid + 4])
    a.stand(['right', 'front', 'rear'], [4, 7], 1.6, (size) => sideboard(m, size), { tall: true, clear: 0.8, middle: true })
    pictures(a, m, ['dunes', 'shapes'])
    greenery(a, m)
    greenery(a, m)
    fill(a, m, left)
    return a.items
  }

  let nudge = 0
  if (room.open_kitchen) {
    // Units go on the longest stretch of front or rear wall, clear of the stairs and the television
    const best = ['front', 'rear'].flatMap((side) => spans(room, layout, side).map(([from, to]) => {
      const start = side === 'rear' || (room.stairs && room.stairs.z < r.z0 + 2.4) ? Math.max(from, left) : from
      return [side, start, Math.min(to, r.x1 - (free > 15 ? 6 : 1.6))]
    })).sort((p, q) => q[2] - q[1] - (p[2] - p[1]))[0]
    if (best && best[2] - best[1] > 3.4) {
      const [side, from, to] = best
      const length = Math.min(to - from, 10.5)
      const high = spans(room, layout, side, true).some(([p, q]) => p <= from + (length > 6.4 ? 2.9 : 0) + 0.05 && q >= from + length - 0.05)
      a.add(...kitchenette(r, side, from, to, spec.interior.kitchen, over(m, look(spec.interior.kitchen)), H, high))
      a.keep([from, from + length, side === 'front' ? r.z0 : r.z1 - 2.3, side === 'front' ? r.z0 + 2.3 : r.z1])
      nudge = side === 'front' ? 1.1 : -1.1
    }
  }

  // The television goes on the side wall, or on a long wall when windows take that space. The sofa faces it.
  const panel = (size) => [tagged('tv_wall', tvWall(m, size, H, style.tv_wall))]
  const screen = a.stand(['right'], [5.6, Math.min(9, deep - 1)], 1.5, panel, { tall: true, clear: 6, middle: true })
    ?? a.stand(['rear', 'front'], [5.6, 10], 1.5, panel, { tall: true, clear: 5, middle: true })
    ?? a.stand(['right', 'rear', 'front'], [3.4, 5], 1.5, (size) => [tagged('tv_wall', tvStand(m, size))], { clear: 4, middle: true })
    ?? { side: 'right', at: mid }
  const { side, at } = screen
  const across = side === 'right'
  const gap = across ? Math.min(12.6, free - 0.3) : Math.min(12.6, deep - 2.4) // from the television's wall to the back of the sofa
  const length = across ? Math.min(8.4, deep - 4.4 - Math.abs(nudge)) : 8
  const centre = across ? Math.min(Math.max(at + nudge, r.z0 + length / 2 + 0.6), r.z1 - length / 2 - 0.6) : Math.min(Math.max(at, left + length / 2), r.x1 - length / 2 - 0.3)
  const { zone, x: tx, between } = seating(a, m, { kind: style.sofa, side, at: centre, gap, length })
  a.keep(zone)
  if (across && deep > 15 && between > 4) a.add(against({ z1: centre + length / 2 + 3.2 }, 'rear', tx, [seat(m, style.sofa)]), ...(style.sofa === 'corner' ? [] : [against({ z0: centre - length / 2 - 3.2 }, 'front', tx, [seat(m, style.sofa)])]))

  // Whatever is left of a wide lounge
  const [from, to] = zone[0] - left > r.x1 - zone[1] ? [left, zone[0]] : [zone[1], r.x1]
  const spare = to - from
  const x = (from + to) / 2
  if (room.dining_corner && spare > 6) {
    eat(x, Math.min(6.4, spare - 2.5))
    a.keep([from + 0.5, to - 0.5, mid - 3.4, mid + 3.4])
  } else if (spare > 11 && !room.open_kitchen) {
    a.add(placed(sitting(m), x, mid))
    a.keep([x - 4, x + 4, mid - 2, mid + 2])
  } else if (spare > 1.7) a.stand(['front', 'rear', 'right'], [1.4, 1.4], 1.4, () => floorLamp(m, 0, 0.7), { clear: 0 })
  if (spare > 4) a.stand(['front', 'rear', 'left'], [3, 4.6], 1.1, (size) => console(m, size), { tall: true, clear: 1.6 })
  pictures(a, m, ['shapes', 'sea'])
  greenery(a, m, 1.15)
  greenery(a, m)
  fill(a, m, left)
  return a.items
}

function drawing(c) {
  const { m, style } = c
  const a = arranger(c)
  const { r, w, d, x, z } = a
  const { sofa: kind } = style
  if (kind === 'majlis') {
    // Low seats along every wall that has space
    a.add(...rug(m, x, z, Math.max(w - 5, 4), Math.max(d - 5, 4), true))
    for (const side of ['rear', 'left', 'right', 'front']) a.stand([side], [4, side === 'left' || side === 'right' ? d : w], DEEP.majlis, (size) => [tagged('sofa', sofa(m, size, kind))], { clear: 0.2, middle: true })
    if (w > 9 && d > 9) a.add(placed([box(m.walnut, -1.6, 0.9, -1.1, 3.2, 0.16, 2.2, 0.05), ...[-1.4, 1.2].flatMap((dx) => [-0.95, 0.75].map((dz) => turned(m.walnut, dx + 0.1, 0, dz + 0.1, [[0, 0], [0.1, 0], [0.16, 0.3], [0.08, 0.6], [0.13, 0.9], [0, 0.9]], 1, 14))),
      turned(m.brass, -0.6, 1.06, 0, [[0, 0], [0.75, 0], [0.8, 0.06], [0, 0.03]]), turned(m.brass, -0.6, 1.1, 0, [[0, 0], [0.2, 0], [0.3, 0.3], [0.14, 0.62], [0.18, 0.74], [0, 0.9]]), ...[[0.7, 0.3], [0.9, -0.3], [0.4, -0.5]].map(([dx, dz]) => cylinder(m.ceramic, dx, 1.06, dz, 0.13, 0.17, 0.17))], x, z))
  } else {
    const length = Math.min(7.6, d - 1.6)
    a.add(...rug(m, x, z, Math.max(w - 3.4, 5), Math.min(length + 1, d - 0.6), true))
    let count = 0
    for (const side of ['left', 'right']) {
      const area = a.rect(side, z, length, 3.2)
      if (!a.free(area)) continue
      const shape = kind === 'corner' && (count++ || d < 11 || !a.free(a.rect(side, z, length, 5.8))) ? 'modern' : kind // one long end is enough
      a.add(against(r, side, z, [tagged('sofa', sofa(m, length, shape))]), against(r, side, z, art(m, side === 'left' ? 'stars' : 'sea', 0, kind === 'carved' ? 4.6 : 4.2, 3.4, 2.4)))
      a.keep(shape === 'corner' ? a.rect(side, z, length, 5.8) : area)
    }
    if (w > 9.6) a.add(placed(coffeeTable(m, Math.min(3.6, length - (kind === 'corner' ? 3.9 : 2))), x, z, Math.PI / 2))
    if (w > 14.5) for (const wall of ['rear', 'front']) a.stand([wall], [3.1, 3.1], 2.8, () => [seat(m, kind)], { clear: 0.4 })
  }
  a.stand(ALL, [1.6, 1.6], 1.6, () => sideTable(m, 0, 0.8), { clear: 0 })
  a.stand(ALL, [3, 4.4], 1.1, (size) => console(m, size), { tall: true, clear: 1 })
  pictures(a, m, ['calligraphy'])
  greenery(a, m)
  greenery(a, m, 0.9)
  return a.items
}

function dining(c) {
  const { m, style, H } = c
  const a = arranger(c)
  const { w, d, x, z } = a
  const { table } = style
  const across = d > w + 2 && table !== 'round'
  const length = Math.min({ oval: 10.8, bench: 10.8, round: 6 }[table] ?? 8.5, table === 'round' ? Math.min(w, d) - 4.6 : Math.max(w, d) - 4)
  const [long, wide] = table === 'round' ? [length + 3.4, length + 3.4] : [length + 2, 7.4]
  a.add(...(table === 'round' ? roundRug(m, x, z, Math.min(long / 2 + 0.3, w / 2 - 0.4, d / 2 - 0.4)) : rug(m, x, z, Math.min(across ? wide : long, w - 0.8), Math.min(across ? long : wide, d - 0.8), true)), placed([tagged('table', diningSet(m, table, length, H))], x, z, across ? Math.PI / 2 : 0))
  const [half, side] = [(across ? 6 : length) / 2, (across ? length : 6) / 2]
  a.keep([x - half, x + half, z - side, z + side])
  a.stand(ALL, [3.6, 6], 1.6, (size) => sideboard(m, size), { tall: true, clear: 0.4, middle: true })
  if (w > 18) a.near(8.4, 3.4, [a.r.x1 - 5, z], () => sitting(m))
  pictures(a, m, ['dunes', 'shapes'])
  greenery(a, m)
  greenery(a, m, 0.9)
  return a.items
}

// A ladder that slides along the shelves
const ladder = (m) => [...[-0.75, 0.75].map((x) => beam(m.wood, [x, 0, 3], [x, 7.3, 1.25], 0.13, 0.2)), ...[1, 2, 3, 4, 5, 6].map((i) => beam(m.wood, [-0.75, i * 1.08, 3 - i * 0.26], [0.75, i * 1.08, 3 - i * 0.26], 0.22, 0.1)), box(m.brass, -2.6, 7.2, 1.18, 5.2, 0.09, 0.09)]
const globe = (m) => [turned(m.walnut, 0, 0, 0, [[0, 0], [0.7, 0], [0.66, 0.1], [0.12, 0.3], [0.1, 1.6], [0, 1.6]]), ball(m.night, 0, 2.5, 0, 0.8), cylinder(m.brass, 0, 2.47, 0, 0.95, 0.06)]

function library(c) {
  const { m, style } = c
  const a = arranger(c)
  const { w, d, x, z } = a
  a.add(...rug(m, x, z, Math.min(9, w - 3), Math.min(7, d - 3), true))
  const tall = Math.min(8, c.H - 1)
  for (let i = 0; i < (w > 20 ? 6 : 4); i++) {
    a.stand(ALL, [2.6, i ? 9 : 12], 1.25, (size) => [...bookcase(tall)(m, size), ...(i || size < 6 || tall < 7.5 ? [] : ladder(m))], { tall: true, clear: i ? 1.4 : 2.4, middle: true })
  }
  a.stand(['front', 'rear', 'left', 'right'], [4, 5], 2.3, (size) => desk(false)(m, size), { clear: 1.4 })
  if (w > 9 && d > 9) a.near(5.4, 3.6, [x, z], () => [placed([seat(m, style.sofa ?? 'modern')], -1, -1.4, 0.3), ...floorLamp(m, -2.3, 0.8), ...sideTable(m, 1.6, 0.2).slice(0, 3)])
  if (w > 18) a.near(8.4, 3.4, [x + w / 4, z], () => sitting(m))
  a.near(2, 2, [a.r.x1, a.r.z1], () => globe(m))
  greenery(a, m)
  return a.items
}

function study(c) {
  const { m } = c
  const a = arranger(c)
  const { w, d, x, z } = a
  a.add(...rug(m, x, z, Math.min(8, w - 1.5), Math.min(6, d - 2)))
  a.stand(ALL, [4, 6], 2.2, (size) => desk(true)(m, size), { clear: 2.2, middle: true })
  for (let i = 0; i < (w > 20 ? 3 : 1); i++) a.stand(ALL, [3, 8], 1.2, (size) => bookcase(6.8, 'wood')(m, size), { tall: true, clear: 1.6, middle: true })
  if (w > 18) a.near(8.4, 3.4, [x + w / 4, z], () => sitting(m))
  a.stand(ALL, [2.8, 2.8], 2.7, () => armchair(m), { clear: 1 })
  pictures(a, m, ['shapes'])
  greenery(a, m)
  return a.items
}

// An arched niche that shows which way to pray
function niche(m) {
  const arch = (half, top, Kind) => new Kind().moveTo(-half, 0).lineTo(-half, top * 0.6).bezierCurveTo(-half, top * 0.82, -half * 0.35, top * 0.88, 0, top).bezierCurveTo(half * 0.35, top * 0.88, half, top * 0.82, half, top * 0.6).lineTo(half, 0).closePath()
  const plate = new THREE.Shape([[-2.4, 0], [2.4, 0], [2.4, 7.6], [-2.4, 7.6]].map(([x, y]) => new THREE.Vector2(x, y)))
  plate.holes.push(arch(1.5, 6.4, THREE.Path))
  const edge = arch(1.62, 6.6, THREE.Shape)
  edge.holes.push(arch(1.5, 6.4, THREE.Path))
  return [cutout(m.stone, plate, 0, 0, 0.04, 0.32, 0.03), cutout(m.persian, arch(1.52, 6.42, THREE.Shape), 0, 0, 0.01, 0.05), cutout(m.brass, edge, 0, 0, 0.34, 0.06), box(m.stone, -2.55, 7.6, 0, 5.1, 0.25, 0.5, 0.05), cylinder(m.brass, 0, 5.2, 0.6, 0.015, 1.2), turned(m.lamp, 0, 4.7, 0.6, [[0, 0], [0.16, 0.1], [0.2, 0.34], [0.1, 0.55], [0, 0.6]])]
}

function prayer(c) {
  const { m, spec } = c
  const a = arranger(c)
  const { r, w, d, x, z } = a
  // The way to pray from Karachi is due west.
  const west = { south: 'left', west: 'front', north: 'right', east: 'rear' }[spec.facing]
  const deep = west === 'front' || west === 'rear' ? d : w
  a.stand([west], [5.1, 5.1], 0.6, () => niche(m), { tall: true, clear: 2, middle: true })
  const tones = ['#7a2e3a', '#24605a', '#2f4470', '#8a6a34']
  const wide = deep === d ? w : d
  const across = Math.max(1, Math.min(6, Math.floor((wide - 1.6) / 2.6)))
  const rows = Math.max(1, Math.min(3, Math.floor((deep - 2.4) / 5)))
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < across; i++) {
      const [side, back] = [(i - (across - 1) / 2) * 2.6, 3.4 + j * 5]
      const at = { left: [r.x0 + back, z + side], right: [r.x1 - back, z + side], front: [x + side, r.z0 + back], rear: [x + side, r.z1 - back] }[west]
      const half = west === 'left' || west === 'right' ? [2.1, 1.05] : [1.05, 2.1]
      const area = [at[0] - half[0], at[0] + half[0], at[1] - half[1], at[1] + half[1]]
      if (!a.free(area)) continue
      a.add(placed([prayerMat(m, tones[(i + j) % 4], 0, 0)], ...at, TURNS[west]))
      a.keep(area)
    }
  }
  a.stand([OTHER[west], ...ALL], [2.6, 4], 1.2, (size) => bookcase(4)(m, size), { clear: 0.6 })
  // A folding stand with an open book
  a.near(1.6, 1.6, [r.x1, r.z0], () => [-1, 1].map((s) => beam(m.wood, [s * 0.35, 0, 0], [-s * 0.4, 1, 0], 1, 0.08)).concat([-1, 1].map((s) => beam(m.linen, [0, 0.62, 0], [s * 0.45, 1.08, 0], 0.8, 0.07))))
  pictures(a, m, ['calligraphy', 'stars'], 3)
  greenery(a, m, 0.9)
  return a.items
}

function gym(c) {
  const { m, H } = c
  const a = arranger(c)
  const { r, w, d, x, z } = a
  a.add(box(m.tyre, r.x0 + 0.02, 0, r.z0 + 0.02, w - 0.04, 0.05, d - 0.04))
  a.stand(ALL, [4, 12], 0.15, (size) => mirrorWall(m, size), { tall: true, clear: 0, middle: true })
  a.stand(['rear', 'front', 'left', 'right'], [3, 3], 6.4, () => [placed(treadmill(m), 0, 0)], { clear: 0.8 })
  if (w > 13) a.stand(['rear', 'front', 'left', 'right'], [3, 3], 6.4, () => treadmill(m), { clear: 0.8 })
  a.stand(ALL, [2.4, 2.4], 4.4, () => bike(m), { clear: 0.6 })
  a.stand(ALL, [4, 8], 1.9, (size) => weights(m, size), { clear: 1.4, middle: true })
  a.near(6.6, 6, [x + w / 4, z], () => [placed(benchPress(m), 0, -2.8)])
  a.near(2.6, 2.6, [r.x0 + 2, r.z1 - 2], () => punchBag(m, H))
  a.near(4.4, 6.2, [x, z], () => [...yogaMat(m, '#7a9e8c', -1.1, 0), ...yogaMat(m, '#b98a6a', 1.2, 0)])
  a.near(2.4, 2.4, [r.x1, r.z0], () => gymBall(m, 0, 0))
  greenery(a, m)
  return a.items
}

function cinema(c) {
  const { m, room, layout, H } = c
  const a = arranger(c)
  const { r, w, d, z } = a
  // The screen goes on the wall that gives the best view, and the seats face it.
  const best = ALL.map((side) => {
    const [from, to] = spans(room, layout, side, true)[0] ?? [0, 0]
    const far = side === 'left' || side === 'right' ? w : d
    return { side, at: (from + to) / 2, wide: Math.min(to - from, 15), far }
  }).filter((p) => p.wide > 6).sort((p, q) => Math.min(q.far, 20) + q.wide - Math.min(p.far, 20) - p.wide)[0] ?? { side: 'right', at: z, wide: 8, far: w }
  const { side, at, wide, far } = best
  const across = side === 'left' || side === 'right'
  a.add(against(r, side, at, bigScreen(m, wide, H)))
  a.keep(a.rect(side, at, wide, 1.6))
  const room0 = across ? [r.z0, r.z1] : [r.x0, r.x1]
  const most = Math.max(1, Math.min(6, Math.floor((room0[1] - room0[0] - 3) / 2.75)))
  const rows = Math.max(1, Math.min(3, Math.floor((far - 6.5) / 6)))
  const back = [r.x0, r.x1, r.z0, r.z1]
  for (let i = 0; i < rows; i++) {
    const from = Math.min(far * 0.55, 10.5) + i * 6 // from the screen to the backs of the seats
    const up = i * 0.6
    for (let count = most; count; count--) {
      const half = (count * 2.75) / 2 + 0.3
      const middle = Math.min(Math.max(at, room0[0] + half), room0[1] - half)
      const area = { right: [r.x1 - from, r.x1 - from + 4.4, middle - half, middle + half], left: [r.x0 + from - 4.4, r.x0 + from, middle - half, middle + half], rear: [middle - half, middle + half, r.z1 - from, r.z1 - from + 4.4], front: [middle - half, middle + half, r.z0 + from - 4.4, r.z0 + from] }[side]
      if (!a.free(area)) continue
      const facing = { right: [{ x0: r.x1 - from }, 'left'], left: [{ x1: r.x0 + from }, 'right'], rear: [{ z0: r.z1 - from }, 'front'], front: [{ z1: r.z0 + from }, 'rear'] }[side]
      if (up) a.add(box(m.floor, area[0] - 0.4, 0, area[2] - 0.4, area[1] - area[0] + 0.8, up, area[3] - area[2] + 0.8), box(m.light, area[0] - 0.42, up - 0.1, area[2] - 0.42, area[1] - area[0] + 0.84, 0.05, area[3] - area[2] + 0.84))
      a.add(against(...facing, middle, recliners(m, count), up))
      a.keep(area)
      break
    }
  }
  const eye = { right: [r.x1 - 9, at], left: [r.x0 + 9, at], rear: [at, r.z1 - 9], front: [at, r.z0 + 9] }[side]
  if (eye[0] > back[0] + 1 && eye[0] < back[1] - 1 && eye[1] > back[2] + 1 && eye[1] < back[3] - 1) a.add(placed(projector(m, H), ...eye, { rear: 0, left: Math.PI / 2, front: Math.PI, right: -Math.PI / 2 }[side]))
  // Padded walls with lamps between the panels
  for (const wall of ALL.filter((s) => s !== side)) {
    for (const [from, to] of spans(room, layout, wall, true, 0.7)) {
      const count = Math.floor((to - from) / 4.2)
      for (let i = 0; i < count; i++) {
        const spot = from + ((i + 0.5) * (to - from)) / count
        a.add(against(r, wall, spot, soundPanel(m, Math.min(2.8, (to - from) / count - 1.2), Math.min(6.4, H - 2.4))), ...(i ? [against(r, wall, spot - (to - from) / count / 2, wallLamp(m))] : []))
      }
    }
  }
  a.stand(ALL, [3, 5], 1.6, (size) => sideboard(m, size), { tall: true, clear: 1 })
  return a.items
}

function playroom(c) {
  const { m } = c
  const a = arranger(c)
  const { r, w, d, x, z } = a
  const [nx, nz] = [Math.min(5, Math.floor((w - 1) / 2)), Math.min(4, Math.floor((d - 1) / 2))]
  a.add(...softFloor(m, x - nx, z - nz, nx, nz))
  a.stand(ALL, [2.6, 6], 1.2, (size) => toyShelf(m, size), { clear: 1.4, middle: true })
  a.stand(ALL, [4, 5.6], 0.4, (size) => blackboard(m, size), { tall: true, clear: 2.4, middle: true })
  a.near(4.4, 4.4, [r.x0, r.z1], () => [placed(teepee(m), 0, -2.1)])
  a.near(5.4, 5.4, [r.x1, r.z1], () => [placed(ballPit(m, 2.6), 0, -2.6)])
  a.stand(ALL, [2, 2], 6.6, () => indoorSlide(m), { clear: 1 })
  a.near(5.4, 5.4, [x, z], () => playTable(m, 0, 0))
  a.stand(ALL, [2.4, 2.4], 1.2, () => dollhouse(m), { clear: 1 })
  for (let i = 0; i < 2; i++) a.stand(ALL, [2.8, 2.8], 2.8, () => beanbag(m), { clear: 0.2 })
  pictures(a, m, ['rainbow', 'planets'], 3)
  return a.items
}

function shop(c) {
  const { m, room } = c
  const a = arranger(c)
  const { r, x, z: mid } = a
  a.stand(['rear'], [3.4, 5], 4.6, (size) => [placed(till(m, size), 0, 2.6)], { clear: 0.5, middle: true })
  if (Number(room.name.match(/\d+/)?.[0] ?? 1) % 2) {
    a.stand(['left', 'right'], [4, 14], 1.4, (size) => rack(m, size), { tall: true, clear: 2 })
    a.stand(['right', 'left'], [4, 14], 1.4, (size) => rack(m, size), { tall: true, clear: 2 })
    a.add(placed([box(m.wood, -1.6, 0, -1.2, 3.2, 2.3, 2.4, 0.05), ...[[-1.3, -0.9], [0.1, -0.9], [-1.3, 0.1], [0.1, 0.1]].map(([dx, dz], i) => block(m, GOODS[i], dx, 2.3, dz, 1.1, 0.5 + i * 0.12, 0.8, 0.06))], x, mid - 1))
  } else {
    a.stand(['left', 'right'], [4, 12], 1.6, (size) => clothesRail(m, size), { tall: true, clear: 2 })
    a.stand(['right', 'left'], [4, 12], 1.6, (size) => clothesRail(m, size), { tall: true, clear: 2 })
    a.add(...mannequin(m, r.x0 + 1.3, r.z0 + 1.6, '#24605a'), ...mannequin(m, r.x0 + 2.9, r.z0 + 2.1, '#b0643a'), placed([box(m.wood, -1.8, 2.2, -1.1, 3.6, 0.14, 2.2, 0.03), ...[-1.6, 1.5].map((dx) => box(m.black, dx, 0, -0.9, 0.1, 2.2, 1.8)), ...[0, 1, 2].flatMap((i) => [0, 1, 2].map((k) => block(m, GOODS[(i * 2 + k) % 7], -1.5 + i * 1.05, 2.34 + k * 0.16, -0.6, 0.85, 0.15, 1.1, 0.05)))], x, mid - 1))
  }
  greenery(a, m)
  return a.items
}

function office(c) {
  const { m } = c
  const a = arranger(c)
  const { r, d } = a
  a.stand(ALL, [3, 5], 1.2, (size) => bookcase(4.2, 'white')(m, size), { clear: 1.2 })
  const [from, to] = [r.x0 + 1.4, r.x1 - 1.4]
  const across = Math.max(1, Math.floor((to - from) / 7))
  const rows = Math.max(1, Math.floor((d - 5) / 6.4))
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < rows; j++) {
      const x = from + ((i + 0.5) * (to - from)) / across
      const z = r.z0 + 2.6 + ((j + 0.5) * (d - 5.2)) / rows - 1.6
      if (!a.free([x - 2.6, x + 2.6, z, z + 3.6])) continue
      a.keep([x - 2.6, x + 2.6, z, z + 3.6])
      a.add(placed([...desk(true)(m, 5.2), box(m.soft, -2.6, 2.49, -0.08, 5.2, 1.3, 0.1, 0.03)], x, z))
    }
  }
  pictures(a, m, ['shapes'])
  greenery(a, m, 1.1)
  greenery(a, m)
  return a.items
}

function lobby(c) {
  const { m, style } = c
  const a = arranger(c)
  a.stand(['right', 'front', 'rear'], [4, 6], 4.4, (size) => [placed(till(m, size), 0, 2.4), box(m.slat, -size / 2 - 0.5, 0, 0, size + 1, 8, 0.1)], { tall: true, clear: 1.4, middle: true })
  a.stand(['right', 'front', 'rear'], [4.4, 6], 3, (size) => [tagged('sofa', sofa(m, size, style.sofa === 'corner' ? 'modern' : style.sofa ?? 'modern'))], { clear: 1.4 })
  pictures(a, m, ['dunes'])
  greenery(a, m, 1.2)
  greenery(a, m, 1.2)
  return a.items
}

function store(c) {
  const { m } = c
  const a = arranger(c)
  const shelf = (size) => {
    const items = [-size / 2, size / 2 - 0.12].flatMap((x) => [0, 1.8].map((z) => box(m.black, x, 0, z, 0.12, 6.4, 0.12)))
    for (const y of [0.4, 2.4, 4.4]) {
      items.push(box(m.wood, -size / 2, y, 0, size, 0.1, 1.95))
      for (let x = -size / 2 + 0.25, n = y * 9; x < size / 2 - 1; x += 1.45, n++) items.push(block(m, ['#c8a06a', '#b98d57', '#d6b482'][Math.floor(pseudo(n) * 3)], x, y + 0.1, 0.25, 1.2 + pseudo(n) * 0.15, 0.9 + pseudo(n + 1) * 0.6, 1.35))
    }
    return items
  }
  for (let i = 0; i < (a.w > 20 ? 4 : 2); i++) a.stand(ALL, [3, 9], 2, shelf, { tall: true, clear: 2 })
  return a.items
}

function entrance(c) {
  const { m } = c
  const a = arranger(c)
  const { r, x } = a
  a.stand(['left', 'right'], [2.6, 4], 1.05, (size) => console(m, size), { tall: true, clear: 0.6, middle: true })
  a.add(box(m.dark, x - 1.3, 0.005, r.z0 + 0.5, 2.6, 0.06, 1.6, 0.02))
  pictures(a, m, ['calligraphy'], 2.8)
  greenery(a, m, 0.8)
  return a.items
}

const parked = ({ m, room }) => {
  const r = inset(room)
  const each = (r.x1 - r.x0) / room.cars
  return Array.from({ length: room.cars }, (_, i) => car(m, r.x0 + (i + 0.5) * each, r.z1 - 0.5 - room.car_length, room.car_length, i))
}

const ROOMS = {
  bedroom, lounge, drawing, dining, library, study, prayer, gym, cinema, playroom, shop, office, lobby, store, entrance, passage: entrance, porch: parked,
  kitchen: ({ room, layout, style, m, H }) => kitchen(room, layout, style, m, H), bathroom: ({ room, layout, style, m, H }) => bathroom(room, layout, style, m, H),
}

// Everything that stands in a room. `look` makes the materials for another room's style, for a kitchen or table in the lounge.
export function furnish(room, layout, spec, style, m, H, look) {
  const items = ROOMS[room.type]({ room, layout, spec, style, m, H, look })
  return items.length ? new THREE.Group().add(...items) : new THREE.Group()
}
