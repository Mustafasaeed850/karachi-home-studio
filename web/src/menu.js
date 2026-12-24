// What you can change: which choices each thing opens, and where every choice is kept in the design
import { FLOOR_GROUPS, OPTIONS, START, STONE_GROUPS, THEMES, WALL_GROUPS, nameOf } from './choices.js'
import { LOOKS } from './looks.js'

// ---- colours ----

export const COLOURS = {
  wall: [['#F4F1EA', 'White'], ['#EFE7DA', 'Cream'], ['#E3D5BC', 'Sand'], ['#F6E7B8', 'Butter'], ['#F0C9AE', 'Peach'], ['#F3DCD8', 'Blush'], ['#C98F6B', 'Clay'], ['#DDE2DC', 'Mist'], ['#B9C9B8', 'Sage'], ['#CFE0EC', 'Sky'], ['#4C7F83', 'Teal'], ['#34493F', 'Forest'], ['#2C3E5C', 'Navy'], ['#6B3F5A', 'Plum'], ['#3A3D42', 'Charcoal']],
  accent: [['#0F5C62', 'Teal'], ['#3F5A4C', 'Forest'], ['#7FA08A', 'Sage'], ['#1F4E79', 'Navy'], ['#6E9BB5', 'Sky'], ['#C2307A', 'Bougainvillea'], ['#C25B7C', 'Rose'], ['#6B2F3A', 'Burgundy'], ['#B4532F', 'Rust'], ['#C98F2E', 'Mustard'], ['#8A5F3C', 'Walnut'], ['#A79B8B', 'Stone'], ['#EDE4D0', 'Cream'], ['#3A3D42', 'Charcoal']],
  fan_colour: [['#F4F1EA', 'White'], ['#2B2F31', 'Black'], ['#B9BEC2', 'Silver'], ['#B08D57', 'Brass'], ['#8A6A48', 'Oak'], ['#4A3020', 'Walnut'], ['#24506F', 'Blue'], ['#3F5A4C', 'Green'], ['#8E2B2B', 'Red'], ['#D98BA6', 'Pink']],
  wall_colour: [['#F2EEE6', 'Ivory'], ['#EFE3CC', 'Cream'], ['#E6D2A8', 'Sand'], ['#EBD8B6', 'Butter'], ['#C98F6B', 'Clay'], ['#B5654A', 'Terracotta'], ['#E8C9BC', 'Blush'], ['#A9B8A6', 'Sage'], ['#C5D6DF', 'Sky'], ['#8FA7B3', 'Sea grey'], ['#BDB9B1', 'Stone grey'], ['#4A5357', 'Slate'], ['#2F3437', 'Charcoal']],
  trim_colour: [['#FFFFFF', 'White'], ['#F7F2E7', 'Ivory'], ['#DCC393', 'Sand'], ['#CFCAC0', 'Light grey'], ['#9AA0A3', 'Grey'], ['#4A5054', 'Slate'], ['#23282B', 'Black'], ['#4A3424', 'Brown'], ['#2C6E73', 'Teal']],
  window_colour: [['#23282B', 'Black'], ['#F4F1EA', 'White'], ['#7D868B', 'Grey'], ['#5A3B25', 'Bronze'], ['#8A5F3C', 'Wood'], ['#2F5D50', 'Green'], ['#2C6E73', 'Teal'], ['#1F3B4D', 'Navy']],
  door_colour: [['#A9794C', 'Oak'], ['#7B4A2B', 'Teak'], ['#4A2C1A', 'Walnut'], ['#2A2F32', 'Charcoal'], ['#F4F1EA', 'White'], ['#2F5D50', 'Green'], ['#2C6E73', 'Teal'], ['#1F3B4D', 'Navy'], ['#7A1F1F', 'Red']],
}

// ---- choices without pictures ----

export const SIMPLE = {
  door_position: [['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']],
  roof_terrace: [[true, 'Yes'], [false, 'No']],
  washing_area: [[true, 'Yes'], [false, 'No']],
  geyser: [['solar', 'Solar'], ['gas', 'Gas'], ['none', 'None']],
}
export const GROUPS = { floor: FLOOR_GROUPS, wall_finish: WALL_GROUPS, stone: STONE_GROUPS, stair_stone: STONE_GROUPS }

// ---- what each thing opens ----

const tray = (name, ...fields) => ({ name, fields: fields.map(([field, label = '', when = () => true]) => ({ field, label, when })) })

// Named after the things in the 3D view. Each field is [name in the design, label, when it matters].
export const TRAYS = {
  // In a room
  wall: tray('Walls', ['wall', 'Colour'], ['wall_finish', 'Finish'], ['stone', 'Stone for the slabs', (s) => s.wall_finish === 'marble']),
  floor: tray('Floor', ['floor']),
  ceiling: tray('False ceiling', ['ceiling']),
  fan: tray('Ceiling fan', ['fan'], ['fan_colour', 'Colour', (s) => s.fan !== 'none']),
  curtains: tray('Curtains', ['curtains'], ['accent', 'Colour']),
  sofa: tray('Sofa', ['sofa'], ['accent', 'Colour']),
  tv_wall: tray('TV wall', ['tv_wall'], ['stone', 'Stone']),
  table: tray('Dining table', ['table'], ['stone', 'Table top', (s) => ['marble', 'oval'].includes(s.table)], ['accent', 'Chairs']),
  bed: tray('Bed', ['bed'], ['accent', 'Colour']),
  wardrobe: tray('Wardrobe', ['wardrobe']),
  layout: tray('Kitchen layout', ['layout']),
  cabinets: tray('Cabinets', ['cabinets'], ['accent', 'Colour']),
  worktop: tray('Countertop', ['stone']),
  backsplash: tray('Backsplash', ['backsplash']),
  oven: tray('Oven and cooker', ['oven']),
  hood: tray('Cooker hood', ['hood']),
  bath: tray('Bathroom shape and size', ['shape']),
  shower: tray('Shower', ['shower']),
  tub: tray('Bathtub', ['tub']),
  toilet: tray('Toilet', ['toilet']),
  vanity: tray('Basin', ['vanity'], ['accent', 'Colour'], ['stone', 'Stone']),
  mirror: tray('Mirror', ['mirror']),
  closet: tray('Closet in the bathroom', ['closet']),
  // Indoors, the same in the whole house
  door: tray('Room doors', ['inner_door'], ['door_colour', 'Colour']),
  stairs: tray('Stairs', ['stairs'], ['stair_material', 'Steps'], ['stair_stone', 'Stone for the steps', (s) => s.stair_material === 'marble'], ['stair_rail', 'Railing']),
  // Outside
  architecture: tray('Architecture style', ['architecture']),
  entrance: tray('Entrance', ['entrance'], ['door_position', 'Where the door goes'], ['main_door', 'Front door'], ['door_colour', 'Door colour']),
  walls: tray('Outside walls', ['wall_colour', 'Colour'], ['wall_material', 'Front wall'], ['trim_colour', 'Bands and edges']),
  windows: tray('Windows', ['window_style'], ['window_colour', 'Frames']),
  roof: tray('Roof', ['roof'], ['roof_tiles', 'Covering', (s) => !['flat', 'domed'].includes(s.roof)]),
  terrace: tray('Roof terrace', ['roof_terrace'], ['railing', 'Railing', (s) => s.roof_terrace]),
  railing: tray('Railings', ['railing']),
  balcony: tray('Balcony', ['balcony'], ['railing', 'Railing', (s) => s.balcony !== 'none']),
  garage_door: tray('Garage door', ['garage_door']),
  carport: tray('Canopy over the drive', ['carport']),
  gate: tray('Gate', ['gate']),
  boundary: tray('Boundary wall', ['boundary']),
  front_yard: tray('Front yard', ['front_yard']),
  back_yard: tray('Back yard', ['back_yard']),
  washing: tray('Washing area', ['washing_area']),
  geyser: tray('Geyser', ['geyser']),
  // These have a page of their own (see Tray.jsx)
  houses: tray('Ready-made designs'), add: tray('Add to your house'), saved: tray('My designs'), ar: tray('See it in AR'), photo: tray('Copy a house from a photo'), models: tray('How good is the AI?'), theme: tray('Theme'), shape: tray('House shape'), solar: tray('Solar panels'),
}
export const thingFor = (tray) => ({ bath: 'shape', theme: 'room' }[tray] ?? tray) // what to look at in the 3D view

// ---- rooms ----

export const KITCHEN = ['layout', 'cabinets', 'worktop', 'backsplash', 'oven', 'hood']
const ROOMS = {
  lounge: ['sofa', 'tv_wall'], drawing: ['sofa'], dining: ['table'], bedroom: ['bed', 'wardrobe'], kitchen: KITCHEN, bathroom: ['bath', 'shower', 'tub', 'toilet', 'vanity', 'mirror', 'closet'],
}
const CURTAINS = ['bedroom', 'lounge', 'drawing', 'dining', 'library', 'study', 'prayer', 'gym', 'cinema', 'playroom', 'office']
export const partsOf = (room) => [
  ...(ROOMS[room.type] ?? []), ...(room.dining || room.dining_corner ? ['table'] : []), ...(room.open_kitchen ? KITCHEN : []),
  'wall', 'floor', 'ceiling', ...(room.type === 'porch' ? [] : ['fan']), ...(CURTAINS.includes(room.type) ? ['curtains'] : []), ...(room.stairs ? ['stairs'] : []), 'door',
]
export const EVERY = {
  lounge: 'All lounges and halls', drawing: 'All drawing rooms', dining: 'All dining rooms', bedroom: 'All bedrooms', guest: 'All guest rooms', girls: 'All girls’ rooms', boys: 'All boys’ rooms', library: 'All libraries and studies', kitchen: 'All kitchens',
  bathroom: 'All bathrooms', shop: 'All shops', office: 'All offices', lobby: 'All lobbies and halls',
}

// Whose choices a thing follows. The kitchen or dining table inside a lounge follow those of the kitchens and dining rooms.
export function ownerOf(id, room) {
  if (!room) return null
  const kind = KITCHEN.includes(id) ? 'kitchen' : id === 'table' ? 'dining' : room.style
  return { kind, key: kind === room.style ? `${room.floor} ${room.name}` : null, chandelier: ['lounge', 'drawing'].includes(room.type) }
}

// ---- reading and changing the design ----

const IN_ROOMS = new Set(Object.values(START.interior).flatMap(Object.keys))
const lookOf = (spec, owner) => ({ ...spec.interior[owner.kind], ...(owner.key && spec.rooms[owner.key]) })
export const valuesOf = (spec, owner) => ({ ...spec, ...spec.fittings, ...(owner && lookOf(spec, owner)) })

// Returns the design with these fields changed: in one room, or in `all` rooms of that kind (`rooms` are the ones in the house)
export function put(spec, changes, owner, all, rooms = []) {
  const next = { ...spec, fittings: { ...spec.fittings } }
  const inside = {}
  for (const [field, value] of Object.entries(changes)) {
    if (field === 'architecture') Object.assign(next, styled(next, value))
    else if (field in next.fittings) next.fittings[field] = value
    else if (owner && IN_ROOMS.has(field)) inside[field] = value
    else next[field] = value
  }
  if (!Object.keys(inside).length) return next
  if (owner.key && !all) return { ...next, rooms: { ...spec.rooms, [owner.key]: { ...spec.rooms[owner.key], ...inside } } }
  // Rooms that had their own choice follow the others again.
  const same = new Set(rooms.filter((r) => r.style === owner.kind).map((r) => `${r.floor} ${r.name}`))
  const kept = Object.entries(spec.rooms).map(([key, own]) => [key, same.has(key) ? Object.fromEntries(Object.entries(own).filter(([field]) => !(field in inside))) : own])
  return { ...next, interior: { ...spec.interior, [owner.kind]: { ...spec.interior[owner.kind], ...inside } }, rooms: Object.fromEntries(kept) }
}

// An architecture style brings its own walls, roof, colours and front door.
function styled(spec, architecture) {
  const { door_colour, main_door, ...look } = LOOKS[architecture]
  return { architecture, ...look, fittings: { ...spec.fittings, door_colour, main_door } }
}

export function withTheme(spec, theme, owner, scope, rooms) {
  const look = THEMES[theme][1]
  return scope === 'house' ? { ...spec, interior: look, rooms: {} } : put(spec, look[owner.kind], owner, scope === 'all', rooms)
}

// ---- what a choice looks like ----

const AROUND = ['wall', 'wall_finish', 'floor', 'stone', 'accent']
const COOKING = [...AROUND, 'cabinets', 'backsplash', 'oven', 'hood']
const WASHING = [...AROUND, 'shower', 'tub', 'toilet', 'vanity', 'mirror', 'closet']
// What else shows in a photo. A photo is only taken again when one of these has changed.
const SEEN = {
  sofa: AROUND, tv_wall: AROUND, table: AROUND, bed: AROUND, wardrobe: AROUND, curtains: AROUND, ceiling: AROUND, fan: ['fan_colour'], toilet: AROUND, shower: AROUND, tub: AROUND, vanity: [...AROUND, 'mirror'], mirror: AROUND, closet: AROUND, shape: WASHING,
  cabinets: COOKING, backsplash: COOKING, oven: COOKING, hood: COOKING, layout: COOKING, inner_door: ['door_colour'], main_door: ['door_colour'],
  stairs: ['stair_material', 'stair_stone', 'stair_rail'], stair_material: ['stairs', 'stair_stone', 'stair_rail'], stair_rail: ['stairs', 'stair_material', 'stair_stone'],
}
const OUTDOORS = {
  architecture: 'house', entrance: 'entrance', wall_material: 'walls', window_style: 'windows', roof: 'roof', roof_tiles: 'roof', railing: 'railing', balcony: 'balcony', garage_door: 'garage_door', carport: 'carport', gate: 'gate', boundary: 'boundary',
  front_yard: 'front_yard', back_yard: 'back_yard', roof_terrace: 'terrace', washing_area: 'washing', geyser: 'geyser', solar: 'solar',
}
const pick = (from, names) => Object.fromEntries(names.filter((name) => name in from).map((name) => [name, from[name]]))

// What to ask the photographer for, or null when this choice has no photo
export function photoOf(spec, field, value, owner, soon = false) {
  if (field in OUTDOORS) {
    if (value === 'none' || value === false || value.kw === 0) return null
    const now = field in spec.fittings ? spec.fittings[field] : spec[field]
    const next = value === now ? spec : put(spec, { [field]: value })
    const { interior, rooms, finish, materials, fittings, ...outside } = next
    const plan = JSON.stringify([outside, fittings.main_door, fittings.door_colour, fittings.stairs])
    return { key: `${OUTDOORS[field]} ${plan}`, soon, job: { kind: 'house', part: OUTDOORS[field], plan, spec: next } }
  }
  if (!(field in SEEN) || (value === 'none' && !(field === 'fan' && owner?.chandelier))) return null
  const values = valuesOf(spec, owner)
  const kids = field === 'bed' && ['girls', 'boys'].includes(owner?.kind) ? owner.kind : undefined
  const job = { kind: 'thing', part: field, name: value, room: kids, style: pick(values, SEEN[field].filter((name) => IN_ROOMS.has(name))), fittings: pick(spec.fittings, SEEN[field]) }
  return { key: JSON.stringify(job), soon, job }
}

// The field that says most about a thing
export const mainOf = (id) => ({ wall: 'wall_finish', walls: 'wall_material' }[id] ?? TRAYS[id].fields[0].field)

// The words for a choice. Lounges and drawing rooms without a fan have a chandelier.
export const wordFor = (field, value, owner) => (field === 'fan' && value === 'none' && owner?.chandelier ? 'Chandelier' : nameOf(field, value))
export const optionsOf = (field) => GROUPS[field] ?? [['', OPTIONS[field]]]
