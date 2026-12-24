import { useGliding } from './controls.jsx'
import { number, rupees, span } from './format.js'
import { Icon } from './icons.jsx'
import { nameOf } from './choices.js'
import Forecast from './Forecast.jsx'

const litres = (n) => `${number(n)} litres`
const JOBS = { foundation_cement: 'below ground', structure_cement: 'for the frame', tile_cement: 'for tiles' }
export const materialName = ({ name, kind }) => (!kind ? name : JOBS[name] ? `${nameOf(name, kind)} cement ${JOBS[name]}` : nameOf(name, kind))

export const Links = ({ of }) => of.map(({ name, url }, i) => <span key={url}>{i > 0 && ', '}<a href={url} target="_blank" rel="noreferrer">{name}</a></span>)

// With `trial` this is what a choice would cost that you are only trying out.
export default function Cost({ design, difference, trial, area, open, onOpen, onHow }) {
  const { cost, layout, spec } = design
  const total = [useGliding(cost.total[0]), useGliding(cost.total[1])]
  const middle = ([low, high]) => (low + high) / 2
  return (
    <section className={`cost${open ? ' open' : ''}${trial ? ' trial' : ''}`} aria-label="Construction cost">
      <button type="button" className="headline" aria-expanded={open} onClick={() => onOpen(!open)}>
        <span className="label">Construction cost</span>
        <span className={span(total).length > 21 ? 'total long' : 'total'}>{span(total)}</span>
        <span key={`${difference} ${trial}`} className={difference > 0 ? 'change more' : difference < 0 ? 'change less' : 'change'}>
          {difference ? `About ${rupees(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than ${trial ? 'now' : 'before'}` : trial ? 'Costs the same as now' : `${number(layout.covered_sqft)} sq ft covered`}
        </span>
        {cost.grey && (
          <span className="split">
            <i className="shares"><i style={{ width: `${(100 * middle(cost.grey)) / middle(cost.total)}%` }} /></i>
            <span className="grey">Grey structure <b>{span(cost.grey)}</b></span>
            <span className="finishing">Finishing <b>{span(cost.finishing)}</b></span>
          </span>
        )}
        <span className="more-button">{open ? 'Close' : 'Details'}<Icon name="down" size={16} /></span>
      </button>
      <p className="muted">Concept estimate, not a quote or structural design.</p>

      {open && (
        <div className="details">
          <p className="muted">Leaves out land, design fees, approvals, furniture, yards, boundary walls, solar panels and water tanks. Looks inside and outside don’t change it yet.</p>
          <dl>
            <div><dt>Ground floor</dt><dd>{number(layout.ground_sqft)} sq ft</dd></div>
            <div><dt>All floors</dt><dd>{number(layout.covered_sqft)} sq ft</dd></div>
            {layout.water && <div><dt>Underground water tank</dt><dd>{litres(layout.water.underground_litres)}</dd></div>}
            {layout.water && <div><dt>Roof water tank</dt><dd>{litres(layout.water.roof_litres)}</dd></div>}
          </dl>
          {layout.water && <p className="muted">Tanks for {layout.water.people} people: two days underground, one day on the roof.</p>}
          {cost.materials.length > 0 ? (
            <>
              <h3>Main materials</h3>
              <table>
                <thead><tr><th>Material</th><th>Quantity</th><th>Cost</th></tr></thead>
                <tbody>
                  {cost.materials.map((m) => <tr key={m.name}><td>{materialName(m)}</td><td>{number(m.quantity)} {m.unit}</td><td>{m.cost ? rupees(m.cost) : 'Ask a supplier'}</td></tr>)}
                </tbody>
              </table>
              <p className="muted">Already part of the grey structure. Rough quantities at {cost.materials_as_of} prices: <Links of={cost.material_sources} />.</p>
            </>
          ) : <p className="muted">Material quantities are for houses only. A commercial frame needs an engineer’s figures.</p>}
          <Forecast total={cost.total} onHow={onHow} />
          <p className="muted">Rates from {cost.as_of}: <Links of={cost.sources} />. Plot rules: <Links of={[{ name: area.name, url: area[spec.use].url }]} />.</p>
        </div>
      )}
    </section>
  )
}
