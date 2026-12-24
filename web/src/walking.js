// Walking around a floor: the places where you can stand, and the way from one to another around the furniture
import { LINING } from './parts.js'

const CELL = 0.5
const BODY = 0.5 // how far you stay from walls

export function walkMap(layout, i, groups) {
  const roof = i === layout.floors.length ? layout.roof_terrace : null
  const area = roof ?? layout.floors[i]
  const [nx, nz] = [Math.ceil(area.width / CELL), Math.ceil(area.depth / CELL)]
  const floor = new Uint8Array(nx * nz)
  const middle = (k) => [area.x + ((k % nx) + 0.5) * CELL, area.z + (Math.floor(k / nx) + 0.5) * CELL]
  const cell = (x, z) => {
    const [a, b] = [Math.floor((x - area.x) / CELL), Math.floor((z - area.z) / CELL)]
    return a < 0 || b < 0 || a >= nx || b >= nz ? -1 : b * nx + a
  }
  const within = (x, z, r, by) => x > r.x + by && x < r.x + r.width - by && z > r.z + by && z < r.z + r.depth - by
  const rooms = layout.rooms.filter((r) => r.floor === i)
  const doors = layout.doors.filter((d) => d.floor === i)
  const steps = roof ? [roof.stairs] : rooms.filter((r) => r.stairs).map((r) => r.stairs)
  for (let k = 0; k < floor.length; k++) {
    const [x, z] = middle(k)
    if (steps.some((s) => within(x, z, s, -0.5))) continue
    if (roof) floor[k] = within(x, z, roof, 1.1) && !roof.cuts.some((c) => within(x, z, c, -1.1)) ? 1 : 0
    else if (rooms.some((r) => within(x, z, r, LINING + BODY)) || doors.some((d) => {
      const [along, across] = d.axis === 'x' ? [x - d.x, z - d.z] : [z - d.z, x - d.x]
      return Math.abs(along) < d.width / 2 - 0.45 && Math.abs(across) < LINING + BODY + 0.55
    })) floor[k] = 1
  }

  // Everything between your knees and your head is in the way.
  const open = Uint8Array.from(floor)
  const base = area.y
  for (const group of groups) {
    const { x: ox, y: oy, z: oz } = group.position
    for (const mesh of group.children) {
      const p = mesh.geometry?.attributes.position?.array
      if (!p || mesh.userData.room || mesh.userData.leaf) continue
      for (let t = 0; t < p.length; t += 9) {
        const [low, high] = [Math.min(p[t + 1], p[t + 4], p[t + 7]) + oy - base, Math.max(p[t + 1], p[t + 4], p[t + 7]) + oy - base]
        if (high < 0.5 || low > 5.2) continue
        const [x0, x1] = [Math.min(p[t], p[t + 3], p[t + 6]) + ox, Math.max(p[t], p[t + 3], p[t + 6]) + ox]
        const [z0, z1] = [-Math.max(p[t + 2], p[t + 5], p[t + 8]) - oz, -Math.min(p[t + 2], p[t + 5], p[t + 8]) - oz]
        const [a0, a1] = [Math.max(Math.floor((x0 - 0.3 - area.x) / CELL), 0), Math.min(Math.floor((x1 + 0.3 - area.x) / CELL), nx - 1)]
        const [b0, b1] = [Math.max(Math.floor((z0 - 0.3 - area.z) / CELL), 0), Math.min(Math.floor((z1 + 0.3 - area.z) / CELL), nz - 1)]
        for (let b = b0; b <= b1; b++) open.fill(0, b * nx + a0, b * nx + a1 + 1)
      }
    }
  }

  const can = (x, z) => open[cell(x, z)] === 1
  const clear = ([ax, az], [bx, bz]) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2)
    for (let k = 1; k < n; k++) if (!can(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false
    return true
  }
  const near = (x, z, room) => {
    let best = null
    for (let k = 0; k < open.length; k++) {
      if (!open[k]) continue
      const [a, b] = middle(k)
      const far = Math.hypot(a - x, b - z)
      if ((!best || far < best.far) && (!room || within(a, b, room, 0))) best = { far, at: [a, b] }
    }
    return best?.at ?? null
  }
  return {
    can, near,
    floor: (x, z) => floor[cell(x, z)] === 1,
    // Places to stand in a room, spread out with the ones furthest from the middle first
    spots(room, count) {
      const all = []
      for (let k = 0; k < open.length; k++) if (open[k] && within(...middle(k), room, 0)) all.push(middle(k))
      if (!all.length) return []
      const centre = [room.x + room.width / 2, room.z + room.depth / 2]
      const chosen = [all.reduce((p, q) => (Math.hypot(q[0] - centre[0], q[1] - centre[1]) > Math.hypot(p[0] - centre[0], p[1] - centre[1]) ? q : p))]
      const gap = all.map(() => Infinity)
      while (chosen.length < Math.min(count, all.length)) {
        const last = chosen.at(-1)
        let best = 0
        all.forEach(([x, z], k) => {
          gap[k] = Math.min(gap[k], Math.hypot(x - last[0], z - last[1]))
          if (gap[k] > gap[best]) best = k
        })
        chosen.push(all[best])
      }
      return chosen
    },
    // The way from one place to another as a few straight lines, or null when there is none
    path(from, to) {
      const [first, last] = [near(...from), near(...to)]
      if (!first || !last) return null
      const [start, goal] = [cell(...first), cell(...last)]
      const back = new Int32Array(open.length).fill(-1)
      back[goal] = goal
      const queue = [goal]
      for (let q = 0; q < queue.length && back[start] < 0; q++) {
        const [a, b] = [queue[q] % nx, Math.floor(queue[q] / nx)]
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const [c, d] = [a + da, b + db]
          if (c < 0 || d < 0 || c >= nx || d >= nz) continue
          const k = d * nx + c
          if (!open[k] || back[k] >= 0 || (da && db && (!open[b * nx + c] || !open[d * nx + a]))) continue
          back[k] = queue[q]
          queue.push(k)
        }
      }
      if (back[start] < 0) return null
      const cells = [middle(start)]
      for (let k = start; k !== goal;) cells.push(middle(k = back[k]))
      // Cut corners wherever there is a clear line
      const way = [from]
      let at = 0
      while (at < cells.length - 1) {
        let next = cells.length - 1
        while (next > at + 1 && !clear(cells[at], cells[next])) next -= 1
        way.push(cells[next])
        at = next
      }
      return way.length > 1 ? way : [from, last]
    },
  }
}
