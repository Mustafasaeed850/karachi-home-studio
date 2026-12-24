// Another plot, area or kind of building, and designs by chance
import { THEMES } from './choices.js'
import { HOUSES, houseOf, withHouse } from './houses.js'

export const FEET = 9 // square feet in a square yard
const any = (list) => list[Math.floor(Math.random() * list.length)]
const NEW_PLOT = { space: {}, rows: {}, open: {}, rooms: {} } // sizes that belong to the old plot

export const limitOf = (rules, size) => rules.rows.find((row) => size <= row.upto) ?? rules.rows.at(-1)

// The plot becomes the usual size nearest to `size`, or with `exact` just that size in the usual proportions.
export function withPlot(spec, areas, { use = spec.use, area = spec.area, size = spec.plot.area_sqyd, exact = false }) {
  const rules = areas[area][use]
  const near = Object.keys(rules.sizes).map(Number).reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a))
  const plot = exact && near !== size ? { area_sqyd: size, width_ft: Math.round(rules.sizes[near] * Math.sqrt(size / near)) } : { area_sqyd: near, width_ft: rules.sizes[near] }
  const storeys = Math.min(use === spec.use ? spec.storeys : use === 'house' ? 2 : 3, limitOf(rules, plot.area_sqyd).max_storeys)
  return { ...spec, use, area, plot, storeys, measurements: { ...spec.measurements, ...NEW_PLOT } }
}
export const withSides = (spec, width, depth) => ({ ...spec, plot: { area_sqyd: +((width * depth) / FEET).toFixed(2), width_ft: width } })

export function withSurprise(spec) {
  const house = any(Object.keys(HOUSES[spec.use]).filter((id) => id !== houseOf(spec)))
  return { ...withHouse(spec, house), interior: THEMES[any(Object.keys(THEMES))][1], rooms: {} }
}
