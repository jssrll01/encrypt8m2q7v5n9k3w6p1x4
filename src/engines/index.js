import { bytes, basic } from './util.js'
import { genericMin, genericObf } from './generic.js'
import { cssMin, cssObf, htmlMin, htmlObf, jsonMin, jsonObf, xmlMin, xmlObf, svgMin } from './web.js'
import { jsMin, jsObf, tsMin, tsObf, sfcMin } from './script.js'
import { sqlMin, sqlObf, gqlMin, gqlObf } from './query.js'

const G = {
  min: async (c, l) => basic(genericMin(c, l), 'Basic mode: comments removed, whitespace trimmed.'),
  obf: async (c, l) => {
    const r = genericObf(c, l)
    return basic(r.out, 'Basic mode: comments removed' + (r.count ? ', ' + r.count + ' strings encoded.' : '.'))
  }
}

const FAMILY = {
  css: { min: cssMin, obf: cssObf },
  html: { min: htmlMin, obf: htmlObf },
  js: { min: jsMin, obf: jsObf },
  ts: { min: tsMin, obf: tsObf },
  json: { min: jsonMin, obf: jsonObf },
  xml: { min: xmlMin, obf: (c) => xmlObf(c, false) },
  svg: { min: svgMin, obf: (c) => xmlObf(c, true) },
  sql: { min: sqlMin, obf: sqlObf },
  graphql: { min: gqlMin, obf: gqlObf },
  sfc: { min: (c, l) => sfcMin(c, l, false), obf: (c, l) => sfcMin(c, l, true) },
  generic: G
}

export async function runEngine(item, code) {
  const text = String(code || '')
  if (!text.trim()) throw new Error('Paste some code first.')
  const kind = item.category === 'Obfuscation' ? 'obf' : 'min'
  const fam = FAMILY[item.engine] || G
  let r
  try {
    r = await Promise.race([
      fam[kind](text, item.language),
      new Promise((resolve, reject) => setTimeout(() => reject(new Error('Timed out after 15 seconds in the ' + item.engine + ' engine.')), 15000))
    ])
  } catch (e) {
    const msg = e && e.message ? String(e.message) : ''
    throw new Error(msg && msg.length < 140 ? msg : 'This code could not be processed. Check it and try again.')
  }
  const output = String(r.out || '')
  if (!output) throw new Error('Nothing was produced. Check your code and try again.')
  const before = bytes(text)
  const after = bytes(output)
  return {
    output,
    level: r.level || 'full',
    note: r.note || '',
    before,
    after,
    saved: before ? Math.round(((before - after) / before) * 100) : 0
  }
}
