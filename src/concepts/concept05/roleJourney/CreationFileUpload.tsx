import { Button } from '@/components/ui/button'
import { formatBytes } from '@/hooks/use-file-upload'
import { FileIcon, PlusIcon, X } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import {
  DEMO_EMAIL_FIXTURE,
  createDemoEmailFile,
} from './EmailUploadZone'

/**
 * Unified upload area adapted from ReUI c-file-upload-3
 * (compact dashed row + Add files + file chips).
 * Prototype: click selects the deterministic demo email fixture
 * (no system file picker) when demoOnClick is true.
 */

export const CREATION_ACCEPT_LABEL = '.eml / .msg / .pdf / .docx / .xlsx'

export function isPrimaryEmailFile(name: string) {
  const lower = name.toLowerCase()
  return lower.endsWith('.eml') || lower.endsWith('.msg')
}

export type ClassifiedCreationFiles = {
  primaryEmail: File | null
  isDemoEmail: boolean
  supporting: File[]
}

type Chip = {
  id: string
  file: File
  kind: 'email' | 'attachment'
  demo?: boolean
}

export function CreationFileUpload({
  className,
  demoOnClick = true,
  value,
  onChange,
  emptyHint = `拖放或点击添加（支持 ${CREATION_ACCEPT_LABEL}）`,
}: {
  className?: string
  demoOnClick?: boolean
  value: ClassifiedCreationFiles
  onChange: (next: ClassifiedCreationFiles) => void
  emptyHint?: string
}) {
  const chips: Chip[] = []
  if (value.primaryEmail) {
    chips.push({
      id: `email-${value.primaryEmail.name}`,
      file: value.primaryEmail,
      kind: 'email',
      demo: value.isDemoEmail,
    })
  }
  value.supporting.forEach((f, i) => {
    chips.push({
      id: `att-${f.name}-${i}`,
      file: f,
      kind: 'attachment',
    })
  })

  const selectDemo = () => {
    const demo = createDemoEmailFile()
    onChange({
      primaryEmail: demo,
      isDemoEmail: true,
      supporting: value.supporting,
    })
  }

  const removeChip = (chip: Chip) => {
    if (chip.kind === 'email') {
      onChange({
        primaryEmail: null,
        isDemoEmail: false,
        supporting: value.supporting,
      })
      return
    }
    onChange({
      ...value,
      supporting: value.supporting.filter((f) => f !== chip.file),
    })
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div
        role="button"
        tabIndex={0}
        className={cn(
          'border-border flex min-h-[72px] cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 transition-colors',
          'border-muted-foreground/25 hover:border-muted-foreground/50',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        )}
        onClick={() => {
          if (demoOnClick) selectDemo()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (demoOnClick) selectDemo()
          }
        }}
      >
        <Button
          type="button"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            if (demoOnClick) selectDemo()
          }}
        >
          <PlusIcon className="h-4 w-4" aria-hidden />
          添加文件
        </Button>

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {chips.length === 0 ? (
            <p className="text-muted-foreground text-[12px] leading-[18px]">
              {emptyHint}
            </p>
          ) : (
            chips.map((chip) => (
              <div
                key={chip.id}
                className="group/item relative flex items-center gap-2 rounded-lg border bg-white px-2 py-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="bg-muted flex h-10 w-10 items-center justify-center rounded-md border">
                  <FileIcon className="text-muted-foreground h-4 w-4" aria-hidden />
                </div>
                <div className="min-w-0 pr-4">
                  <div className="max-w-[160px] truncate text-[12px] font-medium text-[#18181B]">
                    {chip.file.name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-[#71717A]">
                    <span>{formatBytes(chip.file.size)}</span>
                    <span>·</span>
                    <span>{chip.kind === 'email' ? '需求邮件' : '附件'}</span>
                    {chip.demo ? (
                      <span className="rounded bg-[#F4F4F5] px-1 py-0.5 font-medium text-[#52525B]">
                        演示邮件已选择
                      </span>
                    ) : null}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="absolute -top-2 -end-2 size-5 rounded-full opacity-0 shadow-md transition-opacity group-hover/item:opacity-100"
                  onClick={() => removeChip(chip)}
                  aria-label={`移除 ${chip.file.name}`}
                >
                  <X size={10} aria-hidden />
                </Button>
              </div>
            ))
          )}
        </div>

        {chips.length > 0 ? (
          <span className="text-muted-foreground shrink-0 text-[11px] tabular-nums">
            {chips.length}/8
          </span>
        ) : null}
      </div>

      {value.isDemoEmail && value.primaryEmail ? (
        <p className="text-[11px] text-[#71717A]">
          演示邮件已选择 · 文件名：{DEMO_EMAIL_FIXTURE.fileName}
        </p>
      ) : null}
    </div>
  )
}
