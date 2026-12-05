import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const dist = path.resolve('dist')
const all = []
const walk = (d) => {
  for (const n of fs.readdirSync(d)) {
    const p = path.join(d, n)
    if (fs.statSync(p).isDirectory()) walk(p)
    else all.push(p)
  }
}
walk(dist)
const files = all
  .map((p) => '/' + path.relative(dist, p).split(path.sep).join('/'))
  .filter((f) => f !== '/sw.js')
  .sort()
const h = crypto.createHash('sha1')
for (const f of files) {
  h.update(f)
  h.update(fs.readFileSync(path.join(dist, f)))
}
const version = h.digest('hex').slice(0, 10)
const swp = path.join(dist, 'sw.js')
let sw = fs.readFileSync(swp, 'utf8')
if (!sw.includes('/*FILES*/[]') || !sw.includes("/*VERSION*/'dev'")) {
  console.error('sw.js markers missing')
  process.exitCode = 1
} else {
  sw = sw.replace('/*FILES*/[]', JSON.stringify(files)).replace("/*VERSION*/'dev'", JSON.stringify(version))
  fs.writeFileSync(swp, sw)
  console.log('sw.js: ' + files.length + ' files, version ' + version)
}
