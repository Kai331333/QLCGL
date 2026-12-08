import { createRoot, type Root } from 'react-dom/client'

let host: HTMLDivElement | null = null
let root: Root | null = null
let hideTimer: number | null = null

function ensureHost() {
  if (host && root) return { host, root }
  host = document.createElement('div')
  host.setAttribute('data-c05-contact-toast', '')
  document.body.appendChild(host)
  root = createRoot(host)
  return { host, root }
}

function ToastView({
  message,
  description,
  tone,
}: {
  message: string
  description?: string
  tone: 'ok' | 'err'
}) {
  return (
    <div
      role="status"
      className="ui-contact-toast pointer-events-none fixed bottom-6 left-1/2 z-[120] max-w-[min(360px,calc(100vw-2rem))] -translate-x-1/2 rounded-md border border-[#E3E7EA] bg-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(16,24,40,0.14)]"
    >
      <div
        className="text-[12px] font-semibold"
        style={{ color: tone === 'err' ? '#B45353' : '#18181B' }}
      >
        {message}
      </div>
      {description ? (
        <div className="mt-0.5 text-[11px] leading-4 text-[#71717A]">{description}</div>
      ) : null}
    </div>
  )
}

/** Lightweight Concept 05 toast — survives route changes (body portal). */
export function showContactToast(
  message: string,
  tone: 'ok' | 'err' = 'ok',
  opts?: { duration?: number; description?: string },
) {
  const { root: r } = ensureHost()
  if (hideTimer != null) window.clearTimeout(hideTimer)
  r.render(
    <ToastView message={message} description={opts?.description} tone={tone} />,
  )
  hideTimer = window.setTimeout(() => {
    r.render(null)
    hideTimer = null
  }, opts?.duration ?? 1800)
}
