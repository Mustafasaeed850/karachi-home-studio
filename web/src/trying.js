// Choices you are only trying out: the house and the cost show them, but nothing is kept until you click.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { call } from './call.js'

// Every design the server has sent lately, by the choices it is for
const recent = new Map()
export const known = (choices) => recent.get(choices)
export function keep(choices, design) {
  recent.delete(choices)
  recent.set(choices, design)
  if (recent.size > 40) recent.delete(recent.keys().next().value)
}

// Tries out what `run` would change, or nothing any more without it. Null where choices do more than change the design.
export const TryOut = createContext(null)

// For anything you can pick: rest the mouse on it to try it out.
export function useTry() {
  const tryOut = useContext(TryOut)
  return (run) => tryOut && { onPointerEnter: (e) => { if (e.pointerType === 'mouse' && !e.currentTarget.disabled) tryOut(run) }, onPointerLeave: () => tryOut(null) }
}

// The design for `trial`, { spec, kind }, as { design } or { problem }: why it can't be
export function useTrial(trial) {
  const [tried, setTried] = useState(null)
  const now = useRef(null)
  now.current = trial
  useEffect(() => {
    if (!trial) { setTried(null); return undefined }
    const choices = JSON.stringify(trial.spec)
    if (known(choices)) { setTried({ design: known(choices) }); return undefined }
    const timer = setTimeout(async () => {
      const next = await call('/design', 'POST', trial.spec).then((design) => ({ design }), (error) => ({ problem: error.message }))
      if (next.design) keep(choices, next.design)
      // While you drag a wall, show every answer on the way, and stay at the last one that works.
      const dragging = trial.kind === 'drag' && now.current?.kind === 'drag'
      if (now.current === trial || dragging) setTried((old) => (dragging ? { design: old?.design, ...next } : next))
    }, trial.kind === 'hover' ? 90 : 0)
    return () => clearTimeout(timer)
  }, [trial])
  return trial && tried
}
