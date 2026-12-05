const g = globalThis
if (typeof g.process === 'undefined') {
  g.process = {
    env: {},
    argv: [],
    version: '',
    versions: {},
    platform: 'browser',
    browser: true,
    cwd: () => '/',
    emitWarning: () => {},
    nextTick: (f, ...x) => queueMicrotask(() => f(...x)),
    hrtime: () => [0, 0]
  }
}

const A = '\u0001'
const B = '\u0002'

export const bytes = (s) => new TextEncoder().encode(s).length
export const full = (out, note) => ({ out, level: 'full', note })
export const basic = (out, note) => ({ out, level: 'basic', note })
export const lib = (mod, key) => (mod[key] ? mod : mod.default && mod.default[key] ? mod.default : mod)

export function protect(code, spec) {
  const src = String(code).replace(/\r\n?/g, '\n')
  const quotes = (spec.quotes || []).map((q) => (Array.isArray(q) ? q : [q, q])).sort((a, b) => b[0].length - a[0].length)
  const lines = spec.line || []
  const blocks = spec.block || []
  const keepIf = spec.keepIf || []
  const keepBlock = spec.keepBlock || []
  const strings = []
  const n = src.length
  let out = ''
  let i = 0
  const prev = () => (out.length ? out[out.length - 1] : '\n')
  const stash = (t) => {
    strings.push(t)
    out += A + (strings.length - 1) + B
  }
  while (i < n) {
    if (i === 0 && src.startsWith('#!')) {
      const e = src.indexOf('\n')
      const end = e < 0 ? n : e
      out += src.slice(0, end)
      i = end
      continue
    }
    let hit = false
    for (const [o, c] of blocks) {
      if (!src.startsWith(o, i)) continue
      if (keepBlock.some((k) => src.startsWith(k, i))) continue
      const e = src.indexOf(c, i + o.length)
      const stop = e < 0 ? n : e + c.length
      out += src.slice(i, stop).includes('\n') ? '\n' : ' '
      i = stop
      hit = true
      break
    }
    if (hit) continue
    for (const m of lines) {
      if (!src.startsWith(m, i)) continue
      if (m.length === 1 && !/\s/.test(prev())) continue
      if (m === '//' && prev() === ':') continue
      if (keepIf.some((k) => src.startsWith(k, i))) continue
      const e = src.indexOf('\n', i)
      i = e < 0 ? n : e
      hit = true
      break
    }
    if (hit) continue
    if (spec.char && src[i] === "'") {
      const m = /^'(?:\\[^'\n]+|[^\\'\n])'/.exec(src.slice(i, i + 12))
      if (m) {
        stash(m[0])
        i += m[0].length
        continue
      }
    }
    for (const [q, qc] of quotes) {
      if (!src.startsWith(q, i)) continue
      const multi = q.length > 1 || q === '`' || qc !== q
      const raw = spec.esc === false || (spec.verbatim && prev() === spec.verbatim)
      let j = i + q.length
      while (j < n) {
        if (!raw && src[j] === '\\') {
          j += 2
          continue
        }
        if (src.startsWith(qc, j)) {
          j += qc.length
          break
        }
        if (!multi && src[j] === '\n') break
        j++
      }
      if (j > n) j = n
      stash(src.slice(i, j))
      i = j
      hit = true
      break
    }
    if (hit) continue
    out += src[i]
    i++
  }
  return { skel: out, strings }
}

export const restore = (skel, strings) => skel.replace(/\u0001(\d+)\u0002/g, (m, k) => strings[Number(k)])

export function squeeze(skel, keepIndent) {
  const out = []
  for (const line of skel.split('\n')) {
    const lead = /^[ \t]*/.exec(line)[0]
    const body = line.slice(lead.length).replace(/[ \t]+/g, ' ').replace(/ $/, '')
    if (body) out.push((keepIndent ? lead : '') + body)
  }
  return out.join('\n')
}
