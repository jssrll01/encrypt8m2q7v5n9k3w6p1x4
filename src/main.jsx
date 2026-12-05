import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.jsx'

const isField = (t) => !!(t && t.closest && t.closest('.editable'))
const touchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
const stop = (e) => { e.preventDefault() }
const opt = { passive: false }

document.addEventListener('contextmenu', (e) => {
  if (touchDevice && isField(e.target)) return
  stop(e)
})
document.addEventListener('selectstart', (e) => { if (!isField(e.target)) stop(e) })
document.addEventListener('dragstart', stop)
;['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, stop, opt))
document.addEventListener('wheel', (e) => { if (e.ctrlKey) stop(e) }, opt)
document.addEventListener('touchstart', (e) => { if (e.touches.length > 1) stop(e) }, opt)
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) stop(e) }, opt)

document.addEventListener('keydown', (e) => {
  const k = (e.key || '').toLowerCase()
  const c = e.code || ''
  const fKey = /^f([1-9]|1[0-2])$/.test(k)
  const mod = e.ctrlKey || e.metaKey
  const tools = mod && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC'].includes(c)
  const macTools = e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC'].includes(c)
  const viewSrc = mod && c === 'KeyU'
  const zoomKey = mod && ['Equal', 'Minus', 'Digit0', 'NumpadAdd', 'NumpadSubtract'].includes(c)
  if (fKey || tools || macTools || viewSrc || zoomKey) stop(e)
}, true)

createRoot(document.getElementById('root')).render(<App />)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const w = reg.installing
          if (!w) return
          w.addEventListener('statechange', () => {
            if (w.state === 'installed') {
              const kind = navigator.serviceWorker.controller ? 'update' : 'ready'
              window.dispatchEvent(new CustomEvent('sw-state', { detail: kind }))
            }
          })
        })
      })
      .catch(() => {})
  })
}
