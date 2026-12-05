import fs from 'node:fs'
import { catalog } from '../src/catalog.js'
import { runEngine } from '../src/engines/index.js'
const code = fs.readFileSync('/tmp/s.html', 'utf8')
for (const label of ['HTML Minification', 'Alpine.js Minification', 'CSS Minification']) {
  const it = catalog.find((c) => c.label === label)
  const r = await runEngine(it, label === 'CSS Minification' ? code.split('</style>')[0].split('<style>')[1] : code)
  console.log(label, '|', r.level, '|', JSON.stringify(r.output))
}
