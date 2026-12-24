import { expect, test } from 'vitest'
import { START } from './choices.js'
import { inShort, like, rowsOf, wallColours } from './photo.js'

const saw = (sure, ...values) => values.map((value, i) => ({ value, sure: i ? 0.05 : sure }))
const PHOTO = {
  found: { architecture: saw(0.9, 'spanish', 'colonial', 'classic'), roof: saw(0.8, 'hip', 'gable', 'domed'), roof_tiles: saw(0.9, 'slate', 'clay', 'green'), storeys: saw(0.7, 4, 3, 2), balcony: saw(0.3, 'full', 'room', 'none'), wall_colour: saw(0.8, '#F4F1EA', '#E3D5BC', '#F2EEE6') },
  chosen: {}, mine: START,
}

test('the house gets the looks of the photo and keeps everything else', () => {
  const spec = like(START, PHOTO, 3)
  expect(spec).toMatchObject({ architecture: 'spanish', roof: 'hip', roof_tiles: 'slate', wall_colour: '#F4F1EA' })
  expect(spec.wall_material).toBe('texture') // what usually goes with the style, as the photo says nothing about it
  expect(spec.storeys).toBe(3) // the plot doesn't allow the 4 of the photo
  expect(spec.balcony).toBe('full') // the likeliest, even if it isn't sure
  for (const field of ['plot', 'area', 'interior', 'rooms', 'measurements', 'cuts']) expect(spec[field]).toEqual(START[field])
})

test('what you choose counts more than what the model saw', () => {
  const spec = like(START, { ...PHOTO, chosen: { roof: 'gable', balcony: 'room' } }, 3)
  expect(spec).toMatchObject({ architecture: 'spanish', roof: 'gable', balcony: 'room' })
})

test('the page offers what the photo may show and what you had', () => {
  const rows = Object.fromEntries(rowsOf(PHOTO, like(START, PHOTO, 3)).map((row) => [row.field, row]))
  expect(rows.architecture.options).toEqual([['spanish', 'Spanish'], ['colonial', 'Colonial bungalow'], ['classic', 'Classic'], ['modern', 'Modern (yours)']])
  expect(rows.architecture).toMatchObject({ value: 'spanish', sure: true })
  expect(rows.balcony.sure).toBe(false)
  expect(rows.storeys.options[0]).toEqual([4, 'Ground + 3'])
  expect(rowsOf(PHOTO, { ...START, roof: 'flat' }).some(({ field }) => field === 'roof_tiles')).toBe(false)
})

test('only painted walls take a colour from the photo', () => {
  const brick = { ...PHOTO, found: { ...PHOTO.found, wall_material: saw(0.9, 'brick', 'paint', 'stone') } }
  const spec = like(START, brick, 3)
  expect(spec.wall_material).toBe('brick')
  expect(spec.wall_colour).not.toBe('#F4F1EA')
  expect(wallColours(brick, spec)).toBe(null)
  const colours = wallColours(PHOTO, like(START, PHOTO, 3))
  expect(colours.slice(0, 4)).toEqual([['#F4F1EA', 'From the photo'], ['#E3D5BC', 'Second guess'], ['#F2EEE6', 'Third guess'], ['#EFE3CC', 'Cream']]) // yours is the third
  expect(new Set(colours.map(([hex]) => hex)).size).toBe(colours.length)
})

test('the chat tells in a few words what it used', () => {
  expect(inShort(PHOTO)).toEqual(['Style: spanish', 'Storeys: ground + 3', 'Roof: hip', 'Roof covering: slate', 'Balcony: full width'])
  expect(inShort({ ...PHOTO, chosen: { roof: 'flat', balcony: 'none' } })).toEqual(['Style: spanish', 'Storeys: ground + 3', 'Roof: flat', 'Balcony: none'])
})
