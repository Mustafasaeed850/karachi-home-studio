// language.json holds every request the chat can make, from api/grammar.py. The README says how to refresh it.
import { describe, expect, test } from 'vitest'
import { START } from './choices.js'
import designs from './designs.json'
import language from './language.json'
import { keyOf } from './format.js'
import { valuesOf } from './menu.js'
import { allKinds, carryOut, inWords, wayOut, waysToSave } from './requests.js'

const { areas, colours, fields, inRooms, counted, roomThings } = language
const pick = (test) => { const { spec, layout } = designs.find(test); return { spec, layout, areas, mode: 'outside', room: null, last: null } }
const small = pick((d) => d.layout.rooms.some((r) => r.dining_corner && r.open_kitchen)) // the kitchen and the dining table stand in the lounge
const large = pick((d) => d.layout.rooms.some((r) => r.type === 'drawing') && d.layout.floors.length > 2)
const shops = pick((d) => d.spec.use === 'commercial')
const within = (state, type) => ({ ...state, mode: 'walk', room: state.layout.rooms.find((r) => r.type === type) })
const states = { small, large, shops, 'inside the kitchen': within(large, 'kitchen'), 'inside a bathroom': within(large, 'bathroom'), 'inside a shop': within(shops, 'shop') }

const value = (field, value) => ({ do: 'set', field, value, ...(value in colours && fields[field][0] === 'white' && { hex: colours[value] }) })
const rooms = [{}, ...language.rooms.map((room) => ({ room })), { room: 'bedroom', which: 2 }, { room: 'bathroom', level: 'first' }, { room: 'kitchen', which: 9 }]
const all = [
  ...Object.entries(fields).flatMap(([field, values]) => values.map((v) => value(field, v))),
  ...inRooms.flatMap((field) => rooms.map((room) => ({ ...value(field, fields[field][1]), ...room }))),
  ...['add', 'remove'].flatMap((act) => language.things.flatMap((thing) => [{ do: act, thing }, ...(roomThings.includes(thing) ? rooms.map((room) => ({ do: act, thing, ...room })) : [{ do: act, thing, n: 2 }])])),
  ...counted.flatMap((thing) => [0, 1, 3, 7, 20].map((n) => ({ do: 'count', thing, n }))),
  ...language.trays.flatMap((tray) => rooms.map((room) => ({ do: 'open', tray, ...(!['door', 'roof'].includes(tray) && room) }))),
  ...language.measures.flatMap((measure) => [1, 5, 12, 40, 240, 2160].flatMap((n) => (['width', 'depth'].includes(measure) ? rooms.slice(1) : [{}]).map((room) => ({ do: 'size', measure, n, ...room })))),
  ...['more', 'less'].flatMap((act) => language.grows.flatMap((measure) => (measure === 'size' ? rooms.slice(1) : [{}]).map((room) => ({ do: act, measure, ...room })))),
  ...language.themes.flatMap((theme) => rooms.map((room) => ({ do: 'theme', theme, ...room }))),
  ...language.houses.map((house) => ({ do: 'house', house })), ...language.shapes.map((shape) => ({ do: 'shape', shape })),
  ...language.places.flatMap((place) => (place === 'at' ? rooms.slice(1) : [{}, ...(['plan', 'inside'].includes(place) ? [{ level: 'first' }, { level: 'fourth' }] : [])]).map((where) => ({ do: 'show', place, ...where }))),
  ...language.alone.map((act) => ({ do: act })),
]

describe.each(Object.entries(states))('%s', (_, state) => {
  test('every request does something and says so', () => {
    for (const request of all) {
      const text = JSON.stringify(request)
      const { spec, done, sorry, offer, see, acts } = carryOut([request], state)
      expect(done.length + sorry.length + acts.length, text).toBeGreaterThan(0)
      for (const words of [...done, ...sorry, inWords([request], state), inWords(offer, state)]) expect(words, text).not.toMatch(/undefined|NaN|null|\[object/)
      expect(JSON.stringify(spec), text).not.toMatch(/null/)
      expect(Object.keys(spec), text).toEqual(Object.keys(state.spec))
      const at = see?.(state.layout)
      if (at?.room) expect(state.layout.rooms.map(keyOf), text).toContain(at.room)
    }
  })
})

const lookOf = (spec, kind, key = null) => valuesOf(spec, { kind, key })
const tell = (requests, state = large) => carryOut(requests, state)

test.each(Object.entries(states))('%s: every way to save changes the design', (_, state) => {
  for (const requests of waysToSave(state)) expect(carryOut(requests, state).spec, JSON.stringify(requests)).not.toEqual(state.spec)
})

describe('what the requests mean', () => {
  test('a colour takes the swatch of the page with that name', () => {
    expect(lookOf(tell([{ do: 'set', field: 'wall', value: 'navy', hex: '#000000', room: 'kitchen' }]).spec, 'kitchen').wall).toBe('#2C3E5C')
    expect(lookOf(tell([{ do: 'set', field: 'wall', value: 'red', hex: '#8E2B2B', room: 'kitchen' }]).spec, 'kitchen').wall).toBe('#8E2B2B')
  })
  test('walls are the outside walls until you step inside', () => {
    const request = { do: 'set', field: 'wall', value: 'red', hex: '#8E2B2B' }
    expect(tell([request]).spec.wall_colour).toBe('#8E2B2B')
    const kitchen = within(large, 'kitchen')
    const { spec } = tell([request], kitchen)
    expect(spec.wall_colour).toBe(large.spec.wall_colour)
    expect(spec.rooms[keyOf(kitchen.room)].wall).toBe('#8E2B2B')
  })
  test('a room as wide as the house gets deeper instead of wider', () => {
    const lounge = large.layout.rooms.find((r) => r.name === 'Lounge')
    const { spec, done } = tell([{ do: 'more', measure: 'size', room: 'lounge' }])
    expect(spec.measurements.rows).toEqual({ ...large.spec.measurements.rows, [lounge.row]: Math.round((lounge.depth + 2) * 2) / 2 })
    expect(spec.measurements.rooms).toEqual(large.spec.measurements.rooms)
    expect(done[0]).toMatch(/^Depth of the lounge/i)
    const wider = tell([{ do: 'size', measure: 'width', n: 30, room: 'lounge' }])
    expect(wider.spec).toEqual(large.spec)
    expect([wider.sorry.length, wider.offer[0].measure]).toEqual([1, 'depth'])
    expect(tell([{ do: 'more', measure: 'size', room: 'kitchen' }]).spec.measurements.rows).toEqual(large.spec.measurements.rows)
  })
  test('one bedroom, or all of them', () => {
    const floor = { do: 'set', field: 'floor', value: 'wood', room: 'bedroom' }
    const house = pick((d) => d.layout.rooms.some((r) => r.name === 'Bedroom 1'))
    expect(tell([floor], house).spec.interior.bedroom.floor).toBe('wood')
    const { spec } = tell([{ ...floor, which: 1 }], house)
    expect(spec.interior.bedroom.floor).toBe(house.spec.interior.bedroom.floor)
    expect(Object.values(spec.rooms).filter((own) => own.floor === 'wood')).toHaveLength(1)
  })
  test('girls’ and boys’ rooms are the bedrooms when there are no others', () => {
    const { spec, done } = tell([{ do: 'set', field: 'floor', value: 'wood', room: 'bedroom' }])
    expect(done).toEqual(['Floor in the girls\' room and the boys\' room: Oak planks'])
    expect(Object.values(spec.rooms).filter((own) => own.floor === 'wood')).toHaveLength(2)
  })
  test('"it" is the last thing you changed', () => {
    const blue = { do: 'set', field: 'it', value: 'blue', hex: '#5F8FB4' }
    expect(tell([{ do: 'set', field: 'sofa', value: 'corner', room: 'lounge' }, blue]).spec.interior.lounge.accent).toBe('#5F8FB4')
    expect(tell([{ do: 'set', field: 'door_colour', value: 'white', hex: '#F4F1EA' }, blue]).spec.fittings.door_colour).toBe('#5F8FB4')
    expect(tell([blue]).offer).toHaveLength(4)
  })
  test('notices come with what would solve them', () => {
    expect(wayOut("A pool needs a back yard at least 9 ft deep. Here it's 6.9 ft, so it's paved.")).toEqual({ do: 'size', measure: 'back_space', n: 9 })
    expect(wayOut('Covered parking doesn\'t fit this plan. A wider plot or fewer ground floor bedrooms would make space.')).toEqual({ do: 'more', measure: 'plot' })
    expect(wayOut('The rates are for floors up to about 11.5 ft high.')).toBe(null)
  })
  test('after adding a room, "it" is that room', () => {
    const { last } = tell([{ do: 'add', thing: 'gym' }])
    expect(tell([{ do: 'set', field: 'it', value: 'blue', hex: '#5F8FB4' }], { ...large, last, layout: { ...large.layout, rooms: [...large.layout.rooms, { ...large.layout.rooms[0], id: 'x', name: 'Gym', type: 'gym', style: 'gym' }] } }).done).toEqual(['Walls in the gym: Blue'])
  })
  test('readings that only differ in the kind open all kinds', () => {
    const marble = (value) => [{ do: 'set', field: 'floor', value, room: 'lounge' }]
    expect(allKinds([marble('carrara'), marble('verona')])).toEqual([{ do: 'open', tray: 'floor', room: 'lounge' }])
    expect(allKinds([marble('carrara'), [{ do: 'add', thing: 'gym' }]])).toBe(null)
    expect(allKinds([marble('carrara')])).toBe(null)
  })
  test('the number of bedrooms counts the ones for girls and boys', () => {
    const family = { ...large, spec: { ...START, bedrooms: 3, girls_rooms: 1, boys_rooms: 1 } }
    expect(tell([{ do: 'count', thing: 'bedrooms', n: 5 }], family).spec).toMatchObject({ bedrooms: 5, girls_rooms: 1, boys_rooms: 1 })
    expect(tell([{ do: 'count', thing: 'bedrooms', n: 1 }], family).spec).toMatchObject({ bedrooms: 1, girls_rooms: 0, boys_rooms: 1 })
    expect(tell([{ do: 'add', thing: 'girls_rooms' }], family).spec).toMatchObject({ bedrooms: 4, girls_rooms: 2 })
    expect(tell([{ do: 'remove', thing: 'girls_rooms' }], family).spec).toMatchObject({ bedrooms: 2, girls_rooms: 0 })
  })
  test('cars, storeys and solar panels', () => {
    expect(tell([{ do: 'remove', thing: 'parking' }]).spec.parking).toBe(0)
    expect(tell([{ do: 'count', thing: 'parking', n: 9 }]).sorry).toHaveLength(1)
    expect(tell([{ do: 'count', thing: 'upper', n: 1 }]).spec.storeys).toBe(2)
    expect(tell([{ do: 'add', thing: 'solar', n: 7 }]).spec.solar.kw).toBe(5)
  })
  test('plots in square yards, marla, kanal and feet', () => {
    expect(tell([{ do: 'size', measure: 'plot_kanal', n: 1 }]).spec.plot.area_sqyd).toBe(500)
    expect(tell([{ do: 'size', measure: 'plot_marla', n: 10 }]).spec.plot.area_sqyd).toBe(250)
    expect(tell([{ do: 'size', measure: 'plot_width', n: 36 }, { do: 'size', measure: 'plot_depth', n: 60 }]).spec.plot).toEqual({ area_sqyd: 240, width_ft: 36 })
  })
  test('a sloping roof takes the place of the roof terrace', () => {
    const flat = { ...large, spec: { ...large.spec, roof: 'flat', roof_terrace: true } }
    expect(tell([{ do: 'set', field: 'roof', value: 'gable' }], flat).spec).toMatchObject({ roof: 'gable', roof_terrace: false })
    expect(tell([{ do: 'add', thing: 'roof_terrace' }], { ...flat, spec: { ...flat.spec, roof: 'gable', roof_terrace: false } }).spec).toMatchObject({ roof: 'flat', roof_terrace: true })
  })
  test('a room that isn’t there is offered', () => {
    const { spec, sorry, offer } = tell([{ do: 'set', field: 'wall', value: 'red', hex: '#8E2B2B', room: 'cinema' }], small)
    expect(spec).toBe(small.spec)
    expect(sorry[0]).toBe('There is no home cinema yet.')
    expect(offer).toEqual([{ do: 'add', thing: 'cinema' }])
  })
})
