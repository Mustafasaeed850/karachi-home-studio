// Pictures for the choices. Photos come from the photographer, a worker that takes one at a time, and every one is kept.
import { useEffect, useRef, useState } from 'react'
import { swatch } from './textures.js'

const KEPT = 500
const REST = 40_000 // milliseconds without work before the photographer goes home, which frees its memory
const done = new Map() // key → address, or null when there can't be a photo
const queue = []
let [worker, busy, resting] = [null, null, 0]

function next() {
  if (busy || !queue.length) return
  clearTimeout(resting)
  if (!worker) {
    worker = new Worker(new URL('./photographer.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => finish(data)
    worker.onerror = () => finish(null)
  }
  busy = queue.shift()
  worker.postMessage(busy.job)
}

function finish(file) {
  const { key, tell } = busy
  busy = null
  done.set(key, file && URL.createObjectURL(file))
  if (done.size > KEPT) {
    const [[oldest, address]] = done
    if (address) URL.revokeObjectURL(address)
    done.delete(oldest)
  }
  for (const say of tell) say(done.get(key))
  next()
  if (!busy) resting = setTimeout(() => { worker.terminate(); worker = null }, REST)
}

// Calls `say` with the address of the photo once it is there. Returns a way to cancel. Those asked for `soon` go first.
function order({ key, job, soon }, say) {
  if (done.has(key)) {
    say(done.get(key))
    return undefined
  }
  let mine = busy?.key === key ? busy : queue.find((o) => o.key === key)
  if (!mine) {
    mine = { key, job, soon, tell: new Set() }
    const at = soon ? queue.findIndex((o) => !o.soon) : -1
    queue.splice(at < 0 ? queue.length : at, 0, mine)
  }
  mine.tell.add(say)
  next()
  return () => {
    mine.tell.delete(say)
    if (!mine.tell.size && queue.includes(mine)) queue.splice(queue.indexOf(mine), 1)
  }
}

// The photo as a data address, to send to the server
export async function photoFile(wanted) {
  const address = await new Promise((say) => { order(wanted, say) })
  if (!address) return undefined
  const file = await (await fetch(address)).blob()
  return new Promise((say) => {
    const reader = new FileReader()
    reader.onload = () => say(reader.result)
    reader.readAsDataURL(file)
  })
}

// Both give undefined while the picture is on its way, and null when there is none.
// Returns [address, ref]. The photo is only taken once the element with that ref comes into view.
export function usePhoto(wanted) {
  const [photo, setPhoto] = useState(() => done.get(wanted?.key))
  const frame = useRef(null)
  useEffect(() => {
    if (!wanted) return setPhoto(null)
    let cancel
    const watch = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return
      watch.disconnect()
      cancel = order(wanted, setPhoto)
    }, { rootMargin: '60px' })
    watch.observe(frame.current)
    return () => { watch.disconnect(); cancel?.() }
  }, [wanted?.key])
  return [photo, frame]
}
export function useSwatch(name, wall, accent, whole) {
  const [picture, setPicture] = useState()
  useEffect(() => {
    let here = true
    swatch(name, wall, accent, whole).then((address) => { if (here) setPicture(address) })
    return () => { here = false }
  }, [name, wall, accent, whole])
  return picture
}
