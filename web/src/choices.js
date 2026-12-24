// Every design you can choose, the design you start with, and sets of choices that go well together

// ---- names ----
// [value, name, a few words when the name doesn't say enough]

export const STONE_GROUPS = [
  ['Marble', [
    ['ziarat_white', 'Ziarat White', 'Balochistan'], ['carrara', 'Carrara', 'Italy'], ['sunny_white', 'Sunny White', 'Pakistan'], ['sunny_grey', 'Sunny Grey', 'Pakistan'], ['ziarat_grey', 'Ziarat Grey', 'Balochistan'],
    ['badal_grey', 'Badal Grey', 'Cloudy grey'], ['botticina', 'Botticina', 'Cream'], ['tavera', 'Tavera', 'Beige and brown'], ['verona', 'Verona', 'Warm beige'], ['zebrano', 'Zebrano', 'Striped'], ['indus_gold', 'Indus Gold', 'Golden'],
    ['tropical', 'Tropical', 'Grey and gold'], ['red_white', 'Red & White', 'Veined red'], ['green_marble', 'Green', 'Deep green'], ['black_white', 'Black & White', 'Bold veins'], ['black_gold', 'Black & Gold', 'Balochistan'], ['jet_black', 'Jet Black', 'Solid black'],
  ]],
  ['Onyx', [['honey_onyx', 'Honey Onyx', 'Glows with light behind it'], ['green_onyx', 'Green Onyx', 'Balochistan'], ['white_onyx', 'White Onyx', 'Milky']]],
  ['Granite', [['black_granite', 'Black Granite', 'Hard and dark'], ['nagar_grey', 'Nagar Grey', 'Nagarparkar'], ['nagar_pink', 'Nagar Pink', 'Nagarparkar'], ['red_granite', 'Red Granite', 'Deep red'], ['swat_white', 'Swat White', 'Speckled white']]],
  ['Other stone', [['travertine', 'Travertine', 'Soft, with small holes'], ['gadap_stone', 'Gadap Stone', 'From near Karachi'], ['slate', 'Slate', 'Rough and dark']]],
]
export const FLOOR_GROUPS = [
  ['Tiles', [
    ['porcelain', 'Porcelain', 'Large and light'], ['porcelain_grey', 'Grey porcelain', 'Large and grey'], ['ceramic', 'Ceramic', 'Glossy'], ['checker', 'Checkerboard', 'Black and white'], ['hexagon', 'Hexagons', 'Six sides'], ['cement_tiles', 'Cement tiles', 'Patterned'],
    ['mosaic', 'Karachi mosaic', 'Small pieces'], ['terracotta', 'Terracotta', 'Baked clay'], ['brick', 'Brick', 'Laid flat'],
  ]],
  ['Wood', [
    ['wood', 'Oak planks'], ['walnut', 'Walnut planks'], ['grey_wood', 'Grey planks'], ['herringbone', 'Herringbone'], ['chevron', 'Chevron'], ['parquet', 'Parquet squares'], ['laminate', 'Laminate', 'Looks like wood'], ['vinyl', 'Vinyl', 'Safe with water'],
  ]],
  ['Poured and soft', [
    ['terrazzo', 'Terrazzo', 'White cement chips'], ['chips_green', 'Green chips', 'Old Karachi floor'], ['chips_red', 'Red chips', 'Old Karachi floor'], ['concrete', 'Polished concrete'], ['epoxy', 'Epoxy', 'Shiny and seamless'], ['carpet', 'Carpet', 'Wall to wall'],
  ]],
  ...STONE_GROUPS,
]
export const WALL_GROUPS = [
  ['Paint and plaster', [['paint', 'Plain paint'], ['plaster', 'Rough plaster', 'Trowel marks'], ['moulding', 'Mouldings', 'Raised frames'], ['fluted', 'Fluted', 'Rounded grooves'], ['concrete', 'Concrete']]],
  ['Wallpaper', [['stripes', 'Stripes'], ['damask', 'Damask'], ['floral', 'Flowers'], ['geometric', 'Geometric'], ['leaves', 'Leaves'], ['stars', 'Stars'], ['clouds', 'Clouds'], ['palms', 'Palms'], ['deco', 'Art Deco'], ['checks', 'Checks'], ['dots', 'Dots']]],
  ['Panels and tiles', [['marble', 'Stone slabs', 'Uses this room’s stone'], ['tiles', 'Tiles'], ['brick', 'Red brick'], ['white_brick', 'White brick'], ['stone', 'Split stone'], ['wood_panel', 'Wood panels'], ['slats', 'Wood slats']]],
]

const DOORS = [['panel', 'Panelled'], ['flush', 'Flush', 'Flat and plain'], ['glass', 'Glass'], ['louvre', 'Louvred'], ['carved', 'Carved', 'Chiniot style'], ['grooved', 'Grooved'], ['french', 'French', 'Two halves'], ['jali', 'Jali', 'Pierced screen']]
const YARD = [['garden', 'Garden'], ['lawn', 'Lawn'], ['flowers', 'Flower beds']]
export const OPTIONS = {
  architecture: [
    ['modern', 'Modern'], ['minimal', 'Minimal'], ['contemporary', 'Contemporary'], ['classic', 'Classic'], ['neoclassical', 'Neoclassical'], ['colonial', 'Colonial bungalow'], ['spanish', 'Spanish'], ['heritage', 'Mughal heritage'], ['art_deco', 'Art Deco'],
    ['brick', 'Exposed brick'], ['industrial', 'Industrial'], ['farmhouse', 'Farmhouse'], ['tudor', 'Tudor'], ['tropical', 'Tropical'], ['glass', 'Glass and steel'],
  ],
  entrance: [['match', 'Same as the style'], ['canopy', 'Flat canopy'], ['portico', 'Portico', 'With columns'], ['arch', 'Arch'], ['double_height', 'Double height'], ['frame', 'Framed'], ['pergola', 'Pergola'], ['steps', 'Steps and planters']],
  wall_material: [
    ['paint', 'Paint'], ['texture', 'Graphy texture'], ['rock_wall', 'Rockwall texture'], ['stone', 'Gizri stone'], ['gadap_stone', 'Gadap stone'], ['travertine', 'Travertine'], ['brick', 'Red brick'], ['gutka_brick', 'Gutka brick', 'Thin old bricks'], ['wood_panel', 'Wood panels'],
    ['louvres', 'Louvres'], ['concrete', 'Bare concrete'], ['metal', 'Metal panels'], ['tiles', 'Large tiles'],
  ],
  window_style: [['match', 'Same as the style'], ['plain', 'Plain'], ['grid', 'Small panes'], ['tall', 'Tall'], ['shutters', 'Shutters'], ['screen', 'Jali screen']],
  roof: [['flat', 'Flat'], ['domed', 'Domes'], ['gable', 'Gable'], ['hip', 'Hip'], ['shed', 'Single slope'], ['butterfly', 'Butterfly'], ['curved', 'Curved'], ['mansard', 'Mansard']],
  roof_tiles: [['clay', 'Clay'], ['slate', 'Slate'], ['green', 'Green glazed'], ['metal', 'Metal sheets'], ['shingles', 'Shingles']],
  railing: [['match', 'Same as the style'], ['glass', 'Glass'], ['bars', 'Iron bars'], ['turned', 'Balusters'], ['jali', 'Jali'], ['cable', 'Steel cables'], ['solid', 'Solid wall']],
  garage_door: [['open', 'No door'], ['panel', 'Panels'], ['slats', 'Slats'], ['glass', 'Glass'], ['wood', 'Wood'], ['carriage', 'Carriage doors']],
  carport: [['none', 'No canopy'], ['steel', 'Steel sheets'], ['fabric', 'Shade sails'], ['wood', 'Wooden beams'], ['glass', 'Glass'], ['curved', 'Curved']],
  gate: [['bars', 'Bars'], ['panels', 'Solid panels'], ['slats', 'Slats'], ['wood', 'Wood'], ['laser', 'Laser-cut'], ['royal', 'Royal']],
  boundary: [['plain', 'Plaster'], ['stone', 'Stone'], ['brick', 'Brick'], ['jali', 'Jali'], ['railings', 'Railings'], ['hedge', 'Hedge']],
  front_yard: [...YARD, ['zen', 'Zen garden'], ['fountain', 'Fountain'], ['palms', 'Palms'], ['paved', 'Paved'], ['none', 'No yard']],
  back_yard: [...YARD, ['vegetables', 'Vegetable beds'], ['patio', 'Patio'], ['barbecue', 'Barbecue'], ['play', 'Play area'], ['pool', 'Pool'], ['paved', 'Paved'], ['none', 'No yard']],
  finish: [['standard', 'Standard'], ['premium', 'Premium'], ['luxury', 'Luxury']],
  foundation_cement: [['src', 'Sulphate-resistant', 'Suits Karachi’s salty soil'], ['blended', 'Blended', 'With fly ash or slag, also resists salts'], ['opc', 'Ordinary', 'Only for soil without salts']],
  structure_cement: [['opc', 'Ordinary', 'What most builders use'], ['blended', 'Blended', 'A little cheaper, hardens slower']],
  tile_cement: [['white', 'White', 'Won’t show through marble or light grout'], ['opc', 'Ordinary', 'Cheaper, can stain white marble']],
  walls: [['solid_block', 'Solid concrete blocks', 'Usual in Karachi'], ['hollow_block', 'Hollow concrete blocks', 'Lighter, cheaper'], ['brick', 'Burnt bricks', 'Cost more here'], ['aac', 'AAC blocks', 'Very light, keep heat out']],
  balcony: [['none', 'None'], ['room', 'One room wide'], ['full', 'Full width']],
  main_door: DOORS, inner_door: DOORS,
  stairs: [['u_turn', 'U-turn', 'With a landing'], ['winder', 'Winder', 'Steps around the turn'], ['spiral', 'Spiral'], ['curved', 'Curved']],
  stair_material: [['marble', 'Marble'], ['wood', 'Wood'], ['floating', 'Floating'], ['iron', 'Iron'], ['concrete', 'Concrete'], ['glass', 'Glass']],
  stair_rail: [['glass', 'Glass'], ['bars', 'Iron bars'], ['turned', 'Balusters'], ['cable', 'Steel cables'], ['jali', 'Jali'], ['wood', 'Wooden bars']],

  ceiling: [
    ['plain', 'Plain'], ['cove', 'Cove', 'Curved plaster edge'], ['tray', 'Tray', 'Raised middle'], ['island', 'Floating panel'], ['layered', 'Layered', 'Three steps'], ['split', 'Split levels'], ['round', 'Round domes'], ['oval', 'Oval'], ['waves', 'Waves'],
    ['petals', 'Petals'], ['hexagons', 'Hexagons'], ['medallion', 'Medallion', 'Classic plaster rose'], ['coffered', 'Coffered', 'Deep squares'], ['beams', 'Wooden beams'], ['wood', 'Wood slats'], ['jali', 'Jali panels'], ['lines', 'Light lines'], ['stars', 'Starry sky'],
  ],
  fan: [['classic', 'Classic'], ['slim', 'Slim'], ['wooden', 'Wooden'], ['royal', 'Royal', 'With lamps'], ['crystal', 'Crystal'], ['caged', 'Caged'], ['ring', 'Light ring'], ['palm', 'Palm leaf'], ['none', 'No fan']],
  curtains: [['drapes', 'Drapes'], ['sheer', 'Sheer'], ['roman', 'Roman'], ['blinds', 'Blinds'], ['shutters', 'Shutters'], ['none', 'None']],
  sofa: [['modern', 'Modern'], ['corner', 'Corner'], ['chesterfield', 'Chesterfield', 'Buttoned leather'], ['carved', 'Carved wood', 'Chiniot style'], ['majlis', 'Majlis', 'Low floor seats']],
  tv_wall: [['panel', 'Stone and slats'], ['marble', 'Marble slabs'], ['slats', 'Wood slats'], ['shelves', 'Bookshelves'], ['arch', 'Arched niche']],
  table: [['wood', 'Wood'], ['glass', 'Glass'], ['marble', 'Marble'], ['round', 'Round'], ['oval', 'Oval'], ['bench', 'With benches']],
  bed: [['upholstered', 'Padded panels'], ['tufted', 'Buttoned'], ['wooden', 'Carved wood', 'Chiniot style'], ['platform', 'Low platform'], ['canopy', 'Four-poster'], ['arched', 'Shell'], ['bunk', 'Bunk beds'], ['car', 'Racing car'], ['house', 'Little house']],
  wardrobe: [['hinged', 'Hinged doors'], ['sliding', 'Sliding doors'], ['mirror', 'Mirrored'], ['open', 'Open']],
  layout: [['l_shape', 'L-shape'], ['one_wall', 'One wall'], ['galley', 'Two sides'], ['u_shape', 'U-shape'], ['island', 'With island'], ['peninsula', 'Breakfast bar']],
  cabinets: [['flat', 'Flat'], ['shaker', 'Shaker'], ['glass', 'Glass uppers'], ['two_tone', 'Two colours'], ['raised', 'Raised panels'], ['louvre', 'Louvred'], ['beadboard', 'Beadboard'], ['gloss', 'High gloss']],
  backsplash: [['tiles', 'Small tiles'], ['slab', 'Stone slab'], ['mosaic', 'Mosaic'], ['moroccan', 'Fish scales'], ['glass', 'Coloured glass'], ['brick', 'White brick']],
  oven: [['built_in', 'Built in', 'At eye level'], ['range', 'Range cooker', 'Six burners'], ['black', 'Black glass', 'Induction'], ['retro', 'Retro']],
  hood: [['chimney', 'Chimney'], ['angled', 'Angled glass'], ['curved', 'Curved glass'], ['hidden', 'Hidden']],
  shape: [['rectangle', 'Rectangle'], ['l_shape', 'L-shape'], ['angled', 'Cut corner'], ['curved', 'Round corner']],
  shower: [['glass', 'Glass box'], ['rain', 'Rain shower'], ['open', 'Open', 'With bucket and stool'], ['round', 'Round corner'], ['none', 'No shower']],
  tub: [['none', 'No tub'], ['built_in', 'Built in'], ['freestanding', 'Freestanding'], ['corner', 'Corner'], ['clawfoot', 'Clawfoot'], ['jacuzzi', 'Jacuzzi']],
  toilet: [['western', 'Western'], ['wall_hung', 'Wall hung'], ['smart', 'Smart', 'Heated, with buttons'], ['squat', 'Squat']],
  vanity: [['cabinet', 'Cabinet'], ['floating', 'Floating'], ['bowl', 'Bowl'], ['double', 'Two basins'], ['pedestal', 'Pedestal']],
  mirror: [['rectangle', 'Rectangle'], ['round', 'Round'], ['arch', 'Arch'], ['led', 'With lights']],
  closet: [['none', 'No closet'], ['wardrobe', 'Wardrobe'], ['walk_in', 'Walk-in', 'With its own space']],
}
export const nameOf = (key, value) => {
  const lists = key === 'floor' ? FLOOR_GROUPS : key === 'wall_finish' ? WALL_GROUPS : key === 'stone' || key === 'stair_stone' ? STONE_GROUPS : [['', OPTIONS[key]]]
  return lists.flatMap(([, list]) => list).find(([v]) => v === value)?.[1] ?? value
}

// ---- rooms ----

const SEATS = ['sofa']
export const ROOM_KINDS = {
  lounge: ['Lounge', ['sofa', 'tv_wall']], drawing: ['Drawing room', SEATS], dining: ['Dining room', ['table']], bedroom: ['Bedrooms', ['bed', 'wardrobe']], guest: ['Guest room', ['bed', 'wardrobe']], girls: ['Girls’ room', ['bed', 'wardrobe']],
  boys: ['Boys’ room', ['bed', 'wardrobe']], library: ['Library', []], prayer: ['Prayer room', []], gym: ['Gym', []], cinema: ['Cinema', []], playroom: ['Playroom', []],
  kitchen: ['Kitchen', ['layout', 'cabinets', 'backsplash', 'oven', 'hood']], bathroom: ['Bathrooms', ['shape', 'shower', 'tub', 'toilet', 'vanity', 'mirror', 'closet']], porch: ['Car porch', []], shop: ['Shops', []], office: ['Offices', []], lobby: ['Lobby', []],
}
const COMMON = ['wall', 'wall_finish', 'floor', 'stone', 'ceiling', 'accent', 'fan', 'fan_colour', 'curtains']

// A look for every kind of room: what they share, then what is different in some of them
const theme = (all, kinds) => Object.fromEntries(Object.entries(ROOM_KINDS).map(([kind, [, more]]) => {
  const look = { ...all, ...kinds[kind] }
  return [kind, Object.fromEntries([...COMMON, ...more].map((key) => [key, look[key]]))]
}))

export const THEMES = {
  modern: ['Modern', theme({
    wall: '#EFEBE3', wall_finish: 'paint', floor: 'ziarat_white', stone: 'carrara', ceiling: 'tray', accent: '#0F5C62', fan: 'slim', fan_colour: '#2B2F31', curtains: 'drapes', sofa: 'modern', tv_wall: 'panel', table: 'wood', bed: 'upholstered', wardrobe: 'sliding',
    layout: 'island', cabinets: 'flat', backsplash: 'slab', oven: 'built_in', hood: 'angled', shape: 'rectangle', shower: 'glass', tub: 'freestanding', toilet: 'wall_hung', vanity: 'floating', mirror: 'led', closet: 'wardrobe',
  }, {
    drawing: { wall: '#DDE3DF', wall_finish: 'moulding', floor: 'botticina', ceiling: 'island', accent: '#B4532F', fan: 'none' }, dining: { wall: '#EFE7DA', floor: 'herringbone', ceiling: 'lines', accent: '#3F5A4C', fan: 'none' },
    bedroom: { wall: '#DDE2DC', floor: 'wood', ceiling: 'island', accent: '#B4532F', fan_colour: '#F4F1EA' }, guest: { wall: '#EFE6D6', wall_finish: 'leaves', floor: 'wood', accent: '#3F5A4C', fan: 'wooden', fan_colour: '#3A3029' },
    girls: { wall: '#F3DCD8', wall_finish: 'floral', floor: 'wood', ceiling: 'petals', accent: '#C25B7C', fan_colour: '#F7F2EC', bed: 'canopy', wardrobe: 'hinged' }, boys: { wall: '#CFE0EC', wall_finish: 'stars', floor: 'wood', ceiling: 'stars', accent: '#1F5E9A', fan_colour: '#24506F', bed: 'car', wardrobe: 'hinged' },
    library: { wall: '#34493F', wall_finish: 'moulding', floor: 'herringbone', ceiling: 'coffered', accent: '#8A3F2B', fan: 'royal', fan_colour: '#5C4030' }, prayer: { wall: '#EFE9DC', wall_finish: 'fluted', floor: 'carpet', ceiling: 'jali', accent: '#24605A', curtains: 'sheer' },
    gym: { wall: '#DDE0E0', wall_finish: 'concrete', floor: 'vinyl', ceiling: 'lines', accent: '#C2502E', fan: 'caged', curtains: 'blinds' }, cinema: { wall: '#2B2F3A', floor: 'carpet', ceiling: 'stars', accent: '#7A2E2E', fan: 'none' },
    playroom: { wall: '#FBF1DA', wall_finish: 'clouds', floor: 'vinyl', ceiling: 'waves', accent: '#4E8FA8', fan_colour: '#F7F2EC', curtains: 'roman' }, kitchen: { wall: '#F4F1EA', floor: 'porcelain', ceiling: 'lines', accent: '#3F5A4C', fan: 'none', curtains: 'none' },
    bathroom: { wall: '#EDF1EF', wall_finish: 'tiles', floor: 'sunny_grey', stone: 'badal_grey', ceiling: 'plain', accent: '#8A5F3C', fan: 'none', curtains: 'none' }, porch: { floor: 'gadap_stone', ceiling: 'plain', fan: 'none' },
    shop: { wall: '#F4F1EA', floor: 'porcelain', ceiling: 'lines', accent: '#C2307A', curtains: 'none' }, office: { wall: '#EDEFEF', floor: 'carpet', ceiling: 'coffered', accent: '#1F4E79', curtains: 'blinds' }, lobby: { wall: '#E9E2D4', wall_finish: 'marble', stone: 'botticina', ceiling: 'wood', fan: 'none' },
  })],
  classic: ['Classic', theme({
    wall: '#EFE6D3', wall_finish: 'moulding', floor: 'botticina', stone: 'verona', ceiling: 'medallion', accent: '#6B2F3A', fan: 'royal', fan_colour: '#4A3020', curtains: 'drapes', sofa: 'chesterfield', tv_wall: 'shelves', table: 'oval', bed: 'tufted', wardrobe: 'mirror',
    layout: 'l_shape', cabinets: 'raised', backsplash: 'tiles', oven: 'range', hood: 'curved', shape: 'rectangle', shower: 'glass', tub: 'clawfoot', toilet: 'western', vanity: 'cabinet', mirror: 'arch', closet: 'wardrobe',
  }, {
    drawing: { sofa: 'carved', wall: '#E9DEC6', ceiling: 'cove', fan: 'none', accent: '#7A2E3A' }, dining: { wall: '#DCD3BC', ceiling: 'coffered', accent: '#3F4F3C', fan: 'none' }, bedroom: { wall: '#E7DCD0', floor: 'herringbone', ceiling: 'cove', accent: '#5B3A57' },
    guest: { wall: '#EBE2CF', wall_finish: 'damask', floor: 'herringbone', ceiling: 'cove', accent: '#8A6A34', bed: 'wooden' }, girls: { wall: '#F4E1DE', wall_finish: 'damask', floor: 'parquet', ceiling: 'cove', accent: '#B8697D', bed: 'canopy', wardrobe: 'mirror' },
    boys: { wall: '#D6DEE6', wall_finish: 'checks', floor: 'parquet', ceiling: 'coffered', accent: '#2B3A5C', bed: 'bunk', wardrobe: 'hinged' }, library: { wall: '#3A2A22', wall_finish: 'wood_panel', floor: 'parquet', ceiling: 'coffered', accent: '#6B2F3A' }, prayer: { wall_finish: 'moulding', floor: 'carpet', accent: '#24605A' },
    gym: { wall_finish: 'paint', floor: 'laminate', ceiling: 'cove', fan: 'classic' }, cinema: { wall: '#3A1E22', wall_finish: 'damask', floor: 'carpet', ceiling: 'coffered', accent: '#7A2E2E', fan: 'none' }, playroom: { wall: '#F6EBD2', wall_finish: 'stripes', floor: 'laminate', ceiling: 'cove', accent: '#C98F4A', fan: 'classic' },
    kitchen: { wall: '#F3ECDB', wall_finish: 'paint', floor: 'checker', stone: 'black_gold', ceiling: 'cove', accent: '#EDE4D0', fan: 'none', curtains: 'none' }, bathroom: { wall: '#F1EBDD', wall_finish: 'marble', floor: 'checker', stone: 'botticina', ceiling: 'cove', accent: '#4A2C1A', fan: 'none', curtains: 'none' },
    porch: { wall_finish: 'paint', floor: 'gadap_stone', ceiling: 'plain', fan: 'none' }, shop: { wall_finish: 'paint', ceiling: 'cove', curtains: 'none' }, office: { wall_finish: 'wood_panel', floor: 'carpet', ceiling: 'coffered', accent: '#2B3A5C', curtains: 'roman' }, lobby: { fan: 'none', wall_finish: 'marble' },
  })],
  minimal: ['Minimal', theme({
    wall: '#F6F5F1', wall_finish: 'paint', floor: 'porcelain', stone: 'sunny_white', ceiling: 'plain', accent: '#A79B8B', fan: 'slim', fan_colour: '#F4F1EA', curtains: 'sheer', sofa: 'modern', tv_wall: 'marble', table: 'round', bed: 'platform', wardrobe: 'hinged',
    layout: 'one_wall', cabinets: 'gloss', backsplash: 'slab', oven: 'black', hood: 'hidden', shape: 'rectangle', shower: 'rain', tub: 'none', toilet: 'wall_hung', vanity: 'floating', mirror: 'round', closet: 'none',
  }, {
    drawing: { ceiling: 'lines', fan: 'none' }, dining: { ceiling: 'lines', fan: 'none' }, bedroom: { floor: 'laminate', ceiling: 'split' }, guest: { floor: 'laminate' }, girls: { floor: 'laminate', wall: '#F6ECEA', accent: '#D9A3A6', bed: 'house' }, boys: { floor: 'laminate', wall: '#EAF0F3', accent: '#7E9DB3', bed: 'house' },
    library: { floor: 'laminate' }, prayer: { floor: 'carpet', accent: '#8FA08C' }, gym: { floor: 'vinyl', ceiling: 'lines' }, cinema: { wall: '#3A3D42', floor: 'carpet', ceiling: 'lines', fan: 'none' }, playroom: { floor: 'vinyl', accent: '#8DB1A8' },
    kitchen: { accent: '#EDEAE3', ceiling: 'lines', fan: 'none', curtains: 'none' }, bathroom: { floor: 'porcelain_grey', wall_finish: 'tiles', accent: '#C9BFAF', fan: 'none', curtains: 'none' }, porch: { floor: 'concrete', fan: 'none' }, shop: { curtains: 'none' }, office: { curtains: 'blinds' }, lobby: { fan: 'none' },
  })],
  coastal: ['Coastal', theme({
    wall: '#EAF1F0', wall_finish: 'paint', floor: 'grey_wood', stone: 'swat_white', ceiling: 'beams', accent: '#3E8395', fan: 'palm', fan_colour: '#8A6A48', curtains: 'shutters', sofa: 'corner', tv_wall: 'arch', table: 'bench', bed: 'canopy', wardrobe: 'open',
    layout: 'peninsula', cabinets: 'beadboard', backsplash: 'moroccan', oven: 'retro', hood: 'curved', shape: 'curved', shower: 'round', tub: 'built_in', toilet: 'western', vanity: 'bowl', mirror: 'round', closet: 'none',
  }, {
    drawing: { wall_finish: 'palms', ceiling: 'wood', fan: 'none' }, dining: { ceiling: 'waves', fan: 'none' }, bedroom: { ceiling: 'waves', wall: '#E3EDEC' }, guest: { wall_finish: 'stripes', accent: '#C98F6B' }, girls: { wall: '#F6E7DE', wall_finish: 'leaves', accent: '#E0876F', ceiling: 'waves' },
    boys: { wall: '#D9E8EE', wall_finish: 'stripes', accent: '#2C5F7C', bed: 'bunk' }, library: { wall: '#DCE7E4' }, prayer: { floor: 'carpet', ceiling: 'waves', curtains: 'sheer' }, gym: { floor: 'vinyl', ceiling: 'lines', fan: 'caged' }, cinema: { wall: '#1F3A48', floor: 'carpet', ceiling: 'waves', fan: 'none' },
    playroom: { wall_finish: 'clouds', floor: 'vinyl', ceiling: 'waves' }, kitchen: { floor: 'cement_tiles', ceiling: 'lines', accent: '#7FA9AE', fan: 'none', curtains: 'none' }, bathroom: { wall_finish: 'tiles', floor: 'hexagon', ceiling: 'plain', accent: '#3E8395', fan: 'none', curtains: 'none' },
    porch: { floor: 'gadap_stone', ceiling: 'plain', fan: 'none' }, shop: { curtains: 'none', ceiling: 'lines' }, office: { ceiling: 'lines' }, lobby: { floor: 'travertine', ceiling: 'waves', fan: 'none' },
  })],
  heritage: ['Heritage', theme({
    wall: '#EADFC8', wall_finish: 'plaster', floor: 'chips_red', stone: 'gadap_stone', ceiling: 'beams', accent: '#8C3B2A', fan: 'classic', fan_colour: '#4A3020', curtains: 'roman', sofa: 'carved', tv_wall: 'arch', table: 'wood', bed: 'wooden', wardrobe: 'hinged',
    layout: 'u_shape', cabinets: 'louvre', backsplash: 'mosaic', oven: 'range', hood: 'chimney', shape: 'angled', shower: 'open', tub: 'none', toilet: 'squat', vanity: 'pedestal', mirror: 'arch', closet: 'none',
  }, {
    drawing: { sofa: 'majlis', floor: 'cement_tiles', ceiling: 'jali', accent: '#24605A', fan: 'none' }, dining: { floor: 'terracotta', fan: 'none' }, bedroom: { floor: 'mosaic', accent: '#2F4470' }, guest: { floor: 'mosaic', accent: '#8A6A34' }, girls: { wall: '#F0D9CE', wall_finish: 'floral', floor: 'mosaic', accent: '#B4532F', bed: 'canopy' },
    boys: { wall: '#D9DEDA', wall_finish: 'checks', floor: 'mosaic', accent: '#24605A', bed: 'bunk' }, library: { wall_finish: 'wood_panel', floor: 'chips_green' }, prayer: { floor: 'carpet', ceiling: 'jali', accent: '#24605A' }, gym: { floor: 'terracotta' }, cinema: { wall: '#4A2A22', floor: 'carpet', ceiling: 'jali', fan: 'none' }, playroom: { floor: 'mosaic', wall_finish: 'dots' },
    kitchen: { wall_finish: 'plaster', floor: 'terracotta', ceiling: 'plain', accent: '#5E7A5B', fan: 'none', curtains: 'none' }, bathroom: { wall_finish: 'tiles', wall: '#E6EDE4', floor: 'mosaic', ceiling: 'plain', accent: '#5E7A5B', fan: 'none', curtains: 'none' }, porch: { floor: 'brick', ceiling: 'plain', fan: 'none' },
    shop: { curtains: 'none', ceiling: 'plain' }, office: { ceiling: 'plain' }, lobby: { floor: 'cement_tiles', ceiling: 'jali', fan: 'none' },
  })],
  royal: ['Royal', theme({
    wall: '#F3E9D2', wall_finish: 'damask', floor: 'carrara', stone: 'black_gold', ceiling: 'oval', accent: '#8C6B2A', fan: 'crystal', fan_colour: '#B08D57', curtains: 'drapes', sofa: 'carved', tv_wall: 'marble', table: 'marble', bed: 'arched', wardrobe: 'mirror',
    layout: 'island', cabinets: 'raised', backsplash: 'slab', oven: 'range', hood: 'chimney', shape: 'curved', shower: 'glass', tub: 'jacuzzi', toilet: 'smart', vanity: 'double', mirror: 'arch', closet: 'walk_in',
  }, {
    drawing: { wall: '#5A2432', ceiling: 'round', accent: '#6B2F3A', fan: 'none' }, dining: { ceiling: 'coffered', accent: '#24406B', fan: 'none' }, bedroom: { floor: 'parquet', accent: '#6B2F55' }, guest: { floor: 'parquet', accent: '#24605A' }, girls: { wall: '#F6E1E8', floor: 'parquet', ceiling: 'petals', accent: '#C25B7C', bed: 'canopy' },
    boys: { wall: '#D8E0EE', wall_finish: 'stripes', floor: 'parquet', ceiling: 'round', accent: '#24406B', bed: 'tufted' }, library: { wall: '#3B2418', wall_finish: 'wood_panel', floor: 'parquet', ceiling: 'coffered', fan: 'royal' }, prayer: { wall_finish: 'moulding', floor: 'carpet', ceiling: 'jali', accent: '#24605A' },
    gym: { wall_finish: 'moulding', floor: 'laminate', fan: 'classic' }, cinema: { wall: '#2B1420', floor: 'carpet', ceiling: 'stars', accent: '#7A1F2E', fan: 'none' }, playroom: { wall_finish: 'stars', floor: 'laminate', ceiling: 'round' }, kitchen: { wall_finish: 'paint', floor: 'sunny_white', ceiling: 'tray', accent: '#F0E8D8', fan: 'none', curtains: 'none' },
    bathroom: { wall_finish: 'marble', stone: 'white_onyx', floor: 'zebrano', ceiling: 'round', accent: '#2B2320', fan: 'none', curtains: 'none' }, porch: { wall_finish: 'paint', floor: 'gadap_stone', ceiling: 'plain', fan: 'none' }, shop: { wall_finish: 'marble', stone: 'botticina', curtains: 'none' },
    office: { wall: '#4A3426', wall_finish: 'wood_panel', floor: 'carpet', ceiling: 'coffered' }, lobby: { wall_finish: 'marble', stone: 'honey_onyx', floor: 'verona', ceiling: 'round', fan: 'none' },
  })],
  nordic: ['Nordic', theme({
    wall: '#F5F3EE', wall_finish: 'paint', floor: 'chevron', stone: 'carrara', ceiling: 'lines', accent: '#8FA3A0', fan: 'wooden', fan_colour: '#C9A77C', curtains: 'sheer', sofa: 'corner', tv_wall: 'slats', table: 'round', bed: 'platform', wardrobe: 'sliding',
    layout: 'peninsula', cabinets: 'two_tone', backsplash: 'brick', oven: 'black', hood: 'hidden', shape: 'rectangle', shower: 'rain', tub: 'freestanding', toilet: 'wall_hung', vanity: 'bowl', mirror: 'round', closet: 'wardrobe',
  }, {
    drawing: { accent: '#C98F6B', fan: 'none' }, dining: { accent: '#6E8B7B', fan: 'none' }, bedroom: { wall: '#E7E9E4', ceiling: 'wood', accent: '#8C9A8A' }, guest: { wall_finish: 'slats', accent: '#B9896A' }, girls: { wall: '#F7E9E4', wall_finish: 'dots', accent: '#E0A7A0', bed: 'house' },
    boys: { wall: '#E3EAEC', wall_finish: 'geometric', accent: '#5B7F8E', bed: 'bunk' }, library: { wall: '#DDE2DC', accent: '#5E7A6B' }, prayer: { floor: 'carpet', ceiling: 'jali', accent: '#7FA08A' }, gym: { floor: 'vinyl', fan: 'caged' }, cinema: { wall: '#2F3437', floor: 'carpet', ceiling: 'wood', accent: '#5B6B73', fan: 'none' },
    playroom: { wall_finish: 'clouds', floor: 'vinyl', ceiling: 'hexagons', accent: '#E0B45A' }, kitchen: { floor: 'porcelain', accent: '#5E7A6B', fan: 'none', curtains: 'none' }, bathroom: { wall_finish: 'tiles', floor: 'terrazzo', ceiling: 'plain', accent: '#B9896A', fan: 'none', curtains: 'none' },
    porch: { floor: 'concrete', ceiling: 'plain', fan: 'none' }, shop: { curtains: 'none' }, office: { floor: 'laminate', curtains: 'blinds' }, lobby: { floor: 'terrazzo', ceiling: 'wood', fan: 'none' },
  })],
  loft: ['Loft', theme({
    wall: '#C9C5BE', wall_finish: 'concrete', floor: 'concrete', stone: 'black_granite', ceiling: 'lines', accent: '#B4532F', fan: 'caged', fan_colour: '#2B2F31', curtains: 'blinds', sofa: 'chesterfield', tv_wall: 'shelves', table: 'bench', bed: 'platform', wardrobe: 'open',
    layout: 'galley', cabinets: 'glass', backsplash: 'brick', oven: 'range', hood: 'chimney', shape: 'rectangle', shower: 'glass', tub: 'freestanding', toilet: 'wall_hung', vanity: 'floating', mirror: 'led', closet: 'none',
  }, {
    drawing: { wall_finish: 'brick', floor: 'walnut', fan: 'none' }, dining: { wall_finish: 'brick', ceiling: 'beams', accent: '#3A3D42', fan: 'none' }, bedroom: { wall_finish: 'brick', floor: 'walnut', ceiling: 'beams', accent: '#4A5357' }, guest: { floor: 'walnut', accent: '#6B452B' },
    girls: { wall: '#E9DAD5', wall_finish: 'white_brick', floor: 'laminate', accent: '#C25B7C', bed: 'bunk' }, boys: { wall_finish: 'brick', floor: 'laminate', accent: '#24506F', bed: 'car' }, library: { wall: '#4A3A2E', wall_finish: 'wood_panel', floor: 'walnut', ceiling: 'beams' },
    prayer: { wall: '#E6E0D4', wall_finish: 'plaster', floor: 'carpet', ceiling: 'plain', accent: '#24605A' }, gym: { floor: 'epoxy', accent: '#C2502E' }, cinema: { wall: '#23262B', wall_finish: 'brick', floor: 'carpet', accent: '#7A2E2E', fan: 'none' }, playroom: { wall: '#F3E6C8', wall_finish: 'geometric', floor: 'epoxy', accent: '#C98F2E' },
    kitchen: { wall_finish: 'paint', floor: 'epoxy', accent: '#2F3437', fan: 'none', curtains: 'none' }, bathroom: { wall: '#B9BDBD', wall_finish: 'tiles', floor: 'slate', ceiling: 'plain', accent: '#2F3437', fan: 'none', curtains: 'none' }, porch: { ceiling: 'plain', fan: 'none' },
    shop: { wall_finish: 'brick', curtains: 'none' }, office: { wall_finish: 'brick', floor: 'epoxy' }, lobby: { floor: 'terrazzo', fan: 'none' },
  })],
  boho: ['Boho', theme({
    wall: '#F4E6D4', wall_finish: 'plaster', floor: 'terracotta', stone: 'travertine', ceiling: 'beams', accent: '#C25B3C', fan: 'palm', fan_colour: '#8A6A48', curtains: 'roman', sofa: 'majlis', tv_wall: 'arch', table: 'wood', bed: 'canopy', wardrobe: 'open',
    layout: 'l_shape', cabinets: 'louvre', backsplash: 'moroccan', oven: 'retro', hood: 'curved', shape: 'angled', shower: 'round', tub: 'corner', toilet: 'western', vanity: 'bowl', mirror: 'arch', closet: 'none',
  }, {
    drawing: { wall: '#D9A27E', floor: 'cement_tiles', accent: '#24605A', fan: 'none' }, dining: { floor: 'cement_tiles', accent: '#C98F2E', fan: 'none' }, bedroom: { wall: '#E6E4D2', wall_finish: 'leaves', floor: 'wood', accent: '#7A8B55' }, guest: { wall_finish: 'palms', floor: 'wood', accent: '#C98F2E' },
    girls: { wall: '#F6DDD0', wall_finish: 'floral', floor: 'wood', accent: '#D9667B' }, boys: { wall: '#DCE5DC', wall_finish: 'geometric', floor: 'wood', accent: '#2C6E73', bed: 'bunk' }, library: { wall: '#7A5A43', floor: 'parquet' }, prayer: { floor: 'carpet', ceiling: 'jali', accent: '#24605A' }, gym: { floor: 'vinyl' },
    cinema: { wall: '#3E2433', floor: 'carpet', ceiling: 'waves', accent: '#B4532F', fan: 'none' }, playroom: { wall_finish: 'dots', floor: 'vinyl', ceiling: 'waves', accent: '#C98F2E' }, kitchen: { floor: 'cement_tiles', ceiling: 'plain', accent: '#2C6E73', fan: 'none', curtains: 'none' },
    bathroom: { wall: '#DCE9E4', wall_finish: 'tiles', floor: 'cement_tiles', ceiling: 'plain', fan: 'none', curtains: 'none' }, porch: { floor: 'brick', ceiling: 'plain', fan: 'none' }, shop: { wall_finish: 'paint', curtains: 'none' }, office: { floor: 'terrazzo' }, lobby: { floor: 'cement_tiles', ceiling: 'petals', fan: 'none' },
  })],
  deco: ['Art Deco', theme({
    wall: '#E7D9C3', wall_finish: 'deco', floor: 'checker', stone: 'green_marble', ceiling: 'layered', accent: '#0F5C62', fan: 'ring', fan_colour: '#B08D57', curtains: 'drapes', sofa: 'corner', tv_wall: 'marble', table: 'oval', bed: 'arched', wardrobe: 'mirror',
    layout: 'u_shape', cabinets: 'gloss', backsplash: 'glass', oven: 'retro', hood: 'angled', shape: 'curved', shower: 'round', tub: 'corner', toilet: 'western', vanity: 'pedestal', mirror: 'arch', closet: 'wardrobe',
  }, {
    drawing: { wall: '#2C4A48', ceiling: 'round', accent: '#B08D3C', fan: 'none' }, dining: { ceiling: 'oval', accent: '#6B2F3A', fan: 'none' }, bedroom: { wall: '#E9D8D2', floor: 'herringbone', accent: '#8C4A5E' }, guest: { floor: 'herringbone', accent: '#2F4470' },
    girls: { wall: '#F6E1DC', floor: 'herringbone', ceiling: 'petals', accent: '#D98BA6' }, boys: { wall: '#D5E1E4', wall_finish: 'geometric', floor: 'herringbone', accent: '#1F4E79', bed: 'tufted' }, library: { wall: '#2F3E3A', wall_finish: 'fluted', floor: 'herringbone', ceiling: 'coffered', fan: 'royal' },
    prayer: { wall_finish: 'fluted', floor: 'carpet', ceiling: 'jali', accent: '#24605A' }, gym: { wall_finish: 'stripes', floor: 'vinyl', ceiling: 'lines' }, cinema: { wall: '#3A1520', floor: 'carpet', accent: '#8E2B2B', fan: 'none' }, playroom: { wall_finish: 'geometric', floor: 'vinyl', ceiling: 'round', accent: '#E0876F' },
    kitchen: { wall_finish: 'paint', ceiling: 'cove', accent: '#2C6E73', fan: 'none', curtains: 'none' }, bathroom: { wall: '#CFE3DC', wall_finish: 'tiles', floor: 'hexagon', ceiling: 'cove', accent: '#23282B', fan: 'none', curtains: 'none' }, porch: { wall_finish: 'paint', floor: 'chips_green', ceiling: 'plain', fan: 'none' },
    shop: { curtains: 'none' }, office: { wall_finish: 'fluted', floor: 'chips_green', curtains: 'blinds' }, lobby: { wall_finish: 'marble', floor: 'black_white', fan: 'none' },
  })],
}

// Sets of bathroom choices
export const BATHROOMS = {
  modern: ['Modern', { shape: 'rectangle', shower: 'glass', tub: 'freestanding', toilet: 'wall_hung', vanity: 'floating', mirror: 'led', closet: 'wardrobe' }], spa: ['Spa', { shape: 'curved', shower: 'rain', tub: 'jacuzzi', toilet: 'smart', vanity: 'double', mirror: 'led', closet: 'walk_in' }],
  family: ['Family', { shape: 'rectangle', shower: 'glass', tub: 'built_in', toilet: 'western', vanity: 'cabinet', mirror: 'rectangle', closet: 'wardrobe' }], compact: ['Compact', { shape: 'rectangle', shower: 'round', tub: 'none', toilet: 'wall_hung', vanity: 'pedestal', mirror: 'round', closet: 'none' }],
  traditional: ['Traditional', { shape: 'rectangle', shower: 'open', tub: 'none', toilet: 'squat', vanity: 'cabinet', mirror: 'rectangle', closet: 'none' }], vintage: ['Vintage', { shape: 'angled', shower: 'round', tub: 'clawfoot', toilet: 'western', vanity: 'pedestal', mirror: 'arch', closet: 'none' }],
  hotel: ['Hotel', { shape: 'l_shape', shower: 'rain', tub: 'corner', toilet: 'smart', vanity: 'bowl', mirror: 'round', closet: 'walk_in' }],
}

// ---- the design you start with ----

export const START = {
  version: 4, area: 'gulshan', plot: { area_sqyd: 240, width_ft: 36 }, facing: 'south',
  measurements: { space: {}, rows: {}, open: {}, rooms: {}, bathroom: 6.5, floor_height: 11, window_width: 5.5, window_height: 5 },
  use: 'house', cuts: ['front_left'], stepped: false, door_position: 'right', storeys: 2, bedrooms: 3, girls_rooms: 1, boys_rooms: 1, guest_room: false, extra_rooms: [], dining_room: true, upper_kitchen: false, parking: 1, washing_area: true, geyser: 'solar',
  architecture: 'modern', entrance: 'match', wall_material: 'travertine', wall_colour: '#F2EEE6', trim_colour: '#FFFFFF', window_style: 'match', window_colour: '#23282B', roof: 'flat', roof_tiles: 'clay', roof_terrace: true, solar: { kw: 5, mount: 'raised' }, balcony: 'room', railing: 'match',
  garage_door: 'open', carport: 'none', gate: 'slats', boundary: 'plain', front_yard: 'garden', back_yard: 'garden', finish: 'standard', materials: { foundation_cement: 'src', structure_cement: 'opc', tile_cement: 'white', walls: 'solid_block' },
  interior: THEMES.modern[1], rooms: {}, fittings: { main_door: 'grooved', inner_door: 'flush', door_colour: '#7B4A2B', stairs: 'u_turn', stair_material: 'floating', stair_stone: 'ziarat_white', stair_rail: 'glass' },
}
