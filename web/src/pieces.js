// The house as pieces that are built one at a time. A piece is only built again when something in its key has changed,
// so a new wall colour in one bedroom doesn't rebuild the whole street.
import * as THREE from 'three'
import { buildDoors, buildRoom, styleOf } from './inside.js'
import { buildOutside } from './outside.js'
import { merge } from './parts.js'
import { dimension, label } from './picture.js'
import { buildAcross, buildStreet } from './street.js'
import { buildPlot, buildTerrace, buildYards } from './yards.js'

const together = (...groups) => merge(new THREE.Group().add(...groups))
const feet = (v) => {
  const inches = Math.round(v * 12)
  return `${Math.floor(inches / 12)}′${inches % 12 ? `${inches % 12}″` : ''}`
}
const short = (v) => `${+v.toFixed(1)} ft`

// Returns a list of { name, key, floor, stairs, build }. `build` gives the groups of a piece by the part they play.
export function piecesOf(layout, spec, m, look) {
  const { plot, floors, rooms, doors, openings, carport, yards, washing, geyser, water, ...above } = layout
  const { fittings, interior } = spec
  const cover = [spec.wall_material, spec.wall_material === 'paint' ? null : spec.wall_colour, spec.roof_tiles, fittings.stair_stone] // plain paint is changed on the spot
  const goesUp = (i) => i < floors.length - 1 || Boolean(layout.roof_terrace)
  const list = [
    {
      name: 'outside', key: [plot, floors, openings, above, washing, geyser, water, cover, spec.architecture, spec.entrance, spec.garage_door, spec.railing, spec.roof, spec.window_style, spec.facing, fittings.main_door, fittings.inner_door, fittings.stairs],
      build: () => ({ outside: together(buildOutside(layout, spec, m), buildTerrace(layout, spec, m)) }),
    },
    {
      name: 'yards', key: [plot, floors[0], openings.filter((o) => o.floor === 0), carport, yards, washing, geyser, water, cover, spec.boundary, spec.gate, spec.carport],
      build: () => ({ yards: together(buildPlot(layout, m), buildYards(layout, spec, m)) }),
    },
    { name: 'street', key: [plot.width, plot.depth], build: () => ({ street: together(buildStreet(layout, m)), across: together(buildAcross(layout, m)) }) },
    {
      name: 'sizes', key: [plot.width, plot.depth], build() {
        const { width, depth } = plot
        const lines = [
          dimension(new THREE.Vector3(0, 0.1, 1.4), new THREE.Vector3(width, 0.1, 1.4), short(width)), dimension(new THREE.Vector3(width + 2, 0.1, 0), new THREE.Vector3(width + 2, 0.1, -depth), short(depth)),
        ]
        return { dims: new THREE.Group().add(...lines.map(([line]) => line)), dimNames: new THREE.Group().add(...lines.map(([, name]) => name)) }
      },
    },
  ]
  for (const room of rooms) {
    const own = [styleOf(spec, room)]
    if (room.open_kitchen) own.push(interior.kitchen)
    if (room.dining || room.dining_corner) own.push(interior.dining)
    if (room.type === 'prayer') own.push(spec.facing)
    if (room.stairs) own.push(fittings)
    list.push({
      name: room.id, floor: room.floor, stairs: Boolean(room.stairs),
      key: [room, floors[room.floor], goesUp(room.floor), doors.filter((d) => d.rooms.includes(room.id)), openings.filter((o) => o.room === room.id), spec.architecture, own],
      build: () => buildRoom(room, layout, spec, m, look),
    })
  }
  floors.forEach((f, i) => {
    const here = rooms.filter((r) => r.floor === i)
    list.push({
      name: `doors ${i}`, floor: i, stairs: true, key: [f, doors.filter((d) => d.floor === i), here, spec.architecture, fittings.inner_door, fittings.stairs, fittings.stair_stone],
      build: () => buildDoors(layout, spec, m, i),
    }, {
      name: `names ${i}`, floor: i, key: [f, here], build() {
        const names = new THREE.Group()
        for (const r of here.filter((r) => !['passage', 'entrance'].includes(r.type))) {
          const name = label(r.type === 'bathroom' ? 'Bath' : r.name, 1.3, `${feet(r.width)} × ${feet(r.depth)}`)
          name.position.set(r.x + r.width / 2, f.y + 4, -(r.z + r.depth / 2))
          names.add(name)
        }
        return { names }
      },
    })
  })
  return list.map((piece) => ({ ...piece, key: JSON.stringify(piece.key) }))
}
