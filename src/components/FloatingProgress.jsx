import { useEffect, useRef, useState } from 'react'

const STAGES = [
  [0, 'Parsing'],
  [28, 'Analyzing'],
  [52, 'Transforming'],
  [78, 'Packing'],
  [94, 'Finalizing']
]
const ease = (t) => t * t * (3 - 2 * t)

export default function FloatingProgress({ duration, onDone }) {
  const [p, setP] = useState(0)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const tick = (now) => {
      const t = Math.max(0, Math.min(1, (now - t0) / duration))
      setP(ease(t) * 100)
      if (t < 1) raf = requestAnimationFrame(tick)
      else doneRef.current()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [duration])

  let stage = STAGES[0][1]
  for (const [at, name] of STAGES) if (p >= at) stage = name
  const pct = Math.round(p)

  return (
    <div className="fp" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div className="fp-top">
        <span className="fp-stage">{stage}</span>
        <span className="fp-pct">{pct}%</span>
      </div>
      <div className="fp-track">
        <div className="fp-fill" style={{ width: p + '%' }} />
      </div>
    </div>
  )
}
