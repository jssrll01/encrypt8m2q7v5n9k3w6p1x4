import { protect, restore, full, basic, lib } from './util.js'

let why = ''

export async function cssMin(code) {
  try {
    const c = lib(await import('csso'), 'minify')
    return full(c.minify(code).css)
  } catch (e) {
    why = String(e && e.message || e).slice(0, 90)
    const s = String(code).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,])\s*/g, '$1').trim()
    return basic(s, 'Basic mode: CSS minifier failed: ' + why)
  }
}

function renameCss(css, sel) {
  const keep = []
  const maps = { s: new Map(), v: new Map() }
  const nm = (m, key) => {
    if (!m.has(key)) m.set(key, '_' + (m.size + 1).toString(36))
    return m.get(key)
  }
  let s = css.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\)/g, (t) => {
    keep.push(t)
    return '\u0001' + (keep.length - 1) + '\u0002'
  })
  s = s.replace(/(^|[^\w-])--([\w-]+)/g, (t, p, v) => p + '--' + nm(maps.v, v))
  if (sel) {
    s = s.replace(/([^{};]*)\{/g, (t, pre) => {
      if (/^\s*@/.test(pre)) return t
      const attrs = []
      let p = pre.replace(/\[[^\]]*\]/g, (a) => {
        attrs.push(a)
        return '\u0003' + (attrs.length - 1) + '\u0004'
      })
      p = p.replace(/([.#])(-?[_a-zA-Z](?:\\.|[\w-])*)/g, (a, d, name) => d + nm(maps.s, d + name))
      p = p.replace(/\u0003(\d+)\u0004/g, (a, k) => attrs[Number(k)])
      return p + '{'
    })
  }
  s = s.replace(/\u0001(\d+)\u0002/g, (t, k) => keep[Number(k)])
  return { css: s, nSel: maps.s.size, nVar: maps.v.size }
}

export async function cssObf(code, lang) {
  const m = await cssMin(code)
  const r = renameCss(m.out, lang !== 'css-variable')
  return { out: r.css, level: m.level, note: 'Renamed ' + r.nSel + ' selectors and ' + r.nVar + ' variables inside this code only.' }
}

function htmlBasic(code) {
  const keep = []
  let s = String(code).replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1>/gi, (m) => {
    keep.push(m)
    return '\u0001' + (keep.length - 1) + '\u0002'
  })
  s = s.replace(/<!--(?!\[if)[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim()
  return s.replace(/\u0001(\d+)\u0002/g, (m, k) => keep[Number(k)])
}

export async function htmlMin(code) {
  try {
    const h = lib(await import('html-minifier-terser'), 'minify')
    const out = await h.minify(code, {
      collapseWhitespace: true, conservativeCollapse: true, removeComments: true,
      removeRedundantAttributes: true, removeScriptTypeAttributes: true,
      removeStyleLinkTypeAttributes: true, useShortDoctype: true,
      minifyCSS: true, minifyJS: true, continueOnParseError: true
    })
    return full(out)
  } catch (e) {
    why = String(e && e.message || e).slice(0, 90)
    return basic(htmlBasic(code), 'Basic mode: HTML minifier failed: ' + why)
  }
}

function toB64(str) {
  const b = new TextEncoder().encode(str)
  let bin = ''
  for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192))
  return btoa(bin)
}

export async function htmlObf(code) {
  const m = await htmlMin(code)
  const enc = toB64(m.out).split('').reverse().join('')
  const out = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>var s="' + enc +
    '".split("").reverse().join("");document.open();document.write(new TextDecoder().decode(Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})));document.close();</script></body></html>'
  return { out, level: m.level, note: 'The page is packed and decoded by the browser at load.' }
}

function parseLoose(code) {
  try {
    return JSON.parse(code)
  } catch {
    const { skel, strings } = protect(code, { line: ['//'], block: [['/*', '*/']], quotes: ['"'] })
    try {
      return JSON.parse(restore(skel.replace(/,(\s*[}\]])/g, '$1'), strings))
    } catch {
      throw new Error('This is not valid JSON.')
    }
  }
}

export async function jsonMin(code) {
  return full(JSON.stringify(parseLoose(code)))
}

const esc = (s) => '"' + Array.from({ length: s.length }, (x, i) => '\\u' + s.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '"'
const ser = (v) => (typeof v === 'string' ? esc(v)
  : Array.isArray(v) ? '[' + v.map(ser).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).map((k) => esc(k) + ':' + ser(v[k])).join(',') + '}'
  : JSON.stringify(v))

export async function jsonObf(code) {
  return full(ser(parseLoose(code)), 'Every key and string is written as unicode escapes. The data stays identical.')
}

const TAG = /<(?:"[^"]*"|'[^']*'|[^>"'])+>/g

function xmlText(code) {
  const keep = []
  let s = String(code).replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, (m) => {
    keep.push(m)
    return '\u0001' + (keep.length - 1) + '\u0002'
  })
  s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><')
  s = s.replace(TAG, (t) => t.replace(/("[^"]*"|'[^']*')|\s+/g, (m, q) => q || ' ').replace(/\s+(\/?>|\?>)$/, '$1'))
  return s.trim().replace(/\u0001(\d+)\u0002/g, (m, k) => keep[Number(k)])
}

function svgText(code) {
  let s = String(code).replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '')
  s = s.replace(/<metadata[\s\S]*?<\/metadata>/gi, '').replace(/<sodipodi:namedview[\s\S]*?(\/>|<\/sodipodi:namedview>)/gi, '')
  s = s.replace(/\s(?:inkscape|sodipodi):[\w-]+\s*=\s*("[^"]*"|'[^']*')/g, '')
  s = s.replace(/\sxmlns:(?:inkscape|sodipodi)\s*=\s*("[^"]*"|'[^']*')/g, '')
  return xmlText(s)
}

export async function xmlMin(code) {
  return full(xmlText(code))
}

export async function svgMin(code) {
  return full(svgText(code))
}

const ENT = /&#?\w+;|[A-Za-z0-9]/g
const encT = (t) => t.replace(ENT, (m) => (m.length > 1 ? m : '&#x' + m.charCodeAt(0).toString(16) + ';'))

export async function xmlObf(code, isSvg) {
  const min = isSvg ? svgText(code) : xmlText(code)
  const parts = min.split(/(<!\[CDATA\[[\s\S]*?\]\]>|<[?!][^>]*>|<(?:"[^"]*"|'[^']*'|[^>"'])+>)/)
  let raw = ''
  const out = parts.map((p, i) => {
    if (i % 2 === 0) return raw ? p : encT(p)
    if (p.startsWith('<![CDATA[') || /^<[?!]/.test(p)) return p
    const nm = /^<\/?([\w:.-]+)/.exec(p)
    const name = nm ? nm[1].toLowerCase() : ''
    if (p[1] === '/') {
      if (name === raw) raw = ''
      return p
    }
    if ((name === 'script' || name === 'style') && !/\/>$/.test(p)) raw = name
    return p.replace(/(\s)([\w:.-]+)(\s*=\s*)("[^"]*"|'[^']*')/g, (m, sp, an, eq, v) =>
      /^xmlns/i.test(an) ? m : sp + an + eq + v[0] + encT(v.slice(1, -1)) + v[0])
  }).join('')
  return full(out, 'Text and attribute values are written as character references. Browsers read them the same.')
}
