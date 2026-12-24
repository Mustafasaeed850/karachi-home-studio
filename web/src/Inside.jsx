import { useState } from 'react'
import { THEMES } from './choices.js'
import { Picture, Row } from './controls.jsx'
import { feet, storeyName } from './format.js'
import { Icon, iconOf } from './icons.jsx'
import { TRAYS, mainOf, ownerOf, partsOf, thingFor, valuesOf, wordFor } from './menu.js'
import MiniPlan from './MiniPlan.jsx'

export default function Inside({ spec, layout, view, open, visit, point }) {
  const room = layout.rooms.find((r) => r.id === view.room) ?? layout.rooms[0]
  const [floor, setFloor] = useState(null) // another floor than the one you are on
  const shown = Math.min(floor ?? room.floor, layout.floors.length - 1)
  const look = valuesOf(spec, ownerOf('theme', room))
  const theme = Object.values(THEMES).find(([, rooms]) => Object.entries(rooms[room.style]).every(([field, value]) => look[field] === value))
  return (
    <>
      <section className="field">
        {layout.floors.length > 1 && (
          <div className="floors">{layout.floors.map((_, i) => <button key={i} type="button" aria-pressed={i === shown} onClick={() => setFloor(i)}>{storeyName(i)} floor</button>)}</div>
        )}
        <MiniPlan layout={layout} floor={shown} picked={room.id} onPick={(r) => { setFloor(null); visit(r) }} />
      </section>

      <section className="field">
        <header className="room-title">
          <i><Icon name={iconOf(room) ?? 'inside'} /></i>
          <h2>{room.name}<small>{feet(room.width)} × {feet(room.depth)}</small></h2>
        </header>
        <button type="button" className="theme" onClick={() => open('theme', room)}>
          <span className="tones">{['wall', 'accent', 'fan_colour'].map((field) => <i key={field} style={{ background: look[field] }} />)}</span>
          <span className="what">Theme<small>{theme?.[0] ?? 'Your own mix'}</small></span>
          <span className="go"><Icon name="plus" size={18} /></span>
        </button>
      </section>

      <section className="field">
        <h2>In this room</h2>
        <div className="rows">
          {partsOf(room).map((id) => {
            const [owner, field] = [ownerOf(id, room), mainOf(id)]
            const value = valuesOf(spec, owner)[field]
            return (
              <Row key={id} name={TRAYS[id].name} now={wordFor(field, value, owner)} onOpen={() => open(id, room)} onPoint={(on) => point(on && thingFor(id), room.id)}
                picture={<Picture spec={spec} field={field} value={value} owner={owner} />} />
            )
          })}
        </div>
      </section>
    </>
  )
}
