import { useState, type ReactNode } from 'react'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { CreateProjectDialog, type CreateProjectInitialStep } from '@/concepts/concept05/roleJourney/CreateProjectDialog'
import { canCreateConcept05Project } from '@/concepts/concept05/roleJourney/permissions'
import { ChevronRight, FileText, Mail, SparklesIcon } from '@/icons/lucide'
import { a04 } from './tokens'
import { cn } from '@/lib/utils'

/**
 * Demand-owner zero-project Empty State.
 * Visual foundation: ReUI Empty primitives + c-empty-1 (dual actions) +
 * c-empty-15 (stacked media) — adapted to Concept 05, not a raw demo.
 */
export function DemandOwnerEmptyPortfolio() {
  const [open, setOpen] = useState(false)
  const [initialStep, setInitialStep] = useState<CreateProjectInitialStep>('chooser')
  const canCreate = canCreateConcept05Project()

  const openCreate = (step: CreateProjectInitialStep) => {
    if (!canCreate) return
    setInitialStep(step)
    setOpen(true)
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex shrink-0 items-end justify-between gap-2">
        <h2 className={a04.sectionTitle}>项目动态</h2>
      </div>

      <Empty
        className={cn(
          'mt-1 min-h-0 flex-1 justify-center gap-5 border-0 bg-transparent p-4 md:p-6',
          'items-center',
        )}
      >
        <EmptyHeader className="max-w-[560px] gap-2.5">
          <EmptyMedia variant="default" className="mb-1">
            <StackedDocsVisual />
          </EmptyMedia>
          <EmptyTitle className="text-[17px] font-semibold tracking-[-0.01em] text-[#18181B]">
            开始你的第一个项目
          </EmptyTitle>
          <EmptyDescription className="max-w-[420px] text-[13px] leading-[20px] text-[#71717A]">
            上传商务需求邮件，自动整理项目信息；
            <br className="hidden sm:block" />
            也可以选择手动填写。
          </EmptyDescription>
        </EmptyHeader>

        {canCreate ? (
          <EmptyContent className="mt-1 w-full max-w-[560px] gap-2.5">
            <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              <CreationTile
                icon={<Mail size={16} aria-hidden />}
                title="从邮件智能创建"
                titleIcon={<SparklesIcon size={14} className="text-[#52525B]" aria-hidden />}
                description="上传邮件或粘贴正文，识别项目信息与附件。"
                onClick={() => openCreate('email_input')}
              />
              <CreationTile
                icon={<FileText size={16} aria-hidden />}
                title="手动创建"
                description="填写项目基本信息，添加需求说明和支持文件。"
                onClick={() => openCreate('manual')}
              />
            </div>
          </EmptyContent>
        ) : null}
      </Empty>

      <CreateProjectDialog
        open={open}
        onOpenChange={setOpen}
        initialStep={initialStep}
      />
    </section>
  )
}

/** Bottom section: no standalone placeholder — main Empty State is primary. */
export function DemandOwnerEmptyBottom() {
  return null
}

export function DemandOwnerEmptyMyWorkHint() {
  return (
    <div className="flex flex-col items-center px-2 py-8 text-center">
      <div
        className="mb-2.5 flex size-9 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#A1A1AA]"
        aria-hidden
      >
        <InboxGlyph />
      </div>
      <p className="text-[13px] font-medium text-[#3F3F46]">暂无待处理事项</p>
      <p className={cn('mt-1 max-w-[220px] text-[12px] leading-[18px]', a04.meta)}>
        创建项目后，你负责的需求任务会显示在这里。
      </p>
    </div>
  )
}

function CreationTile({
  icon,
  title,
  titleIcon,
  description,
  onClick,
}: {
  icon: ReactNode
  title: string
  titleIcon?: ReactNode
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex w-full items-start gap-2.5 rounded-[10px] border border-[#E4E4E7] bg-white px-3.5 py-3 text-left',
        'transition-[background-color,border-color,box-shadow] duration-150 ease-out',
        'hover:border-[#D4D4D8] hover:bg-[#FAFAFA]',
        'active:border-[#C4C4C8] active:bg-[#F4F4F5]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
      )}
    >
      <span
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#52525B]"
        aria-hidden
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[13px] font-medium text-[#18181B]">
          {title}
          {titleIcon}
          <ChevronRight
            size={14}
            className="text-[#D4D4D8] transition-colors duration-150 group-hover:text-[#71717A]"
            aria-hidden
          />
        </span>
        <span className="mt-0.5 block text-[12px] leading-[18px] text-[#71717A]">{description}</span>
      </span>
    </button>
  )
}

/** Compact layered documents — inspired by ReUI c-empty-15 stacked media. */
function StackedDocsVisual() {
  return (
    <div className="relative h-14 w-[72px]" aria-hidden>
      <span className="absolute top-2 left-0 size-10 rounded-md border border-[#E4E4E7] bg-[#F4F4F5]" />
      <span className="absolute top-1 left-2 size-10 rounded-md border border-[#E4E4E7] bg-[#FAFAFA]" />
      <span className="absolute top-0 left-4 flex size-10 items-center justify-center rounded-md border border-[#D4D4D8] bg-white text-[#A1A1AA] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <FileText size={18} />
      </span>
    </div>
  )
}

function InboxGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 13h4l2 3h4l2-3h4v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M4 13 6.5 5h11L20 13"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
