// The rooms: walls, floors, doors, curtains and stairs, filled with the furniture and ceilings from the other files.
// Walls are one-sided and face into the room, so looking down from above opens the house like a doll's house.
import * as THREE from 'three'
import { ceiling } from './ceilings.js'
import { leaf } from './doors.js'
import { hanging } from './furniture.js'
import { over } from './materials.js'
import { CUT, LINING, SLAB, ball, beam, box, corners, curved, flipped, gaps, inset, mark, merge, pipe, placed, rim, slab, tagged, wallShape } from './parts.js'
import { furnish } from './rooms.js'
import { stairHole, stairs } from './stairs.js'

const DRESSED = ['bedroom', 'lounge', 'drawing', 'dining', 'library', 'study', 'prayer', 'gym', 'cinema', 'playroom', 'office'] // rooms with curtains

// What this room looks like: the choices for all rooms of its kind, then the ones made for it alone
export const styleOf = (spec, room) => ({ ...spec.interior[room.style], ...spec.rooms[`${room.floor} ${room.name}`] })

// Returns the walls, and the flat tops they show where the floor plan cuts them off
function walls(room, layout, spec, style, m, H) {
  const r = inset(room)
  const cut = gaps(room, layout)
  const [group, tops] = [new THREE.Group(), new THREE.Group()]
  // Each wall is drawn flat, then turned to face the room. `flip` runs the drawing the other way round.
  const add = (side, from, to, x, z, turn, flip) => {
    const long = to - from
    const along = (v) => (flip ? to - v : v - from)
    const holes = cut[side].map((h) => {
      const [a, b] = [along(h.start), along(h.end)].sort((p, q) => p - q)
      return { ...h, ...curved(h, spec.architecture), start: Math.max(a, 0.01), end: Math.min(b, long - 0.01) }
    }).sort((a, b) => a.start - b.start)
    const [wall, top] = [tagged('wall', []), new THREE.Group()]
    const put = (material, px, y, w, h, out) => wall.add(box(material, px, y, -out, w, h, out))
    // The pieces of wall between the openings that reach into this band
    const between = (low, high, each) => {
      let start = 0
      for (const h of [...holes.filter((h) => h.bottom < high && h.top > low), { start: long }]) {
        if (h.start - start > 0.1) each(start, h.start - start)
        start = h.end
      }
    }
    const sheet = new THREE.Mesh(new THREE.ShapeGeometry(wallShape(0, long, H, holes)), m.wall)
    sheet.castShadow = sheet.receiveShadow = true
    wall.add(sheet)
    between(0, 0.4, (px, w) => put(m.skirting, px, 0, w, 0.4, 0.06))
    if (room.type === 'bathroom' && style.wall_finish === 'tiles') between(3.8, 4.1, (px, w) => put(m.cabinet, px, 3.8, w, 0.3, 0.02))
    if (style.wall_finish === 'moulding') {
      // Raised frames above and below a rail
      between(2.9, 3.05, (px, w) => put(m.frames, px, 2.9, w, 0.15, 0.1))
      for (const [low, high] of [[0.75, 2.55], [3.45, H - 1.6]]) {
        between(low, high, (px, w) => {
          const count = Math.max(1, Math.round(w / 3.4))
          const wide = (w - 0.4) / count - 0.4
          if (wide < 0.5) return
          for (let i = 0; i < count; i++) {
            const a = px + 0.4 + i * (wide + 0.4)
            for (const y of [low, high - 0.1]) put(m.frames, a, y, wide, 0.1, 0.06)
            for (const x of [a, a + wide - 0.1]) put(m.frames, x, low, 0.1, high - low, 0.06)
          }
        })
      }
    }
    for (const h of holes.filter((h) => h.outside && h.kind !== 'gate')) {
      wall.add(rim(m.skirting, h, 0.16, -0.07, 0.42))
      if (h.bottom > 0.4) put(m.stone, h.start - 0.25, h.bottom - 0.12, h.end - h.start + 0.5, 0.12, 0.3)
      const dressed = h.kind === 'window' ? h.width > 2.2 : h.kind === 'glass_door' && style.curtains === 'drapes'
      if (dressed && DRESSED.includes(room.type)) wall.add(tagged('curtains', curtains(style.curtains, h, long, H, m)))
    }
    for (const h of holes.filter((h) => h.kind === 'inner')) if (h.end + 0.9 < long) put(m.white, h.end + 0.45, 3.9, 0.3, 0.3, 0.04)

    const strip = (material, px, w, deep, y) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, deep).rotateX(-Math.PI / 2), material)
      mesh.position.set(px + w / 2, y, -LINING + deep / 2)
      top.add(mesh)
    }
    between(CUT, CUT + 0.01, (px, w) => strip(m.lines, px - (px ? 0 : LINING), w + (px ? 0 : LINING) + (px + w > long - 0.01 ? LINING : 0), LINING, CUT - 0.02))
    for (const h of holes.filter((h) => h.kind === 'window' && h.top > CUT)) strip(m.lines, h.start, h.end - h.start, 0.09, CUT - 0.02)
    for (const part of [wall, top]) {
      part.position.set(x, 0, z)
      part.rotation.y = turn
    }
    group.add(wall)
    tops.add(top)
  }
  add('front', r.x0, r.x1, r.x1, -r.z0, Math.PI, true)
  add('rear', r.x0, r.x1, r.x0, -r.z1, 0, false)
  add('left', r.z0, r.z1, r.x0, -r.z0, Math.PI / 2, false)
  add('right', r.z0, r.z1, r.x1, -r.z1, -Math.PI / 2, true)
  return { group, tops }
}

// What hangs at a window. The room is on the side of negative z.
export function curtains(kind, h, long, H, m) {
  const [from, to, top] = [Math.max(h.start - 0.6, 0.05), Math.min(h.end + 0.6, long - 0.05), Math.min(h.top + 0.6, H - 0.7)]
  const [w, tall] = [h.end - h.start, h.top - h.bottom]
  const pole = () => [pipe(m.brass, [[from - 0.02, top, -0.3], [to + 0.02, top, -0.3]], 0.05), ball(m.brass, from, top, -0.3, 0.09), ball(m.brass, to, top, -0.3, 0.09)]
  if (kind === 'drapes') {
    // Drawn back to the sides, with sheer ones behind
    const wide = Math.min(1.5, w * 0.26)
    const thin = w * 0.2
    return [hanging(m.curtain, from + wide / 2, 0.08, -0.3, wide, top - 0.1, false, 5), hanging(m.curtain, to - wide / 2, 0.08, -0.3, wide, top - 0.1, false, 5),
      hanging(m.sheer, from + wide + thin / 2 - 0.1, 0.08, -0.2, thin, top - 0.1, false, 4), hanging(m.sheer, to - wide - thin / 2 + 0.1, 0.08, -0.2, thin, top - 0.1, false, 4), ...pole()]
  }
  if (kind === 'sheer') return [hanging(m.sheer, (from + to) / 2, 0.08, -0.28, to - from, top - 0.1, false, Math.round((to - from) * 1.8)), ...pole()]
  if (kind === 'roman') {
    // Cloth pulled up in folds
    const drop = tall * 0.45
    return [box(m.white, h.start - 0.12, h.top + 0.02, -0.34, w + 0.24, 0.16, 0.3, 0.03), box(m.curtain, h.start - 0.08, h.top - drop + 0.9, -0.2, w + 0.16, drop - 0.88, 0.06),
      ...[0, 1, 2, 3].map((i) => box(m.curtain, h.start - 0.08, h.top - drop + i * 0.26, -0.34 + i * 0.035, w + 0.16, 0.46, 0.13, 0.06))]
  }
  if (kind === 'blinds') {
    const slats = Math.round(tall / 0.21)
    return [box(m.slat, h.start - 0.08, h.top - 0.06, -0.3, w + 0.16, 0.24, 0.26, 0.02), box(m.slat, h.start, h.bottom + 0.04, -0.26, w, 0.07, 0.18, 0.02),
      ...Array.from({ length: slats - 1 }, (_, i) => {
        const y = h.bottom + 0.2 + (i * (tall - 0.4)) / slats
        return beam(m.slat, [h.start, y, -0.17], [h.end, y, -0.17], 0.18, 0.02)
      }), ...[0.12, 0.88].map((k) => box(m.linen, h.start + w * k - 0.05, h.bottom, -0.28, 0.1, tall, 0.012))]
  }
  if (kind === 'shutters') {
    // White panels with wide slats, turned to let the light in
    const panels = Math.max(2, 2 * Math.round(w / 3.4))
    const each = w / panels
    return Array.from({ length: panels }, (_, i) => {
      const x = h.start + i * each
      const rows = Math.round((tall - 0.4) / 0.3)
      return [...[x, x + each - 0.17].map((a) => box(m.white, a + 0.01, h.bottom, -0.22, 0.15, tall, 0.14, 0.02)), ...[0, tall / 2 - 0.08, tall - 0.2].map((y) => box(m.white, x + 0.1, h.bottom + y, -0.21, each - 0.2, 0.18, 0.12)),
        ...Array.from({ length: rows }, (_, k) => {
          const slat = box(m.white, x + 0.16, h.bottom + 0.2 + ((k + 0.5) * (tall - 0.4)) / rows - 0.015, -0.27, each - 0.32, 0.03, 0.26)
          slat.rotation.x = 0.5
          return slat
        })]
    }).flat()
  }
  return []
}

function door(d, layout, spec, m) {
  const [w, deep] = [d.width, LINING * 2 + 0.16]
  const arched = d.kind === 'arch'
  const hole = { start: -w / 2, end: w / 2, bottom: 0, top: d.height, ...(arched ? curved(d, spec.architecture) : {}) }
  const items = [rim(arched ? m.skirting : m.door, hole, 0.24, -deep / 2, deep), box(m.stairStone, -w / 2, -0.02, -LINING - 0.01, w, 0.045, LINING * 2 + 0.02)]
  if (!arched) {
    // Standing open, turned into the room it belongs to. French doors have two halves.
    const into = layout.rooms.find((r) => r.id === d.rooms[0])
    const way = d.axis === 'x' ? Math.sign(d.z - (into.z + into.depth / 2)) : Math.sign(into.x + into.width / 2 - d.x)
    const style = spec.fittings.inner_door
    const hinges = style === 'french' && w > 2.7 ? [-1, 1] : [-1]
    for (const hinge of hinges) {
      const wide = w / hinges.length - 0.12
      const open = placed(leaf(m, style, wide, d.height - 0.1), hinge * (w / 2 - 0.1), -way * (LINING + wide / 2 + 0.06), (hinge * way * Math.PI) / 2, 0.04)
      open.userData = { leaf: true, thing: 'door' }
      items.push(merge(open))
    }
  }
  const group = placed(items, d.x, d.z, d.axis === 'z' ? Math.PI / 2 : 0)
  group.userData.thing = 'door'
  return group
}

// The opening for the stairs in this floor. A hole that touches the edge can't be cut, so it stops just inside.
function opening(room, spec) {
  const [r, hole] = [inset(room, LINING + 0.01), stairHole(room.stairs, spec.fittings.stairs)]
  return { x0: Math.max(hole.x0, r.x0), x1: Math.min(hole.x1, r.x1), z0: Math.max(hole.z0, r.z0), z1: Math.min(hole.z1, r.z1) }
}

// Joins each group and lifts it to its floor
function raised(groups, y) {
  for (const group of Object.values(groups)) merge(group).position.y = y
  return groups
}

// One room, in groups that can be shown and hidden: its floor and walls, what stands in it, its ceiling, and the tops of its
// walls for the floor plan. `look` makes the materials for a room's style.
export function buildRoom(room, layout, spec, shared, look) {
  const i = room.floor
  const floor = layout.floors[i]
  const H = floor.height - SLAB
  const goesUp = i < layout.floors.length - 1 || Boolean(layout.roof_terrace)
  const style = styleOf(spec, room)
  const m = over(shared, look(style))
  const ground = slab(m.floor, inset(room), 0, i > 0 && room.stairs ? opening(room, spec) : null)
  ground.userData.room = room.id
  const { group: sides, tops } = walls(room, layout, spec, style, m, H)
  // Rooms are furnished for stairs on the left, and for kitchens and bathrooms whose outside wall is at the rear.
  const ahead = ['kitchen', 'bathroom'].includes(room.type) && room.z + room.depth / 2 < floor.z + floor.depth / 2
  const mirror = ahead || room.stairs?.side === 'right'
  const [own, plan] = flipped(room, layout, mirror, ahead)
  const things = furnish(own, plan, spec, style, m, H, look)
  if (own.stairs) things.add(tagged('stairs', stairs(own.stairs, spec.fittings, floor.height, goesUp, i > 0, m)))
  things.scale.set(mirror ? -1 : 1, 1, ahead ? -1 : 1)
  const up = room.stairs && goesUp ? opening(room, spec) : null
  const above = ceiling(room, style, H, up, m)
  if (up) {
    // Sides of the stair opening, up to the next floor
    const [w, d] = [up.x1 - up.x0, up.z1 - up.z0]
    above.add(box(m.gypsum, up.x0, H, up.z0 - 0.1, w, SLAB, 0.1), box(m.gypsum, up.x0, H, up.z1, w, SLAB, 0.1), box(m.gypsum, up.x0 - 0.1, H, up.z0, 0.1, SLAB, d), box(m.gypsum, up.x1, H, up.z0, 0.1, SLAB, d))
  }
  for (const group of [sides, things, above]) group.userData.inRoom = room.id
  const inside = (...items) => new THREE.Group().add(...items)
  return raised({ shell: inside(mark(ground, 'floor', room.id), sides), things: inside(things), ceiling: inside(above), tops: inside(tops) }, floor.y)
}

// The doors of one floor, and dark lines between its rooms when seen from above
export function buildDoors(layout, spec, shared, i) {
  const floor = layout.floors[i]
  const hall = i > 0 && layout.rooms.find((r) => r.floor === i && r.stairs)
  const shell = new THREE.Group().add(slab(shared.lines, corners(floor, 0.02), -0.03, hall ? opening(hall, spec) : null))
  for (const d of layout.doors.filter((d) => d.floor === i)) shell.add(door(d, layout, spec, shared))
  return raised({ shell }, floor.y)
}
