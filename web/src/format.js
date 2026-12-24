const CRORE = 9_950_000 // from here on, "1.00 crore" reads better than "100 lakh"
const amountOf = (rupees) => (rupees >= CRORE ? (rupees / 1e7).toFixed(2) : rupees < 1e6 ? (rupees / 1e5).toFixed(1) : String(Math.round(rupees / 1e5)))
const unitOf = (rupees) => (rupees >= CRORE ? 'crore' : 'lakh')

// 9,072,000 → "Rs 91 lakh", 11,037,600 → "Rs 1.10 crore"
export const rupees = (amount) => `Rs ${amountOf(amount)} ${unitOf(amount)}`

// "Rs 1.48 to 1.80 crore", or "Rs 94 lakh to 1.12 crore"
export const span = ([low, high]) => `Rs ${amountOf(low)}${unitOf(low) === unitOf(high) ? '' : ` ${unitOf(low)}`} to ${amountOf(high)} ${unitOf(high)}`

export const number = (n) => Math.round(n).toLocaleString('en-US')
export const feet = (n) => `${+n.toFixed(1)} ft`
export const storeyName = (n) => ['Ground', 'First', 'Second', 'Third', 'Fourth'][n]
export const keyOf = (room) => `${room.floor} ${room.name}`
