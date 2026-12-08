import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number; className?: string }

function Icon({ size = 16, children, className, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {children}
    </svg>
  )
}

export const Home = (props: IconProps) => (
  <Icon {...props}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" /></Icon>
)
export const FolderKanban = (props: IconProps) => (
  <Icon {...props}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 9v11" /></Icon>
)
export const CheckSquare = (props: IconProps) => (
  <Icon {...props}><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></Icon>
)
export const Stamp = (props: IconProps) => (
  <Icon {...props}><path d="M9 11l3 3 7-7" /><path d="M5 19h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H8L5 8v10a1 1 0 0 0 1 1Z" /></Icon>
)
export const Hospital = (props: IconProps) => (
  <Icon {...props}><path d="M3 21h18M6 21V8h4v13M14 21V4h4v17" /></Icon>
)
export const FileText = (props: IconProps) => (
  <Icon {...props}><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></Icon>
)
export const BarChart3 = (props: IconProps) => (
  <Icon {...props}><path d="M4 19V5M4 19h16" /><path d="M8 16v-5M12 16V8M16 16v-3" /></Icon>
)
export const Settings = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.2.6.7 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </Icon>
)
export const HelpCircle = (props: IconProps) => (
  <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.8-1.1 1.8M12 17h.01" /></Icon>
)
export const X = (props: IconProps) => (
  <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>
)
export const ChevronDown = (props: IconProps) => (
  <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>
)
export const ChevronUp = (props: IconProps) => (
  <Icon {...props}><path d="m18 15-6-6-6 6" /></Icon>
)
export const ChevronLeft = (props: IconProps) => (
  <Icon {...props}><path d="m15 18-6-6 6-6" /></Icon>
)
export const ChevronRight = (props: IconProps) => (
  <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>
)
export const UserRound = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
  </Icon>
)
export const Bell = (props: IconProps) => (
  <Icon {...props}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Icon>
)
export const History = (props: IconProps) => (
  <Icon {...props}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </Icon>
)
export const Mail = (props: IconProps) => (
  <Icon {...props}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </Icon>
)
/**
 * Exact Lucide `sparkles` icon nodes (lucide-react@0.544.0).
 * ReUI c-popover-7 uses IconPlaceholder lucide="SparklesIcon" → this geometry.
 * Do not replace with a hand-drawn approximation.
 */
export const Sparkles = (props: IconProps) => (
  <Icon strokeWidth={2} {...props}>
    <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
    <path d="M20 2v4" />
    <path d="M22 4h-4" />
    <circle cx="4" cy="20" r="2" />
  </Icon>
)
export const SparklesIcon = Sparkles

/** Exact Lucide `upload` icon nodes (lucide-react@0.544.0) — ReUI c-file-upload-6 UploadIcon. */
export const Upload = (props: IconProps) => (
  <Icon strokeWidth={2} {...props}>
    <path d="M12 3v12" />
    <path d="m17 8-5-5-5 5" />
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
  </Icon>
)
export const UploadIcon = Upload

export const Plus = (props: IconProps) => (
  <Icon strokeWidth={2} {...props}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Icon>
)
export const PlusIcon = Plus

export const File = (props: IconProps) => (
  <Icon strokeWidth={2} {...props}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
  </Icon>
)
export const FileIcon = File

export const Copy = (props: IconProps) => (
  <Icon {...props}>
    <rect x="9" y="9" width="11" height="11" rx="1.5" />
    <path d="M5 15V5a1 1 0 0 1 1-1h10" />
  </Icon>
)
export const Check = (props: IconProps) => (
  <Icon {...props}>
    <path d="m5 12 5 5L20 7" />
  </Icon>
)

/** Spinner — c-stepper-3 / c-timeline loading */
export const Loader2 = (props: IconProps) => (
  <Icon {...props}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </Icon>
)
/** lucide LoaderCircle — same glyph as Loader2 */
export const LoaderCircle = Loader2
export const LoaderCircleIcon = Loader2
export const Download = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 4v10" />
    <path d="m8 10 4 4 4-4" />
    <path d="M5 18h14" />
  </Icon>
)

/** Expand / open full content */
export const Maximize2 = (props: IconProps) => (
  <Icon {...props}>
    <path d="M15 3h6v6" />
    <path d="M9 21H3v-6" />
    <path d="M21 3 14 10" />
    <path d="m3 21 7-7" />
  </Icon>
)

/** Workflow / lifecycle rail — 项目全景 */
export const GitBranch = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="6" cy="6" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="M6 8.5v7a2.5 2.5 0 0 0 2.5 2.5H15.5" />
    <path d="M18 8.5v7" />
  </Icon>
)

/** Scatter / density dots — 项目密度 */
export const ScatterDots = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="6" cy="8" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="18" cy="9" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="8" cy="15" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="14" cy="13" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="17" cy="18" r="1.6" fill="currentColor" stroke="none" />
  </Icon>
)

/** Gantt / timeline — 层级时间线 */
export const GanttChart = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 5h6" />
    <path d="M4 12h12" />
    <path d="M4 19h9" />
    <path d="M4 5v14" />
  </Icon>
)

/** List rows — 项目列表 */
export const List = (props: IconProps) => (
  <Icon {...props}>
    <path d="M9 6h11" />
    <path d="M9 12h11" />
    <path d="M9 18h11" />
    <path d="M4 6h.01" />
    <path d="M4 12h.01" />
    <path d="M4 18h.01" />
  </Icon>
)
