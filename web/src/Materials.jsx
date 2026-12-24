import { OPTIONS, ROOM_KINDS, nameOf } from './choices.js'
import { Choice, Picture, Row } from './controls.jsx'
import { Links } from './Cost.jsx'
import { number, rupees, span } from './format.js'
import { ownerOf, valuesOf } from './menu.js'
import { useTry } from './trying.js'

export default function Materials({ spec, layout, cost, change, open }) {
  const { floors } = cost
  // One room of every kind in the building stands for the others.
  const kinds = [...new Map(layout.rooms.filter((r) => !['entrance', 'passage'].includes(r.type)).map((r) => [r.style, r])).values()]
  const sum = floors.items.reduce(([low, high], { cost: c }) => (c ? [low + c[0], high + c[1]] : [low, high]), [0, 0])
  const unknown = floors.items.filter((f) => !f.cost)
  const buy = (field, label) => <Pick label={label} options={OPTIONS[field]} value={spec.materials[field]} onChange={(value) => change((old) => ({ ...old, materials: { ...old.materials, [field]: value } }))} />
  const rows = (list, field, tray) => (
    <div className="rows">
      {list.map((room) => {
        const owner = ownerOf(tray, room)
        const value = valuesOf(spec, owner)[field]
        return <Row key={room.id} name={ROOM_KINDS[owner.kind][0]} now={nameOf(field, value)} onOpen={() => open(tray, room)} picture={<Picture spec={spec} field={field} value={value} owner={owner} />} />
      })}
    </div>
  )
  return (
    <>
      <Choice label="Finish quality" value={spec.finish} options={OPTIONS.finish} onChange={(finish) => change({ finish })} hint="This changes the finishing cost." />

      <section className="field"><h2>Marble, tiles and floors</h2>{rows(kinds, 'floor', 'floor')}</section>
      <section className="field">
        <h2>Countertops and stairs</h2>
        {rows(layout.rooms.filter((r) => r.type === 'kitchen').slice(0, 1), 'stone', 'worktop')}
        {layout.rooms.some((r) => r.stairs) && (
          <div className="rows">
            <Row name="Stairs and doorsteps" now={spec.fittings.stair_material === 'marble' ? nameOf('stone', spec.fittings.stair_stone) : nameOf('stair_material', spec.fittings.stair_material)} onOpen={() => open('stairs', layout.rooms.find((r) => r.stairs))}
              picture={<Picture spec={spec} field="stair_material" value={spec.fittings.stair_material} />} />
          </div>
        )}
      </section>

      <section className="field">
        <h2>What the floors would cost</h2>
        <table>
          <tbody>
            {floors.items.map(({ kind, area, cost: price }) => (
              <tr key={kind}><td>{nameOf('floor', kind)}<small>{number(area)} sq ft</small></td><td>{price ? span(price) : 'Ask a supplier'}</td></tr>
            ))}
          </tbody>
          {sum[1] > 0 && <tfoot><tr><td>Together{unknown.length > 0 && <small>without {unknown.map((f) => nameOf('floor', f.kind).toLowerCase()).join(' and ')}</small>}</td><td>{span(sum)}</td></tr></tfoot>}
        </table>
        {floors.sources.length > 0 && <p className="muted">Laid, at {floors.as_of} prices from Islamabad and Lahore, so Karachi may differ. Part of the finishing cost, not on top of it: <Links of={floors.sources} />.</p>}
      </section>

      {spec.use === 'house' && (
        <>
          {buy('foundation_cement', 'Cement below ground')}
          {buy('structure_cement', 'Cement for the frame')}
          {buy('tile_cement', 'Cement for marble and tiles')}
          {buy('walls', 'Walls built from')}
          {cost.materials_change !== 0 && cost.materials_change != null && (
            <p className="hint">These choices {cost.materials_change > 0 ? 'add' : 'save'} about {rupees(Math.abs(cost.materials_change))} compared with ordinary cement and solid blocks.</p>
          )}
        </>
      )}
    </>
  )
}

function Pick({ label, options, value, onChange }) {
  const trying = useTry()
  return (
    <fieldset className="field picks">
      <legend>{label}</legend>
      {options.map(([option, name, note]) => (
        <label key={option} {...trying(() => onChange(option))}><input type="radio" name={label} checked={value === option} onChange={() => onChange(option)} /><i /><span>{name}{note && <small>{note}</small>}</span></label>
      ))}
    </fieldset>
  )
}
