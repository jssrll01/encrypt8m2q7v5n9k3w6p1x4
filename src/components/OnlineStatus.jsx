import { useEffect, useState } from 'react'

export default function OnlineStatus() {
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  const [note, setNote] = useState('')

  useEffect(() => {
    let t = 0
    const flash = (msg) => {
      setNote(msg)
      clearTimeout(t)
      t = setTimeout(() => setNote(''), 3200)
    }
    const up = () => {
      setOnline(true)
      flash('Back online')
    }
    const down = () => {
      clearTimeout(t)
      setNote('')
      setOnline(false)
    }
    const sw = (e) => flash(e.detail === 'ready' ? 'Ready for offline use' : 'Update ready. Reopen the app.')
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    window.addEventListener('sw-state', sw)
    return () => {
      clearTimeout(t)
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
      window.removeEventListener('sw-state', sw)
    }
  }, [])

  if (online && !note) return null
  return (
    <div className={'net ' + (online ? 'net-on' : 'net-off')} role="status">
      <i />
      {online ? note : 'Offline'}
    </div>
  )
}
