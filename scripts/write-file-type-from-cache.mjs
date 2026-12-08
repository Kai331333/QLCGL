import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const cache =
  'C:/Users/PAKEX/.cursor/projects/c-Users-PAKEX-projects-DDM-web-AI/agent-tools/43ac6f67-18ee-4907-bf69-a63c7ae06b92.txt'
const json = JSON.parse(readFileSync(cache, 'utf8'))
const file = json.files?.[0]
if (!file?.content) {
  console.error('missing content')
  process.exit(1)
}

const target = join('src', 'components', 'reui', 'file-type.tsx')
mkdirSync(dirname(target), { recursive: true })
const content = file.content.replace(/from ["']cn["']/g, 'from "@/lib/utils"')
writeFileSync(target, content, 'utf8')
console.log({
  target,
  length: content.length,
  hasFileType: content.includes('function FileType'),
  hasGlyphs: content.includes('const GLYPHS'),
  hasGetFileType: content.includes('function getFileType'),
})
