// House shapes, as the parts of a 3 by 3 grid that stay open. The first three words of each part are its row, front to rear.
export const SHAPES = [
  ['Rectangle', []], ['Open front corner', ['front_left']], ['Open front corner, right', ['front_right']], ['Open back corner', ['rear_right']], ['Entrance court', ['front_middle']], ['Back court', ['rear_middle']], ['H-shape', ['front_middle', 'rear_middle']],
  ['T-shape, wide at the back', ['front_left', 'front_right']], ['T-shape, wide at the front', ['rear_left', 'rear_right']], ['Z-shape', ['front_left', 'rear_right']], ['S-shape', ['front_right', 'rear_left']], ['Plus', ['front_left', 'front_right', 'rear_left', 'rear_right']],
  ['Wide open front', ['front_middle', 'front_right']], ['Inner courtyard', ['middle_middle']], ['Side court, left', ['middle_left']], ['Side court, right', ['middle_right']], ['I-shape', ['middle_left', 'middle_right']],
]
const key = (cuts) => cuts.toSorted().join()
export const shapeName = (cuts) => SHAPES.find(([, parts]) => key(parts) === key(cuts))?.[0] ?? 'Your own shape'
export const sameShape = (a, b) => key(a) === key(b)

export const ROWS = ['rear', 'middle', 'front'] // as seen on the page, with the street at the bottom
export const SIDES = ['left', 'middle', 'right']
export const partName = (part) => {
  const [row, side] = part.split('_')
  return `${{ front: 'Front', middle: 'Middle', rear: 'Back' }[row]} ${side}`
}
