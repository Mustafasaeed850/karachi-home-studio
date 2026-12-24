// False ceilings, lights and fans
import * as THREE from 'three'
import { moulding } from './facade.js'
import { ball, block, box, card, cylinder, flatShape, inset, pipe, placed, pseudo, slab, tagged, turned } from './parts.js'

// Plaster edges under the ceiling, as [out from the wall, up]
const CROWN = [[0, -0.75], [0.1, -0.75], [0.12, -0.6], [0.3, -0.5], [0.34, -0.3], [0.62, -0.18], [0.64, 0], [0, 0]]
const COVE = [[0, -1.5], [0.5, -1.5], [0.56, -1.2], [0.2, -1.2], [0.26, -0.85], [0.42, -0.5], [0.72, -0.2], [1.15, -0.03], [1.15, 0], [0, 0]]

export function ceiling(room, style, H, hole, m) {
  const group = new THREE.Group()
  const r = inset(room)
  group.add(slab(m.ceiling, r, H, hole))

  // The design stays beside the stairs
  const s = room.stairs
  const x0 = s && s.side !== 'right' ? s.x + s.width + 0.3 : r.x0
  const z0 = r.z0
  const [w, d] = [(s?.side === 'right' ? s.x - 0.3 : r.x1) - x0, r.z1 - r.z0]
  const [cx, cz] = [x0 + w / 2, z0 + d / 2]
  const kind = room.type === 'porch' || room.type === 'store' || Math.min(w, d) < 3.6 ? 'plain' : style.ceiling

  // Round spotlights let into the surface at height y
  const spots = (y, a0, b0, aw, bd, gap = 5) => {
    const [nx, nz] = [Math.max(1, Math.round(aw / gap)), Math.max(1, Math.round(bd / gap))]
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const [x, z] = [a0 + ((i + 0.5) * aw) / nx, b0 + ((j + 0.5) * bd) / nz]
        const [rim, bulb] = [cylinder(m.white, x, y - 0.03, z, 0.27, 0.03), cylinder(m.light, x, y - 0.045, z, 0.2, 0.02)]
        rim.castShadow = bulb.castShadow = false
        group.add(rim, bulb)
      }
    }
  }
  const ring = (material, a0, b0, aw, bd, size, y, drop) => group.add(
    box(material, a0, y - drop, b0, aw, drop, size), box(material, a0, y - drop, b0 + bd - size, aw, drop, size),
    box(material, a0, y - drop, b0 + size, size, drop, bd - 2 * size), box(material, a0 + aw - size, y - drop, b0 + size, size, drop, bd - 2 * size),
  )
  const glow = (material, a0, b0, aw, bd, y) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(aw, bd).rotateX(Math.PI / 2), material)
    mesh.position.set(a0 + aw / 2, y, -(b0 + bd / 2))
    group.add(mesh)
  }
  const strips = (a0, b0, aw, bd, y) => ring(m.light, a0, b0, aw, bd, 0.07, y + 0.07, 0.07)
  // Plaster along all four walls
  const cornice = (profile) => {
    for (const [x, z, long, turn] of [[cx, z0, w, Math.PI], [cx, z0 + d, w, 0], [x0, cz, d, Math.PI / 2], [x0 + w, cz, d, -Math.PI / 2]]) group.add(placed([moulding(m.gypsum, -long / 2, long / 2, H, profile)], x, z, turn))
  }
  // A lowered sheet over the whole room with shapes cut out of it, lit along their edges
  const sheet = (outlines, drop) => {
    const shape = new THREE.Shape([[x0, z0], [x0 + w, z0], [x0 + w, z0 + d], [x0, z0 + d]].map(([x, z]) => new THREE.Vector2(x, z)))
    for (const points of outlines) {
      shape.holes.push(new THREE.Path(points.map(([x, z]) => new THREE.Vector2(x, z))))
      group.add(pipe(m.light, points.map(([x, z]) => [x, H - drop + 0.08, z]), 0.045, true))
    }
    group.add(flatShape(m.gypsum, shape, H - drop, drop - 0.02))
  }
  // The middles of equal squares along the room, and half their size
  const along = (() => {
    const [long, short] = [Math.max(w, d), Math.min(w, d)]
    const count = Math.max(1, Math.round(long / short / 1.15))
    return { half: Math.min(short, long / count) / 2, places: Array.from({ length: count }, (_, i) => (w > d ? [x0 + ((i + 0.5) * w) / count, cz] : [cx, z0 + ((i + 0.5) * d) / count])) }
  })()
  const halo = (x, z, rx, rz) => {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(Math.PI / 2), m.glowRound)
    mesh.scale.set(rx, 1, rz)
    mesh.position.set(x, H - 0.02, -z)
    group.add(mesh)
  }
  const cornerSpots = (y) => { for (const [x, z] of [[0.8, 0.8], [w - 0.8, 0.8], [0.8, d - 0.8], [w - 0.8, d - 0.8]]) spots(y, x0 + x - 0.3, z0 + z - 0.3, 0.6, 0.6) }
  const edge = Math.min(1.9, Math.min(w, d) * 0.19)
  const inner = (by) => [x0 + by, z0 + by, w - 2 * by, d - 2 * by]

  if (kind === 'plain') spots(H, x0, z0, w, d)

  if (kind === 'tray' || kind === 'wood' || kind === 'stars') {
    ring(m.gypsum, x0, z0, w, d, edge, H, 0.6)
    const [a, b, aw, bd] = inner(edge)
    strips(a, b, aw, bd, H - 0.5)
    if (kind === 'tray') glow(m.glowIn, a, b, aw, bd, H - 0.02)
    if (kind === 'wood') {
      const across = aw < bd
      const span = across ? bd : aw
      const count = Math.floor(span / 0.62)
      for (let i = 0; i < count; i++) {
        const t = ((i + 0.5) * span) / count - 0.12
        group.add(across ? box(m.slat, a + 0.1, H - 0.36, b + t, aw - 0.2, 0.32, 0.24) : box(m.slat, a + t, H - 0.36, b + 0.1, 0.24, 0.32, bd - 0.2))
      }
    }
    if (kind === 'stars') {
      group.add(box(m.night, a, H - 0.12, b, aw, 0.1, bd))
      for (let i = 0; i < aw * bd * 0.9; i++) {
        const star = new THREE.Mesh(new THREE.CircleGeometry(0.012 + pseudo(i + 0.2) ** 4 * 0.034, 6).rotateX(Math.PI / 2), m.twinkle)
        star.position.set(a + pseudo(i) * aw, H - 0.125, -(b + pseudo(i + 0.5) * bd))
        group.add(star)
      }
      const moon = Math.min(aw, bd) * 0.13
      group.add(cylinder(m.lamp, a + aw * 0.75, H - 0.15, b + bd * 0.7, moon, 0.03), cylinder(m.night, a + aw * 0.75 + moon * 0.45, H - 0.17, b + bd * 0.7 + moon * 0.15, moon * 0.88, 0.05))
    }
    spots(H - 0.6, x0, z0, w, edge)
    spots(H - 0.6, x0, z0 + d - edge, w, edge)
  }

  if (kind === 'layered') {
    // Three steps, each lit from behind
    const step = edge * 0.62
    ring(m.gypsum, ...inner(0), step, H, 0.95)
    strips(...inner(step), H - 0.72)
    ring(m.gypsum, ...inner(step), step, H, 0.62)
    strips(...inner(step * 2), H - 0.42)
    ring(m.gypsum, ...inner(step * 2), step, H, 0.32)
    strips(...inner(step * 3), H - 0.16)
    glow(m.glowIn, ...inner(step * 3), H - 0.02)
    spots(H, ...inner(step * 3), 6)
  }

  if (kind === 'island') {
    const [px, pz] = [x0 + w * 0.17, z0 + d * 0.17]
    group.add(box(m.gypsum, px, H - 0.62, pz, w * 0.66, 0.4, d * 0.66, 0.06))
    const [gx, gz] = [Math.min(1.6, w * 0.17), Math.min(1.6, d * 0.17)]
    glow(m.glowOut, px - gx, pz - gz, w * 0.66 + 2 * gx, d * 0.66 + 2 * gz, H - 0.02)
    strips(px + 0.12, pz + 0.12, w * 0.66 - 0.24, d * 0.66 - 0.24, H - 0.2)
    spots(H - 0.62, px, pz, w * 0.66, d * 0.66)
  }

  if (kind === 'coffered') {
    const [nx, nz] = [Math.max(2, Math.round(w / 4.5)), Math.max(2, Math.round(d / 4.5))]
    for (let i = 0; i <= nx; i++) group.add(box(m.gypsum, x0 + ((w - 0.6) * i) / nx, H - 0.55, z0, 0.6, 0.55, d))
    for (let j = 0; j <= nz; j++) group.add(box(m.gypsum, x0, H - 0.54, z0 + ((d - 0.6) * j) / nz, w, 0.54, 0.6))
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const cell = [x0 + 0.6 + ((w - 0.6) * i) / nx, z0 + 0.6 + ((d - 0.6) * j) / nz, (w - 0.6) / nx - 0.6, (d - 0.6) / nz - 0.6]
        glow(m.glowIn, ...cell, H - 0.02)
        ring(m.gypsum, ...cell, 0.14, H, 0.2)
      }
    }
    spots(H, x0 + 0.3, z0 + 0.3, w - 0.6, d - 0.6)
  }

  if (kind === 'round') {
    // Domes let into a lowered ceiling, one after the other in long rooms
    const radius = along.half - 0.85
    const shape = new THREE.Shape([new THREE.Vector2(x0, z0), new THREE.Vector2(x0 + w, z0), new THREE.Vector2(x0 + w, z0 + d), new THREE.Vector2(x0, z0 + d)])
    for (const [x, z] of along.places) {
      shape.holes.push(new THREE.Path().absarc(x, z, radius, 0, Math.PI * 2, true))
      const strip = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.04, 0.04, 8, 60).rotateX(Math.PI / 2), m.light)
      strip.position.set(x, H - 0.5, -z)
      halo(x, z, radius, radius)
      group.add(strip, turned(m.gypsum, x, H - 0.6, z, [[radius + 0.32, 0.04], [radius + 0.24, 0], [radius + 0.04, 0], [radius, 0.05]], 1, 60))
    }
    group.add(flatShape(m.gypsum, shape, H - 0.55, 0.53))
    cornerSpots(H - 0.55)
  }

  if (kind === 'oval') {
    const oval = (by) => Array.from({ length: 48 }, (_, i) => [cx + Math.cos((i * Math.PI) / 24) * (w / 2 - by), cz + Math.sin((i * Math.PI) / 24) * (d / 2 - by)])
    sheet([oval(edge * 0.75)], 0.6)
    sheet([oval(edge * 1.35)], 0.32)
    halo(cx, cz, w / 2 - edge * 1.35, d / 2 - edge * 1.35)
    cornerSpots(H - 0.6)
  }

  if (kind === 'petals') {
    // Flowers with eight petals
    const flower = ([x, z], size) => Array.from({ length: 96 }, (_, i) => {
      const turn = (i * Math.PI) / 48
      const out = size * (0.7 + 0.3 * Math.abs(Math.cos(turn * 4)) ** 0.7)
      return [x + Math.cos(turn) * out, z + Math.sin(turn) * out]
    })
    const size = along.half - 0.5
    sheet(along.places.map((place) => flower(place, size)), 0.6)
    sheet(along.places.map((place) => flower(place, size * 0.72)), 0.34)
    for (const [x, z] of along.places) halo(x, z, size * 0.72, size * 0.72)
    cornerSpots(H - 0.6)
  }

  if (kind === 'waves') {
    // Two flowing sheets along the longer walls, each with a second one behind it
    const across = w < d
    const [long, short] = [Math.max(w, d), Math.min(w, d)]
    for (const [far, layer] of [[false, 0], [false, 1], [true, 0], [true, 1]]) {
      const drop = layer ? 0.32 : 0.6
      const line = Array.from({ length: 33 }, (_, i) => {
        const t = i / 32
        const out = short * (0.2 + layer * 0.09 + 0.07 * Math.sin(t * Math.PI * (long / short) * 1.6 + (far ? 2.4 : 0) + layer * 0.5))
        const [along, side] = [t * long, far ? short - out : out]
        return across ? [x0 + side, z0 + along] : [x0 + along, z0 + side]
      })
      const wall = [long, 0].map((v) => (across ? [x0 + (far ? short : 0), z0 + v] : [x0 + v, z0 + (far ? short : 0)]))
      group.add(flatShape(m.gypsum, new THREE.Shape([...line, ...wall].map(([x, z]) => new THREE.Vector2(x, z))), H - drop, drop - 0.02), pipe(m.light, line.map(([x, z]) => [x, H - drop + 0.12, z]), 0.05))
    }
    glow(m.glowIn, ...(across ? [x0 + w * 0.24, z0, w * 0.52, d] : [x0, z0 + d * 0.24, w, d * 0.52]), H - 0.02)
    spots(H, ...(across ? [x0 + w * 0.36, z0, w * 0.28, d] : [x0, z0 + d * 0.36, w, d * 0.28]))
  }

  if (kind === 'cove') {
    cornice(COVE)
    strips(...inner(0.22), H - 1.22)
    glow(m.glowIn, ...inner(1.1), H - 0.02)
    ring(m.gypsum, ...inner(edge + 0.7), 0.16, H, 0.09)
    spots(H, ...inner(edge + 0.9), 6)
  }

  if (kind === 'medallion') {
    // A plaster rose with a frame around it
    cornice(CROWN)
    for (const [by, size] of [[1.2, 0.2], [1.55, 0.09]]) ring(m.gypsum, ...inner(by), size, H, 0.11)
    for (const [x, z] of along.places) {
      const s = Math.min(1, along.half / 5)
      group.add(turned(m.gypsum, x, H - 0.34, z, [[0, 0], [0.3 * s, 0.02], [0.42 * s, 0.14], [0.75 * s, 0.1], [0.9 * s, 0.2], [1.5 * s, 0.22], [1.66 * s, 0.12], [1.82 * s, 0.22], [2.1 * s, 0.24], [2.2 * s, 0.34]], 1, 48))
      for (let i = 0; i < 16; i++) {
        const [c, k] = [Math.cos(i * 0.3927), Math.sin(i * 0.3927)]
        const petal = ball(m.gypsum, x + c * 1.18 * s, H - 0.13, z + k * 1.18 * s, 0.26 * s)
        petal.scale.set(1, 0.42, 0.6)
        petal.rotation.y = i * 0.3927
        group.add(petal, ball(m.gypsum, x + c * 1.98 * s, H - 0.1, z + k * 1.98 * s, 0.085 * s))
      }
    }
    for (const [x, z] of [[1.4, 1.4], [w - 1.4, 1.4], [1.4, d - 1.4], [w - 1.4, d - 1.4]]) group.add(turned(m.gypsum, x0 + x, H - 0.14, z0 + z, [[0, 0], [0.1, 0], [0.2, 0.08], [0.3, 0.05], [0.42, 0.14]], 1, 24))
    spots(H, ...inner(2), 6)
  }

  if (kind === 'split') {
    // One side lower than the other, with a band of timber where they meet
    const across = w < d
    const deep = (across ? w : d) * 0.4
    const [a, b, aw, bd] = across ? [x0, z0, deep, d] : [x0, z0, w, deep]
    group.add(box(m.gypsum, a, H - 0.6, b, aw, 0.58, bd))
    group.add(across ? box(m.light, a + aw, H - 0.42, b, 0.06, 0.07, bd) : box(m.light, a, H - 0.42, b + bd, aw, 0.07, 0.06))
    glow(m.glowIn, ...(across ? [x0 + deep, z0, w - deep, d] : [x0, z0 + deep, w, d - deep]), H - 0.02)
    const count = Math.max(3, Math.round((deep * 0.55) / 0.34))
    for (let i = 0; i < count; i++) group.add(across ? box(m.slat, a + aw * 0.3 + i * 0.34, H - 0.76, b + 0.4, 0.16, 0.18, bd - 0.8) : box(m.slat, a + 0.4, H - 0.76, b + bd * 0.3 + i * 0.34, aw - 0.8, 0.18, 0.16))
    ring(m.gypsum, ...(across ? [x0 + deep + 0.8, z0 + 0.8, w - deep - 1.6, d - 1.6] : [x0 + 0.8, z0 + deep + 0.8, w - 1.6, d - deep - 1.6]), 0.12, H, 0.08)
    spots(H, ...(across ? [x0 + deep, z0, w - deep, d] : [x0, z0 + deep, w, d - deep]))
  }

  if (kind === 'hexagons') {
    // Honeycomb panels at different heights, a few with a ring of light
    ring(m.gypsum, x0, z0, w, d, 0.5, H, 0.4)
    const size = Math.min(1.35, Math.min(w, d) / 7)
    const [dx, dz] = [size * 1.5, size * Math.sqrt(3)]
    const [nx, nz] = [Math.floor((w - 1.4 - size * 2) / dx) + 1, Math.floor((d - 1.4 - size * 2.6) / dz) + 1]
    const [ox, oz] = [cx - ((nx - 1) * dx) / 2, cz - ((nz - 1) * dz) / 2 - size * 0.43]
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const n = pseudo(i * 7 + j * 13)
      const [x, z, drop] = [ox + i * dx, oz + j * dz + (i % 2 ? dz / 2 : 0), 0.1 + Math.floor(n * 4) * 0.12]
      const panel = new THREE.Mesh(new THREE.CylinderGeometry(size - 0.05, size - 0.05, drop, 6).rotateY(Math.PI / 2), n > 0.8 ? m.slat : m.gypsum)
      panel.position.set(x, H - drop / 2, -z)
      panel.castShadow = panel.receiveShadow = true
      group.add(panel)
      if (n < 0.24 || n > 0.94) {
        const ringLight = new THREE.Mesh(new THREE.TorusGeometry(size * 0.7, 0.045, 6, 6).rotateX(Math.PI / 2), m.light)
        ringLight.position.set(x, H - drop - 0.01, -z)
        group.add(ringLight)
      }
    }
    cornerSpots(H - 0.4)
  }

  if (kind === 'jali') {
    // Pierced screens lit from behind
    ring(m.gypsum, x0, z0, w, d, edge * 0.7, H, 0.6)
    const [a, b, aw, bd] = inner(edge * 0.7)
    const [nx, nz] = [Math.max(1, Math.round(aw / 4.4)), Math.max(1, Math.round(bd / 4.4))]
    group.add(block(m, '#fff1d6', a, H - 0.12, b, aw, 0.04, bd))
    glow(m.panelLight, a, b, aw, bd, H - 0.13)
    const screen = card(m.jaliWhite, 0, 0, 0, aw, bd, [aw, bd])
    screen.rotation.set(Math.PI / 2, 0, 0)
    screen.position.set(a + aw / 2, H - 0.42, -(b + bd / 2))
    group.add(screen)
    for (let i = 0; i <= nx; i++) group.add(box(m.gypsum, a + ((aw - 0.2) * i) / nx, H - 0.56, b, 0.2, 0.3, bd))
    for (let j = 0; j <= nz; j++) group.add(box(m.gypsum, a, H - 0.555, b + ((bd - 0.2) * j) / nz, aw, 0.29, 0.2))
    spots(H - 0.6, x0, z0, w, edge * 0.7)
    spots(H - 0.6, x0, z0 + d - edge * 0.7, w, edge * 0.7)
  }

  if (kind === 'beams') {
    const across = w < d
    const count = Math.max(2, Math.round((across ? d : w) / 3.4))
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * (across ? d : w)) / count - 0.3
      group.add(across ? box(m.walnut, x0, H - 0.62, z0 + t, w, 0.6, 0.6, 0.05) : box(m.walnut, x0 + t, H - 0.62, z0, 0.6, 0.6, d, 0.05))
    }
    for (const at of [z0, z0 + d - 0.25]) if (!across) group.add(box(m.walnut, x0, H - 0.4, at, w, 0.4, 0.25))
    for (const at of [x0, x0 + w - 0.25]) if (across) group.add(box(m.walnut, at, H - 0.4, z0, 0.25, 0.4, d))
    spots(H, x0, z0, w, d)
  }

  if (kind === 'lines') {
    // Long strips of light of different lengths, let into a smooth ceiling
    const across = w < d
    const [long, short] = [Math.max(w, d), Math.min(w, d)]
    const count = Math.max(3, Math.round(short / 2.6))
    for (let i = 0; i < count; i++) {
      const at = ((i + 0.5) * short) / count - 0.09
      const [from, size] = [long * (0.08 + 0.22 * pseudo(i * 3 + 1)), long * (0.5 + 0.18 * pseudo(i * 5 + 2))]
      group.add(across ? box(m.light, x0 + at, H - 0.03, z0 + from, 0.18, 0.03, size) : box(m.light, x0 + from, H - 0.03, z0 + at, size, 0.03, 0.18))
      if (i) group.add(across ? box(m.light, x0 + at - short / count, H - 0.03, z0 + from, short / count, 0.03, 0.18) : box(m.light, x0 + from, H - 0.03, z0 + at - short / count, 0.18, 0.03, short / count))
    }
    ring(m.gypsum, x0, z0, w, d, 0.3, H, 0.3)
  }

  if (['lounge', 'bedroom', 'drawing', 'library', 'study', 'prayer', 'gym', 'playroom', 'shop', 'office'].includes(room.type) && !room.dining) {
    const low = { island: 0.62, stars: 0.12, beams: 0.62, coffered: 0.55, hexagons: 0.4, jali: 0.56, medallion: 0.3 }[kind] ?? 0
    const [long, count] = [Math.max(w, d), Math.max(1, Math.round(Math.max(w, d) / 17))]
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) / count - 0.5) * long
      const [x, z] = w > d ? [cx + t, cz] : [cx, cz + t]
      const hung = style.fan !== 'none' ? fan(m, style.fan, H, low) : ['drawing', 'lounge'].includes(room.type) ? chandelier(m, H) : []
      group.add(placed([tagged('fan', hung)], x, z))
    }
  }
  group.userData.thing = 'ceiling'
  return group
}

export function chandelier(m, H) {
  const y = H - 2.3
  const items = [cylinder(m.brass, 0, y + 0.5, 0, 0.025, 1.8), ball(m.brass, 0, y + 0.45, 0, 0.16), turned(m.brass, 0, y - 0.1, 0, [[0, 0], [0.1, 0.05], [0.2, 0.3], [0.07, 0.5], [0, 0.5]])]
  for (let i = 0; i < 8; i++) {
    const [c, s] = [Math.cos(i * 0.785), Math.sin(i * 0.785)]
    items.push(pipe(m.brass, [[c * 0.1, y + 0.2, s * 0.1], [c * 0.6, y - 0.05, s * 0.6], [c * 1.05, y + 0.2, s * 1.05]], 0.025), cylinder(m.white, c * 1.05, y + 0.2, s * 1.05, 0.05, 0.26), ball(m.lamp, c * 1.05, y + 0.54, s * 1.05, 0.09))
  }
  return items
}

// ---- fans ----

// Outline of a blade reaching along x
const BLADES = {
  classic: [[0.62, -0.17], [1.1, -0.25], [2.3, -0.29], [2.38, -0.2], [2.38, 0.2], [2.3, 0.29], [1.1, 0.25], [0.62, 0.17]],
  slim: [[0.3, -0.12], [0.8, -0.24], [1.6, -0.17], [2.45, -0.07], [2.5, 0], [2.45, 0.05], [1.6, 0.11], [0.8, 0.13], [0.3, 0.1]],
  wooden: [[0.6, -0.16], [0.9, -0.24], [2.2, -0.34], [2.4, -0.26], [2.44, 0], [2.4, 0.26], [2.2, 0.34], [0.9, 0.24], [0.6, 0.16]],
  royal: [[0.75, -0.1], [1.05, -0.26], [1.7, -0.36], [2.15, -0.3], [2.42, 0], [2.15, 0.3], [1.7, 0.36], [1.05, 0.26], [0.75, 0.1]],
  palm: [[0.6, -0.08], [1, -0.4], [1.6, -0.52], [2.2, -0.32], [2.52, 0], [2.2, 0.32], [1.6, 0.52], [1, 0.4], [0.6, 0.08]],
  crystal: [[0.7, -0.24], [1.2, -0.3], [2.1, -0.3], [2.34, -0.2], [2.4, 0], [2.34, 0.2], [2.1, 0.3], [1.2, 0.3], [0.7, 0.24]],
  ring: [[0.28, -0.08], [0.6, -0.2], [1.1, -0.17], [1.3, 0], [1.1, 0.1], [0.6, 0.12], [0.28, 0.08]],
  caged: [[0.2, -0.08], [0.45, -0.24], [0.8, -0.26], [0.95, 0], [0.8, 0.12], [0.45, 0.14], [0.2, 0.08]],
}

export function fan(m, style, H, low = 0) {
  const slim = style === 'slim' || style === 'ring' || style === 'caged'
  const y = Math.max(H - low - (slim ? 1 : 1.35), Math.min(H - low - 0.75, 8)) // height of the blades
  const count = { royal: 5, wooden: 4, palm: 5, crystal: 4, ring: 5, caged: 4 }[style] ?? 3
  const trim = slim ? m.fan : m.brass
  const items = [
    cylinder(m.fan, 0, y + 0.2, 0, 0.045, H - low - y - 0.2), turned(m.fan, 0, H - low - 0.3, 0, [[0.05, 0], [0.24, 0.08], [0.27, 0.3], [0, 0.3]]),
    ...(slim ? [turned(m.fan, 0, y - 0.14, 0, [[0, 0], [0.22, 0.02], [0.32, 0.14], [0.26, 0.3], [0.06, 0.42], [0, 0.42]])]
      : [turned(m.fan, 0, y - 0.16, 0, [[0, 0], [0.3, 0.02], [0.5, 0.1], [0.55, 0.22], [0.48, 0.36], [0.2, 0.46], [0.07, 0.5], [0, 0.5]]), cylinder(trim, 0, y + 0.02, 0, 0.565, 0.05)]),
  ]
  for (let i = 0; i < count; i++) {
    const outline = new THREE.Shape()
    const [first, ...rest] = BLADES[style].map(([a, b]) => new THREE.Vector2(a, b))
    outline.moveTo(first.x, first.y)
    if (style === 'classic') rest.forEach((p) => outline.lineTo(p.x, p.y))
    else outline.splineThru(rest)
    outline.closePath()
    const wing = flatShape({ wooden: m.walnut, royal: m.walnut, palm: m.rattan, crystal: m.stepGlass }[style] ?? m.fan, outline, 0, 0.035, 0, 4)
    wing.rotation.x = 0.2 // tilted to push the air
    const arm = [wing]
    if (!slim) arm.push(box(trim, 0.4, 0.02, -0.1, 0.55, 0.04, 0.2, 0.015), ...(style === 'royal' ? [ball(trim, 0.92, 0.05, 0, 0.09)] : []))
    items.push(placed(arm, 0, 0, (i * Math.PI * 2) / count + 0.35, y))
  }
  if (style === 'wooden') items.push(turned(m.lamp, 0, y - 0.42, 0, [[0, 0], [0.24, 0.06], [0.34, 0.27], [0, 0.27]]))
  if (style === 'crystal') {
    // Tiers of cut glass around the lights
    items.push(cylinder(m.brass, 0, y - 0.24, 0, 0.72, 0.1), cylinder(m.lamp, 0, y - 0.5, 0, 0.3, 0.26))
    for (const [r, drop, count] of [[0.68, 0.62, 22], [0.48, 0.86, 15], [0.26, 1.05, 9]]) {
      for (let i = 0; i < count; i++) items.push(cylinder(m.crystal, Math.cos((i / count) * 6.283) * r, y - drop, Math.sin((i / count) * 6.283) * r, 0.02, drop - 0.24, 0.05))
    }
  }
  if (style === 'ring' || style === 'caged') {
    const hoop = (material, r, at, thick) => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 10, 48).rotateX(Math.PI / 2), material)
      mesh.position.y = at
      return mesh
    }
    if (style === 'ring') items.push(hoop(m.fan, 1.55, y + 0.06, 0.1), hoop(m.light, 1.55, y - 0.03, 0.07), ...[0, 2.094, 4.189].map((turn) => pipe(m.fan, [[Math.cos(turn) * 1.55, y + 0.1, Math.sin(turn) * 1.55], [Math.cos(turn) * 0.8, y + 0.4, Math.sin(turn) * 0.8], [0, y + 0.42, 0]], 0.03)))
    else {
      items.push(...[[1.15, 0.42], [1.22, 0.05], [1.15, -0.34], [0.5, -0.46]].map(([r, up]) => hoop(m.black, r, y + up, 0.025)))
      for (let i = 0; i < 16; i++) {
        const [c, s] = [Math.cos(i * 0.3927), Math.sin(i * 0.3927)]
        items.push(pipe(m.black, [[c * 0.1, y + 0.5, s * 0.1], [c * 1.15, y + 0.42, s * 1.15], [c * 1.22, y + 0.05, s * 1.22], [c * 1.15, y - 0.34, s * 1.15], [c * 0.5, y - 0.46, s * 0.5]], 0.014))
      }
      for (let i = 0; i < 4; i++) items.push(ball(m.lamp, Math.cos(i * 1.571 + 0.8) * 0.55, y - 0.3, Math.sin(i * 1.571 + 0.8) * 0.55, 0.11))
    }
  }
  if (style === 'royal') {
    for (let i = 0; i < 4; i++) {
      const [c, s] = [Math.cos(i * 1.571 + 0.4), Math.sin(i * 1.571 + 0.4)]
      items.push(pipe(m.brass, [[c * 0.12, y - 0.2, s * 0.12], [c * 0.42, y - 0.36, s * 0.42], [c * 0.56, y - 0.26, s * 0.56]], 0.03), turned(m.lamp, c * 0.6, y - 0.62, s * 0.6, [[0.2, 0], [0.14, 0.24], [0.05, 0.36], [0, 0.36]]))
    }
    items.push(ball(m.brass, 0, y - 0.3, 0, 0.13))
  }
  return items
}
