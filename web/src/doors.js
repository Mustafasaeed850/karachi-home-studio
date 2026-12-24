// Doors for the rooms, the front door and the garage
import { ball, beam, box, placed, turned } from './parts.js'

const THICK = 0.13

// Stands upright, `w` wide and `h` tall, centred on x and on z
export function leaf(m, style, w, h, wood = m.door) {
  const x0 = -w / 2
  const slab = (material, x, y, wide, tall, thick = THICK, round = 0) => box(material, x, y, -thick / 2, wide, tall, thick, round)
  const rim = Math.min(0.4, w * 0.17)
  const [a, wide] = [x0 + rim, w - 2 * rim]
  const rails = (list) => [slab(wood, x0, 0, rim, h), slab(wood, -x0 - rim, 0, rim, h), ...list.map(([y, tall]) => slab(wood, a, y, wide, tall))]
  const lever = [-1, 1].flatMap((side) => [
    slab(m.brass, -x0 - 0.36, 2.85, 0.16, 0.75, THICK + 0.05, 0.02),
    box(m.brass, -x0 - 0.72, 3.3, side * (THICK / 2 + 0.12) - 0.035, 0.46, 0.07, 0.07, 0.025), box(m.brass, -x0 - 0.31, 3.3, side > 0 ? THICK / 2 : -THICK / 2 - 0.14, 0.07, 0.07, 0.14),
  ])

  if (style === 'flush') {
    // Smooth veneer with thin metal lines and a long bar to pull
    return [slab(wood, x0, 0, w, h, THICK, 0.02), ...[0.3, 0.52, 0.74].map((y) => slab(m.brass, x0 + 0.06, h * y, w - 0.12, 0.03, THICK + 0.012)),
      ...[-1, 1].flatMap((side) => [box(m.brass, -x0 - 0.3, 2.1, side * (THICK / 2 + 0.13) - 0.04, 0.08, 2.6, 0.08, 0.03), ...[2.3, 4.4].map((y) => box(m.brass, -x0 - 0.28, y, side > 0 ? THICK / 2 : -THICK / 2 - 0.12, 0.04, 0.06, 0.12))])]
  }
  if (style === 'grooved') {
    // Upright strips, crossed by a band of metal, with a long bar to pull
    const count = Math.max(4, Math.round(w / 0.32))
    const each = w / count
    return [slab(m.shade, x0 + 0.01, 0.01, w - 0.02, h - 0.02, THICK - 0.05), ...Array.from({ length: count }, (_, i) => slab(wood, x0 + i * each + 0.012, 0, each - 0.024, h, THICK, 0.02)), slab(m.brass, x0, h * 0.62, w, 0.07, THICK + 0.012),
      ...[-1, 1].flatMap((side) => [box(m.black, -x0 - 0.42, 1.6, side * (THICK / 2 + 0.14) - 0.05, 0.1, 3.8, 0.1, 0.03), ...[1.9, 5].map((y) => box(m.black, -x0 - 0.4, y, side > 0 ? THICK / 2 : -THICK / 2 - 0.12, 0.06, 0.08, 0.12))])]
  }
  if (style === 'french') {
    // Small panes over a panel
    const [low, high] = [h * 0.3, h - 0.35]
    const across = w > 2.4 ? 3 : 2
    return [...rails([[0, 0.45], [low, 0.3], [high, 0.35]]), slab(m.frosted, a, low + 0.3, wide, high - low - 0.3, 0.03), slab(wood, a, 0.45, wide, low - 0.45, 0.05), slab(wood, a + 0.1, 0.55, wide - 0.2, low - 0.65, 0.11, 0.03),
      ...Array.from({ length: across - 1 }, (_, i) => slab(wood, a + (wide * (i + 1)) / across - 0.03, low + 0.3, 0.06, high - low - 0.3, 0.08)), ...[1, 2, 3].map((i) => slab(wood, a, low + 0.3 + ((high - low - 0.3) * i) / 4 - 0.03, wide, 0.06, 0.08)), ...lever]
  }
  if (style === 'jali') {
    // A pierced screen over glass
    return [...rails([[0, 0.8], [h * 0.42, 0.24], [h - 0.4, 0.4]]), slab(m.frosted, a, 0.8, wide, h - 1.2, 0.03), slab(m.doorJali, a, 0.8, wide, h - 1.2, 0.09), ...lever]
  }
  if (style === 'glass') {
    return [...rails([[0, 0.9], [h - 0.42, 0.42]]), slab(m.frosted, a, 0.9, wide, h - 1.32, 0.04), ...[1, 2, 3].map((i) => slab(wood, a, 0.9 + ((h - 1.32) * i) / 4 - 0.04, wide, 0.08, 0.09)), ...lever]
  }
  if (style === 'louvre') {
    const items = rails([[0, 0.55], [h * 0.45, 0.32], [h - 0.4, 0.4]])
    for (const [from, to] of [[0.55, h * 0.45], [h * 0.45 + 0.32, h - 0.4]]) {
      const count = Math.floor((to - from) / 0.24)
      for (let i = 0; i < count; i++) {
        const slat = slab(wood, a, from + ((i + 0.5) * (to - from)) / count - 0.015, wide, 0.03, 0.22)
        slat.rotation.x = -0.7
        items.push(slat)
      }
    }
    return [...items, ...lever]
  }
  if (style === 'carved') {
    const items = [slab(wood, x0, 0, w, h, 0.08), ...rails([[0, 0.5], [h * 0.36, 0.26], [h - 0.35, 0.35]])]
    for (const side of [-1, 1]) {
      const out = side * 0.055
      const rosette = (x, y, size) => {
        const disc = turned(wood, 0, 0, 0, [[0, 0.09], [0.12 * size, 0.08], [0.2 * size, 0.03], [0.3 * size, 0.07], [0.42 * size, 0.02], [0.5 * size, 0.05], [0.56 * size, 0]], 1, 24)
        disc.rotation.x = side > 0 ? -Math.PI / 2 : Math.PI / 2
        disc.position.set(x, y, -out)
        const petals = Array.from({ length: 8 }, (_, i) => {
          const petal = ball(wood, x + Math.cos(i * 0.785) * 0.74 * size, y + Math.sin(i * 0.785) * 0.74 * size, out, 0.15 * size)
          petal.scale.set(1.25, 0.72, 0.3)
          petal.rotation.z = i * 0.785
          return petal
        })
        return [disc, ...petals]
      }
      items.push(...rosette(0, h * 0.68, Math.min(1, wide * 0.62)), ...rosette(0, h * 0.215, Math.min(0.62, wide * 0.42)))
      // Rows of small diamonds down both edges
      for (let y = 0.35; y < h - 0.2; y += 0.42) {
        for (const x of [x0 + rim / 2, -x0 - rim / 2]) {
          const stud = box(wood, x - 0.07, y - 0.07, out + side * 0.01 - 0.03, 0.14, 0.14, 0.06)
          stud.rotation.z = Math.PI / 4
          items.push(stud)
        }
      }
    }
    return [...items, ...lever]
  }
  // Raised panels in a frame
  const rows = [[0, 0.7], [2.55, 0.4], [h - 0.42, 0.42]]
  const items = [...rails(rows), slab(wood, -0.1, 0.7, 0.2, h - 1.12, THICK)]
  for (const [y, tall] of [[0.7, 1.85], [2.95, h - 3.37]]) {
    for (const x of [a, 0.1]) {
      const size = wide / 2 - 0.1
      items.push(slab(wood, x, y, size, tall, 0.05), slab(wood, x + 0.1, y + 0.1, size - 0.2, tall - 0.2, 0.11, 0.04))
    }
  }
  return [...items, ...lever]
}

// A closed doorway: french doors have two leaves that meet in the middle
export function leaves(m, style, w, h, wood = m.door) {
  if (style !== 'french' || w < 2.6) return leaf(m, style, w, h, wood)
  return [0, 1].map((side) => placed(leaf(m, style, w / 2 - 0.02, h, wood), side ? w / 4 : -w / 4, 0, side * Math.PI))
}

// A garage door `w` wide and `h` tall, standing at z = 0 with its outside towards -z
export function garageDoor(m, style, w, h) {
  const items = []
  if (style === 'slats') {
    const count = Math.floor(h / 0.36)
    for (let i = 0; i < count; i++) items.push(box(m.slat, -w / 2, (i * h) / count + 0.03, -0.1, w, h / count - 0.05, 0.12, 0.02))
    items.push(box(m.black, -w / 2, 0, 0.02, w, h, 0.04))
    return items
  }
  if (style === 'carriage') {
    // Side-hung timber doors with crossed braces, small panes and long black hinges
    const pairs = Math.max(2, 2 * Math.round(w / 9))
    const each = w / pairs
    for (let k = 0; k < pairs; k++) {
      const x = -w / 2 + k * each + 0.03
      const wide = each - 0.06
      const [low, high] = [0.4, h * 0.62]
      items.push(box(m.door, x, 0, -0.06, wide, h, 0.1), ...[0, low + high - 0.35, h - 0.4].map((y) => box(m.door, x, y, -0.13, wide, 0.4, 0.09)), ...[x, x + wide - 0.4].map((a) => box(m.door, a, 0, -0.13, 0.4, h, 0.09)),
        beam(m.door, [x + 0.4, low, -0.1], [x + wide - 0.4, high, -0.1], 0.08, 0.32), beam(m.door, [x + wide - 0.4, low, -0.1], [x + 0.4, high, -0.1], 0.08, 0.32),
        box(m.carGlass, x + 0.4, high + 0.45, -0.1, wide - 0.8, h - high - 0.85, 0.06), ...[1, 2].map((i) => box(m.door, x + 0.4 + ((wide - 0.8) * i) / 3 - 0.05, high + 0.45, -0.13, 0.1, h - high - 0.85, 0.06)))
      const hinge = k % 2 ? x + wide - each * 0.55 : x
      items.push(...[0.12, h - 0.28].map((y) => box(m.black, hinge, y, -0.16, each * 0.55, 0.16, 0.05)), box(m.black, k % 2 ? x + 0.12 : x + wide - 0.22, high * 0.62, -0.2, 0.1, 0.9, 0.1, 0.03))
    }
    return items
  }
  if (style === 'wood') {
    // Timber boards in lifting sections
    const boards = Math.max(4, Math.round(w / 0.55))
    for (let i = 0; i < 4; i++) for (let k = 0; k < boards; k++) items.push(box(m.door, -w / 2 + (k * w) / boards + 0.01, (i * h) / 4 + 0.02, -0.09, w / boards - 0.02, h / 4 - 0.04, 0.12, 0.015))
    items.push(box(m.black, -w / 2, 0, 0.02, w, h, 0.03), box(m.black, -0.6, h * 0.3, -0.16, 1.2, 0.1, 0.1, 0.03))
    return items
  }
  const rows = 4
  const across = Math.max(2, Math.round(w / 2.6))
  for (let i = 0; i < rows; i++) {
    const [y, tall] = [(i * h) / rows, h / rows]
    if (style === 'glass') items.push(box(m.black, -w / 2, y, -0.09, w, 0.12, 0.14), box(m.black, -w / 2, y + tall - 0.12, -0.09, w, 0.12, 0.14), box(m.frosted, -w / 2, y + 0.1, -0.03, w, tall - 0.2, 0.04))
    else items.push(box(m.white, -w / 2, y + 0.015, -0.07, w, tall - 0.03, 0.12, 0.02))
    for (let k = 0; k < across; k++) {
      const [x, wide] = [-w / 2 + (k * w) / across, w / across]
      if (style === 'glass') items.push(box(m.black, x - (k ? 0.05 : 0), y, -0.09, 0.1, tall, 0.14))
      else if (i === rows - 1) items.push(box(m.carGlass, x + 0.3, y + 0.42, -0.09, wide - 0.6, tall - 0.84, 0.04))
      else items.push(box(m.white, x + 0.28, y + 0.36, -0.12, wide - 0.56, tall - 0.72, 0.06, 0.03))
    }
  }
  if (style === 'glass') items.push(box(m.black, w / 2 - 0.1, 0, -0.09, 0.1, h, 0.14))
  else items.push(box(m.black, -0.35, 1.1, -0.17, 0.7, 0.09, 0.09, 0.03))
  return items
}
