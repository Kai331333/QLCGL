import ts from 'typescript'
import { readFileSync } from 'node:fs'

const configPath = 'tsconfig.app.json'
const raw = JSON.parse(readFileSync(configPath, 'utf8'))
delete raw.compilerOptions.ignoreDeprecations

const parsed = ts.parseJsonConfigFileContent(raw, ts.sys, process.cwd())
const program = ts.createProgram({
  rootNames: parsed.fileNames,
  options: { ...parsed.options, noEmit: true },
})

const interesting = (f) =>
  f.includes('file-type') ||
  f.includes('demandPilot') ||
  f.includes('LayoutA.tsx')

const diags = ts.getPreEmitDiagnostics(program).filter((d) => {
  if (!d.file) return true
  return interesting(d.file.fileName.replace(/\\/g, '/'))
})

for (const d of diags) {
  const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n')
  if (!d.file || d.start == null) {
    console.log(msg)
    continue
  }
  const { line } = d.file.getLineAndCharacterOfPosition(d.start)
  console.log(`${d.file.fileName}:${line + 1}: ${msg}`)
}

console.log(diags.length === 0 ? 'OK' : `errors=${diags.length}`)
process.exit(diags.length === 0 ? 0 : 1)
