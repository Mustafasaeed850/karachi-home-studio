// What usually goes with each architecture style. Picking a style on the page sets all of this, and each part can be changed after.
const look = (wall_material, wall_colour, trim_colour, window_colour, door_colour, main_door, roof = 'flat', roof_tiles = 'clay') => ({ wall_material, wall_colour, trim_colour, window_colour, door_colour, main_door, roof, roof_tiles })

export const LOOKS = {
  modern: look('travertine', '#F2EEE6', '#FFFFFF', '#23282B', '#7B4A2B', 'grooved'),
  minimal: look('paint', '#F6F5F1', '#FFFFFF', '#1E2224', '#4A3323', 'flush'),
  contemporary: look('texture', '#D9D3C8', '#4A5054', '#1F2427', '#6B4329', 'grooved'),
  classic: look('paint', '#EFE3CC', '#FFFFFF', '#F4F1EA', '#4A2C1A', 'panel'),
  neoclassical: look('paint', '#EDE6D8', '#FFFFFF', '#FFFFFF', '#2B2320', 'french'),
  colonial: look('paint', '#F5ECD8', '#FFFFFF', '#2F5D50', '#2F5D50', 'louvre', 'hip'),
  spanish: look('texture', '#F6EAD3', '#EBD5B0', '#4A3020', '#5C3A22', 'carved'),
  heritage: look('stone', '#E6D2A8', '#DCC393', '#5A3B25', '#4A2C1A', 'carved', 'domed'),
  art_deco: look('paint', '#EBD8B6', '#FBF6EC', '#2C6E73', '#2C6E73', 'glass'),
  brick: look('brick', '#E9E2D6', '#CFCAC0', '#1F2326', '#2E2A27', 'flush'),
  industrial: look('concrete', '#BDB9B1', '#9AA0A3', '#16191B', '#2A2F32', 'glass', 'shed', 'metal'),
  farmhouse: look('paint', '#F7F6F2', '#FFFFFF', '#1E2326', '#1F3B4D', 'panel', 'gable', 'metal'),
  tudor: look('paint', '#F4EAD5', '#4A3424', '#2B2119', '#4A3424', 'grooved', 'gable', 'shingles'),
  tropical: look('gadap_stone', '#F3ECDE', '#F7F2E7', '#5A3C27', '#6B452B', 'louvre', 'hip'),
  glass: look('metal', '#D5DBDE', '#343B3F', '#2A3033', '#2A3033', 'glass', 'butterfly', 'metal'),
}
