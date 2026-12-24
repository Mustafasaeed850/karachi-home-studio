// A photo of a house, and your house built like it. What a photo can show is listed in api/photo.py.
import { nameOf } from './choices.js'
import { storeyName } from './format.js'
import { COLOURS, put, valuesOf } from './menu.js'

export const ENOUGH = 0.5 // below this the page says that it isn't sure
const MOST = 1000 // pixels on the longer side, more than the model looks at
export const NAMES = {
  architecture: 'Style', storeys: 'Storeys', roof: 'Roof', roof_tiles: 'Roof covering', wall_material: 'Front wall', wall_colour: 'Wall colour', entrance: 'Entrance', balcony: 'Balcony',
}
const FLAT = ['flat', 'domed'] // roofs without a covering
const OWN_COLOUR = ['brick', 'stone', 'wood_panel', 'concrete'] // walls that aren't painted

/** The picture as a small JPEG. Drawing it again also leaves out where it was taken. */
export async function shrink(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('This picture can’t be opened. Please try a JPG or PNG.') })
  const scale = Math.min(1, MOST / Math.max(picture.width, picture.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) })
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.88)
}

/** What to use of a photo: what you chose, or else what the model finds likeliest. */
export function using({ found, chosen }) {
  const all = { ...Object.fromEntries(Object.entries(found).map(([field, [first]]) => [field, first.value])), ...chosen }
  if (FLAT.includes(all.roof)) delete all.roof_tiles
  if (OWN_COLOUR.includes(all.wall_material)) delete all.wall_colour
  return all
}

/** Your house with the looks of the photo. It gets as many storeys as the plot allows, up to `most`. */
export function like(spec, photo, most) {
  const { architecture, storeys, ...rest } = using(photo)
  return put(put(spec, { architecture }), { ...rest, storeys: Math.min(storeys, most) })
}

const word = (field, value) => (field === 'storeys' ? (value > 1 ? `Ground + ${value - 1}` : storeyName(0)) : nameOf(field, value))

/** A few words for each thing that was used, such as "Roof: gable" */
export function inShort(photo) {
  const { wall_colour: _, ...rest } = using(photo)
  return Object.keys(NAMES).filter((field) => rest[field] !== undefined && rest[field] !== 'match').map((field) => `${NAMES[field]}: ${word(field, rest[field]).toLowerCase()}`)
}

/** The rows of the page: what the photo may show, and what you had before it. */
export function rowsOf(photo, spec) {
  const now = valuesOf(spec)
  return Object.keys(photo.found).filter((field) => field !== 'wall_colour' && (field !== 'roof_tiles' || !FLAT.includes(now.roof))).map((field) => {
    const seen = photo.found[field].map(({ value }) => value)
    const yours = valuesOf(photo.mine)[field]
    const all = seen.includes(yours) ? seen : [...seen, yours]
    return { field, label: NAMES[field], value: now[field], options: all.map((value) => [value, value === yours ? `${word(field, value)} (yours)` : word(field, value)]), sure: photo.found[field][0].sure >= ENOUGH }
  })
}

/** The colours to choose from: what the walls in the photo may be, what you had, and the others of the page. Null for walls that aren't painted. */
export function wallColours(photo, spec) {
  if (OWN_COLOUR.includes(spec.wall_material)) return null
  const seen = photo.found.wall_colour.map(({ value }, i) => [value, ['From the photo', 'Second guess', 'Third guess'][i]])
  const colours = [...seen, [photo.mine.wall_colour, 'Yours'], ...COLOURS.wall_colour]
  return colours.filter(([hex], i) => colours.findIndex(([other]) => other === hex) === i)
}
