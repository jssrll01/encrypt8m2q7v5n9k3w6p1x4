import { useCallback, useEffect, useRef, useState } from 'react'
import './app.css'
import { byId } from './catalog.js'
import { copyText, saveTxt, vibrate } from './actions.js'
import Stepper from './components/Stepper.jsx'
import ModePicker from './components/ModePicker.jsx'
import CodeInput from './components/CodeInput.jsx'
import FloatingProgress from './components/FloatingProgress.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import Toast from './components/Toast.jsx'
import OnlineStatus from './components/OnlineStatus.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

const DURATION = 5000

function Main() {
  const [step, setStep] = useState(1)
  const [modeId, setModeId] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [toast, setToast] = useState(null)
  const [fail, setFail] = useState('')
  const runRef = useRef(0)
  const jobRef = useRef(null)
  const resRef = useRef(null)

  const item = modeId ? byId(modeId) : null
  const hasCode = code.trim().length > 0
  const maxStep = !item ? 1 : hasCode ? 3 : 2

  const notify = useCallback((msg, kind = 'info') => {
    setToast({ id: Date.now() + Math.random(), msg, kind })
  }, [])
  const clearToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    if (result && resRef.current) resRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [result])

  const goStep = (n) => {
    if (busy) return
    vibrate(8)
    setStep(n)
  }
  const pickMode = (id) => {
    vibrate(10)
    setModeId(id)
    setResult(null)
  }
  const editCode = (v) => {
    setCode(v)
    setFail('')
    setResult(null)
  }

  const encrypt = () => {
    if (!item || !hasCode || busy) return
    vibrate(18)
    const id = runRef.current + 1
    runRef.current = id
    setResult(null)
    setBusy(true)
    setFail('')
    const job = import('./engines/index.js').then((m) => m.runEngine(item, code))
    jobRef.current = { id, job, item }
    job.catch((e) => {
      if (runRef.current !== id) return
      const msg = e && e.message && e.message.length < 140 ? e.message : 'Something went wrong. Please try again.'
      setBusy(false)
      setFail(msg)
      notify(msg, 'error')
    })
  }

  const finish = useCallback(async () => {
    const cur = jobRef.current
    if (!cur || cur.id !== runRef.current) return
    try {
      const r = await cur.job
      if (cur.id !== runRef.current) return
      setResult({ ...r, item: cur.item })
      setBusy(false)
      vibrate(25)
      notify('Done', 'ok')
    } catch {
      /* the error toast is already shown */
    }
  }, [notify])

  const copy = async () => {
    if (!result) return
    const ok = await copyText(result.output)
    notify(ok ? 'Copied to clipboard' : 'Copy failed. Try Export instead.', ok ? 'ok' : 'error')
  }
  const exportTxt = () => {
    if (!result) return
    try {
      saveTxt('encrypt-' + result.item.id + '.txt', result.output)
      notify('Exported as encrypt-' + result.item.id + '.txt', 'ok')
    } catch {
      notify('Export failed. Try Copy instead.', 'error')
    }
  }

  return (
    <div className="app">
      <header className="hd">
        <div className="wrap">
          <div className="brand">
            <div className="logo">
              <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
                <defs>
                  <linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#a78bfa" />
                    <stop offset="0.5" stopColor="#6d4aff" />
                    <stop offset="1" stopColor="#22d3ee" />
                  </linearGradient>
                  <linearGradient id="lgB" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <rect width="40" height="40" fill="url(#lgA)" />
                <rect width="40" height="22" fill="url(#lgB)" />
                <path d="M16.5 10.5 C13 10.5 12.5 12.5 12.5 15 V17.2 C12.5 18.9 11.6 20 9 20 C11.6 20 12.5 21.1 12.5 22.8 V25 C12.5 27.5 13 29.5 16.5 29.5" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M23.5 10.5 C27 10.5 27.5 12.5 27.5 15 V17.2 C27.5 18.9 28.4 20 31 20 C28.4 20 27.5 21.1 27.5 22.8 V25 C27.5 27.5 27 29.5 23.5 29.5" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <h1>Encrypt</h1>
              <p>Minify and obfuscate code on your device</p>
            </div>
          </div>
          <Stepper step={step} maxStep={maxStep} locked={busy} onGo={goStep} />
        </div>
      </header>

      <main className="main">
        {step === 1 && (
          <div key="s1" className="view">
            <ModePicker selectedId={modeId} onSelect={pickMode} />
          </div>
        )}
        {step === 2 && (
          <div key="s2" className="view">
            <CodeInput value={code} onChange={editCode} onToast={notify} />
          </div>
        )}
        {step === 3 && item && (
          <div key="s3" className="view">
            <div className="card">
              <h2 className="h2">Ready to encrypt</h2>
              <p className="sub">Everything runs on this device. Nothing is uploaded.</p>
              <dl className="kv">
                <dt>Mode</dt><dd>{item.label}</dd>
                <dt>Group</dt><dd>{item.group}</dd>
                <dt>Language</dt><dd>{item.language}</dd>
                <dt>Input</dt><dd>{code.split('\n').length} lines, {code.length.toLocaleString()} chars</dd>
              </dl>
            </div>
            {!result && !busy && !fail && (
              <div className="card empty-res">
                <div className="er-ico">{'\u2728'}</div>
                <b>Your result will appear here</b>
                <p>Tap Encrypt below. It takes about 5 seconds.</p>
              </div>
            )}
            {fail && !busy && (
              <div className="card err-res" role="alert">
                <b>Could not process this code</b>
                <p>{fail}</p>
              </div>
            )}
            {result && (
              <div ref={resRef} className="res">
                <ResultPanel result={result} onCopy={copy} onExport={exportTxt} />
              </div>
            )}
          </div>
        )}
      </main>

      {busy && <FloatingProgress duration={DURATION} onDone={finish} />}
      <OnlineStatus />
      <Toast toast={toast} onDone={clearToast} />

      <footer className="bar">
        <div className="bar-in">
          {step === 1 && (
            <>
              <div className="hint">{item ? <>Selected: <b>{item.label}</b></> : 'Pick a mode to continue'}</div>
              <button type="button" className="btn pri" disabled={!item} onClick={() => goStep(2)}>Continue</button>
            </>
          )}
          {step === 2 && (
            <>
              <button type="button" className="btn gho" onClick={() => goStep(1)}>Back</button>
              <button type="button" className="btn pri" disabled={!hasCode} onClick={() => goStep(3)}>Continue</button>
            </>
          )}
          {step === 3 && (
            <>
              <button type="button" className="btn gho" disabled={busy} onClick={() => goStep(2)}>Back</button>
              <button type="button" className="btn pri" disabled={busy || !hasCode} onClick={encrypt}>
                {busy ? 'Working' : result ? 'Encrypt again' : 'Encrypt'}
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <Main />
    </ErrorBoundary>
  )
}
