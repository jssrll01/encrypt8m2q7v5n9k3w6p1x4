import { useMemo, useState } from 'react'
import { catalog, categories, groups, byId } from '../catalog.js'

export default function ModePicker({ selectedId, onSelect }) {
  const [cat, setCat] = useState(() => {
    const cur = selectedId ? byId(selectedId) : null
    return cur ? cur.category : categories[0]
  })
  const [q, setQ] = useState('')

  const counts = useMemo(() => {
    const m = {}
    for (const c of catalog) m[c.category] = (m[c.category] || 0) + 1
    return m
  }, [])

  const blocks = useMemo(() => {
    const term = q.trim().toLowerCase()
    const items = catalog.filter(
      (c) => c.category === cat && (!term || (c.label + ' ' + c.group + ' ' + c.language).toLowerCase().includes(term))
    )
    return groups.map((g) => ({ g, items: items.filter((i) => i.group === g) })).filter((b) => b.items.length)
  }, [cat, q])

  const total = blocks.reduce((n, b) => n + b.items.length, 0)

  return (
    <div className="card">
      <h2 className="h2">Pick a mode</h2>
      <p className="sub">Choose what happens to your code.</p>
      <div className="tabs" role="tablist">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === cat}
            className={'tab' + (c === cat ? ' on' : '')}
            onClick={() => setCat(c)}
          >
            {c}
            <em>{counts[c] || 0}</em>
          </button>
        ))}
      </div>
      <div className="search">
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search languages and frameworks"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Search modes"
        />
        {q && (
          <button type="button" className="x" onClick={() => setQ('')} aria-label="Clear search">
            {'\u00d7'}
          </button>
        )}
      </div>
      {total === 0 && <div className="empty">No modes match "{q}".</div>}
      {blocks.map((b) => (
        <div key={b.g}>
          <div className="grp">{b.g}</div>
          <div className="list">
            {b.items.map((c) => (
              <button
                key={c.id}
                type="button"
                className={'opt' + (c.id === selectedId ? ' on' : '')}
                onClick={() => onSelect(c.id)}
              >
                <b>{c.label}</b>
                {c.id === selectedId ? <span className="chk">{'\u2713'}</span> : <span className="tag">{c.language}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
