import { protect, restore, full, basic } from './util.js'

const SQL = { line: ['--'], block: [['/*', '*/']], keepBlock: ['/*!', '/*+'], quotes: ["'", '"', '`', ['$$', '$$']], esc: false }
const GQL = { line: ['#'], quotes: ['"""', '"'] }

function sqlText(code) {
  const { skel, strings } = protect(code, SQL)
  const s = skel.replace(/\s+/g, ' ').replace(/\s*([,;])\s*/g, '$1').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim()
  return restore(s, strings)
}

function gqlText(code) {
  const { skel, strings } = protect(code, GQL)
  return restore(skel.replace(/\s+/g, ' ').replace(/\s*([{}()[\]:=,])\s*/g, '$1').trim(), strings)
}

export async function sqlMin(code) {
  return full(sqlText(code))
}

export async function sqlObf(code) {
  return basic(sqlText(code), 'Basic mode: comments removed and whitespace packed.')
}

export async function gqlMin(code) {
  return full(gqlText(code))
}

export async function gqlObf(code) {
  return basic(gqlText(code), 'Basic mode: comments removed and whitespace packed.')
}
