// Everything you can add to the house or take out again
import { keyOf } from './format.js'

const rooms = (test) => (layout) => {
  const room = layout.rooms.findLast(test)
  return room && { mode: 'walk', floor: room.floor, room: keyOf(room) }
}
const outside = (thing) => () => ({ mode: 'outside', thing })
const kind = (style) => rooms((r) => r.style === style && r.type === 'bedroom')
const flat = (spec) => ['flat', 'domed'].includes(spec.roof)

// Things there can be several of: `count` reads how many, `set` gives the changes for a new number.
// Things there is one of: `on` is what the field becomes when you add it, `off` when you take it out.
// `see` says where to look afterwards, and `tray` which choices it has.
const several = (group, icon, name, one, count, set, most, see, tray) => ({ group, icon, name, one, count, set, most, see, tray })
const single = (group, icon, name, field, on, off, see, tray, changes) => ({ group, icon, name, field, on, off, see, tray, changes })
const extra = (icon, name, type) => ({ group: 'Rooms', icon, name, extra: type, see: rooms((r) => r.type === type) })

export const EXTRAS = {
  storeys: several('Rooms', 'storeys', 'Storeys', 'Storey', (s) => s.storeys, (s, n) => ({ storeys: n }), 5, outside('walls')),
  bedrooms: several('Rooms', 'bed', 'Bedrooms', 'Bedroom', (s) => s.bedrooms - s.girls_rooms - s.boys_rooms, (s, n) => ({ bedrooms: n + s.girls_rooms + s.boys_rooms }), 10, rooms((r) => r.style === 'bedroom')),
  girls_rooms: several('Rooms', 'girls', 'Girls’ rooms', 'Girls’ room', (s) => s.girls_rooms, (s, n) => ({ girls_rooms: n, bedrooms: s.bedrooms + n - s.girls_rooms }), 10, kind('girls')),
  boys_rooms: several('Rooms', 'boys', 'Boys’ rooms', 'Boys’ room', (s) => s.boys_rooms, (s, n) => ({ boys_rooms: n, bedrooms: s.bedrooms + n - s.boys_rooms }), 10, kind('boys')),
  guest_room: single('Rooms', 'guest', 'Guest room', 'guest_room', true, false, kind('guest')),
  dining_room: single('Rooms', 'dining', 'Dining space', 'dining_room', true, false, rooms((r) => r.type === 'dining' || r.dining || r.dining_corner)),
  upper_kitchen: single('Rooms', 'kitchen', 'Upstairs kitchen', 'upper_kitchen', true, false, rooms((r) => r.floor === 1 && (r.type === 'kitchen' || r.open_kitchen))),
  library: extra('library', 'Library', 'library'), study: extra('study', 'Study', 'study'), prayer: extra('prayer', 'Prayer room', 'prayer'), gym: extra('gym', 'Gym', 'gym'), cinema: extra('cinema', 'Home cinema', 'cinema'), playroom: extra('playroom', 'Playroom', 'playroom'),
  store: extra('store', 'Store room', 'store'),
  parking: several('Cars and outdoors', 'car', 'Covered parking', 'Covered car', (s) => s.parking, (s, n) => ({ parking: n }), 4, outside('garage_door')),
  carport: single('Cars and outdoors', 'carport', 'Canopy over the drive', 'carport', 'steel', 'none', outside('carport'), 'carport'),
  front_yard: single('Cars and outdoors', 'tree', 'Front yard', 'front_yard', 'garden', 'none', outside('front_yard'), 'front_yard'),
  back_yard: single('Cars and outdoors', 'tree', 'Back yard', 'back_yard', 'garden', 'none', outside('back_yard'), 'back_yard'),
  balcony: single('Cars and outdoors', 'balcony', 'Balcony', 'balcony', 'room', 'none', outside('balcony'), 'balcony'),
  roof_terrace: single('Cars and outdoors', 'terrace', 'Roof terrace', 'roof_terrace', true, false, outside('terrace'), 'terrace', (s) => (flat(s) ? {} : { roof: 'flat' })),
  washing_area: single('Water and power', 'shirt', 'Washing area', 'washing_area', true, false, outside('washing'), 'washing'),
  geyser: single('Water and power', 'flame', 'Geyser', 'geyser', 'solar', 'none', outside('geyser'), 'geyser'),
  solar: single('Water and power', 'solar', 'Solar panels', 'solar', 5, 0, outside('solar'), 'solar'),
}
export const COMMERCIAL = ['storeys', 'roof_terrace', 'solar']

export function countOf(spec, id) {
  const { count, extra: type, field, off } = EXTRAS[id]
  if (count) return count(spec)
  if (type) return spec.extra_rooms.includes(type) ? 1 : 0
  return (field === 'solar' ? spec.solar.kw : spec[field]) === off ? 0 : 1
}

// A house keeps one storey and one bedroom.
export const leastOf = (spec, id) => (id === 'storeys' || (['bedrooms', 'girls_rooms', 'boys_rooms'].includes(id) && spec.bedrooms === countOf(spec, id)) ? 1 : 0)

// The changes to the design for this many of them
export function withCount(spec, id, n) {
  const { set, extra: type, field, on, off, changes } = EXTRAS[id]
  if (set) return set(spec, n)
  if (type) return { extra_rooms: n ? [...spec.extra_rooms, type] : spec.extra_rooms.filter((t) => t !== type) }
  if (field === 'solar') return { solar: { ...spec.solar, kw: n ? on : off } }
  return { [field]: n ? on : off, ...(n && changes?.(spec)) }
}
