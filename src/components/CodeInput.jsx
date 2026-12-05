export default function CodeInput({ value, onChange, onToast }) {
  const lines = value ? value.split('\n').length : 0
  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t) {
        onChange(t)
      } else {
        onToast('Clipboard is empty', 'info')
      }
    } catch {
      onToast('Paste was blocked. Long press the box and paste instead.', 'error')
    }
  }
  return (
    <div className="card code">
      <h2 className="h2">Your code</h2>
      <p className="sub">Paste or type the code you want to encrypt.</p>
      <textarea
        className="ta"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste your code here"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        aria-label="Code to encrypt"
      />
      <div className="meta">
        <span className="pill">{lines} lines</span>
        <span className="pill">{value.length.toLocaleString()} chars</span>
        <span className="sp" />
        <button type="button" className="mini" onClick={paste}>Paste</button>
        <button type="button" className="mini" onClick={() => onChange('')} disabled={!value}>Clear</button>
      </div>
    </div>
  )
}
