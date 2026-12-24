import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { startStage } from './stage.js'

const METHODS = ['frame', 'walk', 'climb', 'eye', 'point']

// `trial`: this is a design you are only trying out.
export default function House3D({ design, trial, view, sun, cover, onRoom, onPick, nameOf, ref }) {
  const holder = useRef(null)
  const stage = useRef(null)
  const [broken, setBroken] = useState(false)
  const tell = useRef({})
  tell.current = { onRoom, onPick, nameOf }

  useEffect(() => {
    try {
      stage.current = startStage(holder.current, {
        onRoom: (...args) => tell.current.onRoom(...args), onPick: (found) => tell.current.onPick(found), nameOf: (found) => tell.current.nameOf(found),
      })
    } catch {
      setBroken(true) // the browser has no WebGL
    }
    return () => { stage.current?.stop(); stage.current = null }
  }, [])
  useEffect(() => stage.current?.setCover(cover), [cover.left, cover.right, cover.top, cover.bottom])
  useEffect(() => { if (design) stage.current?.show(design, view, trial) }, [design, trial])
  useEffect(() => stage.current?.setView(view), [view])
  useEffect(() => stage.current?.setTime(sun), [sun])
  useImperativeHandle(ref, () => Object.fromEntries(METHODS.map((name) => [name, (...args) => stage.current?.[name](...args)])), [])

  return (
    <div className="stage-canvas" ref={holder}>
      {broken && <p className="broken">This browser can’t show 3D. Turn on hardware acceleration in its settings, or try another browser. The cost estimate still works.</p>}
    </div>
  )
}
