import { useContext, useState } from 'react'
import { Measure } from './controls.jsx'
import { feet, keyOf, storeyName } from './format.js'
import { Icon } from './icons.jsx'
import MiniPlan from './MiniPlan.jsx'
import { TryOut } from './trying.js'

const EMPTY = { space: {}, rows: {}, open: {}, rooms: {}, bathroom: 6.5, floor_height: 11, window_width: 5.5, window_height: 5 }

export default function Sizes({ spec, layout, areas, view, change, visit }) {
  const { measurements: own } = spec
  const { plot } = layout
  const rules = areas[spec.area][spec.use].rows.find((row) => spec.plot.area_sqyd <= row.upto)
  const [floor, setFloor] = useState(Math.min(view.floor, layout.floors.length - 1))
  const shown = Math.min(floor, layout.floors.length - 1)
  const [picked, setPicked] = useState(null)
  const here = layout.rooms.filter((r) => r.floor === shown)
  const room = here.find((r) => keyOf(r) === picked)
  const set = (changes) => change((old) => ({ ...old, measurements: { ...old.measurements, ...changes } }))
  const one = (group, key) => (value) => change((old) => ({ ...old, measurements: { ...old.measurements, [group]: { ...old.measurements[group], [key]: value } } }))
  // While you drag a wall, the house shows how it would be. It's kept when you let go.
  const tryOut = useContext(TryOut)
  const onWall = (sizes, done) => {
    const move = () => change((old) => ({ ...old, measurements: { ...old.measurements, rooms: { ...old.measurements.rooms, ...sizes?.rooms }, rows: { ...old.measurements.rows, ...sizes?.rows } } }))
    if (!done) return tryOut(move, 'drag')
    tryOut(null)
    if (sizes) move()
  }
  const space = (side, label, rule) => (
    <Measure label={label} hint={rule ? `The rule: ${feet(rule)} or more` : 'No rule'} unit="ft" step={0.5} min={rule} max={60} value={own.space[side]} auto={{ front: plot.front, back: plot.rear, left: plot.left, right: plot.right }[side]} onChange={one('space', side)} />
  )
  return (
    <>
      <p className="muted">Grey numbers are chosen by the app. Type over any of them to use your own. If they don’t fit together, the page tells you what does.</p>

      <section className="field">
        <h2>Open space around the house</h2>
        <div className="open-space">
          {space('front', 'Front', rules.front)}{space('back', 'Back', rules.rear)}{space('left', 'Left', rules.left)}{space('right', 'Right', rules.right)}
        </div>
      </section>

      <section className="field">
        <h2>Rooms</h2>
        {layout.floors.length > 1 && <div className="floors">{layout.floors.map((_, i) => <button key={i} type="button" aria-pressed={i === shown} onClick={() => { setFloor(i); setPicked(null) }}>{storeyName(i)} floor</button>)}</div>}
        <MiniPlan layout={layout} floor={shown} picked={room?.id} onPick={(r) => setPicked(keyOf(r))} onWall={onWall} />
        {room ? (
          <div className="room-size">
            <h3>{room.name}</h3>
            <Measure label="Width" hint="The rooms beside it make space" unit="ft" step={0.5} min={4} max={80} value={own.rooms[picked]} auto={room.width} onChange={one('rooms', picked)} />
            {room.row && <Measure label="Depth" hint="The same for every room in this row, on all floors" unit="ft" step={0.5} min={6} max={60} value={own.rows[room.row]} auto={room.depth} onChange={one('rows', room.row)} />}
            <button type="button" className="link" onClick={() => visit(room)}><Icon name="walk" size={18} />Step inside</button>
          </div>
        ) : <p className="hint">Drag a wall to move it, or tap a room to type its size.</p>}
      </section>

      <section className="field">
        <h2>Height, windows and bathrooms</h2>
        <Measure label="Floor to floor" unit="ft" step={0.5} min={10} max={13} value={own.floor_height} onChange={(floor_height) => set({ floor_height })} />
        <Measure label="Window width" unit="ft" step={0.5} min={2} max={10} value={own.window_width} onChange={(window_width) => set({ window_width })} />
        <Measure label="Window height" unit="ft" step={0.5} min={2} max={7} value={own.window_height} onChange={(window_height) => set({ window_height })} />
        {spec.use === 'house' && <Measure label="Bathroom width" unit="ft" step={0.5} min={5} max={10} value={own.bathroom} onChange={(bathroom) => set({ bathroom })} />}
      </section>
      <button type="button" className="link" disabled={JSON.stringify(own) === JSON.stringify(EMPTY)} onClick={() => set(EMPTY)}><Icon name="restart" size={18} />Back to the app’s sizes</button>
    </>
  )
}
