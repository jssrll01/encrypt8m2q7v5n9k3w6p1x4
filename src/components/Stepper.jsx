const STEPS = ['Mode', 'Code', 'Encrypt']

export default function Stepper({ step, maxStep, locked, onGo }) {
  return (
    <nav className="stepper" aria-label="Steps">
      {STEPS.map((label, i) => {
        const n = i + 1
        const state = n === step ? 'active' : n < step ? 'done' : 'todo'
        return (
          <button
            key={label}
            type="button"
            className={'st st-' + state}
            disabled={locked || n > maxStep}
            onClick={() => onGo(n)}
          >
            <span className="st-dot">{state === 'done' ? '\u2713' : n}</span>
            <span className="st-label">{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
