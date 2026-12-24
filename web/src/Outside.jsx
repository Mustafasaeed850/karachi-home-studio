import { nameOf } from './choices.js'
import { Picture, Row } from './controls.jsx'
import { TRAYS, mainOf, thingFor } from './menu.js'
import { shapeName } from './shapes.js'
import { ShapeIcon } from './Tray.jsx'

const GROUPS = [
  ['The house', ['architecture', 'shape', 'entrance', 'walls', 'windows', 'roof', 'balcony', 'railing']],
  ['Roof top and solar', ['terrace', 'solar']],
  ['Cars, gate and boundary', ['garage_door', 'carport', 'gate', 'boundary']],
  ['Yards', ['front_yard', 'back_yard']],
  ['Water', ['washing', 'geyser']],
]
const SHOPS = ['architecture', 'shape', 'entrance', 'walls', 'windows', 'roof', 'railing', 'terrace', 'solar']

export default function Outside({ spec, layout, open, point }) {
  const words = {
    shape: `${shapeName(spec.cuts)}${spec.stepped ? ', stepped back' : ''}`, terrace: layout.roof_terrace ? 'With seating and planters' : 'None', solar: spec.solar.kw ? `${spec.solar.kw} kW` : 'None', washing: spec.washing_area ? 'Yes' : 'None',
    geyser: { solar: 'Solar', gas: 'Gas', none: 'None' }[spec.geyser], ...(spec.parking ? {} : { garage_door: 'No covered parking' }),
  }
  return GROUPS.map(([title, things]) => [title, things.filter((id) => spec.use === 'house' || SHOPS.includes(id))]).filter(([, things]) => things.length).map(([title, things]) => (
    <section key={title} className="field">
      <h2>{title}</h2>
      <div className="rows">
        {things.map((id) => {
          const field = id === 'solar' ? 'solar' : id === 'shape' ? null : mainOf(id)
          return (
            <Row key={id} name={TRAYS[id].name} now={words[id] ?? nameOf(field, spec[field])} onOpen={() => open(id)} onPoint={(on) => point(on && thingFor(id))}
              picture={id === 'shape' ? <span className="photo"><ShapeIcon cuts={spec.cuts} /></span> : <Picture spec={spec} field={field} value={spec[field]} />} />
          )
        })}
      </div>
    </section>
  ))
}
