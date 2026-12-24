import { useEffect, useRef, useState } from 'react'
import Ar from './Ar.jsx'
import { BATHROOMS, THEMES } from './choices.js'
import { Cards, Choice, Colours, Measure, Photo, Picture } from './controls.jsx'
import { COMMERCIAL, EXTRAS, countOf, leastOf } from './extras.js'
import FromPhoto from './FromPhoto.jsx'
import { Icon } from './icons.jsx'
import { COLOURS, EVERY, GROUPS, SIMPLE, TRAYS, optionsOf, ownerOf, photoOf, put, valuesOf, withTheme, wordFor } from './menu.js'
import Models from './Models.jsx'
import { HOUSES, houseNote, houseOf, withHouse } from './houses.js'
import Saved from './Saved.jsx'
import { ROWS, SHAPES, SIDES, partName, sameShape } from './shapes.js'
import { TryOut, useTry } from './trying.js'

// The choices for one thing, over the panel. It opens from a + or from a tap on the thing in the 3D view.
export default function Tray({ id, room, design, spec, layout, getEye, scope, onScope, onChange, onAdd, onClose, keep, copy }) {
  const { name, fields } = TRAYS[id]
  const box = useRef(null)
  const owner = ownerOf(id, room)
  const values = valuesOf(spec, owner)
  const kind = owner?.kind
  const inRoom = room && !['door', 'stairs'].includes(id)
  const same = inRoom ? layout.rooms.filter((r) => r.style === kind).length : 0
  const all = scope !== 'room' || !owner?.key
  const change = (changes) => onChange((old) => put(old, changes, owner, all, layout.rooms))

  // Start at the design you have now
  useEffect(() => {
    const now = box.current.querySelector('.card:has(input:checked)')
    if (now && now.offsetTop > box.current.clientHeight * 0.8) box.current.scrollTop = now.offsetTop - box.current.clientHeight / 2
  }, [])

  const pages = {
    add: () => <Add spec={spec} onAdd={onAdd} />,
    houses: () => <Houses spec={spec} onChange={onChange} />,
    saved: () => <Saved spec={spec} {...keep} />,
    ar: () => <Ar design={design} onFollow={(next) => onChange(() => next)} />,
    photo: () => <FromPhoto spec={spec} {...copy} />,
    models: () => <Models />,
    theme: () => <Themes room={room} spec={spec} layout={layout} getEye={getEye} scope={scope} onChange={onChange} />,
    shape: () => <Shape spec={spec} layout={layout} onChange={onChange} />,
    solar: () => <Solar spec={spec} layout={layout} onChange={onChange} />,
  }
  return (
    <section className="tray" aria-label={name}>
      <header>
        <button type="button" className="round" aria-label="Close" onClick={onClose}><Icon name="back" size={18} /></button>
        <h2>{name}{inRoom && <small>{owner.key ? room.name : EVERY[kind]}</small>}</h2>
      </header>
      <div className="scroll" ref={box}>
        <TryOut value={null}>
          {id !== 'theme' && inRoom && owner.key && same > 1 && (
            <Choice value={scope === 'room' ? 'room' : 'kind'} options={[['room', 'Only this room'], ['kind', EVERY[kind]]]} onChange={onScope} />
          )}
          {id === 'theme' && (
            <Choice value={scope} options={[['room', 'This room'], ...(same > 1 ? [['kind', EVERY[kind]]] : []), ['house', 'Whole house']]} onChange={onScope} />
          )}
          {['saved', 'ar', 'photo', 'models'].includes(id) && pages[id]()}
        </TryOut>
        {!['saved', 'ar', 'photo', 'models'].includes(id) && pages[id]?.()}
        {fields.filter(({ when }) => when(values)).map(({ field, label }) => (
          <Field key={field} field={field} label={label} spec={spec} values={values} owner={owner} onChange={(value) => change({ [field]: value })} />
        ))}
        {id === 'bath' && <BathroomWidth spec={spec} onChange={onChange} />}
      </div>
    </section>
  )
}

function Field({ field, label, spec, values, owner, onChange }) {
  const value = values[field]
  if (COLOURS[field]) return <Colours label={label} value={value} options={COLOURS[field]} onChange={onChange} />
  if (SIMPLE[field]) return <Choice label={label} value={value} options={SIMPLE[field]} onChange={onChange} />
  return optionsOf(field).map(([group, options], i) => {
    const cards = options.map(([option, , note]) => [option, wordFor(field, option, owner), note, <Picture spec={spec} field={field} value={option} owner={owner} soon />])
    return <Cards key={group} label={group ? (i === 0 && label ? `${label}: ${group.toLowerCase()}` : group) : label} small={field in GROUPS} value={value} options={cards} onChange={onChange} />
  })
}

// ---- pages of their own ----

function Add({ spec, onAdd }) {
  const trying = useTry()
  const ids = spec.use === 'house' ? Object.keys(EXTRAS) : COMMERCIAL
  return Object.entries(Object.groupBy(ids, (id) => EXTRAS[id].group)).map(([group, list]) => (
    <section key={group} className="field">
      <h3>{group}</h3>
      <div className="add-list">
        {list.map((id) => {
          const { icon, name, one, most } = EXTRAS[id]
          const count = countOf(spec, id)
          const go = () => onAdd(id, most ? count + 1 : 1 - count)
          const less = () => onAdd(id, count - 1)
          // Tap to add. Tap again for one more, or to take out something there is only one of.
          return (
            <div key={id} className={count ? 'add has' : 'add'}>
              <button type="button" aria-pressed={most ? undefined : count > 0} aria-label={most ? `Add: ${one}. You have ${count}` : name} disabled={count >= most} onClick={go} {...trying(go)}>
                <span className="bubble"><Icon name={icon} />{most && count > 0 && <b key={count}>{count}</b>}</span>
                {one ?? name}
                {!(count >= most) && <i><Icon name={!most && count ? 'check' : 'plus'} size={15} /></i>}
              </button>
              {most && count > leastOf(spec, id) && <button type="button" className="fewer" aria-label={`Remove: ${one}`} onClick={less} {...trying(less)}><Icon name="minus" size={15} /></button>}
            </div>
          )
        })}
      </div>
    </section>
  ))
}

function Houses({ spec, onChange }) {
  const cards = Object.entries(HOUSES[spec.use]).map(([id, [name]]) => [id, name, houseNote(id, spec.use), <Photo photo={photoOf(withHouse(spec, id), 'architecture', HOUSES[spec.use][id][1].architecture, null, true)} />])
  return <Cards value={houseOf(spec)} options={cards} onChange={(id) => onChange((old) => withHouse(old, id))} />
}

function Themes({ room, spec, layout, getEye, scope, onChange }) {
  const [eye, setEye] = useState(null)
  useEffect(() => setEye(getEye()), [room.id])
  const owner = ownerOf('theme', room)
  const now = valuesOf(spec, owner)
  const has = (look) => Object.entries(look).every(([field, value]) => now[field] === value)
  // The room itself in every theme, seen from where you stand
  const photo = (next) => eye && { key: `room ${room.id} ${JSON.stringify([eye, valuesOf(next, owner), next.fittings])}`, soon: true, job: { kind: 'room', room: room.id, spec: next, layout, eye } }
  const cards = (sets, make) => Object.entries(sets).map(([id, [name]]) => [id, name, '', <Photo photo={photo(make(id))} />])
  const [theme, bathroom] = [Object.keys(THEMES).find((id) => has(THEMES[id][1][owner.kind])), Object.keys(BATHROOMS).find((id) => has(BATHROOMS[id][1]))]
  return (
    <>
      <Cards value={theme} options={cards(THEMES, (id) => withTheme(spec, id, owner, 'room', layout.rooms))} onChange={(id) => onChange((old) => withTheme(old, id, owner, scope, layout.rooms))} />
      {owner.kind === 'bathroom' && (
        <Cards label="Bathroom sets" value={bathroom} options={cards(BATHROOMS, (id) => put(spec, BATHROOMS[id][1], owner, false))}
          onChange={(id) => onChange((old) => put(old, BATHROOMS[id][1], owner, scope !== 'room', layout.rooms))} />
      )}
    </>
  )
}

export function ShapeIcon({ cuts }) {
  return (
    <svg className="shape-icon" viewBox="0 0 30 30" aria-hidden="true">
      {ROWS.map((row, y) => SIDES.map((side, x) => <rect key={row + side} x={x * 10} y={y * 10} width="10.2" height="10.2" className={cuts.includes(`${row}_${side}`) ? 'open' : undefined} />))}
    </svg>
  )
}

function Shape({ spec, layout, onChange }) {
  const trying = useTry()
  const { cuts, measurements } = spec
  const deep = layout.rooms.some((r) => r.row === 'hall')
  const set = (next) => onChange((old) => ({ ...old, cuts: next }))
  const toggle = (part) => {
    const row = part.split('_')[0]
    if (cuts.includes(part)) set(cuts.filter((c) => c !== part))
    else if (cuts.filter((c) => c.startsWith(row)).length < 2 && cuts.length < 6) set([...cuts, part])
  }
  const now = layout.floors[0].cuts
  return (
    <>
      <fieldset className="field">
        <legend>Ready-made shapes</legend>
        <div className="shapes">
          {SHAPES.map(([name, parts]) => (
            <label key={name} title={name} {...trying(() => set(parts))}>
              <input type="radio" name="shape" aria-label={name} checked={sameShape(parts, cuts)} onChange={() => set(parts)} />
              <ShapeIcon cuts={parts} />
            </label>
          ))}
        </div>
      </fieldset>
      <section className="field">
        <h3>Draw your own</h3>
        <p className="hint">Tap a part to open it up or fill it in. Each row keeps at least one part with rooms.</p>
        <div className="draw">
          {ROWS.map((row) => SIDES.map((side) => {
            const part = `${row}_${side}`
            const open = cuts.includes(part)
            return <button key={part} type="button" aria-pressed={!open} aria-label={`${partName(part)}, ${open ? 'open' : 'rooms'}`} onClick={() => toggle(part)}>{open ? <Icon name="tree" size={18} /> : null}</button>
          }))}
          <p>Street</p>
        </div>
        {!deep && <p className="hint">The middle row only opens up on a deeper plot than this one.</p>}
      </section>
      {cuts.length > 0 && (
        <section className="field">
          <h3>Width of the open parts</h3>
          {cuts.map((part) => {
            const [row, side] = part.split('_')
            const own = now.filter((c) => c.row === row)
            const found = own.length > 1 ? own[side === 'left' ? 0 : own.length - 1] : own[0]
            return (
              <Measure key={part} label={partName(part)} unit="ft" step={0.5} min={3} max={40} value={measurements.open[part]} auto={found?.width ?? 8}
                onChange={(width) => onChange((old) => ({ ...old, measurements: { ...old.measurements, open: { ...old.measurements.open, [part]: width } } }))} />
            )
          })}
        </section>
      )}
      <Choice label="Upper floors" value={spec.stepped} options={[[false, 'Straight up'], [true, 'Stepped back']]} onChange={(stepped) => onChange((old) => ({ ...old, stepped }))} />
    </>
  )
}

function Solar({ spec, layout, onChange }) {
  const { solar } = layout
  const set = (changes) => onChange((old) => ({ ...old, solar: { ...old.solar, ...changes } }))
  const side = solar && { front: 'the street', rear: 'the back', left: 'the left', right: 'the right' }[solar.south]
  return (
    <>
      <Choice label="System size" value={spec.solar.kw} options={[[0, 'None'], [3, '3'], [5, '5'], [10, '10'], [15, '15'], [20, '20 kW']]} onChange={(kw) => set({ kw })} />
      {spec.solar.kw > 0 && ['flat', 'domed'].includes(spec.roof) && (
        <Choice label="Frame" value={spec.solar.mount} options={[['low', 'Low on the roof'], ['raised', 'Raised, to sit under']]} onChange={(mount) => set({ mount })}
          hint={spec.roof_terrace ? 'With a roof terrace the panels always stand on a raised frame.' : ''} />
      )}
      {solar && <p className="hint">{solar.count} panels of 585 W, tilted south towards {side}. They aren’t part of the cost yet.</p>}
    </>
  )
}

function BathroomWidth({ spec, onChange }) {
  return (
    <Measure label="Bathroom width" hint="A wider one takes space from the bedroom beside it" unit="ft" step={0.5} min={5} max={10} value={spec.measurements.bathroom}
      onChange={(bathroom) => onChange((old) => ({ ...old, measurements: { ...old.measurements, bathroom } }))} />
  )
}
