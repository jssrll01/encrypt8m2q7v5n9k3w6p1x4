import { full, basic, lib } from './util.js'
import { genericMin, genericObf } from './generic.js'
import { stripTypes } from './tsstrip.js'
import { cssMin } from './web.js'

let terr = ''
const BASE = { compress: { passes: 2 }, mangle: true, format: { comments: false } }
const SAFE = { compress: false, mangle: false, format: { comments: false } }
const OBF = {
  compact: true, simplify: true, identifierNamesGenerator: 'hexadecimal', renameGlobals: false,
  stringArray: true, stringArrayThreshold: 0.8, stringArrayEncoding: ['base64'],
  splitStrings: true, splitStringsChunkLength: 10,
  controlFlowFlattening: true, controlFlowFlatteningThreshold: 0.4, target: 'browser'
}

async function tryTerser(code, opts) {
  let t
  try {
    t = lib(await import('terser'), 'minify')
  } catch (e) {
    terr = 'import: ' + String(e && e.message || e).slice(0, 90)
    return null
  }
  for (const module of [false, true]) {
    try {
      const r = await t.minify(code, { ...opts, module })
      if (r && typeof r.code === 'string' && r.code.length) return r.code
    } catch (e) {
      terr = 'run: ' + String(e && e.message || e).slice(0, 90)
    }
  }
  return null
}

async function obfuscate(code) {
  const j = lib(await import('javascript-obfuscator'), 'obfuscate')
  return j.obfuscate(code, OBF).getObfuscatedCode()
}

export async function jsMin(code, lang) {
  const out = await tryTerser(code, BASE)
  if (out !== null) return full(out)
  const note = lang === 'jsx'
    ? 'JSX cannot be read by the real minifier, so safe cleanup was used.'
    : 'This is not plain JavaScript the real minifier can read, so safe cleanup was used.'
  return basic(genericMin(code, lang === 'jsx' ? 'jsx' : 'javascript'), note + (terr ? ' [' + terr + ']' : ''))
}

export async function jsObf(code, lang) {
  try {
    return full(await obfuscate(code))
  } catch {
    const r = genericObf(code, lang === 'jsx' ? 'jsx' : 'javascript')
    return basic(r.out, 'Full obfuscation needs plain valid JavaScript, so only comments and whitespace were cleaned.')
  }
}

function safeStrip(code) {
  try {
    return stripTypes(code)
  } catch {
    return null
  }
}

export async function tsMin(code, lang) {
  const s = safeStrip(code)
  if (s) {
    const out = await tryTerser(s, BASE)
    if (out !== null) return full(out, 'Types were removed with a simple stripper.')
  }
  return basic(genericMin(code, lang === 'tsx' ? 'tsx' : 'typescript'), 'These types are too advanced to strip safely, so safe cleanup was used.')
}

export async function tsObf(code, lang) {
  const s = safeStrip(code)
  if (s) {
    try {
      return full(await obfuscate(s), 'Types were removed first with a simple stripper.')
    } catch {
      /* fall through to basic mode */
    }
  }
  const r = genericObf(code, lang === 'tsx' ? 'tsx' : 'typescript')
  return basic(r.out, 'These types are too advanced to strip safely, so only comments and whitespace were cleaned.')
}

async function safeScript(body, ts) {
  let src = body
  if (ts) {
    src = safeStrip(body)
    if (!src) return genericMin(body, 'typescript')
  }
  const out = await tryTerser(src, SAFE)
  return out !== null ? out : genericMin(body, ts ? 'typescript' : 'javascript')
}

export async function sfcMin(code, lang, obf) {
  let s = String(code)
  let head = ''
  const fm = lang === 'astro' ? /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(s) : null
  if (fm) {
    head = fm[0]
    s = s.slice(head.length)
  }
  const jobs = []
  s = s.replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (m, tag, attrs, body) => {
    jobs.push([tag.toLowerCase(), attrs, body])
    return '\u0001' + (jobs.length - 1) + '\u0002'
  })
  if (!/<(pre|textarea)\b/i.test(s)) s = s.replace(/<!--(?!\[if)[\s\S]*?-->/g, '').replace(/\s*\n\s*/g, ' ').trim()
  const done = []
  for (const [tag, attrs, body] of jobs) {
    let r = body
    if (body.trim() && tag === 'style') {
      if (/lang\s*=\s*["']?(scss|sass|less|stylus)/i.test(attrs)) r = genericMin(body, /less/i.test(attrs) ? 'less' : /stylus/i.test(attrs) ? 'stylus' : 'scss')
      else r = (await cssMin(body)).out
    } else if (body.trim()) {
      r = await safeScript(body, /lang\s*=\s*["']?(ts|tsx|typescript)/i.test(attrs))
    }
    done.push(r)
  }
  const out = head + s.replace(/\u0001(\d+)\u0002/g, (m, k) => {
    const [tag, attrs] = jobs[Number(k)]
    return '<' + tag + attrs + '>' + done[Number(k)] + '</' + tag + '>'
  })
  return obf
    ? basic(out, 'Basic mode: component files need their names intact, so code was minified instead of renamed.')
    : full(out)
}
