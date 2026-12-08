import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const url = 'https://reui.io/r/new-york/file-type.json'
const res = await fetch(url)
if (!res.ok) {
  console.error('fetch failed', res.status)
  process.exit(1)
}
const json = await res.json()
const file = json.files?.[0]
if (!file?.content) {
  console.error('missing file content')
  process.exit(1)
}

const target = join('src', 'components', 'reui', 'file-type.tsx')
mkdirSync(dirname(target), { recursive: true })
const content = file.content.replace(/from ["']cn["']/g, 'from "@/lib/utils"')
writeFileSync(target, content, 'utf8')
console.log('wrote', target, content.length)
