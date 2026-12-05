import { catalog } from '../src/catalog.js'
import { runEngine } from '../src/engines/index.js'

const fails = []
let passed = 0
const check = (name, ok, extra) => {
  if (ok) passed++
  else fails.push(name + (extra ? ' -> ' + String(extra).slice(0, 80) : ''))
}
const find = (label) => catalog.find((c) => c.label === label)
async function run(label, code) {
  const it = find(label)
  if (!it) {
    fails.push('missing ' + label)
    return ''
  }
  try {
    return (await runEngine(it, code)).output
  } catch (e) {
    fails.push(label + ' threw: ' + e.message)
    return ''
  }
}

check('catalog size', catalog.length >= 200, catalog.length)
check('unique ids', new Set(catalog.map((c) => c.id)).size === catalog.length)

let o = await run('CSS Minification', 'a { color : red ; }\n/* c */\nb { margin : 0px }')
check('css', o.includes('color:red') && !o.includes('/*'), o)
o = await run('HTML Minification', '<div>  <p>Hi</p>  </div><!-- x -->')
check('html', o.includes('<p>Hi</p>') && !o.includes('<!--'), o)
const js = 'function add(a, b) { return a + b }\nconsole.log(add(1, 2))'
o = await run('JavaScript Minification', js)
check('js min', o.length > 0 && o.length < js.length && o.includes('console.log'), o)
o = await run('JavaScript Obfuscation', 'console.log("hello world")')
check('js obf', o.length > 0 && o !== 'console.log("hello world")', o)
o = await run('JSON Minification', '{ "a" : 1, "b" : [1, 2] }')
check('json', o === '{"a":1,"b":[1,2]}', o)
o = await run('Python Optimization', '# c\ndef f(x):\n    return x  # t\n\n\nprint(f(1))')
check('python keeps indent', o === 'def f(x):\n    return x\nprint(f(1))', JSON.stringify(o))
o = await run('SQL Query Minification', 'SELECT * FROM t -- c\nWHERE a = 1;')
check('sql', o === 'SELECT * FROM t WHERE a = 1;', o)
o = await run('CSS Class Name Obfuscation', '.hero { color : red }')
check('css class obf', /^\._[0-9a-z]+\{color:red\}$/.test(o), o)
o = await run('Java Minification', '// c\nint x = 1; /* b */ int y = 2;\n')
check('java', o === 'int x = 1; int y = 2;', JSON.stringify(o))
o = await run('TypeScript Minification', 'const a: number = 1;\nconsole.log(a)')
check('ts', o.includes('console.log') && !o.includes('number'), o)
o = await run('JSX Minification', 'const x = <div className="a">hi</div>;')
check('jsx fallback', o.includes('<div'), o)

const S = {
  css: 'a{color:red}', html: '<p> hi </p>', js: 'var a = 1; // c\nconsole.log(a)',
  ts: 'const a: number = 1;\nconsole.log(a)', json: '{"a": 1}', xml: '<a> <b x="1">t</b> </a>',
  svg: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg>',
  sql: 'select 1 -- c\nfrom t;', graphql: '{ me { id } }',
  sfc: '<template><p>hi</p></template>\n<script>\nexport default { name: "x" }\n</script>\n<style>p{color:red}</style>',
  generic: '// c\nx = 1\n'
}
let ran = 0
for (const it of catalog) {
  try {
    const r = await runEngine(it, S[it.engine] || S.generic)
    if (r.output) ran++
    else fails.push('empty ' + it.label)
  } catch (e) {
    fails.push(it.label + ': ' + e.message)
  }
}
if (fails.length) {
  console.log('FAIL (' + fails.length + ')')
  fails.slice(0, 15).forEach((f) => console.log(' - ' + f))
} else {
  console.log('PASS (' + (passed + 0) + ' checks, ' + ran + ' of ' + catalog.length + ' items ran clean)')
}
process.exitCode = fails.length ? 1 : 0
