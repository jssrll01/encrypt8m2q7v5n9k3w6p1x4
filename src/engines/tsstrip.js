import { protect, restore } from './util.js'

const SPEC = { line: ['//'], block: [['/*', '*/']], quotes: ['"', "'", '`'] }
const KW = /^(if|while|for|switch|with|return|typeof|await|yield|new|else|do|in|of|void|delete|throw|case)$/

function close(s, i, o, c) {
  let d = 0
  for (let k = i; k < s.length; k++) {
    if (s[k] === o) d++
    else if (s[k] === c) {
      d--
      if (d === 0) return k
    }
  }
  return -1
}

function typeEnd(s, i) {
  let d = 0
  for (let k = i; k < s.length; k++) {
    const c = s[k]
    if ('{[(<'.includes(c)) d++
    else if ('}])>'.includes(c)) {
      if (c === '>' && s[k - 1] === '=') continue
      d--
    } else if (d <= 0 && c === ';') return k + 1
    else if (d <= 0 && c === '\n') {
      const rest = /^\s*(\S)/.exec(s.slice(k + 1))
      const prev = s.slice(i, k).trimEnd().slice(-1)
      if (!(rest && '|&'.includes(rest[1])) && !'|&=,'.includes(prev) && prev !== '') return k
    }
  }
  return s.length
}

function removeDecls(s) {
  let out = s
  const rx = /(^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?(interface|type)\s+[\w$]+/g
  let m
  let guard = 0
  while ((m = rx.exec(out)) && guard++ < 500) {
    const start = m.index + m[1].length
    let end
    if (m[2] === 'interface') {
      const b = out.indexOf('{', rx.lastIndex)
      if (b < 0) break
      end = close(out, b, '{', '}')
      if (end < 0) break
      end += 1
    } else {
      const eq = out.indexOf('=', rx.lastIndex)
      if (eq < 0) break
      end = typeEnd(out, eq + 1)
    }
    out = out.slice(0, start) + out.slice(end)
    rx.lastIndex = start
  }
  return out
}

function splitTop(p) {
  const parts = []
  let d = 0
  let cur = ''
  for (let k = 0; k < p.length; k++) {
    const c = p[k]
    if ('([{<'.includes(c)) d++
    else if (')]}>'.includes(c) && !(c === '>' && p[k - 1] === '=')) d--
    if (c === ',' && d <= 0) {
      parts.push(cur)
      cur = ''
    } else cur += c
  }
  parts.push(cur)
  return parts
}

function cleanParam(x) {
  let d = 0
  let colon = -1
  let eq = -1
  for (let k = 0; k < x.length; k++) {
    const c = x[k]
    if ('([{<'.includes(c)) d++
    else if (')]}>'.includes(c) && !(c === '>' && x[k - 1] === '=')) d--
    else if (d === 0 && c === ':' && colon < 0 && eq < 0) colon = k
    else if (d === 0 && c === '=' && x[k + 1] !== '>' && eq < 0) eq = k
  }
  if (colon < 0) return x.replace(/\?\s*(?==|$)/, '')
  const head = x.slice(0, colon).replace(/\?\s*$/, '')
  if (head.trim() === 'this') return null
  return head + (eq > colon ? ' ' + x.slice(eq) : '')
}

const cleanParams = (p) => splitTop(p).map(cleanParam).filter((x) => x !== null).join(',')

function fixParams(s) {
  let out = ''
  let last = 0
  let i = 0
  while (i < s.length) {
    if (s[i] !== '(') {
      i++
      continue
    }
    const j = close(s, i, '(', ')')
    if (j < 0) break
    const word = (/([A-Za-z_$][\w$]*)\s*$/.exec(s.slice(Math.max(0, i - 60), i)) || [])[1] || ''
    const rest = s.slice(j + 1, j + 240)
    const am = /^(\s*:\s*[^;{}=]+?)?\s*=>/.exec(rest)
    const mm = /^(\s*:\s*[^;{}=]+?)?\s*\{/.exec(rest)
    let cut = -1
    if (am) cut = am[1] ? am[1].length : 0
    else if (mm && word && (!KW.test(word) || word === 'catch')) cut = mm[1] ? mm[1].length : 0
    if (cut < 0) {
      i++
      continue
    }
    out += s.slice(last, i) + '(' + cleanParams(s.slice(i + 1, j)) + ')'
    last = j + 1 + cut
    i = last
  }
  return out + s.slice(last)
}

export function stripTypes(code) {
  const { skel, strings } = protect(code, SPEC)
  const keep = []
  const stash = (m) => {
    keep.push(m)
    return '\u0005' + (keep.length - 1) + '\u0006'
  }
  let s = removeDecls(skel)
  s = s.replace(/^[ \t]*import\s+type\b[^;\n]*;?[ \t]*$/gm, '')
  s = s.replace(/\b(?:import|export)\s*(?:type\s+)?[\w$*\s,{}]*?\bfrom\s*\u0001\d+\u0002/g, stash)
  s = s.replace(/\bexport\s*\{[^}]*\}\s*;?/g, stash)
  s = s.replace(/\b(const|let|var)\s+([A-Za-z_$][\w$]*)\s*!?\s*:\s*[^=;\n]+?(?=\s*(?:=|;|\n))/g, '$1 $2')
  s = s.replace(/(\bfunction\s*\*?\s*[\w$]*)\s*<[^()]*?>(?=\s*\()/g, '$1')
  s = fixParams(s)
  s = s.replace(/([A-Za-z_$][\w$]*)<(?:string|number|boolean|any|unknown|void|never|[A-Z][\w$.]*)(?:\[\])?(?:\s*,\s*[\w$.]+(?:\[\])?)*>(?=\()/g, '$1')
  s = s.replace(/\s+as\s+(?:const\b|[A-Za-z_$][\w$.]*(?:<[^<>()]*>)?(?:\[\])*)/g, '')
  s = s.replace(/\u0005(\d+)\u0006/g, (m, k) => keep[Number(k)])
  return restore(s, strings)
}
