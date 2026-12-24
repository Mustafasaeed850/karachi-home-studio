import mongoose from 'mongoose'

export const Design = mongoose.model('Design', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxLength: 60 },
  spec: { type: Object, required: true }, // every choice, as in api/spec.py
  cost: { type: [Number], required: true }, // lowest and highest total in rupees when it was saved
  covered: { type: Number, required: true }, // square feet
  picture: Buffer // JPEG
}, { timestamps: true, minimize: false }).index({ updatedAt: -1 })) // minimize would drop choices that are still empty, such as rooms: {}

/** What someone wrote in the chat, how the model understood it, and what became of it. */
export const Message = mongoose.model('Message', new mongoose.Schema({
  text: { type: String, required: true },
  requests: { type: [Object], required: true },
  sure: { type: Number, required: true }, // 0 to 1
  version: { type: Number, required: true }, // of the model
  ms: { type: Number, required: true },
  reply: String,
  outcome: { type: String, enum: ['done', 'refused', 'asked', 'undone'] },
  meant: { type: [Object], default: undefined } // the right requests, when someone picked another reading
}, { timestamps: true }).index({ createdAt: -1 }))

/** A photo of a house, what the model saw in it, and what someone chose instead. */
export const Photo = mongoose.model('Photo', new mongoose.Schema({
  picture: { type: Buffer, required: true }, // JPEG
  house: { type: Number, required: true }, // how sure the model is that this is a house from outside, 0 to 1
  found: { type: Object, required: true }, // { roof: [{ value, sure }, ...], ... } with the likeliest first
  version: { type: Number, required: true },
  ms: { type: Number, required: true },
  chosen: { type: Object, default: {} } // { roof: 'hip', ... }: only what someone changed
}, { timestamps: true, minimize: false }).index({ createdAt: -1 }))
