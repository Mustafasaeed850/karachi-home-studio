import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './icons.jsx'
import { GROUPS, photoOf, valuesOf } from './menu.js'
import { usePhoto, useSwatch } from './photos.js'
import { useTry } from './trying.js'

// A row of choices with a marker that slides to the one you pick
export function Choice({ label, value, options, hint, onChange }) {
  const name = useId()
  const box = useRef(null)
  const trying = useTry()
  const [spot, setSpot] = useState(null)
  useLayoutEffect(() => {
    const place = () => {
      const on = box.current?.querySelector('input:checked')?.parentElement
      setSpot(on ? { left: on.offsetLeft, top: on.offsetTop, width: on.offsetWidth, height: on.offsetHeight } : null)
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [value, options.length])
  return (
    <fieldset className="field">
      {label && <legend>{label}</legend>}
      <div className="choice" ref={box}>
        {spot && <i className="marker" style={spot} />}
        {options.map(([option, text]) => (
          <label key={String(option)} {...trying(() => onChange(option))}>
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </fieldset>
  )
}

// A number you can step or type. `auto` is what the app uses while you haven't chosen one.
export function Measure({ label, hint, icon, value, auto, min = 0, max = Infinity, step = 1, unit = '', onChange }) {
  const now = value ?? auto
  const [text, setText] = useState(null) // while you type
  const timer = useRef(0)
  const whole = (n) => +n.toFixed(2)
  const commit = (typed) => {
    clearTimeout(timer.current)
    const n = Number(typed)
    if (typed !== '' && Number.isFinite(n)) {
      const next = whole(Math.min(Math.max(n, min), max))
      if (next !== value) onChange(next)
    }
  }
  const type = (typed) => {
    setText(typed)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { if (Number(typed) >= min) commit(typed) }, 700)
  }
  const go = (way) => onChange(whole(Math.min(Math.max(way > 0 ? Math.floor(now / step + 1e-6) * step + step : Math.ceil(now / step - 1e-6) * step - step, min), max)))
  return (
    <div className="measure" role="group" aria-label={label}>
      {icon && <Icon name={icon} />}
      <span className="what">{label}{hint && <small>{hint}</small>}</span>
      <button type="button" className="round" aria-label={`Less: ${label}`} disabled={now <= min} onClick={() => go(-1)}><Icon name="minus" size={16} /></button>
      <label className={value === undefined ? 'number auto' : 'number'}>
        <input
          type="text" inputMode="decimal" aria-label={label} value={text ?? whole(+now.toFixed(1))} size={Math.max(String(text ?? whole(+now.toFixed(1))).length, 1)}
          onChange={(e) => type(e.target.value.replace(',', '.'))} onFocus={(e) => e.target.select()}
          onBlur={() => { if (text !== null) commit(text); setText(null) }} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }}
        />
        {unit && <span>{unit}</span>}
      </label>
      <button type="button" className="round" aria-label={`More: ${label}`} disabled={now >= max} onClick={() => go(1)}><Icon name="plus" size={16} /></button>
    </div>
  )
}

export function Colours({ label, value, options, onChange }) {
  const name = useId()
  const [draft, setDraft] = useState(null)
  const trying = useTry()
  const timer = useRef(0)
  const same = (hex) => hex.toUpperCase() === value.toUpperCase()
  const own = !options.some(([hex]) => same(hex))
  // The colour picker reports every step of a drag, so wait for it to settle.
  const mix = (hex) => {
    setDraft(hex)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { onChange(hex.toUpperCase()); setDraft(null) }, 160)
  }
  const shown = options.find(([hex]) => same(hex))?.[1] ?? 'Your own colour'
  return (
    <fieldset className="field">
      <legend>{label} <em>{shown}</em></legend>
      <div className="colours">
        {options.map(([hex, text]) => (
          <label key={hex} title={text} style={{ '--tone': hex }} {...trying(() => onChange(hex))}>
            <input type="radio" name={name} aria-label={text} checked={same(hex)} onChange={() => onChange(hex)} />
            <Icon name="check" size={16} />
          </label>
        ))}
        <label className={own ? 'mix on' : 'mix'} title="Your own colour" style={own || draft ? { '--tone': draft ?? value } : undefined}>
          <input type="color" aria-label={`${label}: your own colour`} value={(draft ?? value).toLowerCase()} onChange={(e) => mix(e.target.value)} />
          <Icon name="plus" size={16} />
        </label>
      </div>
    </fieldset>
  )
}

// ---- pictures ----

// `photo` is what to ask the photographer for (see menu.js)
export function Photo({ photo, icon = 'none' }) {
  const [url, frame] = usePhoto(photo)
  const missing = !photo || url === null
  return <span ref={frame} className={missing ? 'photo empty' : 'photo'}>{url ? <img src={url} alt="" /> : missing && <Icon name={icon} size={26} />}</span>
}
export function Swatch({ name, wall, accent, whole }) {
  const url = useSwatch(name, wall, accent, whole)
  return <span className="photo">{url && <img src={url} alt="" />}</span>
}

// One choice as it would look in this house: a piece of the material, or a photo
export function Picture({ spec, field, value, owner, soon }) {
  if (!GROUPS[field]) return <Photo photo={photoOf(spec, field, value, owner, soon)} />
  const { wall, accent, stone } = valuesOf(spec, owner)
  const slab = field === 'wall_finish' && value === 'marble'
  return <Swatch name={slab ? stone : field === 'floor' && value === 'brick' ? 'pavers' : value} wall={wall} accent={accent} whole={slab || field === 'stone' || field === 'stair_stone'} />
}

// Picture cards: [value, name, note, picture] each
export function Cards({ label, value, options, small, onChange }) {
  const name = useId()
  const trying = useTry()
  return (
    <fieldset className="field">
      {label && <legend>{label}</legend>}
      <div className={small ? 'cards small' : 'cards'}>
        {options.map(([option, text, note, picture]) => (
          <label key={option} className="card" {...trying(() => onChange(option))}>
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
            {picture}
            <span className="tick"><Icon name="check" size={14} /></span>
            <span className="caption">{text}{note && <small>{note}</small>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// Something you can change, with a picture of how it is now. The + opens its choices.
export function Row({ picture, name, now, onOpen, onPoint }) {
  return (
    <button type="button" className="row" onClick={onOpen} onPointerEnter={() => onPoint?.(true)} onPointerLeave={() => onPoint?.(false)}>
      {picture}
      <span className="what">{name}<small>{now}</small></span>
      <span className="go"><Icon name="plus" size={18} /></span>
    </button>
  )
}

// Slides from the old number to the new one
export function useGliding(value) {
  const [shown, setShown] = useState(value)
  const at = useRef(value)
  useEffect(() => {
    const show = (n) => { at.current = n; setShown(n) }
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(value)
    const [from, start] = [at.current, performance.now()]
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(Math.max(now - start, 0) / 700, 1)
      show(from + (value - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}
