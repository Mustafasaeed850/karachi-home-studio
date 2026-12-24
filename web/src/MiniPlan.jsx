import { useState } from 'react'
import { Icon, iconOf } from './icons.jsx'
import { feet, keyOf } from './format.js'

const [WIDEST, TALLEST] = [230, 270] // pixels
const LARGER = 1.3 // where you can drag its walls
const near = (a, b) => Math.abs(a - b) < 0.05

// The walls you can move: `side` ones between two rooms next to each other, the others between two rows of rooms.
// `a` and `b` are what lies before and behind the wall, `size` is how wide or deep they are, `least` the smallest they can be.
export function wallsOf(rooms) {
  const side = rooms.flatMap((a) => rooms.filter((b) => b.row && a.row === b.row && near(a.z, b.z) && near(a.x + a.width, b.x)).map((b) => ({
    id: `${a.id} ${b.id}`, side: true, name: `${a.name} and ${b.name}`, x: b.x, z: b.z, long: b.depth, a: { key: keyOf(a), size: a.width, least: a.least[0] }, b: { key: keyOf(b), size: b.width, least: b.least[0] },
  })))
  const rows = Object.values(Object.groupBy(rooms.filter((r) => r.row), (r) => r.row)).map((all) => ({
    key: all[0].row, z: all[0].z, size: all[0].depth, least: all[0].least[1], from: Math.min(...all.map((r) => r.x)), to: Math.max(...all.map((r) => r.x + r.width)), name: all.toSorted((p, q) => q.width - p.width)[0].name,
  })).toSorted((a, b) => a.z - b.z)
  const across = rows.slice(1).map((b, i) => [rows[i], b]).filter(([a, b]) => near(a.z + a.size, b.z)).map(([a, b]) => {
    const x = Math.max(a.from, b.from)
    return { id: `${a.key} ${b.key}`, side: false, name: `${a.name} and ${b.name}`, x, z: b.z, long: Math.min(a.to, b.to) - x, a, b }
  })
  return [...across, ...side]
}

// Your own sizes when a wall moves by some feet, as { rooms } or { rows }. In steps of half a foot.
export function movedBy({ side, a, b }, by) {
  const step = Math.min(Math.max(Math.round(by * 2) / 2, Math.min(a.least - a.size, 0)), Math.max(b.size - b.least, 0))
  return step && { [side ? 'rooms' : 'rows']: { [a.key]: +(a.size + step).toFixed(2), [b.key]: +(b.size - step).toFixed(2) } }
}

// A small floor plan to pick rooms from. The street is at the bottom. With `onWall(sizes, done)` you can also drag the walls.
export default function MiniPlan({ layout, floor, picked, onPick, onPoint, onWall }) {
  const { width, depth } = layout.plot
  const scale = Math.min(TALLEST / depth, WIDEST / width) * (onWall ? LARGER : 1)
  const rooms = layout.rooms.filter((r) => r.floor === floor)
  const place = ({ x, z, width: w, depth: d }) => ({ left: `${(x / width) * 100}%`, bottom: `${(z / depth) * 100}%`, width: `${(w / width) * 100}%`, height: `${(d / depth) * 100}%` })
  return (
    <div className="miniplan">
      <div className="ground" style={{ width: width * scale, height: depth * scale }}>
        {rooms.map((r) => {
          const room = Math.min(r.width, r.depth) * scale
          return (
            <button
              key={r.id} type="button" className={r.type === 'passage' ? 'room passage' : 'room'} style={place(r)} title={`${r.name}, ${feet(r.width)} × ${feet(r.depth)}`} aria-label={r.name} aria-pressed={picked === r.id}
              onClick={() => onPick(r)} onPointerEnter={() => onPoint?.(r)} onPointerLeave={() => onPoint?.(null)}
            >
              {r.stairs && <i className="steps" style={{ [r.stairs.side]: 0, width: `${(r.stairs.width / r.width) * 100}%`, height: `${(r.stairs.depth / r.depth) * 100}%`, bottom: `${((r.stairs.z - r.z) / r.depth) * 100}%` }} />}
              {iconOf(r) && room > 20 && <Icon name={iconOf(r)} size={Math.min(20, room * 0.55)} />}
              {onWall && room > 34 && <small>{+r.width.toFixed(1)}×<wbr />{+r.depth.toFixed(1)}</small>}
            </button>
          )
        })}
        {onWall && wallsOf(rooms).map((wall) => <Wall key={wall.id} wall={wall} scale={scale} place={place} onMove={onWall} />)}
      </div>
      <p>Street</p>
    </div>
  )
}

function Wall({ wall, scale, place, onMove }) {
  const [drag, setDrag] = useState(null) // { wall, from }: the wall and the pointer when you took hold of it
  const { side, name, x, z, long } = wall
  const at = (e) => (side ? e.clientX : -e.clientY) / scale
  const end = (e) => {
    if (!drag) return
    setDrag(null)
    onMove(movedBy(drag.wall, at(e) - drag.from), true)
  }
  const keys = side ? { ArrowLeft: -0.5, ArrowRight: 0.5 } : { ArrowDown: -0.5, ArrowUp: 0.5 }
  return (
    <button
      type="button" className={`wall${side ? ' upright' : ''}${drag ? ' held' : ''}`} style={place({ x, z, width: side ? 0 : long, depth: side ? long : 0 })} title="Drag this wall" aria-label={`Wall between ${name}. Move it with the arrow keys`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ wall, from: at(e) }) }}
      onPointerMove={(e) => { if (drag) onMove(movedBy(drag.wall, at(e) - drag.from), false) }}
      onPointerUp={end} onPointerCancel={() => { setDrag(null); onMove(null, true) }}
      onKeyDown={(e) => { if (keys[e.key]) { e.preventDefault(); onMove(movedBy(wall, keys[e.key]), true) } }}
    />
  )
}
