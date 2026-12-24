import { useEffect, useRef } from 'react'
import { Choice, Measure, Photo, Row } from './controls.jsx'
import { COMMERCIAL, EXTRAS, countOf, leastOf } from './extras.js'
import { number } from './format.js'
import { HOUSES, houseNote, houseOf, withHouse } from './houses.js'
import { Icon } from './icons.jsx'
import { photoOf } from './menu.js'
import { FEET, limitOf, withPlot, withSides, withSurprise } from './plot.js'
import { shapeName } from './shapes.js'
import { ShapeIcon } from './Tray.jsx'
import { useTry } from './trying.js'

export default function Plan({ spec, areas, news, change, add, open, onRestart }) {
  const house = spec.use === 'house'
  const rules = areas[spec.area][spec.use]
  const limit = limitOf(rules, spec.plot.area_sqyd)
  const move = (changes) => change((old) => withPlot(old, areas, changes))

  const inHouse = (house ? Object.keys(EXTRAS) : COMMERCIAL).filter((id) => countOf(spec, id))

  return (
    <>
      <section className="field">
        <header className="title"><h2>Ready-made designs</h2><button type="button" className="link" onClick={() => open('houses')}>See all {Object.keys(HOUSES[spec.use]).length}</button></header>
        <Strip spec={spec} change={change} />
        <div className="pair">
          <button type="button" className="soft" onClick={() => open('photo')}><Icon name="photo" size={19} />Use a photo</button>
          <button type="button" className="soft" onClick={() => change(withSurprise)}><Icon name="dice" size={19} />Surprise me</button>
        </div>
      </section>

      <Choice label="Building" value={spec.use} options={[['house', 'House'], ['commercial', 'Shops and offices']]} onChange={(use) => move({ use })} />
      <Choice label="Area" value={spec.area} options={[['gulshan', 'Gulshan-e-Iqbal'], ['dha', 'DHA'], ['malir_cantt', 'Malir Cantt']]} onChange={(area) => move({ area })} />
      <Plot spec={spec} rules={rules} onSize={(size) => move({ size })} onChange={change} />
      <Choice label="Storeys" value={spec.storeys} options={Array.from({ length: limit.max_storeys }, (_, i) => [i + 1, i ? `Ground + ${i}` : 'Ground'])} onChange={(storeys) => change({ storeys })} />
      <Choice label="The front faces" value={spec.facing} options={[['north', 'North'], ['east', 'East'], ['south', 'South'], ['west', 'West']]} onChange={(facing) => change({ facing })} />
      <div className="rows">
        <Row picture={<span className="photo"><ShapeIcon cuts={spec.cuts} /></span>} name="House shape" now={`${shapeName(spec.cuts)}${spec.stepped ? ', stepped back' : ''}`} onOpen={() => open('shape')} />
      </div>
      <Choice label="Front door" value={spec.door_position} options={[['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']]} onChange={(door_position) => change({ door_position })} />

      <section className="field">
        <h2>In your {house ? 'house' : 'building'}</h2>
        <div className="inhouse">
          {inHouse.map((id) => {
            const { icon, name, count, most, tray } = EXTRAS[id]
            if (count) return <Measure key={id} icon={icon} label={name} value={countOf(spec, id)} min={leastOf(spec, id)} max={id === 'storeys' ? limit.max_storeys : most} onChange={(n) => add(id, n)} />
            return (
              <div key={id} className="measure">
                <Icon name={icon} />
                <span className="what">{name}</span>
                {tray && <button type="button" className="link" onClick={() => open(tray)}>Change</button>}
                <button type="button" className="round" aria-label={`Remove: ${name}`} onClick={() => add(id, 0)}><Icon name="close" size={15} /></button>
              </div>
            )
          })}
        </div>
        <button type="button" className="solid wide" onClick={() => open('add')}><Icon name="plus" />Add to your {house ? 'house' : 'building'}</button>
      </section>

      {news.length > 0 && <section className="field"><h2>Good to know</h2><ul className="notices">{news.map((text) => <li key={text}>{text}</li>)}</ul></section>}
      <button type="button" className="link" onClick={onRestart}><Icon name="restart" size={18} />Start again</button>
    </>
  )
}

// All ready-made designs in a row to slide through
function Strip({ spec, change }) {
  const box = useRef(null)
  const trying = useTry()
  const now = houseOf(spec)
  useEffect(() => {
    const card = box.current.querySelector('[aria-pressed="true"]')
    if (card) box.current.scrollLeft = card.offsetLeft - 12
  }, [spec.use])
  const slide = (way) => box.current.scrollBy({ left: way * box.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="strip">
      <div ref={box}>
        {Object.entries(HOUSES[spec.use]).map(([id, [name, { architecture }]]) => (
          <button key={id} type="button" className="card" aria-pressed={id === now} title={houseNote(id, spec.use)} onClick={() => change((old) => withHouse(old, id))} {...trying(() => change((old) => withHouse(old, id)))}>
            <Photo photo={photoOf(withHouse(spec, id), 'architecture', architecture)} />
            <span className="caption">{name}</span>
          </button>
        ))}
      </div>
      <button type="button" className="round before" aria-label="Earlier designs" onClick={() => slide(-1)}><Icon name="back" size={18} /></button>
      <button type="button" className="round after" aria-label="More designs" onClick={() => slide(1)}><Icon name="back" size={18} /></button>
    </div>
  )
}

function Plot({ spec, rules, onSize, onChange }) {
  const trying = useTry()
  const { area_sqyd: area, width_ft: width } = spec.plot
  const depth = (area * FEET) / width
  const sizes = Object.entries(rules.sizes).map(([size, w]) => [Number(size), w, (size * FEET) / w])
  const tallest = Math.max(...sizes.map(([, , d]) => d), depth)
  const usual = rules.sizes[area] === width
  const own = (w, d) => onChange((old) => withSides(old, w, d))
  return (
    <fieldset className="field">
      <legend>Plot size</legend>
      <div className="plots">
        {sizes.map(([size, w, d]) => (
          <label key={size} {...trying(() => onSize(size))}>
            <input type="radio" name="plot" checked={usual && size === area} onChange={() => onSize(size)} />
            <i><i style={{ width: `${(w / tallest) * 100}%`, height: `${(d / tallest) * 100}%` }} /></i>
            <span>{size}<small>sq yd</small></span>
          </label>
        ))}
      </div>
      <div className="own">
        <p>Your own plot <b>{number(area)} sq yd</b></p>
        <Measure label="Width on the street" unit="ft" min={12} max={200} value={width} onChange={(w) => own(w, depth)} />
        <Measure label="Depth" unit="ft" min={20} max={300} value={depth} onChange={(d) => own(width, d)} />
      </div>
    </fieldset>
  )
}
