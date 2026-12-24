// What shops are fitted out with. Pieces have their backs at z = 0 and face +z.
import { smallPlant } from './furniture.js'
import { block, box, cylinder, pipe, pseudo, tint, turned } from './parts.js'

export const GOODS = ['#d8523f', '#e9b44c', '#3f7f93', '#6c9a5b', '#efe4cf', '#8a5a83', '#27474e']
export const rack = (m, w) => {
  const items = [box(m.white, -w / 2, 0, 0, w, 7, 0.08), box(m.accent, -w / 2, 7, 0, w, 0.7, 0.9, 0.03)]
  for (const x of [-w / 2, w / 2 - 0.08]) items.push(box(m.white, x, 0, 0, 0.08, 7, 1.4))
  for (let y = 0.35; y < 6.6; y += 1.28) {
    items.push(box(m.white, -w / 2, y, 0, w, 0.07, 1.4), box(m.light, -w / 2 + 0.1, y + 1.2, 1.2, w - 0.2, 0.025, 0.05))
    for (let x = -w / 2 + 0.14, n = Math.round(y * 7); x < w / 2 - 0.45; n++) {
      const [wide, tall] = [0.28 + pseudo(n) * 0.3, 0.45 + pseudo(n + 0.5) * 0.45]
      items.push(block(m, GOODS[Math.floor(pseudo(n + 0.8) * 7)], x, y + 0.07, 0.35, wide, tall, 0.8, n % 3 ? 0.02 : 0.12))
      x += wide + 0.05
    }
  }
  return items
}
export const clothesRail = (m, w) => {
  const items = [box(m.black, -w / 2, 5, 0.75, w, 0.07, 0.07), ...[-w / 2, w / 2 - 0.07].flatMap((x) => [box(m.black, x, 0, 0.75, 0.07, 5, 0.07), box(m.black, x, 0, 0.1, 0.07, 0.07, 1.4)]), box(m.wood, -w / 2, 0.5, 0.3, w, 0.08, 1)]
  for (let x = -w / 2 + 0.3, n = 0; x < w / 2 - 0.2; x += 0.27, n++) {
    const tone = GOODS[Math.floor(pseudo(n + w) * 7)]
    items.push(block(m, tone, x, 1.9 + pseudo(n) * 0.6, 0.2, 0.13, 2.95 - pseudo(n) * 0.6, 1.2, 0.05), pipe(m.metal, [[x + 0.06, 4.85, 0.8], [x + 0.06, 5.1, 0.8]], 0.02))
  }
  return items
}
export const mannequin = (m, x, z, colour) => [
  cylinder(m.metal, x, 0, z, 0.6, 0.05), cylinder(m.metal, x, 0.05, z, 0.05, 2.6), turned(m.white, x, 4.9, z, [[0.12, 0], [0.13, 0.25], [0.3, 0.45], [0.34, 0.75], [0.24, 1.05], [0, 1.15]]),
  tint(turned(m.painted, x, 1.5, z, [[0.75, 0], [0.55, 1.2], [0.42, 1.9], [0.52, 2.5], [0.62, 3], [0.5, 3.35], [0.12, 3.5]], 0.62), colour),
]
export const till = (m, w) => [box(m.cabinet, -w / 2, 0, 0, w, 3.2, 1.8, 0.05), box(m.stone, -w / 2 - 0.08, 3.2, -0.08, w + 0.16, 0.12, 2, 0.03), box(m.slat, -w / 2 + 0.1, 0.3, 1.8, w - 0.2, 2.6, 0.05), box(m.black, 0.3, 3.32, 0.6, 1.2, 0.1, 0.8, 0.03), box(m.black, 0.4, 3.5, 0.9, 1, 0.75, 0.1, 0.03), box(m.black, 0.85, 3.32, 0.92, 0.1, 0.3, 0.06), ...smallPlant(m, -w / 2 + 0.4, 3.32, 0.8)]
