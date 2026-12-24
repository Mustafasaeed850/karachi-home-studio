// Ready-made designs. Each brings its own shape, architecture, front, roof, walls and yard, and keeps your plot and rooms.
import { nameOf } from './choices.js'
import { put } from './menu.js'
import { shapeName } from './shapes.js'

const design = (name, architecture, cuts, changes) => [name, {
  architecture, cuts, stepped: false, entrance: 'match', window_style: 'match', roof_terrace: !changes.roof || ['flat', 'domed'].includes(changes.roof), balcony: 'room', railing: 'match', garage_door: 'open', gate: 'bars', boundary: 'plain', front_yard: 'garden', ...changes,
}]

export const HOUSES = {
  house: {
    travertine: design('Travertine corner', 'modern', ['front_left'], { entrance: 'canopy', gate: 'slats' }),
    terraces: design('White terraces', 'minimal', [], { stepped: true, entrance: 'frame', railing: 'glass', gate: 'panels', garage_door: 'panel', front_yard: 'zen' }),
    butterfly: design('Butterfly wings', 'contemporary', ['front_middle'], { entrance: 'double_height', roof: 'butterfly', roof_tiles: 'metal', wall_material: 'wood_panel', gate: 'slats', railing: 'glass', garage_door: 'slats', boundary: 'stone' }),
    columns: design('Column villa', 'classic', ['front_left', 'front_right'], { entrance: 'portico', wall_colour: '#E6D2A8', railing: 'turned', gate: 'royal', garage_door: 'carriage', front_yard: 'fountain' }),
    mansard: design('Royal mansard', 'neoclassical', [], { entrance: 'double_height', roof: 'mansard', roof_tiles: 'slate', window_style: 'tall', railing: 'turned', balcony: 'full', gate: 'royal', garage_door: 'panel', boundary: 'railings', front_yard: 'fountain' }),
    bungalow: design('Garden bungalow', 'colonial', ['front_left'], { entrance: 'portico', roof: 'hip', roof_tiles: 'green', window_style: 'shutters', balcony: 'full', railing: 'bars', boundary: 'hedge', front_yard: 'lawn' }),
    patio: design('Spanish patio', 'spanish', ['front_right'], { entrance: 'arch', roof: 'gable', roof_tiles: 'clay', railing: 'bars', gate: 'wood', garage_door: 'wood', front_yard: 'palms' }),
    haveli: design('Mughal haveli', 'heritage', ['front_middle'], { entrance: 'arch', roof: 'domed', window_style: 'screen', railing: 'jali', gate: 'wood', garage_door: 'carriage', boundary: 'jali', front_yard: 'fountain' }),
    deco: design('Deco by the sea', 'art_deco', ['front_right'], { entrance: 'canopy', wall_colour: '#C5D6DF', balcony: 'full', railing: 'bars', front_yard: 'palms' }),
    brick: design('Brick and glass', 'brick', ['front_left'], { entrance: 'frame', roof: 'shed', roof_tiles: 'metal', window_style: 'grid', railing: 'glass', gate: 'slats', boundary: 'brick', garage_door: 'glass' }),
    loft: design('Barrel-roof loft', 'industrial', [], { entrance: 'double_height', roof: 'curved', roof_tiles: 'metal', window_style: 'grid', railing: 'cable', gate: 'laser', garage_door: 'glass', front_yard: 'zen' }),
    farmhouse: design('White farmhouse', 'farmhouse', ['front_left', 'front_right'], { entrance: 'pergola', roof: 'gable', roof_tiles: 'metal', railing: 'bars', gate: 'wood', garage_door: 'carriage', boundary: 'hedge', front_yard: 'flowers' }),
    tudor: design('Tudor gables', 'tudor', ['front_right'], { entrance: 'arch', roof: 'gable', roof_tiles: 'shingles', window_style: 'grid', gate: 'wood', garage_door: 'carriage', boundary: 'stone', front_yard: 'flowers' }),
    tropical: design('Tropical pavilion', 'tropical', ['front_middle', 'rear_middle'], { entrance: 'steps', roof: 'hip', roof_tiles: 'shingles', window_style: 'shutters', balcony: 'full', gate: 'wood', garage_door: 'slats', boundary: 'stone', front_yard: 'palms' }),
    gallery: design('Glass gallery', 'glass', ['front_left', 'rear_right'], { entrance: 'double_height', roof: 'butterfly', roof_tiles: 'metal', railing: 'cable', gate: 'panels', garage_door: 'glass', front_yard: 'zen' }),
    gizri: design('Old Karachi stone', 'colonial', ['front_middle'], { entrance: 'arch', wall_material: 'stone', wall_colour: '#E6D2A8', trim_colour: '#DCC393', roof: 'gable', roof_tiles: 'clay', window_style: 'shutters', balcony: 'full', railing: 'turned', gate: 'royal', boundary: 'stone', main_door: 'carved', door_colour: '#4A2C1A' }),
    court: design('Courtyard house', 'contemporary', ['middle_middle'], { entrance: 'steps', wall_material: 'concrete', wall_colour: '#BDB9B1', railing: 'solid', gate: 'laser', garage_door: 'slats', front_yard: 'zen' }),
    sea: design('Sea breeze', 'minimal', ['front_right'], { entrance: 'pergola', roof: 'shed', roof_tiles: 'metal', window_style: 'shutters', window_colour: '#2C6E73', door_colour: '#2C6E73', main_door: 'louvre', railing: 'cable', gate: 'slats', garage_door: 'panel', front_yard: 'palms' }),
    ledges: design('Stone ledges', 'modern', [], { stepped: true, entrance: 'steps', wall_material: 'gadap_stone', wall_colour: '#BDB9B1', trim_colour: '#4A5054', railing: 'cable', gate: 'panels', garage_door: 'wood', boundary: 'stone' }),
    gutka: design('Gutka brick court', 'brick', ['front_middle'], { entrance: 'arch', wall_material: 'gutka_brick', roof: 'domed', window_style: 'screen', main_door: 'jali', door_colour: '#4A2C1A', railing: 'jali', gate: 'wood', boundary: 'brick', garage_door: 'carriage', front_yard: 'fountain' }),
    black: design('Black frame', 'contemporary', [], { entrance: 'frame', wall_material: 'metal', wall_colour: '#2F3437', trim_colour: '#23282B', window_style: 'tall', railing: 'glass', balcony: 'full', gate: 'panels', garage_door: 'panel', boundary: 'plain', front_yard: 'zen' }),
    louvres: design('Louvred Z', 'modern', ['front_right', 'rear_left'], { entrance: 'double_height', wall_material: 'louvres', roof: 'curved', roof_tiles: 'metal', railing: 'cable', gate: 'laser', garage_door: 'slats', front_yard: 'lawn' }),
    rose: design('Terracotta villa', 'spanish', ['front_left', 'front_right'], { entrance: 'portico', wall_colour: '#C98F6B', trim_colour: '#F7F2E7', roof: 'hip', roof_tiles: 'clay', window_style: 'tall', balcony: 'full', railing: 'turned', gate: 'royal', garage_door: 'wood', boundary: 'stone', front_yard: 'flowers' }),
    chalet: design('Slate chalet', 'classic', ['front_right'], { entrance: 'frame', wall_material: 'rock_wall', wall_colour: '#E8C9BC', roof: 'mansard', roof_tiles: 'slate', window_style: 'shutters', railing: 'bars', gate: 'bars', boundary: 'railings', garage_door: 'carriage', front_yard: 'flowers' }),
  },
  commercial: {
    tower: design('Glass tower', 'glass', [], { entrance: 'double_height', roof: 'flat', railing: 'cable' }),
    plaza: design('Travertine plaza', 'modern', ['front_middle'], { entrance: 'canopy' }),
    arcade: design('Mughal arcade', 'heritage', [], { entrance: 'arch', roof: 'domed', window_style: 'screen', railing: 'jali' }),
    corner: design('Deco corner', 'art_deco', ['front_right'], { entrance: 'canopy', wall_colour: '#E8C9BC' }),
    steps: design('Stepped offices', 'contemporary', [], { stepped: true, entrance: 'frame', wall_material: 'louvres', railing: 'glass' }),
    mill: design('Brick mill', 'brick', ['front_left'], { entrance: 'arch', roof: 'curved', roof_tiles: 'metal', window_style: 'grid' }),
    bank: design('Column house', 'neoclassical', [], { entrance: 'portico', roof: 'mansard', roof_tiles: 'slate', window_style: 'tall', railing: 'turned' }),
    studio: design('Concrete studios', 'industrial', ['front_left'], { entrance: 'double_height', roof: 'shed', roof_tiles: 'metal', window_style: 'grid', railing: 'cable' }),
    stone: design('Old Karachi block', 'colonial', [], { entrance: 'arch', wall_material: 'stone', wall_colour: '#E6D2A8', trim_colour: '#DCC393', roof: 'hip', roof_tiles: 'clay', window_style: 'shutters' }),
    white: design('White screens', 'minimal', ['front_middle'], { entrance: 'steps', window_style: 'screen', roof: 'butterfly', roof_tiles: 'metal' }),
  },
}

// Someone without a front yard keeps it that way.
export const withHouse = (spec, id) => {
  const { front_yard, ...changes } = HOUSES[spec.use][id][1]
  return put(spec, spec.front_yard === 'none' ? changes : { ...changes, front_yard })
}
export const houseNote = (id, use) => {
  const { cuts, stepped, roof = 'flat' } = HOUSES[use][id][1]
  const shape = stepped && !cuts.length ? 'Stepped back' : shapeName(cuts)
  return `${shape}, ${{ flat: 'flat roof', domed: 'domes', shed: 'sloping roof' }[roof] ?? `${nameOf('roof', roof).toLowerCase()} roof`}`
}
// The one you have now, while nothing in it has changed
export const houseOf = (spec) => Object.keys(HOUSES[spec.use]).find((id) => {
  const next = withHouse(spec, id)
  return Object.keys(HOUSES[spec.use][id][1]).every((field) => JSON.stringify(field in next.fittings ? next.fittings[field] : next[field]) === JSON.stringify(field in spec.fittings ? spec.fittings[field] : spec[field]))
})
