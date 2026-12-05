import { useEffect } from 'react'

const ICON = { ok: '\u2713', error: '!', info: 'i' }

export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(onDone, toast.kind === 'error' ? 4200 : 2600)
    return () => clearTimeout(t)
  }, [toast, onDone])
  if (!toast) return null
  return (
    <div key={toast.id} className={'toast toast-' + toast.kind} role="status" onClick={onDone}>
      <span className="ti">{ICON[toast.kind] || 'i'}</span>
      <span>{toast.msg}</span>
    </div>
  )
}
