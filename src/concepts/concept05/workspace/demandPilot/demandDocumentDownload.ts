import { buildZipBlob } from '@/concepts/concept05/export/zipStore'
import type { DemandPilotDocument } from './demandPilotData'

export function downloadDemandDocument(doc: DemandPilotDocument) {
  if (doc.objectUrl) {
    const a = document.createElement('a')
    a.href = doc.objectUrl
    a.download = doc.name
    a.click()
    return
  }
  const body = doc.demoBody ?? `【演示文件】${doc.name}\n`
  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = doc.name.replace(/\.\w+$/, '') + '.txt'
  a.click()
  URL.revokeObjectURL(url)
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/** One file → direct download; multiple → ZIP of stage files. */
export async function downloadAllDemandDocuments(
  documents: DemandPilotDocument[],
  zipBaseName = '阶段附件',
): Promise<{ ok: boolean; message?: string }> {
  if (!documents.length) {
    return { ok: false, message: '暂无附件可下载' }
  }
  if (documents.length === 1) {
    downloadDemandDocument(documents[0]!)
    return { ok: true }
  }

  const entries: Array<{ path: string; data: Uint8Array | string }> = []
  const usedNames = new Set<string>()

  for (const doc of documents) {
    let path = doc.name.replace(/[<>:"/\\|?*]/g, '_')
    if (usedNames.has(path)) {
      const stem = path.replace(/(\.\w+)?$/, '')
      const ext = path.includes('.') ? path.slice(path.lastIndexOf('.')) : ''
      let i = 2
      while (usedNames.has(`${stem}_${i}${ext}`)) i += 1
      path = `${stem}_${i}${ext}`
    }
    usedNames.add(path)

    if (doc.objectUrl) {
      try {
        const res = await fetch(doc.objectUrl)
        const buf = await res.arrayBuffer()
        entries.push({ path, data: new Uint8Array(buf) })
        continue
      } catch {
        // fall through to demo text
      }
    }
    const body = doc.demoBody ?? `【演示文件】${doc.name}\n`
    const textPath = /\.\w{2,5}$/.test(path) ? path.replace(/\.\w+$/, '.txt') : `${path}.txt`
    entries.push({ path: textPath, data: body })
  }

  const blob = buildZipBlob(entries)
  triggerBlobDownload(blob, `${zipBaseName}.zip`)
  return { ok: true }
}
