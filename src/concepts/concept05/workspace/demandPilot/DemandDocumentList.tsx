import { useRef, useState, type RefObject } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Download, FileText, Upload, X } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import type { DemandPilotDocument } from './demandPilotData'
import { downloadDemandDocument } from './demandDocumentDownload'

function fileTypeLabel(doc: DemandPilotDocument) {
  const t = (doc.fileType || '').toUpperCase()
  if (!t || t === 'FILE') {
    const ext = doc.name.includes('.') ? doc.name.split('.').pop()!.toUpperCase() : ''
    return ext || 'File'
  }
  return t
}

/**
 * Stage files — files table from @reui/c-file-upload-6
 * (Name / Type / Size / Actions). Upload uses outline button (c-button-18).
 */
export function DemandDocumentList({
  documents,
  canUpload = false,
  onUpload,
  onDelete,
  fileInputRef,
  title = '阶段文件',
  titleClassName,
  emptyLabel = '暂无阶段文件',
  compact = false,
  uploadInside = false,
  accept,
}: {
  documents: DemandPilotDocument[]
  canUpload?: boolean
  onUpload?: (file: File) => void
  onDelete?: (doc: DemandPilotDocument) => void
  fileInputRef?: RefObject<HTMLInputElement | null>
  /** Header label before the count. */
  title?: string
  titleClassName?: string
  emptyLabel?: string
  /** Tighter spacing for inline archive strips. */
  compact?: boolean
  /** Put the upload action inside the dashed box instead of the header. */
  uploadInside?: boolean
  accept?: string
}) {
  const [message, setMessage] = useState<string | null>(null)
  const localRef = useRef<HTMLInputElement>(null)
  const inputRef = fileInputRef ?? localRef

  return (
    <section className={cn('flex min-w-0 flex-col', compact ? 'gap-1.5' : 'gap-2.5')}>
      <div className="flex h-8 shrink-0 items-center justify-between gap-2">
        <h3
          className={cn(
            'font-medium text-foreground',
            compact ? 'text-[12px]' : 'text-[13px]',
            titleClassName,
          )}
        >
          {title} ({documents.length})
        </h3>
        {canUpload && !uploadInside ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn('gap-1.5', compact ? 'h-7 px-2 text-[12px]' : 'h-8')}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} aria-hidden />
            上传
          </Button>
        ) : null}
      </div>

      {canUpload ? (
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file && onUpload) onUpload(file)
            e.target.value = ''
          }}
        />
      ) : null}

      {documents.length === 0 ? (
        canUpload && uploadInside ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-[72px] w-full items-center justify-center rounded-md border border-dashed border-[#E4E4E7] bg-white px-3 text-[12px] text-[#71717A] transition-colors hover:border-[#A1A1AA] hover:bg-[#FAFAFA] hover:text-[#18181B]"
          >
            点击上传
          </button>
        ) : (
          <p className="flex h-[72px] items-center justify-center rounded-md border border-dashed border-border text-center text-[12px] text-muted-foreground">
            {emptyLabel}
          </p>
        )
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full caption-bottom text-[13px]">
            <thead className="border-b bg-muted/40">
              <tr className="text-left text-[12px] text-muted-foreground">
                <th className="h-9 px-3 font-medium">名称</th>
                <th className="h-9 w-[88px] px-2 font-medium">类型</th>
                <th className="h-9 w-[88px] px-2 font-medium">大小</th>
                <th className="h-9 w-[96px] px-2 text-end font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => {
                const canDownload = !!(doc.hasDemoContent || doc.objectUrl)
                return (
                  <tr
                    key={doc.id}
                    className="border-b last:border-b-0 hover:bg-muted/30"
                  >
                    <td className="max-w-0 px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            'relative flex size-8 shrink-0 items-center justify-center',
                            'text-muted-foreground/80',
                          )}
                          aria-hidden
                        >
                          <FileText size={16} />
                        </span>
                        <span className="truncate font-medium text-foreground">
                          {doc.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 align-middle">
                      <Badge variant="outline" className="rounded-md font-normal">
                        {fileTypeLabel(doc)}
                      </Badge>
                    </td>
                    <td className="px-2 py-2.5 align-middle tabular-nums text-muted-foreground">
                      {doc.sizeLabel || '—'}
                    </td>
                    <td className="px-2 py-2.5 align-middle">
                      <div className="flex justify-end gap-0.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          disabled={!canDownload}
                          aria-label={`下载 ${doc.name}`}
                          onClick={() => {
                            if (!canDownload) {
                              setMessage('演示文件暂无可下载内容')
                              window.setTimeout(() => setMessage(null), 2200)
                              return
                            }
                            setMessage(null)
                            downloadDemandDocument(doc)
                          }}
                        >
                          <Download size={14} aria-hidden />
                        </Button>
                        {canUpload && onDelete ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8 text-[#71717A] hover:text-[#B91C1C]"
                            aria-label={`删除 ${doc.name}`}
                            onClick={() => onDelete(doc)}
                          >
                            <X size={14} aria-hidden />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {documents.length > 0 && canUpload && uploadInside ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-8 w-full items-center justify-center rounded-md border border-dashed border-[#E4E4E7] text-[12px] text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]"
        >
          点击上传
        </button>
      ) : null}

      {message ? (
        <p className="text-[11px] text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </section>
  )
}
