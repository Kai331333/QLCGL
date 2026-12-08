/**
 * Minimal multi-sheet XLSX (OOXML) writer — no external dependency.
 * SpreadsheetML worksheets + shared strings; Excel / LibreOffice compatible.
 */

import { buildZipBlob } from './zipStore'

function xmlEscape(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function colName(index: number) {
  let n = index + 1
  let s = ''
  while (n > 0) {
    const m = (n - 1) % 26
    s = String.fromCharCode(65 + m) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

export type SheetTable = {
  name: string
  rows: string[][]
}

export function buildXlsxBlob(sheets: SheetTable[]): Blob {
  const shared: string[] = []
  const sharedIndex = new Map<string, number>()

  function ss(value: string) {
    const existing = sharedIndex.get(value)
    if (existing != null) return existing
    const i = shared.length
    shared.push(value)
    sharedIndex.set(value, i)
    return i
  }

  const safeSheets = sheets.length > 0 ? sheets : [{ name: 'Empty', rows: [['(no data)']] }]

  const sheetXml = safeSheets.map((sheet) => {
    const rowsXml: string[] = []
    sheet.rows.forEach((row, rIdx) => {
      const cells = row.map((cell, cIdx) => {
        const ref = `${colName(cIdx)}${rIdx + 1}`
        const idx = ss(cell ?? '')
        return `<c r="${ref}" t="s"><v>${idx}</v></c>`
      })
      rowsXml.push(`<row r="${rIdx + 1}">${cells.join('')}</row>`)
    })
    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<sheetData>${rowsXml.join('')}</sheetData></worksheet>`
    )
  })

  const sharedXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${shared.length}" uniqueCount="${shared.length}">` +
    shared.map((s) => `<si><t>${xmlEscape(s)}</t></si>`).join('') +
    `</sst>`

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>` +
    safeSheets
      .map((s, i) => {
        const name = xmlEscape(s.name.slice(0, 31) || `Sheet${i + 1}`)
        return `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
      })
      .join('') +
    `</sheets></workbook>`

  const workbookRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    safeSheets
      .map(
        (_, i) =>
          `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
      )
      .join('') +
    `<Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>` +
    `</Relationships>`

  const rootRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`

  const contentTypes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>` +
    safeSheets
      .map(
        (_, i) =>
          `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
      )
      .join('') +
    `</Types>`

  const entries = [
    { path: '[Content_Types].xml', data: contentTypes },
    { path: '_rels/.rels', data: rootRels },
    { path: 'xl/workbook.xml', data: workbookXml },
    { path: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    { path: 'xl/sharedStrings.xml', data: sharedXml },
    ...sheetXml.map((xml, i) => ({ path: `xl/worksheets/sheet${i + 1}.xml`, data: xml })),
  ]

  return buildZipBlob(entries)
}
