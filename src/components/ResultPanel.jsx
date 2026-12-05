import { fmtBytes } from '../actions.js'

const PREVIEW = 20000

export default function ResultPanel({ result, onCopy, onExport }) {
  const { item, output, level, note, before, after, saved } = result
  const cut = output.length > PREVIEW
  const grew = saved < 0
  return (
    <section className="card view">
      <div className="rhead">
        <h2 className="h2">Result</h2>
        {level === 'basic' ? <span className="badge">Basic mode</span> : <span className="badge full">Full</span>}
      </div>
      <p className="sub">{item.label}</p>
      <div className="stats">
        <div className="stat"><span>Before</span><b>{fmtBytes(before)}</b></div>
        <div className="stat"><span>After</span><b>{fmtBytes(after)}</b></div>
        <div className={'stat' + (grew ? '' : ' hi')}>
          <span>{grew ? 'Larger' : 'Saved'}</span>
          <b>{grew ? '+' + String(-saved) : saved}%</b>
        </div>
      </div>
      <pre className="out">{cut ? output.slice(0, PREVIEW) : output}</pre>
      {cut && <p className="note">Preview shows the first 20,000 characters. Copy and Export use the full output.</p>}
      {note && <p className="note">{note}</p>}
      <div className="acts">
        <button type="button" className="btn pri" onClick={onCopy}>Copy</button>
        <button type="button" className="btn gho" onClick={onExport}>Export .txt</button>
      </div>
    </section>
  )
}
