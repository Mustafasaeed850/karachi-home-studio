// Carries out what the chat understood. The requests there are stand in api/grammar.py.
import { BATHROOMS, THEMES, nameOf } from './choices.js'
import { EXTRAS, countOf, withCount } from './extras.js'
import { feet, keyOf, number, storeyName } from './format.js'
import { HOUSES, withHouse } from './houses.js'
import { COLOURS, EVERY, TRAYS, partsOf, put, thingFor, valuesOf, withTheme, wordFor } from './menu.js'
import { FEET, withPlot, withSides, withSurprise } from './plot.js'
import { SHAPES } from './shapes.js'

const BEDS = ['bedroom', 'guest', 'girls', 'boys']
const KITCHENS = ['kitchen']
const BATHS = ['bathroom']
const SEATS = ['lounge', 'drawing']
// The kinds of room that have these. Everything else, such as walls and floors, is in every room.
const HOME = {
  sofa: SEATS, tv_wall: ['lounge'], table: ['dining'], bed: BEDS, wardrobe: BEDS, layout: KITCHENS, cabinets: KITCHENS, worktop: KITCHENS, backsplash: KITCHENS, oven: KITCHENS, hood: KITCHENS,
  shape: BATHS, shower: BATHS, tub: BATHS, toilet: BATHS, vanity: BATHS, mirror: BATHS, closet: BATHS, sofa_colour: SEATS, bed_colour: BEDS, cabinets_colour: KITCHENS, vanity_colour: BATHS, chairs_colour: ['dining'],
}
const REAL = { worktop: 'stone', sofa_colour: 'accent', bed_colour: 'accent', cabinets_colour: 'accent', vanity_colour: 'accent', chairs_colour: 'accent', curtains_colour: 'accent' } // what the design calls them
// The choices each field belongs to, where that isn't the one with the same name
const TRAY = {
  wall_finish: 'wall', accent: 'theme', fan_colour: 'fan', shape: 'bath', sofa_colour: 'sofa', bed_colour: 'bed', cabinets_colour: 'cabinets', vanity_colour: 'vanity', chairs_colour: 'table', curtains_colour: 'curtains',
  wall_colour: 'walls', wall_material: 'walls', trim_colour: 'walls', window_style: 'windows', window_colour: 'windows', roof_tiles: 'roof', door_position: 'entrance', main_door: 'entrance', door_colour: 'door', inner_door: 'door',
  stair_material: 'stairs', stair_stone: 'stairs', stair_rail: 'stairs', solar_mount: 'solar', stepped: 'shape',
}
const NAMES = {
  wall_finish: 'Wall finish', accent: 'Main colour', fan_colour: 'Fan colour', shape: 'Bathroom shape', sofa_colour: 'Sofa colour', bed_colour: 'Bed colour', cabinets_colour: 'Cabinet colour', vanity_colour: 'Basin colour', chairs_colour: 'Chairs',
  curtains_colour: 'Curtain colour', wall_colour: 'Outside walls', wall_material: 'Front wall', trim_colour: 'Bands and edges', window_colour: 'Window frames', roof_tiles: 'Roof covering', door_position: 'Front door', main_door: 'Front door', door_colour: 'Doors',
  stair_material: 'Stair steps', stair_stone: 'Stone for the stairs', stair_rail: 'Stair railing', solar_mount: 'Solar panels', stepped: 'Upper floors', area: 'Area', use: 'Building', facing: 'The front faces', finish: 'Finish', walls: 'Walls built of',
  foundation_cement: 'Cement below ground', structure_cement: 'Cement for the frame', tile_cement: 'Cement for tiles',
}
const WORDS = {
  use: { house: 'House', commercial: 'Shops and offices' }, facing: { north: 'North', east: 'East', south: 'South', west: 'West' }, door_position: { left: 'Left', middle: 'Middle', right: 'Right' }, geyser: { solar: 'Solar', gas: 'Gas' },
  stepped: { yes: 'Stepped back', no: 'Straight up' }, solar_mount: { low: 'Low', raised: 'Raised on a frame' },
}
const ADDED = { fan: 'classic', curtains: 'drapes', ceiling: 'cove', tub: 'built_in', shower: 'glass', closet: 'wardrobe', garage_door: 'panel' }
const SOLAR = [0, 3, 5, 10, 15, 20]
const LEVELS = ['ground', 'first', 'second', 'third', 'fourth']
const SHAPE_IDS = ['rectangle', 'l_left', 'l_right', 'l_back', 'u_front', 'u_back', 'h', 't_back', 't_front', 'z', 's', 'plus', 'wide_open', 'courtyard', 'side_left', 'side_right', 'i'] // in the order of SHAPES
// Sizes: [name, group in the measurements, field, least, most, step for bigger and smaller]
const SIZES = {
  front_space: ['Open space in front', 'space', 'front', 0, 60, 3], back_space: ['Open space at the back', 'space', 'back', 0, 60, 3], left_space: ['Open space on the left', 'space', 'left', 0, 60, 2], right_space: ['Open space on the right', 'space', 'right', 0, 60, 2],
  floor_height: ['Floor to floor', null, 'floor_height', 10, 13, 1], window_width: ['Window width', null, 'window_width', 2, 10, 1], window_height: ['Window height', null, 'window_height', 2, 7, 1],
}

const clamp = (n, least, most) => Math.min(Math.max(n, least), most)
const small = (text) => text[0].toLowerCase() + text.slice(1)
const inRooms = (field) => field in HOME || field in OPTIONS_IN_ROOMS || field === 'curtains_colour'
const OPTIONS_IN_ROOMS = { wall: 1, wall_finish: 1, floor: 1, ceiling: 1, accent: 1, fan: 1, fan_colour: 1, curtains: 1 }

// ---- which rooms ----

const nameIn = (room) => (room.type === 'guest' || /^(Bedroom|Bathroom|Office|Shop) \d/.test(room.name) ? small(room.name) : `the ${small(room.name)}`)
const single = (room) => ({ kind: room.style, key: keyOf(room), all: false, room, name: nameIn(room), chandelier: SEATS.includes(room.type) })
// The kitchen or the dining table may stand in a lounge.
const has = (kind) => (r) => r.style === kind || (kind === 'kitchen' && r.open_kitchen) || (kind === 'dining' && (r.dining || r.dining_corner))
function every(kind, rooms) {
  const own = rooms.filter(has(kind))
  const name = own.length > 1 ? small(EVERY[kind] ?? `all ${kind} rooms`) : own[0]?.style === kind ? nameIn(own[0]) : `the ${kind === 'dining' ? 'dining space' : kind}`
  return { kind, key: null, all: true, room: own[0], name, chandelier: SEATS.includes(kind) }
}
const shows = (room, tray) => tray === 'theme' || partsOf(room).includes(tray)

/** The rooms a request is about, as owners of choices (see menu.js). None when the house has no such room. */
function placesFor({ room: said, which, level }, field, { layout: { rooms }, room: here }) {
  const home = HOME[field]
  const tray = TRAY[field] ?? field
  if (!said || said === 'here') {
    if (here && (said || !home || home.includes(here.style)) && shows(here, tray)) return [single(here)]
    if (home) return home.filter((kind) => rooms.some(has(kind))).map((kind) => every(kind, rooms))
  }
  if (!said || said === 'here' || said === 'all') return [...new Set(rooms.map((r) => r.style))].filter((kind) => !home || home.includes(kind)).map((kind) => every(kind, rooms))
  const byType = { library: 'library', study: 'study', store: 'store', prayer: 'prayer', gym: 'gym', cinema: 'cinema', playroom: 'playroom', porch: 'porch' }[said]
  let found = rooms.filter((r) => (byType ? r.type === byType || (said === 'porch' && r.style === 'porch') : r.style === said && !['store', 'passage'].includes(r.type)))
  if (!found.length) found = rooms.filter(said === 'lobby' ? (r) => r.type === 'entrance' : has(said))
  if (said === 'bedroom' && found.length < (which || 1)) found = rooms.filter((r) => BEDS.includes(r.style)) // girls' and boys' rooms are bedrooms too
  if (said === 'master') {
    const beds = rooms.filter((r) => r.style === 'bedroom')
    found = (beds.length ? beds : rooms.filter((r) => BEDS.includes(r.style))).toSorted((a, b) => b.width * b.depth - a.width * a.depth).slice(0, 1)
  }
  if (!found.length) return []
  if (level) found = found.filter((r) => r.floor === LEVELS.indexOf(level))
  if (which) found = [found.find((r) => r.name.endsWith(` ${which}`)) ?? found[which - 1]].filter(Boolean)
  // The kitchen and the dining table inside a lounge have their own choices.
  if (home && !home.includes(found[0]?.style)) return home.filter((kind) => rooms.some(has(kind))).map((kind) => every(kind, rooms))
  return level || which || byType || found[0].style !== said ? found.map(single) : [every(said, rooms)]
}

// "the kitchen", "all bedrooms and the guest room", "every room"
function namesOf(places, rooms) {
  if (places.length > 1 && places.every((p) => p.all) && places.length === new Set(rooms.map((r) => r.style)).size) return 'every room'
  const names = [...new Set(places.map((p) => p.name))]
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
}

// ---- one request ----

const sorry = (text, offer) => ({ sorry: text, offer })
const swatch = (field, { value, hex }) => {
  const name = value.replace('_', ' ')
  const own = COLOURS[field]?.find(([, word]) => word.toLowerCase() === name)
  return [own?.[0] ?? hex, own?.[1] ?? name[0].toUpperCase() + name.slice(1)]
}
const added = (id) => EXTRAS[id].see
const outside = (tray) => () => ({ mode: 'outside', thing: thingFor(tray) })
const inside = (place, tray) => (layout) => {
  const room = layout.rooms.find((r) => (place.key ? keyOf(r) === place.key : r.style === place.kind && shows(r, tray))) ?? layout.rooms.find((r) => shows(r, tray))
  return room && { mode: 'walk', floor: room.floor, room: keyOf(room), thing: thingFor(tray) }
}

function setInRooms(request, state, field, value, word) {
  const { spec, layout } = state
  const tray = TRAY[field] ?? field
  const places = placesFor(request, field, state)
  if (!places.length) return missing({ room: HOME[field]?.[0], ...request })
  let next = spec
  for (const place of places) next = put(next, typeof value === 'function' ? value(place) : { [REAL[field] ?? field]: value }, place, place.all, layout.rooms)
  return { spec: next, done: `${NAMES[field] ?? TRAYS[tray].name} in ${namesOf(places, layout.rooms)}: ${word}`, see: inside(places[0], tray), last: { id: tray, room: places[0].key } }
}

// A room the house doesn't have yet
function missing({ room, which }) {
  const id = { bedroom: 'bedrooms', master: 'bedrooms', girls: 'girls_rooms', boys: 'boys_rooms', guest: 'guest_room', dining: 'dining_room' }[room] ?? room
  if (which) return sorry(`There is no ${room} ${which} in this design.`)
  if (!EXTRAS[id]) return sorry(`This design has no ${room === 'porch' ? 'covered parking' : nameOfRoom(room)}.`)
  return sorry(`There is no ${small(EXTRAS[id].one ?? EXTRAS[id].name)} yet.`, [{ do: 'add', thing: id }])
}
const ROOM_OF = { guest_room: 'guest', dining_room: 'dining', upper_kitchen: 'kitchen' }
const nameOfRoom = (room) => ({ drawing: 'drawing room', shop: 'shops', office: 'offices', lobby: 'lobby', store: 'store room' }[room] ?? room)

function set(request, state) {
  const { spec, areas, mode, room, last } = state
  let { field, value } = request
  if (field === 'it') {
    if (last?.id === 'theme') return set({ ...request, field: 'wall', ...(last.kind ? { room: last.kind } : !last.room && { room: 'all' }) }, { ...state, mode: 'walk', room: state.layout.rooms.find((r) => keyOf(r) === last.room) ?? room })
    const colour = last && TRAYS[last.id]?.fields.find((f) => f.field in COLOURS)?.field
    if (!colour) return sorry(`What should be ${value.replace('_', ' ')}?`, [{ ...request, field: 'wall_colour' }, { ...request, field: 'wall', room: spec.use === 'house' ? 'lounge' : 'shop' }, { ...request, field: 'cabinets_colour' }, { ...request, field: 'sofa_colour' }])
    const found = last.room && state.layout.rooms.find((r) => keyOf(r) === last.room)
    return set({ ...request, field: { accent: `${{ table: 'chairs' }[last.id] ?? last.id}_colour` }[colour] ?? colour }, { ...state, room: found || (last.room === null ? null : room) })
  }
  if (field === 'wall' && (!request.room || request.room === 'here') && !(mode === 'walk' && room)) field = 'wall_colour'
  if (field in COLOURS || field.endsWith('_colour')) {
    const [hex, word] = swatch(REAL[field] ?? field, request)
    if (inRooms(field)) return setInRooms(request, state, field, hex, word)
    return { spec: put(spec, { [field]: hex }), done: `${NAMES[field]}: ${word}`, see: outside(TRAY[field]), last: { id: TRAY[field], room: null } }
  }
  if (inRooms(field)) {
    // A chandelier hangs in lounges and drawing rooms without a fan. Other rooms get the crystal fan.
    if (value === 'chandelier') return setInRooms(request, state, field, (place) => ({ fan: place.chandelier ? 'none' : 'crystal' }), 'Chandelier')
    return setInRooms(request, state, field, value, nameOf(REAL[field] ?? field, value))
  }
  const word = WORDS[field]?.[value] ?? (field === 'area' ? areas[value].name : nameOf(field, value))
  const done = `${NAMES[field] ?? TRAYS[TRAY[field] ?? field].name}: ${word}`
  if (field === 'area' || field === 'use') return spec[field] === value ? { done } : { spec: withPlot(spec, areas, { [field]: value }), done, see: outside('walls') }
  if (field in spec.materials) return { spec: { ...spec, materials: { ...spec.materials, [field]: value } }, done, act: ['turn', 'materials'] }
  if (field === 'finish') return { spec: { ...spec, finish: value }, done }
  if (field === 'stepped') return { spec: { ...spec, stepped: value === 'yes' }, done, see: outside('walls') }
  if (field === 'solar_mount') return { spec: { ...spec, solar: { kw: spec.solar.kw || 5, mount: value } }, done, see: outside('solar') }
  const tray = TRAY[field] ?? field
  const indoors = ['inner_door', 'stairs', 'stair_material', 'stair_stone', 'stair_rail'].includes(field)
  const more = field === 'stair_stone' ? { stair_material: 'marble' } : field === 'roof' && spec.roof_terrace && !['flat', 'domed'].includes(value) ? { roof_terrace: false } : {}
  return {
    spec: put(spec, { [field]: value, ...more }), done: `${done}${'roof_terrace' in more ? ' (it takes the place of the roof terrace)' : ''}`, last: { id: tray, room: null },
    see: indoors ? (layout) => inside({ kind: 'lounge' }, tray === 'stairs' ? 'stairs' : 'door')(layout) : outside(tray),
  }
}

// How many of something, or one more or less of it
function count({ do: act, thing, n, ...where }, state) {
  const { spec, layout } = state
  const by = (now, least, most) => clamp(act === 'count' ? n : act === 'add' ? now + (n || 1) : now - (n || 1), least, most)
  if (thing === 'storeys' || thing === 'upper') {
    const wanted = act === 'count' ? n + (thing === 'upper' ? 1 : 0) : by(spec.storeys, -9, 99)
    if (wanted > 5) return sorry('Five storeys are the most this app can plan.')
    return { spec: { ...spec, storeys: Math.max(1, wanted) }, done: `Storeys: ${Math.max(1, wanted)}`, see: added('storeys') }
  }
  if (thing === 'bathrooms') {
    const now = layout.rooms.filter((r) => r.type === 'bathroom').length
    return sorry(`There are ${now} bathrooms now. They come with the bedrooms, so another bedroom brings another bathroom.`, spec.use === 'house' && act !== 'remove' ? [{ do: 'add', thing: 'bedrooms' }] : undefined)
  }
  if (thing === 'drawing_room') {
    const there = layout.rooms.find((r) => r.type === 'drawing')
    if (act === 'remove') return sorry('The drawing room is part of the plan where the plot has space for it. It can’t be taken out on its own yet.')
    return there ? { done: `Drawing room: on the ${small(storeyName(there.floor))} floor`, see: inside({ key: keyOf(there) }, 'sofa') } : sorry('A drawing room is planned by itself when the plot has space for one. A larger plot usually brings it.', [{ do: 'more', measure: 'plot' }])
  }
  if (thing === 'solar') {
    const near = (kw) => SOLAR.reduce((a, b) => (Math.abs(b - kw) < Math.abs(a - kw) ? b : a))
    const kw = act === 'remove' ? 0 : n ? Math.max(near(n), 3) : act === 'count' ? 0 : spec.solar.kw || 5
    return { spec: { ...spec, solar: { ...spec.solar, kw } }, done: `Solar panels: ${kw ? `${kw} kW` : 'none'}`, see: outside('solar'), last: { id: 'solar', room: null } }
  }
  if (['fan', 'curtains', 'ceiling', 'tub', 'shower', 'closet'].includes(thing)) {
    const none = thing === 'ceiling' ? 'plain' : 'none'
    const places = placesFor(where, thing, state)
    // Something that is already there stays as it is.
    const value = act === 'remove' ? none : (place) => { const now = valuesOf(spec, place)[thing]; return { [thing]: now === none ? ADDED[thing] : now } }
    const word = act === 'remove' ? (thing === 'ceiling' ? 'Plain' : 'none') : places.length === 1 ? wordFor(thing, value(places[0])[thing]) : 'yes'
    return setInRooms(where, state, thing, value, word)
  }
  if (thing === 'garage_door') {
    const value = act === 'remove' ? 'open' : spec.garage_door === 'open' ? ADDED.garage_door : spec.garage_door
    return { spec: { ...spec, garage_door: value, parking: Math.max(spec.parking, act === 'remove' ? 0 : 1) }, done: `Garage door: ${nameOf('garage_door', value)}`, see: outside('garage_door'), last: { id: 'garage_door', room: null } }
  }
  if (spec.use !== 'house' && thing !== 'roof_terrace') return sorry('Shops and offices don’t have that. Switch to a house to add it.', [{ do: 'set', field: 'use', value: 'house' }])
  const { name, one } = EXTRAS[thing]
  if (thing === 'bedrooms') {
    const total = by(spec.bedrooms, 1, 10)
    let { girls_rooms: girls, boys_rooms: boys } = spec
    while (girls + boys > total) girls >= boys ? girls -= 1 : boys -= 1
    const among = [girls && `${girls} for girls`, boys && `${boys} for boys`].filter(Boolean).join(' and ')
    return { spec: { ...spec, bedrooms: total, girls_rooms: girls, boys_rooms: boys }, done: `Bedrooms: ${total}${among ? `, with ${among}` : ''}`, see: added(total > girls + boys ? 'bedrooms' : girls ? 'girls_rooms' : 'boys_rooms') }
  }
  if (thing === 'parking') {
    if ((act === 'count' ? n : act === 'add' ? spec.parking + (n || 1) : 0) > 4) return sorry('Four covered cars are the most this app can plan.', spec.parking < 4 ? [{ do: 'count', thing, n: 4 }] : undefined)
    const cars = act === 'remove' && !n ? 0 : by(spec.parking, 0, 4)
    return { spec: { ...spec, parking: cars }, done: `Covered cars: ${cars || 'none'}`, see: added(thing), last: { id: 'garage_door', room: null } }
  }
  if (one) { // girls' and boys' rooms
    const now = countOf(spec, thing)
    const rooms = clamp(by(now, 0, 10), now - (spec.bedrooms - 1), now + 10 - spec.bedrooms)
    return { spec: { ...spec, ...withCount(spec, thing, rooms) }, done: `${name}: ${rooms || 'none'}`, see: rooms ? added(thing) : undefined }
  }
  const there = countOf(spec, thing)
  if (act === 'remove') return there ? { spec: { ...spec, ...withCount(spec, thing, 0) }, done: `${name}: taken out` } : { done: `${name}: there is none now` }
  return { spec: there ? spec : { ...spec, ...withCount(spec, thing, 1) }, done: `${name}: ${there ? 'already there' : 'added'}`, see: added(thing), last: EXTRAS[thing].tray ? { id: EXTRAS[thing].tray, room: null } : { id: 'theme', room: null, kind: ROOM_OF[thing] ?? thing } }
}

// A room as wide as the house can only get deeper.
const fullWidth = (room, { rooms }) => room.row && !rooms.some((r) => r !== room && r.floor === room.floor && r.row === room.row)
const halves = (n) => Math.round(n * 2) / 2

// Another size, in feet
function size({ measure, n, ...where }, state) {
  const { spec, layout, areas } = state
  const depth = (spec.plot.area_sqyd * FEET) / spec.plot.width_ft
  const toPlot = (next) => ({ spec: next, done: `Plot: ${number(next.plot.area_sqyd)} sq yd, ${feet(next.plot.width_ft)} wide`, see: () => ({ mode: 'outside' }) })
  if (measure === 'plot_width') return toPlot(withSides(spec, n, depth))
  if (measure === 'plot_depth') return toPlot(withSides(spec, spec.plot.width_ft, n))
  if (measure.startsWith('plot')) return toPlot(withPlot(spec, areas, { size: +(n * { plot: 1, plot_sqft: 1 / FEET, plot_marla: 25, plot_kanal: 500 }[measure]).toFixed(1), exact: true }))
  const own = spec.measurements
  if (measure === 'width' || measure === 'depth') {
    const places = placesFor(where, 'theme', state).filter((p) => p.room)
    if (!places.length) return missing(where)
    const name = namesOf(places, layout.rooms)
    if (measure === 'width' && places.every((p) => p.kind === 'bathroom') && places.some((p) => p.all)) {
      const width = clamp(n, 5, 10)
      return { spec: { ...spec, measurements: { ...own, bathroom: width } }, done: `Bathroom width: ${feet(width)}`, see: inside(places[0], 'bath'), last: { id: 'bath', room: null } }
    }
    const rooms = places.flatMap((p) => (p.all ? layout.rooms.filter((r) => r.style === p.kind && !['entrance', 'passage', 'store'].includes(r.type)) : [p.room]))
    if (measure === 'width' && rooms.every((r) => fullWidth(r, layout))) {
      return sorry(`${name[0].toUpperCase()}${name.slice(1)} is as wide as the house itself. It can only get deeper.`, [{ do: 'size', measure: 'depth', n: clamp(halves(rooms[0].depth + 2), 6, 60), ...where }])
    }
    const next = measure === 'width'
      ? { ...own, rooms: { ...own.rooms, ...Object.fromEntries(rooms.map((r) => [keyOf(r), clamp(n, 4, 80)])) } }
      : { ...own, rows: { ...own.rows, ...Object.fromEntries(rooms.filter((r) => r.row).map((r) => [r.row, clamp(n, 6, 60)])) } }
    return { spec: { ...spec, measurements: next }, done: `${measure === 'width' ? 'Width' : 'Depth'} of ${name}: ${feet(n)}`, see: inside(single(rooms[0]), 'theme'), last: { id: 'theme', room: keyOf(rooms[0]) } }
  }
  const [name, group, field, least, most] = SIZES[measure]
  if (n < least || n > most) return sorry(`${name} can be ${feet(least)} to ${feet(most)}.`, [{ do: 'size', measure, n: clamp(n, least, most) }])
  return { spec: { ...spec, measurements: { ...own, ...(group ? { [group]: { ...own[group], [field]: n } } : { [field]: n }) } }, done: `${name}: ${feet(n)}`, see: outside(measure.startsWith('window') ? 'windows' : 'walls'), last: { id: measure.startsWith('window') ? 'windows' : 'walls', room: null } }
}

// Bigger or smaller, without a number
function grow({ do: act, measure, ...where }, state) {
  const { spec, layout, areas, last, room } = state
  const way = act === 'more' ? 1 : -1
  const own = spec.measurements
  if (measure === 'it') {
    const on = { windows: 'windows', balcony: 'balcony', solar: 'solar', front_yard: 'front_space', back_yard: 'back_space' }[last?.id]
    if (on) return grow({ do: act, measure: on }, state)
    if (last?.room || room) return grow({ do: act, measure: 'size', room: 'here' }, { ...state, room: layout.rooms.find((r) => keyOf(r) === last?.room) ?? room })
    return sorry(`What should be ${act === 'more' ? 'bigger' : 'smaller'}?`, ['plot', 'windows', 'front_space'].map((measure) => ({ do: act, measure })).concat({ do: act, measure: 'size', room: 'kitchen' }))
  }
  if (measure === 'size') {
    const places = placesFor(where, 'theme', state).filter((p) => p.room)
    if (!places.length) return missing(where)
    const { room: first, kind } = places[0]
    if (fullWidth(first, layout)) return size({ measure: 'depth', n: clamp(halves(first.depth + way * 2), 6, 60), room: 'here' }, { ...state, room: first })
    const now = kind === 'bathroom' ? own.bathroom : first.width
    return size({ measure: 'width', n: Math.max(halves(now + way * (kind === 'bathroom' ? 1 : 2)), 4), ...where, ...(where.room === 'here' && { room: 'here' }) }, state)
  }
  if (measure === 'plot') {
    const sizes = Object.keys(areas[spec.area][spec.use].sizes).map(Number)
    const next = way > 0 ? sizes.find((s) => s > spec.plot.area_sqyd) : sizes.findLast((s) => s < spec.plot.area_sqyd)
    return next ? size({ measure: 'plot', n: next }, state) : sorry(`This is the ${way > 0 ? 'largest' : 'smallest'} usual plot in ${areas[spec.area].name}.`)
  }
  if (measure === 'balcony') {
    const sizes = ['none', 'room', 'full']
    return set({ do: 'set', field: 'balcony', value: sizes[clamp(sizes.indexOf(spec.balcony) + way, 0, 2)] }, state)
  }
  if (measure === 'solar') return count({ do: 'count', thing: 'solar', n: SOLAR[clamp(SOLAR.indexOf(spec.solar.kw) + way, 0, 5)] }, state)
  if (measure === 'windows') {
    const [width, height] = [clamp(own.window_width + way * 1.5, 2, 10), clamp(own.window_height + way * 0.5, 2, 7)]
    return { spec: { ...spec, measurements: { ...own, window_width: width, window_height: height } }, done: `Windows: ${feet(width)} by ${feet(height)}`, see: outside('windows'), last: { id: 'windows', room: null } }
  }
  const [, group, field, least, most, step] = SIZES[measure]
  const now = group ? { front: layout.plot.front, back: layout.plot.rear, left: layout.plot.left, right: layout.plot.right }[field] : own[field]
  return size({ measure, n: clamp(halves(now + way * step), least, most) }, state)
}

function theme({ theme: id, ...where }, state) {
  const { spec, layout } = state
  const forBaths = !(id in THEMES)
  const name = (forBaths ? BATHROOMS : THEMES)[id][0]
  if (!where.room && !forBaths) return { spec: withTheme(spec, id, null, 'house'), done: `Theme of the whole house: ${name}`, see: () => ({ mode: 'walk' }), last: { id: 'theme', room: null } }
  const places = placesFor(where, 'theme', state).filter((p) => !forBaths || p.kind === 'bathroom')
  const rooms = places.length || !forBaths ? places : [every('bathroom', layout.rooms)]
  if (!rooms.length) return missing(where)
  let next = spec
  for (const place of rooms) next = put(next, forBaths ? BATHROOMS[id][1] : THEMES[id][1][place.kind], place, place.all, layout.rooms)
  return { spec: next, done: `Theme of ${namesOf(rooms, layout.rooms)}: ${name}`, see: inside(rooms[0], 'theme'), last: { id: 'theme', room: rooms[0].key } }
}

const FRAMES = { outside: 'corner', front: 'front', back: 'back', top: 'top', corner: 'corner' }
function show({ place, level, ...where }, state) {
  const floor = level && Math.min(LEVELS.indexOf(level), state.layout.floors.length - 1)
  if (place in FRAMES) return { done: `Here is the ${{ outside: 'house', front: 'front', back: 'back', top: 'house from above', corner: 'house from the corner' }[place]}`, see: () => ({ mode: 'outside' }), act: ['frame', FRAMES[place]] }
  if (place === 'materials' || place === 'sizes') return { done: place === 'sizes' ? 'Here are the sizes' : 'Here are the materials', act: ['turn', place] }
  if (place === 'roof') return { done: 'Here is the roof', see: ({ floors, roof_terrace: roof }) => (roof ? { mode: 'walk', floor: floors.length, room: null } : { mode: 'outside', thing: 'roof' }) }
  if (place === 'at') {
    const [found] = placesFor(where, 'theme', state)
    return found ? { done: `Here is ${found.key || found.room ? nameIn(found.room) : found.name}`, see: inside({ ...found, key: keyOf(found.room) }, 'theme'), last: { id: 'theme', room: keyOf(found.room) } } : missing(where)
  }
  const mode = place === 'plan' ? 'plan' : 'walk'
  return { done: `Here is the ${mode === 'plan' ? 'floor plan' : 'inside'}${level ? `, ${small(storeyName(floor))} floor` : ''}`, see: () => ({ mode, ...(level && { floor, room: null }) }) }
}

function openTray({ tray, ...where }, state) {
  const outdoors = !Object.keys(where).some((k) => k === 'room') && Object.keys(TRAYS).indexOf(tray) >= Object.keys(TRAYS).indexOf('door')
  if (outdoors && !['theme'].includes(tray)) return { done: `Here are the choices: ${small(TRAYS[tray].name)}`, act: ['open', tray, null] }
  const field = tray === 'bath' ? 'shape' : tray
  const [found] = placesFor(where, field, state)
  if (!found) return missing({ room: HOME[field]?.[0], ...where })
  const room = found.key ? found.room : state.layout.rooms.find((r) => r.style === found.kind && shows(r, tray)) ?? state.layout.rooms.find((r) => shows(r, tray))
  return room ? { done: `Here are the choices: ${small(TRAYS[tray].name)}`, act: ['open', tray, keyOf(room)] } : sorry(`I can’t find that in this design.`)
}

function house({ house: id }, state) {
  const { spec, areas } = state
  const use = id in HOUSES[spec.use] ? spec.use : spec.use === 'house' ? 'commercial' : 'house'
  return { spec: withHouse(use === spec.use ? spec : withPlot(spec, areas, { use }), id), done: `Design: ${HOUSES[use][id][0]}`, see: outside('architecture'), last: { id: 'architecture', room: null } }
}
function shape({ shape: id }, { spec }) {
  const [name, cuts] = SHAPES[SHAPE_IDS.indexOf(id)]
  return { spec: { ...spec, cuts }, done: `House shape: ${name}`, see: () => ({ mode: 'outside' }), last: { id: 'shape', room: null } }
}

const ACTS = { add: count, remove: count, count, set, size, more: grow, less: grow, theme, show, open: openTray, house, shape, surprise: (_, { spec }) => ({ spec: withSurprise(spec), done: 'A new look, inside and outside', see: () => ({ mode: 'outside' }) }) }

/** Carries out requests on a design. `state` is { spec, layout, areas, mode, room, last }, with the room you are in and the last thing you changed.
    Returns { spec, done: [what was changed], sorry: [what can't be], offer: [requests to choose from], see(layout), acts, last }. */
export function carryOut(requests, state) {
  const result = { spec: state.spec, done: [], sorry: [], offer: [], see: null, acts: [], last: state.last }
  for (const request of requests) {
    const act = ACTS[request.do]
    if (!act) { result.acts.push([request.do]); continue }
    const { spec, done, sorry: why, offer, see, act: then, last } = act(request, { ...state, spec: result.spec, last: result.last })
    if (spec) result.spec = spec
    if (done) result.done.push(done)
    if (why) result.sorry.push(why)
    if (offer) result.offer.push(...offer)
    if (see) result.see = see
    if (then) result.acts.push(then)
    if (last) result.last = last
  }
  // Only what can be done is offered.
  result.offer = result.offer.filter((request) => !ACTS[request.do](request, state).sorry)
  return result
}

const ASKS = {
  undo: 'Undo the last change', restart: 'Start again', surprise: 'Surprise me', cheaper: 'Find ways to save money', cost: 'Show the cost', forecast: 'Show the price forecast', save: 'Save this design', ar: 'See it in your room with your phone', photo: 'Use a photo',
  hello: 'Hello', thanks: 'Thank you', help: 'What can I ask?', none: 'Something else',
}
// What would solve the things the design service has to leave out
const WAYS_OUT = [
  [/needs a (front|back) yard at least (\d+) ft/, ([, side, n]) => ({ do: 'size', measure: `${side}_space`, n: +n })],
  [/wider plot/, () => ({ do: 'more', measure: 'plot' })],
  [/at least 2 storeys/, () => ({ do: 'count', thing: 'storeys', n: 2 })],
  [/needs a flat roof/, () => ({ do: 'set', field: 'roof', value: 'flat' })],
]
/** The request that solves this notice, or null */
export function wayOut(notice) {
  for (const [pattern, request] of WAYS_OUT) if (pattern.test(notice)) return request(notice.match(pattern))
  return null
}

/** When all readings of a message choose the same thing, only another kind of it: the request that opens all its choices */
export function allKinds(readings) {
  const [first] = readings[0]
  const same = readings.length > 1 && readings.every(([r, more]) => !more && r.do === 'set' && r.field === first.field && r.room === first.room && r.which === first.which)
  if (!same) return null
  const { room, which, level } = first
  return [{ do: 'open', tray: TRAY[first.field] ?? first.field, ...(inRooms(first.field) && { room, which, level }) }]
}

/** Requests in words, for a button: "Walls in the kitchen: Blue" */
export const inWords = (requests, state) => requests.map((request) => {
  if (!ACTS[request.do] || request.do === 'surprise') return ASKS[request.do]
  const { done, sorry: why } = ACTS[request.do](request, state)
  return (done ?? why).replace(/^Here (is|are) /, 'Show ').replace(/^(.*): (added|already there)$/, 'Add: $1').replace(/^(.*): (taken out|there is none now)$/, 'Take out: $1')
}).join(', ')

/** Requests that may lower the cost. The design service tells how much. */
export function waysToSave(state) {
  const { spec } = state
  const house = spec.use === 'house'
  return [
    ...(spec.finish !== 'standard' ? [{ do: 'set', field: 'finish', value: spec.finish === 'luxury' ? 'premium' : 'standard' }] : []),
    ...(spec.storeys > 1 ? [{ do: 'remove', thing: 'storeys' }] : []),
    ...(house && spec.bedrooms > 1 ? [{ do: 'remove', thing: 'bedrooms' }] : []),
    ...(house ? [...spec.extra_rooms, 'guest_room', 'upper_kitchen', 'dining_room'].filter((id) => countOf(spec, id)).map((thing) => ({ do: 'remove', thing })) : []),
    ...['solid_block', 'hollow_block', 'aac', 'brick'].filter((walls) => walls !== spec.materials.walls).map((value) => ({ do: 'set', field: 'walls', value })),
    { do: 'less', measure: 'floor_height' }, { do: 'more', measure: 'back_space' }, { do: 'more', measure: 'front_space' }, { do: 'less', measure: 'plot' },
  ].map((request) => [request]).filter((requests) => carryOut(requests, state).spec !== spec)
}
