import { FileIcon, UploadIcon } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import { DEMO_EMAIL_TEMPLATE } from './emailParseDemo'

/**
 * AI email upload — ReUI c-file-upload-6 drop-zone visual.
 * Source: https://reui.io/r/c-file-upload-6.json (Upload Area block)
 *
 * Dashed border · circular UploadIcon · restrained hover.
 * Prototype: click selects the deterministic demo email fixture (no file picker).
 * Used ONLY in 从邮件智能创建 → 上传邮件. Do not use for manual creation.
 */
export function EmailUploadZone({
  selected,
  fileName,
  isDemo,
  onSelectDemo,
  onClear,
}: {
  selected: boolean
  fileName?: string
  isDemo?: boolean
  onSelectDemo: () => void
  onClear: () => void
}) {
  if (selected && fileName) {
    return (
      <div
        className={cn(
          'flex h-full min-h-[168px] w-full items-center rounded-lg border border-dashed bg-white px-4 py-4',
          'border-muted-foreground/25',
        )}
      >
        <div className="flex w-full items-center gap-3 text-left">
          <div className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-md">
            <FileIcon className="text-muted-foreground size-4" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-foreground">
              {fileName}
            </div>
            {isDemo ? (
              <div className="mt-0.5 text-[11px] text-muted-foreground">演示邮件</div>
            ) : null}
          </div>
          <button
            type="button"
            className="shrink-0 text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={onClear}
          >
            移除
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onSelectDemo}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelectDemo()
        }
      }}
      className={cn(
        'relative flex h-full min-h-[168px] w-full flex-col items-center justify-center rounded-lg border border-dashed bg-white p-6 text-center transition-colors',
        'border-muted-foreground/25 hover:border-muted-foreground/50',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
      )}
    >
      <div className="bg-muted mb-3 flex h-12 w-12 items-center justify-center rounded-full transition-colors">
        <UploadIcon className="text-muted-foreground h-5 w-5" aria-hidden />
      </div>
      <p className="text-[13px] font-medium text-foreground">上传需求邮件</p>
      <p className="mt-1 text-[12px] text-muted-foreground">支持 .eml / .msg</p>
      <p className="text-primary mt-2 cursor-pointer text-[12px] underline-offset-4 hover:underline">
        点击选择演示邮件
      </p>
    </button>
  )
}

export const DEMO_EMAIL_FIXTURE = {
  fileName: '华东民营医院合作准入_需求邮件.eml',
  sizeLabel: '18.0 KB',
  body: DEMO_EMAIL_TEMPLATE,
} as const

export function createDemoEmailFile() {
  return new File([DEMO_EMAIL_FIXTURE.body], DEMO_EMAIL_FIXTURE.fileName, {
    type: 'message/rfc822',
  })
}
