import { protect, restore, squeeze } from './util.js'

const cs = { line: ['//'], block: [['/*', '*/']], quotes: ['"', "'"] }
const ct = { ...cs, quotes: ['"""', '"', "'"] }
const cd = { ...cs, quotes: ['"""', "'''", '"', "'"] }
const js = { ...cs, quotes: ['"', "'", '`'] }
const hash = { line: ['#'], quotes: ['"', "'"] }

export const SPECS = {
  python: { line: ['#'], quotes: ['"""', "'''", '"', "'"], keep: true },
  php: { ...cs, line: ['//', '#'], keepIf: ['#['], heredoc: true },
  java: ct, kotlin: ct, scala: ct, groovy: cd, dart: cd,
  swift: { ...cs, quotes: ['"""', '"'] },
  objc: cs, c: cs, cpp: cs, solidity: cs, move: cs, scss: cs, less: cs,
  stylus: { ...cs, keep: true },
  csharp: { ...ct, verbatim: '@' },
  fsharp: { line: ['//'], block: [['(*', '*)']], quotes: ['"""', '"'], keep: true },
  go: { ...cs, quotes: ['"', '`', "'"] },
  rust: { line: ['//'], block: [['/*', '*/']], quotes: ['"'], char: true },
  ruby: { ...hash, heredoc: true },
  perl: { ...hash, heredoc: true },
  bash: { ...hash, heredoc: true },
  shell: { ...hash, heredoc: true },
  powershell: { line: ['#'], block: [['<#', '#>']], quotes: ['"', "'"], esc: false, heredoc: true },
  lua: { line: ['--'], block: [['--[[', ']]'], ['--[=[', ']=]']], quotes: ['"', "'", ['[[', ']]']] },
  r: { line: ['#'], quotes: ['"', "'", '`'] },
  julia: { line: ['#'], block: [['#=', '=#']], quotes: ['"""', '"', "'"] },
  elixir: { line: ['#'], quotes: ['"""', '"', "'"] },
  erlang: { line: ['%'], quotes: ['"', "'"] },
  haskell: { line: ['--'], block: [['{-', '-}']], quotes: ['"'], keep: true },
  clojure: { line: [';'], quotes: ['"'] },
  ocaml: { block: [['(*', '*)']], quotes: ['"'] },
  fortran: { line: ['!'], quotes: ['"', "'"], keep: true },
  cobol: { line: ['*>'], quotes: ['"', "'"], keep: true },
  assembly: { line: [';', '//'], block: [['/*', '*/']], quotes: ['"', "'"], keep: true },
  matlab: { line: ['%'], block: [['%{', '%}']], quotes: ['"', "'"], esc: false },
  wat: { line: [';;'], block: [['(;', ';)']], quotes: ['"'] },
  javascript: js, jsx: js, typescript: js, tsx: js,
  text: { quotes: [], keep: true }
}

const HERE = /<<<?[~-]?\s*['"]?[A-Za-z_]|@["']\s*\n/

function guard(code, spec) {
  if (spec.heredoc && HERE.test(code)) {
    throw new Error('Heredoc or here-string found. Basic mode could change it, so nothing was changed.')
  }
}

export function genericMin(code, lang) {
  const spec = SPECS[lang] || SPECS.text
  guard(code, spec)
  const { skel, strings } = protect(code, spec)
  return restore(squeeze(skel, !!spec.keep), strings)
}

const hex = (n, w) => n.toString(16).padStart(w, '0')
const ENC = {
  x2: (c) => '\\x' + hex(c, 2),
  u4: (c) => '\\u' + hex(c, 4),
  ub: (c) => '\\u{' + hex(c, 2) + '}',
  d3: (c) => '\\' + String(c).padStart(3, '0'),
  ex: (c) => '\\x{' + hex(c, 2) + '}'
}
const DQ = '"'
const BQ = '"\''
const STR = {
  python: ['x2', BQ], php: ['x2', DQ], java: ['u4', DQ], kotlin: ['u4', DQ], scala: ['u4', DQ],
  groovy: ['u4', DQ], swift: ['ub', DQ], objc: ['x2', DQ], c: ['x2', DQ], cpp: ['x2', DQ],
  csharp: ['u4', DQ], fsharp: ['x2', DQ], go: ['x2', DQ], rust: ['ub', DQ], ruby: ['x2', DQ],
  perl: ['x2', DQ], lua: ['d3', BQ], dart: ['x2', BQ], r: ['x2', BQ], julia: ['x2', DQ],
  elixir: ['x2', DQ], erlang: ['ex', DQ], ocaml: ['x2', DQ], solidity: ['x2', BQ]
}

function encode(skel, strings, lang) {
  const cfg = STR[lang]
  if (!cfg) return 0
  const [kind, qs] = cfg
  let count = 0
  skel.replace(/\u0001(\d+)\u0002/g, (m, k, off) => {
    const s = strings[Number(k)]
    const q = s[0]
    if (s.length < 3 || s[s.length - 1] !== q || !qs.includes(q) || s[1] === q) return m
    const body = s.slice(1, -1)
    if (!/^[\x20-\x7e]+$/.test(body) || /[\\${#@]/.test(body)) return m
    const before = skel.slice(skel.lastIndexOf('\n', off) + 1, off)
    const eol = skel.indexOf('\n', off)
    const after = skel.slice(off + m.length, eol < 0 ? skel.length : eol)
    if (/[A-Za-z0-9_$@]$/.test(before)) return m
    if (/^\s*(#|import\b|export\b|from\b|using\b|package\b|use\b|require|include|extern\b|mod\b|part\b|library\b|@)/.test(before)) return m
    if (/^\s*[\w.]*\s*$/.test(before) && /^\s*,?\s*$/.test(after)) return m
    strings[Number(k)] = q + Array.from(body, (ch) => ENC[kind](ch.charCodeAt(0))).join('') + q
    count++
    return m
  })
  return count
}

export function genericObf(code, lang) {
  const spec = SPECS[lang] || SPECS.text
  guard(code, spec)
  const { skel, strings } = protect(code, spec)
  const sq = squeeze(skel, !!spec.keep)
  const count = encode(sq, strings, lang)
  return { out: restore(sq, strings), count }
}
